import { randomUUID } from 'node:crypto'
import { and, eq } from 'drizzle-orm'
import { account, db, session, user } from '../db'
import { partnerAuth } from './auth'

export type Role = 'admin' | 'agent' | 'restaurant'

/* Accounts are made by the agency, never by the public. */
export async function createUser(input: { email: string; name: string; password: string; role: Role; restaurantId?: number | null }) {
  const email = input.email.trim().toLowerCase()
  if (input.password.length < 10) throw new Error('Use a password of at least 10 characters.')
  if ((await db.select().from(user).where(eq(user.email, email))).length) throw new Error('This email already has an account.')
  const hash = await (await partnerAuth.$context).password.hash(input.password)
  const id = randomUUID()
  await db.transaction(async (tx) => {
    await tx.insert(user).values({ id, email, name: input.name, emailVerified: true, role: input.role, restaurantId: input.restaurantId ?? null })
    await tx.insert(account).values({ id: randomUUID(), userId: id, providerId: 'credential', accountId: id, password: hash })
  })
  return id
}

// A new password also ends every open session of that account.
export async function setPassword(userId: string, password: string) {
  if (password.length < 10) throw new Error('Use a password of at least 10 characters.')
  const hash = await (await partnerAuth.$context).password.hash(password)
  await db.update(account).set({ password: hash }).where(and(eq(account.userId, userId), eq(account.providerId, 'credential')))
  await db.delete(session).where(eq(session.userId, userId))
}

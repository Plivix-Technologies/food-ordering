import { eq } from 'drizzle-orm'
import { headers } from 'next/headers'
import { db, user } from '../db'
import type { staffAuth } from './auth'
import { tooMany } from './limit'

/* Signs in through one of the two cookies, only for the roles that panel allows. */
export async function signInAs(auth: typeof staffAuth, roles: string[], form: FormData): Promise<string | null> {
  const email = String(form.get('email') ?? '').trim().toLowerCase()
  const password = String(form.get('password') ?? '')
  const ip = (await headers()).get('x-forwarded-for')?.split(',').at(-1)?.trim() || 'unknown'
  if (tooMany(`login-ip:${ip}`, 20) || tooMany(`login:${email}`, 8)) return 'Too many tries. Wait a few minutes.'

  const [account] = await db.select().from(user).where(eq(user.email, email))
  if (!account || !roles.includes(account.role)) return 'Wrong email or password.'
  try {
    await auth.api.signInEmail({ body: { email, password }, headers: await headers() })
  } catch {
    return 'Wrong email or password.'
  }
  return null
}

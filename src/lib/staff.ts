import { eq } from 'drizzle-orm'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { cache } from 'react'
import { db, user } from '../db'
import { staffAuth } from './auth'

/* The signed-in agency account, or null. Read from the database each time so removal is immediate. */
export const getStaff = cache(async () => {
  const current = await staffAuth.api.getSession({ headers: await headers() })
  if (!current) return null
  const [account] = await db.select().from(user).where(eq(user.id, current.user.id))
  return account && (account.role === 'admin' || account.role === 'agent') ? account : null
})

// Every admin page and admin action starts here.
export async function requireAdmin() {
  const account = await getStaff()
  if (account?.role !== 'admin') redirect('/admin/login')
  return account
}

// Every order desk page starts here. Admins and order agents may both use it.
export async function requireStaff() {
  const account = await getStaff()
  if (!account) redirect('/orders/login')
  return account
}

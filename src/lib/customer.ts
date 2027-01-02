/* Optional customer sign-in: a code by email, then a signed cookie. No password, no account record. */
import { createHash, createHmac, randomInt, timingSafeEqual } from 'node:crypto'
import { eq, sql } from 'drizzle-orm'
import { cookies } from 'next/headers'
import { db, loginCodes } from '../db'
import { getHome } from './data'
import { sendMail } from './mail'

const COOKIE = 'customer'
const DAYS = 30
const secret = () => process.env.AUTH_SECRET || ''
const sign = (value: string) => createHmac('sha256', secret()).update(value).digest('base64url')
const hash = (email: string, code: string) => createHash('sha256').update(`${secret()}:${email}:${code}`).digest('hex')

export async function sendCode(email: string) {
  const code = String(randomInt(1_000_000)).padStart(6, '0')
  const values = { codeHash: hash(email, code), expiresAt: new Date(Date.now() + 10 * 60_000), attempts: 0 }
  await db.insert(loginCodes).values({ email, ...values }).onConflictDoUpdate({ target: loginCodes.email, set: values })
  const { brandName } = await getHome()
  return sendMail(email, `Your ${brandName} code`, `Your code is ${code}. It works for 10 minutes.\n\nIf you did not ask for it, ignore this email.`)
}

export async function useCode(email: string, code: string) {
  // Counted before it is checked, so guesses cannot be made in parallel.
  const [row] = await db.update(loginCodes).set({ attempts: sql`${loginCodes.attempts} + 1` }).where(eq(loginCodes.email, email)).returning()
  if (!row || row.attempts > 5 || row.expiresAt < new Date() || row.codeHash !== hash(email, code)) return false
  await db.delete(loginCodes).where(eq(loginCodes.email, email))
  const value = `${Buffer.from(email).toString('base64url')}.${Date.now() + DAYS * 86_400_000}`
  ;(await cookies()).set(COOKIE, `${value}.${sign(value)}`, { httpOnly: true, sameSite: 'lax', secure: (process.env.APP_URL || '').startsWith('https'), maxAge: DAYS * 86_400, path: '/' })
  return true
}

export async function customerEmail() {
  const [email, until, signature] = ((await cookies()).get(COOKIE)?.value ?? '').split('.')
  if (!secret() || !signature || Number(until) < Date.now()) return ''
  const expected = sign(`${email}.${until}`)
  if (signature.length !== expected.length || !timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return ''
  return Buffer.from(email, 'base64url').toString()
}

export async function forgetCustomer() {
  ;(await cookies()).delete(COOKIE)
}

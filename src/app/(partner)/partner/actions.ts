'use server'

import { eq } from 'drizzle-orm'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import type { FormState } from '@/components/panel/ActionForm'
import { db, user } from '@/db'
import { partnerAuth } from '@/lib/auth'
import { tooMany } from '@/lib/limit'

export async function signIn(form: FormData): Promise<FormState> {
  const email = String(form.get('email') ?? '').trim().toLowerCase()
  const password = String(form.get('password') ?? '')
  const ip = (await headers()).get('x-forwarded-for')?.split(',').at(-1)?.trim() || 'unknown'
  if (tooMany(`login-ip:${ip}`, 20) || tooMany(`login:${email}`, 8)) return { error: 'Too many tries. Wait a few minutes.' }

  const wrong = { error: 'Wrong email or password.' }
  const [account] = await db.select().from(user).where(eq(user.email, email))
  if (account?.role !== 'restaurant') return wrong
  try {
    await partnerAuth.api.signInEmail({ body: { email, password }, headers: await headers() })
  } catch {
    return wrong
  }
  redirect('/partner')
}

export async function signOut() {
  await partnerAuth.api.signOut({ headers: await headers() })
  redirect('/partner/login')
}

// Asking for the session from an action renews the cookie, so an open order screen stays signed in.
export async function keepSignedIn() {
  await partnerAuth.api.getSession({ headers: await headers() })
}

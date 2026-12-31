'use server'

import config from '@payload-config'
import { cookies } from 'next/headers'
import { createLocalReq, getPayload, logoutOperation, refreshOperation } from 'payload'
import { PARTNER_COOKIE, partnerHeaders } from '@/lib/partner'

async function save(token: string, exp: number) {
  ;(await cookies()).set(PARTNER_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/partner',
    expires: new Date(exp * 1000),
  })
}

// The current restaurant session as a Payload request, or null when it has ended.
async function session() {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: await partnerHeaders() })
  if (!user) return null
  return { collection: payload.collections.users, req: await createLocalReq({ user }, payload) }
}

/* Returns a message when the sign in fails. */
export async function signIn(form: FormData): Promise<string | null> {
  const email = String(form.get('email') ?? '')
  const password = String(form.get('password') ?? '')
  const payload = await getPayload({ config })
  try {
    const { token, exp, user } = await payload.login({ collection: 'users', data: { email, password } })
    if (user?.role !== 'restaurant') return 'This is not a restaurant account. Staff sign in at /admin.'
    if (!token || !exp) return 'Could not sign in.'
    await save(token, exp)
    return null
  } catch {
    return 'Wrong email or password.'
  }
}

export async function signOut() {
  const current = await session()
  if (current) await logoutOperation(current)
  ;(await cookies()).delete({ name: PARTNER_COOKIE, path: '/partner' })
}

export async function keepSignedIn() {
  const current = await session()
  if (!current) return
  const { refreshedToken, exp } = await refreshOperation(current)
  await save(refreshedToken, exp)
}

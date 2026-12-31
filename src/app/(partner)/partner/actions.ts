'use server'

import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import type { FormState } from '@/components/panel/ActionForm'
import { partnerAuth } from '@/lib/auth'
import { signInAs } from '@/lib/sign-in'

export async function signIn(form: FormData): Promise<FormState> {
  const error = await signInAs(partnerAuth, ['restaurant'], form)
  if (error) return { error }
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

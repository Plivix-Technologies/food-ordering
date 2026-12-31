'use server'

import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import type { FormState } from '@/components/panel/ActionForm'
import { staffAuth } from '@/lib/auth'
import { signInAs } from '@/lib/sign-in'

export async function signIn(form: FormData): Promise<FormState> {
  const error = await signInAs(staffAuth, ['admin'], form)
  if (error) return { error }
  redirect('/admin')
}

export async function signOut() {
  await staffAuth.api.signOut({ headers: await headers() })
  redirect('/admin/login')
}

'use server'

import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import type { FormState } from '@/components/panel/ActionForm'
import { forgetCustomer, sendCode, useCode } from '@/lib/customer'
import { formText } from '@/lib/forms'
import { tooMany } from '@/lib/limit'
import { mailOn } from '@/lib/mail'
import { fieldProblem } from '@/lib/order'

export async function askCode(form: FormData): Promise<FormState> {
  const email = formText(form, 'email', 120).toLowerCase()
  const wrong = fieldProblem('email', email)
  if (wrong) return { error: wrong }
  if (!mailOn()) return { error: 'Email is not available right now.' }
  const ip = (await headers()).get('x-forwarded-for')?.split(',').at(-1)?.trim() || 'unknown'
  if (tooMany(`code-ip:${ip}`, 8) || tooMany(`code:${email}`, 3)) return { error: 'Too many codes asked for. Wait a few minutes.' }
  if (!(await sendCode(email))) return { error: 'The email could not be sent. Try again later.' }
  redirect(`/my-orders?email=${encodeURIComponent(email)}`)
}

export async function enterCode(form: FormData): Promise<FormState> {
  const email = formText(form, 'email', 120).toLowerCase()
  if (!(await useCode(email, formText(form, 'code', 6)))) return { error: 'That code is not right or has expired.' }
  redirect('/my-orders')
}

export async function signOutCustomer() {
  await forgetCustomer()
  redirect('/my-orders')
}

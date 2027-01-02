'use server'

import { revalidatePath } from 'next/cache'
import type { FormState } from '@/components/panel/ActionForm'
import { formId, formText } from '@/lib/forms'
import { parsePounds } from '@/lib/money'
import { refund } from '@/lib/payments'
import { requireAdmin } from '@/lib/staff'

export async function refundOrder(form: FormData): Promise<FormState> {
  const admin = await requireAdmin()
  const amount = parsePounds(formText(form, 'amount', 10))
  if (!amount) return { error: 'Enter the amount in pounds, for example 12.50.' }
  const error = await refund(formId(form.get('id')), amount, form.get('reverse') === 'on', admin.name)
  if (error) return { error }
  revalidatePath('/admin', 'layout')
  return { ok: 'Refunded.' }
}

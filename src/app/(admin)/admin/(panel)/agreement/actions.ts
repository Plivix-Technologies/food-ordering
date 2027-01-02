'use server'

import { revalidatePath } from 'next/cache'
import type { FormState } from '@/components/panel/ActionForm'
import { agreement, db } from '@/db'
import { DEFAULT_TEMPLATE, unknownPlaceholders } from '@/lib/agreement'
import { getAgreement } from '@/lib/agreement-data'
import { formText } from '@/lib/forms'
import { requireAdmin } from '@/lib/staff'

export async function saveAgreement(form: FormData): Promise<FormState> {
  await requireAdmin()
  const agencyName = formText(form, 'agencyName', 100)
  const template = formText(form, 'template', 20_000).replace(/\r\n/g, '\n')
  const payoutTerms = formText(form, 'payoutTerms', 500)
  const share = formText(form, 'cardFeeShare', 3)
  if (!agencyName) return { error: "Enter the agency's legal name." }
  if (template.length < 100) return { error: 'The agreement text is too short.' }
  const unknown = unknownPlaceholders(template)
  if (unknown.length) return { error: `These names cannot be filled in: ${unknown.map((n) => `{{${n}}}`).join(', ')}` }
  if (!/^\d+$/.test(share) || Number(share) > 100) return { error: 'The card fee share is a whole number from 0 to 100.' }

  const before = await getAgreement()
  const changed = template !== before.template || payoutTerms !== before.payoutTerms || agencyName !== before.agencyName || Number(share) !== before.cardFeeShare
  const values = { agencyName, template: template === DEFAULT_TEMPLATE ? '' : template, payoutTerms, cardFeeShare: Number(share), version: before.version + (changed ? 1 : 0) }
  await db.insert(agreement).values({ id: 1, ...values }).onConflictDoUpdate({ target: agreement.id, set: values })
  revalidatePath('/admin', 'layout')
  return { ok: changed ? `Saved as version ${values.version}.` : 'Nothing changed.' }
}

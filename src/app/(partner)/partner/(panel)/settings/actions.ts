'use server'

import { revalidatePath } from 'next/cache'
import type { FormState } from '@/components/panel/ActionForm'
import { requirePartner } from '@/lib/partner'
import { saveDetails } from '@/lib/restaurant-details'

/* Name, commission and whether the restaurant is shown stay with the agency. */
export async function saveSettings(form: FormData): Promise<FormState> {
  const { restaurant } = await requirePartner()
  const error = await saveDetails(restaurant.id, form)
  if (error) return { error }
  revalidatePath('/partner', 'layout')
  return { ok: 'Saved. The website shows the new details.' }
}

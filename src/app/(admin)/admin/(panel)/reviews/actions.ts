'use server'

import { eq } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import type { FormState } from '@/components/panel/ActionForm'
import { db, reviews } from '@/db'
import { formId } from '@/lib/forms'
import { requireAdmin } from '@/lib/staff'

export async function setReviewHidden(form: FormData): Promise<FormState> {
  await requireAdmin()
  await db.update(reviews).set({ hidden: form.get('hidden') === 'true' }).where(eq(reviews.id, formId(form.get('id'))))
  revalidatePath('/admin/reviews')
  return {}
}

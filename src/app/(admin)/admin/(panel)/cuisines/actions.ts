'use server'

import { eq, max } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import type { FormState } from '@/components/panel/ActionForm'
import { cuisines, db } from '@/db'
import { formId, formText } from '@/lib/forms'
import { slugify } from '@/lib/slug'
import { requireAdmin } from '@/lib/staff'

export async function saveCuisine(form: FormData): Promise<FormState> {
  await requireAdmin()
  const id = formId(form.get('id'))
  if (form.get('intent') === 'delete') {
    await db.delete(cuisines).where(eq(cuisines.id, id))
    revalidatePath('/admin/cuisines')
    return { ok: 'Deleted.' }
  }
  const name = formText(form, 'name', 40)
  const slug = slugify(name)
  if (!slug) return { error: 'Enter a name.' }
  const [same] = await db.select().from(cuisines).where(eq(cuisines.slug, slug))
  if (same && same.id !== id) return { error: 'This cuisine already exists.' }
  if (id) await db.update(cuisines).set({ name, slug }).where(eq(cuisines.id, id))
  else {
    const [last] = await db.select({ sort: max(cuisines.sort) }).from(cuisines)
    await db.insert(cuisines).values({ name, slug, sort: (last?.sort ?? 0) + 1 })
  }
  revalidatePath('/admin/cuisines')
  return { ok: 'Saved.' }
}

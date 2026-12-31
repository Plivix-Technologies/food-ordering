'use server'

import { eq, inArray } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import type { FormState } from '@/components/panel/ActionForm'
import { db, dishes, settings } from '@/db'
import { formId, formText } from '@/lib/forms'
import { requireAdmin } from '@/lib/staff'
import { saveImage } from '@/lib/upload'

export async function saveWebsite(form: FormData): Promise<FormState> {
  await requireAdmin()
  const brandName = formText(form, 'brandName', 40)
  const headline = formText(form, 'headline', 90)
  if (!brandName || !headline) return { error: 'The brand name and headline are needed.' }
  let banner: string | null, promo: string | null
  try {
    banner = await saveImage(form.get('bannerImage'))
    promo = await saveImage(form.get('promoImage'))
  } catch (error) {
    return { error: (error as Error).message }
  }
  const values = {
    brandName,
    headline,
    intro: formText(form, 'intro', 300),
    promoTitle: formText(form, 'promoTitle', 90),
    promoText: formText(form, 'promoText', 300),
    orderPhone: formText(form, 'orderPhone', 30),
    ...(banner ? { bannerImage: banner } : {}),
    ...(promo ? { promoImage: promo } : {}),
  }
  await db.insert(settings).values({ id: 1, ...values }).onConflictDoUpdate({ target: settings.id, set: values })
  revalidatePath('/admin', 'layout')
  return { ok: 'Saved. The website shows the changes.' }
}

export async function saveSlider(form: FormData): Promise<FormState> {
  await requireAdmin()
  const chosen = form.getAll('dish').map(formId).filter(Boolean)
  if (chosen.length > 6) return { error: 'Choose six dishes at most.' }
  await db.transaction(async (tx) => {
    await tx.update(dishes).set({ showOnHome: false }).where(eq(dishes.showOnHome, true))
    if (chosen.length) await tx.update(dishes).set({ showOnHome: true }).where(inArray(dishes.id, chosen))
  })
  revalidatePath('/admin/website')
  return { ok: 'Saved.' }
}

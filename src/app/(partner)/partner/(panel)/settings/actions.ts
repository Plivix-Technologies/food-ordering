'use server'

import { eq, inArray } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import type { FormState } from '@/components/panel/ActionForm'
import { cuisines, db, restaurantCuisines, restaurants } from '@/db'
import { parsePounds } from '@/lib/money'
import { requirePartner } from '@/lib/partner'
import { saveImage } from '@/lib/upload'

/* Name, commission and whether the restaurant is shown stay with the agency. */
export async function saveSettings(form: FormData): Promise<FormState> {
  const { restaurant } = await requirePartner()
  const text = (key: string, limit: number) => String(form.get(key) ?? '').trim().slice(0, limit)
  const deliveryFee = parsePounds(form.get('deliveryFee'))
  const minimumOrder = parsePounds(form.get('minimumOrder'))
  if (deliveryFee === null || minimumOrder === null) return { error: 'Enter the delivery fee and minimum order in pounds, for example 2.50.' }
  const [opensAt, closesAt] = [text('opensAt', 5), text('closesAt', 5)]
  if (![opensAt, closesAt].every((t) => /^([01]\d|2[0-3]):[0-5]\d$/.test(t))) return { error: 'Enter opening and closing times.' }
  const minutes = text('deliveryMinutes', 3)
  if (minutes && !/^\d+$/.test(minutes)) return { error: 'Delivery time is a number of minutes.' }
  const availability = text('availability', 6)

  let cover: string | null
  try {
    cover = await saveImage(form.get('cover'))
  } catch (error) {
    return { error: (error as Error).message }
  }

  await db.update(restaurants).set({
    address: text('address', 200),
    phone: text('phone', 30),
    deliveryArea: text('deliveryArea', 120),
    deliveryFee,
    minimumOrder,
    deliveryMinutes: minutes ? Number(minutes) : null,
    opensAt,
    closesAt,
    availability: availability === 'open' || availability === 'closed' ? availability : 'auto',
    ...(cover ? { cover } : {}),
  }).where(eq(restaurants.id, restaurant.id))

  const wanted = form.getAll('cuisine').map(Number).filter((n) => Number.isInteger(n) && n > 0 && n <= 2_147_483_647)
  const known = wanted.length ? await db.select({ id: cuisines.id }).from(cuisines).where(inArray(cuisines.id, wanted)) : []
  await db.delete(restaurantCuisines).where(eq(restaurantCuisines.restaurantId, restaurant.id))
  if (known.length) await db.insert(restaurantCuisines).values(known.map((c) => ({ restaurantId: restaurant.id, cuisineId: c.id })))

  revalidatePath('/partner', 'layout')
  return { ok: 'Saved. The website shows the new details.' }
}

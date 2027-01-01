import { eq, inArray } from 'drizzle-orm'
import { cuisines, db, restaurantCuisines, restaurants } from '../db'
import { parseDistricts } from './browse'
import { formId, formText } from './forms'
import { parsePounds } from './money'
import { saveImage } from './upload'

/*
 * The details both the restaurant and the agency may edit. The caller decides which restaurant,
 * after checking who is signed in. Returns a message when something is wrong.
 */
export async function saveDetails(restaurantId: number, form: FormData): Promise<string | null> {
  const text = (key: string, limit: number) => formText(form, key, limit)
  const deliveryFee = parsePounds(form.get('deliveryFee'))
  const minimumOrder = parsePounds(form.get('minimumOrder'))
  if (deliveryFee === null || minimumOrder === null) return 'Enter the delivery fee and minimum order in pounds, for example 2.50.'
  const [opensAt, closesAt] = [text('opensAt', 5), text('closesAt', 5)]
  if (![opensAt, closesAt].every((t) => /^([01]\d|2[0-3]):[0-5]\d$/.test(t))) return 'Enter opening and closing times.'
  const minutes = text('deliveryMinutes', 3)
  if (minutes && !/^\d+$/.test(minutes)) return 'Delivery time is a number of minutes.'
  const availability = text('availability', 6)
  const percent = text('offerPercent', 2) || '0'
  const offerMinimum = parsePounds(text('offerMinimum', 10) || '0')
  if (!/^\d+$/.test(percent) || Number(percent) > 90 || offerMinimum === null) return 'The offer is a whole percentage from 0 to 90, with a food total in pounds.'

  let cover: string | null
  try {
    cover = await saveImage(form.get('cover'))
  } catch (error) {
    return (error as Error).message
  }

  await db.update(restaurants).set({
    address: text('address', 200),
    phone: text('phone', 30),
    deliveryArea: text('deliveryArea', 120),
    postcodes: parseDistricts(text('postcodes', 300)).join(', '),
    deliveryFee,
    minimumOrder,
    collection: form.get('collection') === 'on',
    offerPercent: Number(percent),
    offerMinimum,
    deliveryMinutes: minutes ? Number(minutes) : null,
    opensAt,
    closesAt,
    availability: availability === 'open' || availability === 'closed' ? availability : 'auto',
    ...(cover ? { cover } : {}),
  }).where(eq(restaurants.id, restaurantId))

  const wanted = form.getAll('cuisine').map(formId).filter(Boolean)
  const known = wanted.length ? await db.select({ id: cuisines.id }).from(cuisines).where(inArray(cuisines.id, wanted)) : []
  await db.delete(restaurantCuisines).where(eq(restaurantCuisines.restaurantId, restaurantId))
  if (known.length) await db.insert(restaurantCuisines).values(known.map((c) => ({ restaurantId, cuisineId: c.id })))
  return null
}

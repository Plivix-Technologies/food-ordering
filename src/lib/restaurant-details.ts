import { eq, inArray } from 'drizzle-orm'
import { cuisines, db, restaurantCuisines, restaurants } from '../db'
import { parseDistricts } from './browse'
import { formId, formText } from './forms'
import { locate } from './locate'
import { parsePounds } from './money'
import { MIN_ORDER, normalizePostcode } from './order'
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
  if (minimumOrder < MIN_ORDER) return 'The minimum order cannot be less than £10.'
  const typed = text('postcode', 12)
  const postcode = typed ? normalizePostcode(typed) : ''
  if (postcode === null) return 'Enter the restaurant postcode in full, for example BB5 1AB.'
  const miles = text('rangeMiles', 5)
  const rangeMiles = miles ? Number(miles) : null
  if (rangeMiles !== null && !(rangeMiles >= 0.5 && rangeMiles <= 20)) return 'The delivery distance is between 0.5 and 20 miles.'
  if (rangeMiles && !postcode) return 'Enter the restaurant postcode so the distance can be measured from it.'
  const place = postcode ? await locate(postcode) : null
  if (place === 'unknown') return 'We could not find that postcode.'
  const [before] = await db.select({ postcode: restaurants.postcode }).from(restaurants).where(eq(restaurants.id, restaurantId))
  if (postcode && !place && before?.postcode !== postcode) return 'The postcode could not be checked just now. Try again in a minute.'
  const [opensAt, closesAt] = [text('opensAt', 5), text('closesAt', 5)]
  if (![opensAt, closesAt].every((t) => /^([01]\d|2[0-3]):[0-5]\d$/.test(t))) return 'Enter opening and closing times.'
  const minutes = text('deliveryMinutes', 3)
  if (minutes && !/^\d+$/.test(minutes)) return 'Delivery time is a number of minutes.'
  const availability = text('availability', 6)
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
    postcode,
    rangeMiles,
    // When the lookup is down, the position saved for the same postcode stays.
    ...(place ? { latitude: place.latitude, longitude: place.longitude } : postcode ? {} : { latitude: null, longitude: null }),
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

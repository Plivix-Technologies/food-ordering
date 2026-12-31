import config from '@payload-config'
import { headers } from 'next/headers'
import { getPayload } from 'payload'

/*
 * The signed-in restaurant and its own restaurant id. Restaurant logins have no access to orders
 * through the API, so every query made for them must filter by this id on the server.
 */
export async function getPartner() {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: await headers() })
  const link = user?.role === 'restaurant' ? user.restaurant : null
  const restaurantId = typeof link === 'object' ? link?.id : link
  return { payload, user, restaurantId: restaurantId ?? null }
}

import config from '@payload-config'
import { cookies } from 'next/headers'
import { getPayload } from 'payload'

/*
 * The restaurant screen keeps its own cookie, apart from the admin panel's, so one browser can be
 * signed in to both. It is never read by /admin or the API.
 */
export const PARTNER_COOKIE = 'partner-token'

export const partnerHeaders = async () => {
  const token = (await cookies()).get(PARTNER_COOKIE)?.value
  return new Headers(token ? { Authorization: `JWT ${token}` } : {})
}

/*
 * The signed-in restaurant and its own restaurant id. Restaurant logins have no access to orders
 * through the API, so every query made for them must filter by this id on the server.
 */
export async function getPartner() {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: await partnerHeaders() })
  const link = user?.role === 'restaurant' ? user.restaurant : null
  const restaurantId = typeof link === 'object' ? link?.id : link
  return { payload, user, restaurantId: restaurantId ?? null }
}

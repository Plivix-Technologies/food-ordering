import config from '@payload-config'
import { headers } from 'next/headers'
import { getPayload } from 'payload'
import { isStaff } from '@/access'

/* The signed-in admin or order agent, or null. Every agency page and action asks this. */
export async function getStaff() {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: await headers() })
  return { payload, user: user && isStaff(user) ? user : null, signedIn: Boolean(user) }
}

import { eq } from 'drizzle-orm'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { cache } from 'react'
import { db, restaurants, user } from '../db'
import { partnerAuth } from './auth'

/*
 * The signed-in restaurant, or a redirect to its sign-in page. Every restaurant page and action
 * starts here and uses the returned restaurant id in its queries, never one sent by the browser.
 */
export const requirePartner = cache(async () => {
  const current = await partnerAuth.api.getSession({ headers: await headers() })
  if (current) {
    // Read the account again, so a removed or moved account loses access at once.
    const [account] = await db.select().from(user).where(eq(user.id, current.user.id))
    if (account?.role === 'restaurant' && account.restaurantId) {
      const [restaurant] = await db.select().from(restaurants).where(eq(restaurants.id, account.restaurantId))
      if (restaurant) return { account, restaurant }
    }
  }
  redirect('/partner/login')
})

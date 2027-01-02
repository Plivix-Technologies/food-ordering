'use server'

import { eq } from 'drizzle-orm'
import { redirect } from 'next/navigation'
import type { FormState } from '@/components/panel/ActionForm'
import { db, restaurants } from '@/db'
import { siteUrl } from '@/lib/mail'
import { requirePartner } from '@/lib/partner'
import { stripe, stripeOn } from '@/lib/stripe'

// Sends the restaurant to Stripe to give its bank details; Stripe keeps them, not this system.
export async function connectStripe(): Promise<FormState> {
  const { restaurant, account } = await requirePartner()
  if (!stripeOn()) return { error: 'Card payments are not switched on yet.' }
  let url: string
  try {
    let id = restaurant.stripeAccountId
    if (!id) {
      const made = await stripe('accounts', { type: 'express', country: 'GB', email: account.email, 'capabilities[card_payments][requested]': true, 'capabilities[transfers][requested]': true }, `account-${restaurant.id}`)
      id = String(made.id)
      await db.update(restaurants).set({ stripeAccountId: id }).where(eq(restaurants.id, restaurant.id))
    }
    const back = `${siteUrl()}/partner/statements`
    url = String((await stripe('account_links', { account: id, type: 'account_onboarding', refresh_url: back, return_url: back })).url)
  } catch (error) {
    return { error: (error as Error).message }
  }
  redirect(url)
}

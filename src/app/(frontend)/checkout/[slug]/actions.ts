'use server'

import { and, eq } from 'drizzle-orm'
import { headers } from 'next/headers'
import { reach, readDistrict } from '@/lib/browse'
import { db, dishes, orders, restaurants } from '@/db'
import { isOpen, timeSlots } from '@/lib/hours'
import { tooMany } from '@/lib/limit'
import { locate } from '@/lib/locate'
import { normalizePostcode, priceOrder, readCustomer, readFulfilment, rulesFor } from '@/lib/order'
import { tellCustomer } from '@/lib/mail'
import { paymentPage } from '@/lib/payments'
import { saveOrder } from '@/lib/save-order'
import { stripeOn } from '@/lib/stripe'

export type PlaceOrderResult = { token: string; card?: boolean; payUrl?: string } | { error: string; field?: string }

// What is wrong with delivering to this postcode, or '' when nothing is known against it.
async function areaProblem(restaurant: typeof restaurants.$inferSelect, postcode: string) {
  const place = await locate(postcode)
  if (place === 'unknown') return 'We could not find that postcode. Check it and try again.'
  // If the lookup is down the order is taken, and the restaurant can still reject it.
  if (reach(restaurant, readDistrict(postcode), place) !== false) return ''
  return `${restaurant.name} does not deliver to ${postcode.toUpperCase()}.${restaurant.collection ? ' You can choose collection above.' : ''}`
}

export async function checkArea(slug: unknown, postcode: unknown) {
  const code = typeof postcode === 'string' ? normalizePostcode(postcode.slice(0, 12)) : null
  if (typeof slug !== 'string' || !code) return ''
  const [restaurant] = await db.select().from(restaurants).where(and(eq(restaurants.slug, slug), eq(restaurants.published, true)))
  return restaurant ? areaProblem(restaurant, code) : ''
}

export async function placeOrder(input: unknown): Promise<PlaceOrderResult> {
  const data = (input ?? {}) as Record<string, unknown>
  const slug = typeof data.slug === 'string' ? data.slug : ''
  const requestId = typeof data.requestId === 'string' && /^[\w-]{16,64}$/.test(data.requestId) ? data.requestId : ''
  if (!slug || !requestId) return { error: 'Something went wrong. Reload the page and try again.' }

  const fulfilment = readFulfilment(data.fulfilment)
  const read = readCustomer(data.customer, fulfilment)
  if ('error' in read) return read
  const { customer } = read

  // Pressing the button twice, or retrying on a bad connection, must not make two orders.
  const [existing] = await db.select({ id: orders.id, token: orders.token, status: orders.status }).from(orders).where(eq(orders.requestId, requestId))
  if (existing) return existing.status === 'unpaid' ? pay(existing) : { token: existing.token }

  const [restaurant] = await db.select().from(restaurants).where(and(eq(restaurants.slug, slug), eq(restaurants.published, true)))
  if (!restaurant) return { error: 'This restaurant is not taking orders.' }
  if (!isOpen(restaurant)) return { error: `${restaurant.name} is not taking orders right now.` }

  if (fulfilment === 'collection' && !restaurant.collection) return { error: `${restaurant.name} does not offer collection. Choose delivery.` }

  // The list is counted from ten minutes ago, so a time picked just before it dropped off still counts.
  const wantedAt = typeof data.wantedAt === 'string' ? data.wantedAt : ''
  if (wantedAt && !timeSlots(restaurant, new Date(Date.now() - 10 * 60_000)).includes(wantedAt)) return { error: 'That time is no longer available. Choose another.', field: 'wantedAt' }

  const menu = await db.select().from(dishes).where(eq(dishes.restaurantId, restaurant.id))
  const outside = fulfilment === 'delivery' ? await areaProblem(restaurant, customer.postcode) : ''
  if (outside) return { error: outside, field: 'postcode' }

  const priced = priceOrder(menu, data.lines, rulesFor(restaurant, fulfilment))
  if ('error' in priced) return priced
  if (priced.total !== data.expectedTotal) return { error: 'Prices changed while you were ordering. Check the new total and place the order again.', field: 'prices' }

  const ip = (await headers()).get('x-forwarded-for')?.split(',').at(-1)?.trim() || 'unknown'
  if (tooMany(`ip:${ip}`, 8) || tooMany(`phone:${customer.phone}`, 3)) {
    return { error: 'Too many orders in a short time. Wait a few minutes, or call us.' }
  }

  const card = stripeOn()
  const order = await saveOrder({ restaurant, customer, priced, fulfilment, requestId, wantedAt, card })
  if (card) return pay(order)
  tellCustomer(order.id, 'placed')
  return { token: order.token }
}

// If the payment page cannot be opened now, the order page offers it again.
async function pay(order: { id: number; token: string }): Promise<PlaceOrderResult> {
  try {
    return { token: order.token, card: true, payUrl: (await paymentPage(order.id)) || undefined }
  } catch (error) {
    console.error('Payment page failed:', (error as Error).message)
    return { token: order.token, card: true }
  }
}

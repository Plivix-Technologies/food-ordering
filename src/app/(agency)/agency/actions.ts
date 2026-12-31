'use server'

import { revalidatePath } from 'next/cache'
import { canMove, type Status } from '@/lib/flow'
import { priceOrder, readCustomer } from '@/lib/order'
import { saveOrder } from '@/lib/save-order'
import { getStaff } from '@/lib/staff'

export async function moveOrder(id: number, to: Status): Promise<{ error?: string }> {
  const { payload, user } = await getStaff()
  if (!user) return { error: 'Sign in again.' }
  if (!Number.isInteger(id)) return { error: 'Unknown order.' }
  const order = await payload.findByID({ collection: 'orders', id, depth: 0, overrideAccess: false, user, disableErrors: true })
  if (!order) return { error: 'Unknown order.' }
  // Someone else may have moved it since this screen was drawn.
  if (!canMove(order.status, to)) {
    revalidatePath('/agency')
    return { error: `This order is already ${order.status}.` }
  }
  await payload.update({ collection: 'orders', id, data: { status: to }, overrideAccess: false, user, depth: 0 })
  revalidatePath('/agency')
  return {}
}

export async function placeCallOrder(input: unknown): Promise<{ code: string } | { error: string; field?: string }> {
  const { payload, user } = await getStaff()
  if (!user) return { error: 'Sign in again.' }
  const data = (input ?? {}) as Record<string, unknown>
  const restaurantId = Number(data.restaurantId)
  const requestId = typeof data.requestId === 'string' && /^[\w-]{16,64}$/.test(data.requestId) ? data.requestId : ''
  if (!Number.isInteger(restaurantId) || !requestId) return { error: 'Reload the page and try again.' }

  const read = readCustomer(data.customer)
  if ('error' in read) return read

  const existing = (await payload.find({ collection: 'orders', where: { requestId: { equals: requestId } }, depth: 0, limit: 1 })).docs[0]
  if (existing) return { code: existing.code }

  const restaurant = await payload.findByID({ collection: 'restaurants', id: restaurantId, depth: 0, disableErrors: true })
  if (!restaurant) return { error: 'Choose a restaurant.' }
  const menu = await payload.find({ collection: 'menu-items', where: { restaurant: { equals: restaurant.id } }, depth: 0, pagination: false })
  // The agent may take an order below the minimum; the restaurant decides that on the phone.
  const priced = priceOrder(menu.docs, data.lines, { deliveryFee: restaurant.deliveryFee || 0, minimumOrder: 0 })
  if ('error' in priced) return priced
  if (priced.total !== data.expectedTotal) return { error: 'Prices changed. Reload the page and check the total.' }

  const order = await saveOrder(payload, { restaurant, customer: read.customer, priced, source: 'call', requestId })
  revalidatePath('/agency')
  return { code: order.code }
}

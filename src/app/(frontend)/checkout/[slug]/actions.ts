'use server'

import config from '@payload-config'
import { randomInt, randomUUID } from 'node:crypto'
import { headers } from 'next/headers'
import { getPayload } from 'payload'
import { isOpen } from '@/lib/hours'
import { commissionFor, priceOrder, readCustomer } from '@/lib/order'

export type PlaceOrderResult = { token: string } | { error: string; field?: string }

const WINDOW = 10 * 60 * 1000
const recent = new Map<string, number[]>()

// A simple brake on flooding the agency with fake orders.
function tooMany(key: string, limit: number) {
  const now = Date.now()
  const times = (recent.get(key) || []).filter((t) => now - t < WINDOW)
  if (recent.size > 5000) recent.clear()
  recent.set(key, [...times, now])
  return times.length >= limit
}

const code = () => Array.from({ length: 6 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[randomInt(31)]).join('')

export async function placeOrder(input: unknown): Promise<PlaceOrderResult> {
  const data = (input ?? {}) as Record<string, unknown>
  const slug = typeof data.slug === 'string' ? data.slug : ''
  const requestId = typeof data.requestId === 'string' && /^[\w-]{16,64}$/.test(data.requestId) ? data.requestId : ''
  if (!slug || !requestId) return { error: 'Something went wrong. Reload the page and try again.' }

  const read = readCustomer(data.customer)
  if ('error' in read) return read
  const { customer } = read

  const payload = await getPayload({ config })

  // Pressing the button twice, or retrying on a bad connection, must not make two orders.
  const existing = (await payload.find({ collection: 'orders', where: { requestId: { equals: requestId } }, depth: 0, limit: 1 })).docs[0]
  if (existing) return { token: existing.token }

  const restaurant = (
    await payload.find({ collection: 'restaurants', where: { and: [{ slug: { equals: slug } }, { published: { equals: true } }] }, depth: 0, limit: 1 })
  ).docs[0]
  if (!restaurant) return { error: 'This restaurant is not taking orders.' }
  if (!isOpen(restaurant)) return { error: `${restaurant.name} is closed right now.` }

  const menu = await payload.find({ collection: 'menu-items', where: { restaurant: { equals: restaurant.id } }, depth: 0, pagination: false })
  const priced = priceOrder(menu.docs, data.lines, {
    deliveryFee: restaurant.deliveryFee || 0,
    minimumOrder: restaurant.minimumOrder || 0,
  })
  if ('error' in priced) return priced
  if (priced.total !== data.expectedTotal) return { error: 'Prices changed while you were ordering. Check the new total and place the order again.', field: 'prices' }

  const ip = (await headers()).get('x-forwarded-for')?.split(',').at(-1)?.trim() || 'unknown'
  if (tooMany(`ip:${ip}`, 8) || tooMany(`phone:${customer.phone}`, 3)) {
    return { error: 'Too many orders in a short time. Wait a few minutes, or call us.' }
  }

  const order = await payload.create({
    collection: 'orders',
    data: {
      status: 'new',
      code: code(),
      token: randomUUID(),
      requestId,
      restaurant: restaurant.id,
      customerName: customer.name,
      phone: customer.phone,
      address: customer.address,
      area: customer.area,
      note: customer.note,
      items: priced.lines,
      subtotal: priced.subtotal,
      deliveryFee: priced.deliveryFee,
      total: priced.total,
      commission: commissionFor(restaurant.commissionType, restaurant.commissionValue, priced.subtotal),
    },
  })
  return { token: order.token }
}

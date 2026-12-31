import { randomInt, randomUUID } from 'node:crypto'
import type { Payload } from 'payload'
import type { Restaurant } from '@/payload-types'
import { commissionFor, type Customer, type OrderLine } from './order'

const code = () => Array.from({ length: 6 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[randomInt(31)]).join('')

/* The one place an order is written, for the website and for phone calls. */
export function saveOrder(
  payload: Payload,
  order: {
    restaurant: Restaurant
    customer: Customer
    priced: { lines: OrderLine[]; subtotal: number; deliveryFee: number; total: number }
    source: 'web' | 'call'
    requestId: string
  },
) {
  const { restaurant, customer, priced } = order
  return payload.create({
    collection: 'orders',
    data: {
      // A phone order is confirmed while the customer is on the line.
      status: order.source === 'call' ? 'confirmed' : 'new',
      source: order.source,
      code: code(),
      token: randomUUID(),
      requestId: order.requestId,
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
}

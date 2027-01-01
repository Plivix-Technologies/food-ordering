import { randomInt, randomUUID } from 'node:crypto'
import { db, orders, type restaurants } from '../db'
import { commissionFor, type Customer, type Fulfilment, type OrderLine } from './order'

const code = () => Array.from({ length: 6 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[randomInt(31)]).join('')

/* The one place an order is written, for the website and for phone calls. */
export async function saveOrder(order: {
  restaurant: typeof restaurants.$inferSelect
  customer: Customer
  priced: { lines: OrderLine[]; subtotal: number; discount: number; deliveryFee: number; total: number }
  wantedAt?: string
  source: 'web' | 'call'
  fulfilment: Fulfilment
  requestId: string
}) {
  const { restaurant, customer, priced, source } = order
  const [row] = await db
    .insert(orders)
    .values({
      // A phone order is confirmed while the customer is on the line.
      status: source === 'call' ? 'confirmed' : 'new',
      confirmedAt: source === 'call' ? new Date() : null,
      source,
      fulfilment: order.fulfilment,
      code: code(),
      token: randomUUID(),
      requestId: order.requestId,
      restaurantId: restaurant.id,
      customerName: customer.name,
      phone: customer.phone,
      address: customer.address,
      postcode: customer.postcode,
      note: customer.note,
      items: priced.lines,
      subtotal: priced.subtotal,
      discount: priced.discount,
      wantedAt: order.wantedAt || '',
      deliveryFee: priced.deliveryFee,
      total: priced.total,
      commission: commissionFor(restaurant.commissionType, restaurant.commissionValue, priced.subtotal - priced.discount),
    })
    .returning()
  return row
}

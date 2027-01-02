import { randomInt, randomUUID } from 'node:crypto'
import { db, orders, type restaurants } from '../db'
import { commissionFor, type Customer, type Fulfilment, type OrderLine } from './order'

const code = () => Array.from({ length: 6 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[randomInt(31)]).join('')

/* The one place an order is written. */
export async function saveOrder(order: {
  restaurant: typeof restaurants.$inferSelect
  customer: Customer
  priced: { lines: OrderLine[]; subtotal: number; deliveryFee: number; total: number }
  wantedAt?: string
  fulfilment: Fulfilment
  requestId: string
  // With card payment on, the order waits until it is paid.
  card?: boolean
}) {
  const { restaurant, customer, priced } = order
  const [row] = await db
    .insert(orders)
    .values({
      source: 'web',
      email: customer.email,
      ...(order.card ? { status: 'unpaid' as const, payment: 'card' as const } : {}),
      fulfilment: order.fulfilment,
      code: code(),
      deliveryCode: String(randomInt(10_000)).padStart(4, '0'),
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
      wantedAt: order.wantedAt || '',
      deliveryFee: priced.deliveryFee,
      total: priced.total,
      commission: commissionFor(restaurant.commissionType, restaurant.commissionValue, priced.subtotal),
    })
    .returning()
  return row
}

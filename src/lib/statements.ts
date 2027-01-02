import { and, asc, eq, sql } from 'drizzle-orm'
import { db, orders, refunds, restaurants } from '../db'
import { TIME_ZONE } from './hours'
import { mondayOf, statement } from './pay'

const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE }).format(new Date())

// The Monday asked for, or this week's.
export const readWeek = (value: unknown) => mondayOf(typeof value === 'string' && /^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(value) ? value : today())

const inWeek = (column: typeof orders.deliveredAt | typeof refunds.createdAt, monday: string) =>
  sql`(${column} at time zone 'Europe/London')::date >= ${monday}::date and (${column} at time zone 'Europe/London')::date < ${monday}::date + 7`

/* One Monday-to-Sunday week: delivered orders, and refunds made in it. A restaurant passes its own id. */
export async function weekStatements(monday: string, restaurantId?: number) {
  const mine = restaurantId ? eq(orders.restaurantId, restaurantId) : undefined
  const [sold, back, shops] = await Promise.all([
    db
      .select({ id: orders.id, restaurantId: orders.restaurantId, code: orders.code, deliveredAt: orders.deliveredAt, payment: orders.payment, total: orders.total, commission: orders.commission, restaurantFee: orders.restaurantFee, transferred: orders.transferred })
      .from(orders)
      .where(and(eq(orders.status, 'delivered'), inWeek(orders.deliveredAt, monday), mine))
      .orderBy(asc(orders.deliveredAt)),
    db
      .select({ restaurantId: orders.restaurantId, code: orders.code, amount: refunds.amount, reverse: refunds.reverse, total: orders.total, commission: orders.commission, restaurantFee: orders.restaurantFee, transferred: orders.transferred, status: orders.status })
      .from(refunds)
      .innerJoin(orders, eq(orders.id, refunds.orderId))
      .where(and(inWeek(refunds.createdAt, monday), mine)),
    db.select({ id: restaurants.id, name: restaurants.name }).from(restaurants).orderBy(asc(restaurants.name)),
  ])
  const returned = back.map((r) => ({ ...r, delivered: r.status === 'delivered' }))
  return {
    orders: sold,
    refunds: returned,
    restaurants: shops
      .map((r) => ({ ...r, ...statement(sold.filter((o) => o.restaurantId === r.id), returned.filter((o) => o.restaurantId === r.id)) }))
      .filter((r) => r.orders || r.refunded || r.id === restaurantId),
  }
}

import { and, count, desc, eq, ilike, isNotNull, isNull, lt, ne, or } from 'drizzle-orm'
import { db, orders, restaurants } from '../db'

export const PAYMENT_TABS = [
  { key: 'due', label: 'Refund due' },
  { key: 'problems', label: 'Complaints' },
  { key: 'all', label: 'All card payments' },
] as const
export type PaymentTab = (typeof PAYMENT_TABS)[number]['key']

const paid = isNotNull(orders.paidAt)
const filters = {
  due: and(paid, eq(orders.status, 'cancelled'), lt(orders.refunded, orders.total)),
  problems: and(paid, ne(orders.problem, ''), isNull(orders.problemSolvedAt)),
  all: paid,
}

export async function paymentList(tab: PaymentTab, q: string, page: number) {
  const like = `%${q.replace(/[\\%_]/g, '\\$&')}%`
  const search = q ? or(ilike(orders.code, like), ilike(orders.customerName, like), ilike(orders.email, like), ilike(restaurants.name, like)) : undefined
  const base = () => db.select({ n: count() }).from(orders).innerJoin(restaurants, eq(restaurants.id, orders.restaurantId))
  const totals = await Promise.all(PAYMENT_TABS.map(async (t) => [t.key, (await base().where(and(filters[t.key], search)))[0].n] as const))
  const total = new Map(totals).get(tab) ?? 0
  const pages = Math.max(1, Math.ceil(total / 15))
  const current = Math.min(Math.max(page || 1, 1), pages)
  const rows = await db
    .select({ id: orders.id, code: orders.code, status: orders.status, total: orders.total, refunded: orders.refunded, transferred: orders.transferred, paidAt: orders.paidAt, customerName: orders.customerName, email: orders.email, problem: orders.problem, cancelReason: orders.cancelReason, cancelledBy: orders.cancelledBy, restaurant: restaurants.name })
    .from(orders)
    .innerJoin(restaurants, eq(restaurants.id, orders.restaurantId))
    .where(and(filters[tab], search))
    .orderBy(desc(orders.paidAt))
    .limit(15)
    .offset((current - 1) * 15)
  return { rows, total, pages, page: current, counts: new Map(totals) }
}

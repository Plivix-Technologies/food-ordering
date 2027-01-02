import { and, count, desc, eq, gt, ilike, inArray, isNotNull, isNull, lt, ne, or, sql } from 'drizzle-orm'
import { db, orders, restaurants } from '../db'
import { isFinished, type Status, STUCK_AFTER } from './flow'

export const PAGE_SIZE = 15

/*
 * One page of orders in one status, for the agency desk and for a restaurant.
 * A restaurant passes its own id and `kitchen`: it then never sees an order the agency has not confirmed.
 * Commission and the delivery code itself are never selected.
 */
export async function orderList({ status, restaurantId, q, page, kitchen }: { status: Status; restaurantId?: number; q: string; page: number; kitchen?: boolean }) {
  const like = `%${q.replace(/[\\%_]/g, '\\$&')}%`
  const scope = and(
    restaurantId ? eq(orders.restaurantId, restaurantId) : undefined,
    kitchen ? isNotNull(orders.confirmedAt) : undefined,
    q ? or(ilike(orders.code, like), ilike(orders.customerName, like), ilike(orders.phone, like), ilike(orders.postcode, like)) : undefined,
  )
  const totals = await db.select({ status: orders.status, n: count() }).from(orders).where(scope).groupBy(orders.status)
  const total = (s: Status) => totals.find((t) => t.status === s)?.n ?? 0
  const pages = Math.max(1, Math.ceil(total(status) / PAGE_SIZE))
  const current = Math.min(Math.max(page, 1), pages)

  const rows = await db
    .select({
      id: orders.id, code: orders.code, status: orders.status, source: orders.source, fulfilment: orders.fulfilment, items: orders.items, note: orders.note, wantedAt: orders.wantedAt,
      customerName: orders.customerName, phone: orders.phone, address: orders.address, postcode: orders.postcode, total: orders.total, payment: orders.payment, refunded: orders.refunded,
      createdAt: orders.createdAt, confirmedBy: orders.confirmedBy, acceptedAt: orders.acceptedAt, prepMinutes: orders.prepMinutes,
      cancelledBy: orders.cancelledBy, cancelReason: orders.cancelReason, problem: orders.problem, problemSolvedAt: orders.problemSolvedAt,
      hasCode: sql<boolean>`${orders.deliveryCode} <> ''`,
      restaurant: restaurants.name, restaurantPhone: restaurants.phone,
    })
    .from(orders)
    .innerJoin(restaurants, eq(orders.restaurantId, restaurants.id))
    .where(and(eq(orders.status, status), scope))
    // Oldest first while an order still needs work, newest first once it is finished.
    .orderBy(...(isFinished(status) ? [desc(orders.createdAt), desc(orders.id)] : [orders.createdAt, orders.id]))
    .limit(PAGE_SIZE)
    .offset((current - 1) * PAGE_SIZE)

  return { rows, total, page: current, pages }
}

export type OrderRowData = Awaited<ReturnType<typeof orderList>>['rows'][number]

const millis = (column: typeof orders.createdAt | typeof orders.confirmedAt) => sql<string | null>`max(extract(epoch from ${column}) * 1000)`
const recently = () => new Date(Date.now() - 12 * 3_600_000)
const openProblem = and(ne(orders.problem, ''), isNull(orders.problemSolvedAt))

// What the restaurant's screen rings for, whatever page or filter is open.
export async function kitchenAlert(restaurantId: number) {
  const mine = eq(orders.restaurantId, restaurantId)
  const [[active], stopped, problems] = await Promise.all([
    db.select({ waiting: count(), newest: millis(orders.confirmedAt) }).from(orders).where(and(mine, eq(orders.status, 'confirmed'))),
    // Cancelled by someone else: the kitchen must hear about it.
    db
      .select({ code: orders.code, updatedAt: orders.updatedAt })
      .from(orders)
      .where(and(mine, eq(orders.status, 'cancelled'), ne(orders.cancelledBy, 'restaurant'), isNotNull(orders.confirmedAt), gt(orders.updatedAt, recently()))),
    db.select({ code: orders.code }).from(orders).where(and(mine, openProblem)),
  ])
  const newest = Math.max(0, Math.round(Number(active.newest ?? 0)), ...stopped.map((o) => +o.updatedAt))
  return { waiting: active.waiting, newest, stopped: stopped.map((o) => o.code), problems: problems.map((o) => o.code) }
}

export async function deskAlert() {
  const late = new Date(Date.now() - STUCK_AFTER * 60_000)
  const [[row], stuck, rejected, problems] = await Promise.all([
    db.select({ waiting: count(), newest: millis(orders.createdAt) }).from(orders).where(eq(orders.status, 'new')),
    db.select({ code: orders.code }).from(orders).where(and(inArray(orders.status, ['new', 'confirmed']), lt(orders.createdAt, late), gt(orders.createdAt, recently()))),
    db.select({ code: orders.code, updatedAt: orders.updatedAt }).from(orders).where(and(eq(orders.status, 'cancelled'), eq(orders.cancelledBy, 'restaurant'), gt(orders.updatedAt, recently()))),
    db.select({ code: orders.code }).from(orders).where(openProblem),
  ])
  const newest = Math.max(0, Math.round(Number(row.newest ?? 0)), ...rejected.map((o) => +o.updatedAt))
  return { waiting: row.waiting, newest, stuck: stuck.map((o) => o.code), rejected: rejected.map((o) => o.code), problems: problems.map((o) => o.code) }
}

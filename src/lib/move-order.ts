import { and, eq, lt, sql } from 'drizzle-orm'
import { db, orders } from '../db'
import { tellCustomer } from './mail'
import { AUTO_FORWARD_AFTER, canMove, type Status } from './flow'

type Extra = Partial<Pick<typeof orders.$inferInsert, 'confirmedBy' | 'prepMinutes' | 'cancelledBy' | 'cancelReason'>>

/*
 * The one way an order changes step. It moves only if the order is still where the screen showed it,
 * and, for a restaurant, only if it is that restaurant's order.
 */
export async function move(id: number, from: string, to: Status, extra: Extra = {}, restaurantId?: number) {
  if (!canMove(from, to)) return false
  const now = new Date()
  const stamp =
    to === 'confirmed' ? { confirmedAt: now } : to === 'preparing' ? { acceptedAt: now } : to === 'ready' ? { readyAt: now } : to === 'delivered' ? { deliveredAt: now } : {}
  const moved = await db
    .update(orders)
    .set({ status: to, ...stamp, ...extra })
    .where(and(eq(orders.id, id), eq(orders.status, from as Status), restaurantId ? eq(orders.restaurantId, restaurantId) : undefined))
    .returning({ id: orders.id })
  if (moved.length && (to === 'preparing' || to === 'ready' || to === 'delivered' || to === 'cancelled')) tellCustomer(id, to)
  return moved.length > 0
}

// Orders the agency has not confirmed in time go to the restaurant.
export async function forwardWaiting() {
  await db
    .update(orders)
    .set({ status: 'confirmed', confirmedAt: new Date(), confirmedBy: 'auto' })
    .where(and(eq(orders.status, 'new'), lt(orders.createdAt, sql`now() - make_interval(mins => ${AUTO_FORWARD_AFTER})`)))
}

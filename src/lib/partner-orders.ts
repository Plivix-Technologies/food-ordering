import { and, desc, eq, gt, isNotNull } from 'drizzle-orm'
import { db, orders } from '../db'

const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000)

// What the kitchen needs to know. Commission is not selected here.
export async function kitchenOrders(restaurantId: number) {
  const columns = {
    id: orders.id, code: orders.code, items: orders.items, note: orders.note, customerName: orders.customerName, phone: orders.phone,
    address: orders.address, postcode: orders.postcode, total: orders.total, confirmedAt: orders.confirmedAt, createdAt: orders.createdAt, updatedAt: orders.updatedAt,
  }
  const mine = eq(orders.restaurantId, restaurantId)
  const [active, delivered, stopped] = await Promise.all([
    db.select(columns).from(orders).where(and(mine, eq(orders.status, 'confirmed'))).orderBy(desc(orders.confirmedAt)),
    db.select(columns).from(orders).where(and(mine, eq(orders.status, 'delivered'), gt(orders.deliveredAt, hoursAgo(24)))).orderBy(desc(orders.deliveredAt)),
    db.select(columns).from(orders).where(and(mine, eq(orders.status, 'cancelled'), isNotNull(orders.confirmedAt), gt(orders.updatedAt, hoursAgo(12)))).orderBy(desc(orders.updatedAt)),
  ])
  return { active, delivered, stopped }
}

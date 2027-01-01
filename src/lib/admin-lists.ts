import { asc, count, desc, eq, inArray } from 'drizzle-orm'
import { cuisines, db, dishes, orders, restaurants, reviews, user } from '../db'
import { gbp } from './money'
import { matches } from './table'

/* Each admin list, searched the same way on screen and in its export. */

export const commissionText = (r: { commissionType: string; commissionValue: number }) => (r.commissionType === 'fixed' ? `${gbp(r.commissionValue)} per order` : `${r.commissionValue / 100}%`)

export async function restaurantList(q: string) {
  const [rows, counts] = await Promise.all([
    db.select().from(restaurants).orderBy(asc(restaurants.name)),
    db.select({ id: restaurants.id, n: count(dishes.id) }).from(restaurants).leftJoin(dishes, eq(dishes.restaurantId, restaurants.id)).groupBy(restaurants.id),
  ])
  const dishCount = new Map(counts.map((c) => [c.id, c.n]))
  return rows.filter((r) => matches(q, r.name, r.address, r.phone, r.postcodes)).map((r) => ({ ...r, dishes: dishCount.get(r.id) ?? 0 }))
}

export async function reviewList(q: string) {
  const rows = await db
    .select({ id: reviews.id, rating: reviews.rating, comment: reviews.comment, hidden: reviews.hidden, createdAt: reviews.createdAt, restaurant: restaurants.name, code: orders.code, customer: orders.customerName })
    .from(reviews)
    .innerJoin(orders, eq(orders.id, reviews.orderId))
    .innerJoin(restaurants, eq(restaurants.id, reviews.restaurantId))
    .orderBy(desc(reviews.createdAt))
  return rows.filter((r) => matches(q, r.customer, r.restaurant, r.code, r.comment))
}

export const roleName = (role: string) => (role === 'admin' ? 'Administrator' : 'Order staff')

export async function staffList(q: string) {
  const rows = await db.select({ id: user.id, name: user.name, email: user.email, role: user.role }).from(user).where(inArray(user.role, ['admin', 'agent'])).orderBy(asc(user.name))
  return rows.filter((u) => matches(q, u.name, u.email, roleName(u.role)))
}

export async function cuisineList(q: string) {
  const rows = await db.select().from(cuisines).orderBy(asc(cuisines.sort), asc(cuisines.name))
  return rows.filter((c) => matches(q, c.name))
}

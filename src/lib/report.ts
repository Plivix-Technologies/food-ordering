import { and, count, desc, eq, sql, sum } from 'drizzle-orm'
import { db, orders, restaurants } from '../db'

export const PERIODS = [
  { key: 'today', label: 'Today', days: 1 },
  { key: '7', label: 'Last 7 days', days: 7 },
  { key: '30', label: 'Last 30 days', days: 30 },
  { key: 'all', label: 'All time', days: 0 },
] as const

export const readPeriod = (value: unknown) => PERIODS.find((p) => p.key === value) ?? PERIODS[2]

// Whole London days, counting today. Orders are counted on the day they were delivered or collected.
const within = (days: number) => (days ? sql`(${orders.deliveredAt} at time zone 'Europe/London')::date > (now() at time zone 'Europe/London')::date - ${days}::int` : undefined)

/* Delivered orders only. A restaurant passes its own id; commission is then not returned. */
export async function salesReport(days: number, restaurantId?: number, allDishes = false) {
  const scope = and(eq(orders.status, 'delivered'), within(days), restaurantId ? eq(orders.restaurantId, restaurantId) : undefined)
  const [[totals], byRestaurant, dishes] = await Promise.all([
    db.select({ n: count(), food: sum(orders.subtotal), discount: sum(orders.discount), delivery: sum(orders.deliveryFee), total: sum(orders.total) }).from(orders).where(scope),
    restaurantId
      ? Promise.resolve([])
      : db.select({ id: restaurants.id, name: restaurants.name, n: count(), total: sum(orders.total), commission: sum(orders.commission) })
          .from(orders).innerJoin(restaurants, eq(restaurants.id, orders.restaurantId)).where(scope).groupBy(restaurants.id, restaurants.name).orderBy(desc(sum(orders.total))),
    db.execute<{ name: string; quantity: string; sales: string }>(sql`
      select item->>'name' as name, sum((item->>'quantity')::int) as quantity, sum((item->>'quantity')::int * (item->>'price')::int) as sales
      from ${orders}, jsonb_array_elements(${orders.items}) as item
      where ${scope}
      group by 1 order by 2 desc, 3 desc ${allDishes ? sql`` : sql`limit 10`}`),
  ])
  return {
    orders: totals.n,
    food: Number(totals.food ?? 0),
    discount: Number(totals.discount ?? 0),
    delivery: Number(totals.delivery ?? 0),
    total: Number(totals.total ?? 0),
    restaurants: byRestaurant.map((r) => ({ id: r.id, name: r.name, orders: r.n, total: Number(r.total ?? 0), commission: Number(r.commission ?? 0) })),
    dishes: dishes.rows.map((d) => ({ name: d.name, quantity: Number(d.quantity), sales: Number(d.sales) })),
  }
}

/* Every delivered order of the period, for the agency's export. */
export const deliveredOrders = (days: number) =>
  db
    .select({ code: orders.code, deliveredAt: orders.deliveredAt, restaurant: restaurants.name, source: orders.source, fulfilment: orders.fulfilment, subtotal: orders.subtotal, discount: orders.discount, deliveryFee: orders.deliveryFee, total: orders.total, commission: orders.commission })
    .from(orders)
    .innerJoin(restaurants, eq(restaurants.id, orders.restaurantId))
    .where(and(eq(orders.status, 'delivered'), within(days)))
    .orderBy(desc(orders.deliveredAt))

import { commissionText, cuisineList, restaurantList, reviewList, roleName, staffList } from '@/lib/admin-lists'
import { TIME_ZONE } from '@/lib/hours'
import { deliveredOrders, readPeriod, salesReport } from '@/lib/report'
import { requireAdmin } from '@/lib/staff'
import { readWeek, weekStatements } from '@/lib/statements'
import { matches, readQuery, toCsv } from '@/lib/table'

type Table = [string[], (string | number)[][]]

const pounds = (pence: number) => (pence / 100).toFixed(2)
const date = (d: Date | null) => (d ? new Intl.DateTimeFormat('en-GB', { timeZone: TIME_ZONE, dateStyle: 'short', timeStyle: 'short' }).format(d) : '')

const tables: Record<string, (q: string, days: number, week: string) => Promise<Table>> = {
  statements: async (_, __, week) => [
    ['Week from', 'Restaurant', 'Orders', 'Order value (GBP)', 'Commission (GBP)', 'Restaurant card fees (GBP)', 'Refunds (GBP)', 'Sent by Stripe (GBP)', 'To settle (GBP, minus means they owe)'],
    (await weekStatements(week)).restaurants.map((r) => [week, r.name, r.orders, pounds(r.sales), pounds(r.commission), pounds(r.cardFees), pounds(r.refunded), pounds(r.sentByStripe), r.net / 100]),
  ],
  restaurants: async (q) => [
    ['Name', 'On website', 'Dishes', 'Commission', 'Phone', 'Address', 'Delivery postcodes'],
    (await restaurantList(q)).map((r) => [r.name, r.published ? 'Yes' : 'No', r.dishes, commissionText(r), r.phone, r.address, r.postcodes]),
  ],
  reviews: async (q) => [
    ['Date', 'Restaurant', 'Order', 'Customer', 'Rating', 'Comment', 'Hidden'],
    (await reviewList(q)).map((r) => [date(r.createdAt), r.restaurant, r.code, r.customer, r.rating, r.comment ?? '', r.hidden ? 'Yes' : 'No']),
  ],
  staff: async (q) => [['Name', 'Email', 'Role'], (await staffList(q)).map((u) => [u.name, u.email, roleName(u.role)])],
  cuisines: async (q) => [['Name'], (await cuisineList(q)).map((c) => [c.name])],
  orders: async (_, days) => [
    ['Order', 'Delivered', 'Restaurant', 'Source', 'Type', 'Food (GBP)', 'Discount (GBP)', 'Delivery fee (GBP)', 'Total (GBP)', 'Commission (GBP)'],
    (await deliveredOrders(days)).map((o) => [o.code, date(o.deliveredAt), o.restaurant, o.source === 'call' ? 'Phone' : 'Website', o.fulfilment === 'collection' ? 'Collection' : 'Delivery', pounds(o.subtotal), pounds(o.discount), pounds(o.deliveryFee), pounds(o.total), pounds(o.commission)]),
  ],
  sales: async (q, days) => [
    ['Restaurant', 'Orders', 'Order value (GBP)', 'Commission (GBP)'],
    (await salesReport(days, undefined, true)).restaurants.filter((r) => matches(q, r.name)).map((r) => [r.name, r.orders, pounds(r.total), pounds(r.commission)]),
  ],
  dishes: async (q, days) => [
    ['Dish', 'Sold', 'Sales (GBP)'],
    (await salesReport(days, undefined, true)).dishes.filter((d) => matches(q, d.name)).map((d) => [d.name, d.quantity, pounds(d.sales)]),
  ],
}

export async function GET(request: Request, { params }: { params: Promise<{ list: string }> }) {
  await requireAdmin()
  const { list } = await params
  if (!Object.hasOwn(tables, list)) return new Response('Not found', { status: 404 })
  const query = new URL(request.url).searchParams
  const [headers, rows] = await tables[list](readQuery(query.get('q')), readPeriod(query.get('period')).days, readWeek(query.get('week')))
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE }).format(new Date())
  return new Response(toCsv(headers, rows), {
    headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="${list}-${day}.csv"`, 'Cache-Control': 'no-store' },
  })
}

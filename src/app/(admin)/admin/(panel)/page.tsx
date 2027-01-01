import { and, count, eq, gt, sum } from 'drizzle-orm'
import Link from 'next/link'
import { PageHead } from '@/components/panel/Shell'
import { db, dishes, orders, restaurants } from '@/db'
import { gbp } from '@/lib/money'
import { requireAdmin } from '@/lib/staff'

export default async function AdminHome() {
  await requireAdmin()
  const month = new Date(Date.now() - 30 * 24 * 3_600_000)
  const [[sales], [all], [shown], [menu], [waiting]] = await Promise.all([
    db.select({ n: count(), total: sum(orders.total), commission: sum(orders.commission) }).from(orders).where(and(eq(orders.status, 'delivered'), gt(orders.deliveredAt, month))),
    db.select({ n: count() }).from(restaurants),
    db.select({ n: count() }).from(restaurants).where(eq(restaurants.published, true)),
    db.select({ n: count() }).from(dishes),
    db.select({ n: count() }).from(orders).where(eq(orders.status, 'new')),
  ])
  const stat = (label: string, value: string | number, note: string) => (
    <div className="card">
      <span className="block text-sm text-muted">{label}</span>
      <span className="block text-xl font-semibold">{value}</span>
      <span className="block text-xs text-muted">{note}</span>
    </div>
  )
  return (
    <>
      <PageHead title="Home" note="Delivered orders of the last 30 days.">
        <Link href="/admin/restaurants" className="btn btn-brand">Restaurants</Link>
      </PageHead>
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-[2fr_1fr_1fr]">
        <div className="col-span-2 rounded-xl bg-side p-4 text-white lg:col-span-1 lg:row-span-2">
          <p className="text-sm text-white/70">Agency commission</p>
          <p className="mt-1 text-2xl font-semibold">{gbp(Number(sales.commission ?? 0))}</p>
          <p className="text-xs text-white/70">from {gbp(Number(sales.total ?? 0))} of sales</p>
        </div>
        {stat('Delivered orders', sales.n, 'Last 30 days')}
        {stat('Waiting to be confirmed', waiting.n, 'New orders')}
        {stat('Restaurants', all.n, `${shown.n} on the website`)}
        {stat('Dishes', menu.n, 'All menus')}
      </div>
    </>
  )
}

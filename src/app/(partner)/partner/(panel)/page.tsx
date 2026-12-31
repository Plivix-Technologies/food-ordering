import Link from 'next/link'
import { PageHead } from '@/components/panel/Shell'
import { gbp } from '@/lib/money'
import { isOpen } from '@/lib/hours'
import { requirePartner } from '@/lib/partner'
import { kitchenOrders } from '@/lib/partner-orders'
import { count, and, eq } from 'drizzle-orm'
import { db, dishes } from '@/db'

export default async function Home() {
  const { restaurant } = await requirePartner()
  const [{ active, delivered }, [soldOut], [total]] = await Promise.all([
    kitchenOrders(restaurant.id),
    db.select({ n: count() }).from(dishes).where(and(eq(dishes.restaurantId, restaurant.id), eq(dishes.available, false))),
    db.select({ n: count() }).from(dishes).where(eq(dishes.restaurantId, restaurant.id)),
  ])
  const open = isOpen(restaurant)
  const stat = (label: string, value: string | number, note: string, href: string) => (
    <Link href={href} className="card hover:border-brand">
      <span className="block text-sm text-muted">{label}</span>
      <span className="mt-3 block text-2xl font-semibold">{value}</span>
      <span className="mt-1 block text-xs text-muted">{note}</span>
    </Link>
  )

  return (
    <>
      <PageHead title="Home" note={restaurant.published ? 'Your restaurant is on the website.' : 'Your restaurant is hidden from the website. Ask the agency to show it.'}>
        <Link href="/partner/menu/dish/new" className="btn btn-brand">New dish</Link>
      </PageHead>
      <div className="grid gap-4 lg:grid-cols-[2fr_1fr_1fr_1fr]">
        <div className="rounded-2xl bg-side p-6 text-white">
          <p className="text-sm text-white/70">Delivered in the last 24 hours</p>
          <p className="mt-3 text-4xl font-semibold">{gbp(delivered.reduce((sum, o) => sum + o.total, 0))}</p>
          <p className="mt-2 text-sm text-white/70">{delivered.length} {delivered.length === 1 ? 'order' : 'orders'}</p>
        </div>
        {stat('To prepare', active.length, 'Confirmed orders', '/partner/orders')}
        {stat('Dishes', total.n, `${soldOut.n} sold out`, '/partner/menu')}
        {stat('Right now', open ? 'Open' : 'Closed', `${restaurant.opensAt} to ${restaurant.closesAt}`, '/partner/settings')}
      </div>
    </>
  )
}

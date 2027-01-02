import Link from 'next/link'
import { PageHead } from '@/components/panel/Shell'
import { agreementFor } from '@/lib/agreement-data'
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
  const { state } = await agreementFor(restaurant)
  const stat = (label: string, value: string | number, note: string, href: string) => (
    <Link href={href} className="card hover:border-brand">
      <span className="block text-sm text-muted">{label}</span>
      <span className="block text-xl font-semibold">{value}</span>
      <span className="block text-xs text-muted">{note}</span>
    </Link>
  )

  return (
    <>
      <PageHead title="Home" note={restaurant.published ? 'Your restaurant is on the website.' : 'Your restaurant is hidden from the website. Ask the agency to show it.'}>
        <Link href="/partner/menu/dish/new" className="btn btn-brand">New dish</Link>
      </PageHead>
      {state !== 'signed' ? (
        <Link href="/partner/agreement" className="card mb-2 block border-brand text-sm font-medium text-brand">{state === 'changed' ? 'Your agreement terms changed. Read and sign again.' : 'Your agreement is not signed yet. Read and sign it.'}</Link>
      ) : null}
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-[2fr_1fr_1fr_1fr]">
        <div className="col-span-2 rounded-xl bg-side p-4 text-white lg:col-span-1">
          <p className="text-sm text-white/70">Delivered in the last 24 hours</p>
          <p className="mt-1 text-2xl font-semibold">{gbp(delivered.reduce((sum, o) => sum + o.total, 0))}</p>
          <p className="text-xs text-white/70">{delivered.length} {delivered.length === 1 ? 'order' : 'orders'}</p>
        </div>
        {stat('To prepare', active.length, 'Confirmed orders', '/partner/orders')}
        {stat('Dishes', total.n, `${soldOut.n} sold out`, '/partner/menu')}
        {stat('Right now', open ? 'Open' : 'Closed', `${restaurant.opensAt} to ${restaurant.closesAt}`, '/partner/settings')}
      </div>
    </>
  )
}

import { Printer, SignOut } from '@phosphor-icons/react/dist/ssr'
import type { Where } from 'payload'
import { OrderAlert } from '@/components/agency/OrderAlert'
import { LoginForm } from '@/components/partner/LoginForm'
import { LogoutButton } from '@/components/partner/LogoutButton'
import { rs } from '@/lib/data'
import { TIME_ZONE } from '@/lib/hours'
import { getPartner } from '@/lib/partner'
import { keepSignedIn } from './actions'
import type { Order } from '@/payload-types'

const time = new Intl.DateTimeFormat('en-GB', { timeZone: TIME_ZONE, hour: 'numeric', minute: '2-digit', hour12: true })
const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString()

function Card({ order, printable }: { order: Order; printable: boolean }) {
  return (
    <li className="flex flex-col rounded-3xl bg-white p-5 shadow-soft">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-2xl">{order.code}</h3>
        <span className="text-sm text-muted">{time.format(new Date(order.confirmedAt || order.createdAt))}</span>
      </div>
      <ul className="mt-3 text-lg">
        {order.items.map((i) => (
          <li key={i.id} className="flex gap-2"><strong>{i.quantity} ×</strong>{i.name}</li>
        ))}
      </ul>
      {order.note ? <p className="mt-2 rounded-2xl bg-cream p-3 font-bold">Note: {order.note}</p> : null}
      <p className="mt-3 text-sm">{order.customerName}, {order.phone}<br />{order.address}{order.area ? `, ${order.area}` : ''}</p>
      <p className="mt-2 flex justify-between text-lg font-extrabold"><span>Collect in cash</span><span>{rs(order.total)}</span></p>
      {printable && (
        <a href={`/partner/receipt/${order.id}`} target="_blank" rel="noopener" className="mt-4 flex items-center justify-center gap-2 rounded-full bg-amber py-3 font-extrabold hover:bg-amber-deep">
          <Printer size={20} weight="bold" aria-hidden />Print receipt
        </a>
      )}
    </li>
  )
}

export default async function PartnerScreen() {
  const { payload, user, restaurantId } = await getPartner()

  if (!user) return <LoginForm />
  if (!restaurantId) {
    return (
      <main className="mx-auto max-w-md px-4 py-16 text-center">
        <p className="mb-4">This account is not linked to a restaurant.</p>
        <LogoutButton />
      </main>
    )
  }

  const find = (where: Where, sort: string) =>
    payload.find({ collection: 'orders', where: { and: [{ restaurant: { equals: restaurantId } }, where] }, sort, limit: 50, depth: 0 })
  const [restaurant, active, delivered, stopped] = await Promise.all([
    payload.findByID({ collection: 'restaurants', id: restaurantId, depth: 0 }),
    find({ status: { equals: 'confirmed' } }, '-confirmedAt'),
    find({ and: [{ status: { equals: 'delivered' } }, { deliveredAt: { greater_than: hoursAgo(24) } }] }, '-deliveredAt'),
    // Cancelled after the restaurant had already seen it: the kitchen must be told to stop.
    find({ and: [{ status: { equals: 'cancelled' } }, { confirmedAt: { exists: true } }, { updatedAt: { greater_than: hoursAgo(12) } }] }, '-updatedAt'),
  ])
  // Ring for a newly confirmed order, and also for a cancellation the kitchen must hear about.
  const newest = Math.max(0, ...active.docs.map((o) => Date.parse(o.confirmedAt || o.createdAt)), ...stopped.docs.map((o) => Date.parse(o.updatedAt)))

  return (
    <>
      <header className="flex items-center gap-3 bg-ink px-4 py-3 text-white sm:px-6">
        <h1 className="mr-auto text-xl font-extrabold">{restaurant.name}</h1>
        <SignOut size={20} aria-hidden />
        <LogoutButton />
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <OrderAlert waiting={active.totalDocs} newest={newest} idleTitle="Restaurant orders" remind={false} keepAlive={keepSignedIn} />

        {stopped.docs.length > 0 && (
          <p role="alert" className="mb-5 rounded-2xl bg-rust p-4 text-lg font-extrabold text-white">
            Cancelled, do not prepare: {stopped.docs.map((o) => o.code).join(', ')}
          </p>
        )}

        <h2 className="text-3xl">To prepare and deliver ({active.totalDocs})</h2>
        {active.docs.length === 0 && <p className="mt-3 text-muted">No confirmed orders right now. This screen updates by itself.</p>}
        <ul className="mt-4 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {active.docs.map((o) => <Card key={o.id} order={o} printable />)}
        </ul>

        {delivered.docs.length > 0 && (
          <>
            <h2 className="mt-10 text-3xl">Delivered in the last 24 hours ({delivered.totalDocs})</h2>
            <ul className="mt-4 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {delivered.docs.map((o) => <Card key={o.id} order={o} printable />)}
            </ul>
          </>
        )}
      </main>
    </>
  )
}

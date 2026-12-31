import { Printer } from '@phosphor-icons/react/dist/ssr'
import { OrderAlert } from '@/components/orders/OrderAlert'
import { PageHead } from '@/components/panel/Shell'
import { TIME_ZONE } from '@/lib/hours'
import { gbp } from '@/lib/money'
import { requirePartner } from '@/lib/partner'
import { kitchenOrders } from '@/lib/partner-orders'
import { keepSignedIn } from '../../actions'

const time = new Intl.DateTimeFormat('en-GB', { timeZone: TIME_ZONE, hour: 'numeric', minute: '2-digit', hour12: true })
type Order = Awaited<ReturnType<typeof kitchenOrders>>['active'][number]

function Card({ order }: { order: Order }) {
  return (
    <li className="card flex flex-col">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-xl font-semibold">{order.code}</h3>
        <span className="text-sm text-muted">{time.format(order.confirmedAt || order.createdAt)}</span>
      </div>
      <ul className="mt-3 text-lg">
        {order.items.map((i) => (
          <li key={i.itemId} className="flex gap-2"><strong>{i.quantity} ×</strong>{i.name}</li>
        ))}
      </ul>
      {order.note ? <p className="mt-2 rounded-xl bg-tint p-3 font-semibold">Note: {order.note}</p> : null}
      <p className="mt-3 text-sm text-muted">{order.customerName}, {order.phone}<br />{order.address}, {order.postcode}</p>
      <p className="mt-2 flex justify-between text-lg font-semibold"><span>Collect in cash</span><span>{gbp(order.total)}</span></p>
      <a href={`/partner/receipt/${order.id}`} target="_blank" rel="noopener" className="btn btn-brand mt-4"><Printer size={18} aria-hidden />Print receipt</a>
    </li>
  )
}

export default async function Orders() {
  const { restaurant } = await requirePartner()
  const { active, delivered, stopped } = await kitchenOrders(restaurant.id)
  // Ring for a newly confirmed order, and also for a cancellation the kitchen must hear about.
  const newest = Math.max(0, ...active.map((o) => +(o.confirmedAt || o.createdAt)), ...stopped.map((o) => +o.updatedAt))

  return (
    <>
      <PageHead title="Orders" note="This screen updates by itself." />
      <OrderAlert waiting={active.length} newest={newest} idleTitle="Restaurant orders" remind={false} keepAlive={keepSignedIn} />

      {stopped.length > 0 && (
        <p role="alert" className="mb-5 rounded-2xl bg-brand p-4 text-lg font-semibold text-white">Cancelled, do not prepare: {stopped.map((o) => o.code).join(', ')}</p>
      )}

      <h2 className="text-lg font-semibold">To prepare and deliver ({active.length})</h2>
      {active.length === 0 && <p className="card mt-3 text-center text-muted">No confirmed orders right now.</p>}
      <ul className="mt-3 grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">{active.map((o) => <Card key={o.id} order={o} />)}</ul>

      {delivered.length > 0 && (
        <>
          <h2 className="mt-10 text-lg font-semibold">Delivered in the last 24 hours ({delivered.length})</h2>
          <ul className="mt-3 grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">{delivered.map((o) => <Card key={o.id} order={o} />)}</ul>
        </>
      )}
    </>
  )
}

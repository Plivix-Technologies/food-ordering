import { Printer } from '@phosphor-icons/react/dist/ssr'
import Link from 'next/link'
import { Alerts } from '@/components/orders/Alerts'
import { OrderAlert } from '@/components/orders/OrderAlert'
import { OrderRow } from '@/components/orders/OrderRow'
import { ActionForm } from '@/components/panel/ActionForm'
import { Pager, Tabs } from '@/components/panel/List'
import { PageHead } from '@/components/panel/Shell'
import { PAUSES, PREP_TIMES, REJECT_REASONS, type Status } from '@/lib/flow'
import { formId } from '@/lib/forms'
import { TIME_ZONE } from '@/lib/hours'
import { kitchenAlert, orderList, type OrderRowData } from '@/lib/order-list'
import { requirePartner } from '@/lib/partner'
import { keepSignedIn, moveKitchenOrder, pauseOrders, solveKitchenProblem } from '../../actions'

const tabs: { status: Status; label: string }[] = [
  { status: 'confirmed', label: 'New' },
  { status: 'preparing', label: 'Preparing' },
  { status: 'ready', label: 'On the way' },
  { status: 'delivered', label: 'Completed' },
  { status: 'cancelled', label: 'Cancelled' },
]

export default async function Orders({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; page?: string }> }) {
  const { restaurant } = await requirePartner()
  const params = await searchParams
  const status = tabs.find((t) => t.status === params.status)?.status ?? 'confirmed'
  const q = String(params.q ?? '').trim().slice(0, 60)
  const [{ rows, total, page, pages }, alert] = await Promise.all([
    orderList({ status, restaurantId: restaurant.id, q, page: formId(params.page ?? null) || 1, kitchen: true }),
    kitchenAlert(restaurant.id),
  ])
  const href = (s: Status, p = 1) => `/partner/orders?${new URLSearchParams({ status: s, ...(q ? { q } : {}), ...(p > 1 ? { page: String(p) } : {}) })}`

  return (
    <>
      <PageHead title="Orders" note="This screen updates by itself.">
        <OrderAlert waiting={alert.waiting} newest={alert.newest} idleTitle="Restaurant orders" every={20_000} keepAlive={keepSignedIn} />
        <Pause until={restaurant.pausedUntil} />
      </PageHead>

      {alert.stopped.length > 0 && (
        <p role="alert" className="mb-2 rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-white">Cancelled, do not prepare: {alert.stopped.join(', ')}</p>
      )}
      <Alerts label="Problem reported, please call the customer" orders={alert.problems} href={(code) => `/partner/orders?status=delivered&q=${code}`} />

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <Tabs label="Order status" items={tabs.map((t) => ({ label: t.label, href: href(t.status), count: total(t.status), on: t.status === status, alert: t.status === 'confirmed' }))} />
        <form className="flex gap-2">
          <input type="hidden" name="status" value={status} />
          <input key={q} name="q" defaultValue={q} placeholder="Code, name, phone or postcode" aria-label="Search orders" className="input !mt-0 !min-h-9 sm:!w-64" />
          <button className="btn h-9">Search</button>
        </form>
      </div>

      {rows.length === 0 ? (
        <p className="card text-center text-muted">
          {q ? <>No orders match “{q}”. <Link href={`/partner/orders?status=${status}`} className="font-semibold text-brand underline">Clear search</Link></> : 'No orders here.'}
        </p>
      ) : (
        <ul className="card !p-0">
          {rows.map((o) => (
            <OrderRow key={o.id} order={o}>
              <Steps order={o} />
              {o.status !== 'cancelled' && <a href={`/partner/receipt/${o.id}`} target="_blank" rel="noopener" className="btn h-9"><Printer size={16} aria-hidden />Print</a>}
            </OrderRow>
          ))}
        </ul>
      )}
      <Pager page={page} pages={pages} total={total(status)} href={(p) => href(status, p)} />
    </>
  )
}

function Hidden({ order, to }: { order: OrderRowData; to: Status }) {
  return (
    <>
      <input type="hidden" name="id" value={order.id} />
      <input type="hidden" name="from" value={order.status} />
      <input type="hidden" name="to" value={to} />
    </>
  )
}

// What this restaurant can do with the order now.
function Steps({ order }: { order: OrderRowData }) {
  const pickUp = order.fulfilment === 'collection'
  const row = 'flex flex-wrap items-center justify-end gap-2'
  return (
    <>
      {order.status === 'confirmed' && (
        <>
          <ActionForm action={moveKitchenOrder} className={row}>
            <Hidden order={order} to="preparing" />
            <select name="minutes" defaultValue={30} aria-label="Preparation time" className="input !mt-0 !min-h-9 !w-auto">
              {PREP_TIMES.map((m) => <option key={m} value={m}>{m} min</option>)}
            </select>
            <button className="btn btn-brand h-9">Accept</button>
          </ActionForm>
          <details>
            <summary className="btn h-9 cursor-pointer list-none">Reject</summary>
            <ActionForm action={moveKitchenOrder} confirm={`Reject order ${order.code}?`} className="mt-2 flex flex-wrap items-center justify-end gap-2">
              <Hidden order={order} to="cancelled" />
              <select name="reason" required defaultValue="" aria-label="Reason" className="input !mt-0 !min-h-9 !w-auto">
                <option value="" disabled>Reason</option>
                {REJECT_REASONS.map((r) => <option key={r}>{r}</option>)}
              </select>
              <button className="btn h-9">Confirm</button>
            </ActionForm>
          </details>
        </>
      )}
      {order.status === 'preparing' && (
        <ActionForm action={moveKitchenOrder}>
          <Hidden order={order} to="ready" />
          <button className="btn btn-brand h-9">{pickUp ? 'Ready to collect' : 'On the way'}</button>
        </ActionForm>
      )}
      {order.status === 'ready' && (
        <ActionForm action={moveKitchenOrder} className={row}>
          <Hidden order={order} to="delivered" />
          {order.hasCode && <input name="code" required inputMode="numeric" pattern="[0-9]{4}" maxLength={4} placeholder="Code" aria-label="Customer's 4 digit code" className="input !mt-0 !min-h-9 !w-20" />}
          <button className="btn btn-brand h-9">{pickUp ? 'Collected' : 'Delivered'}</button>
        </ActionForm>
      )}
      {order.problem && !order.problemSolvedAt && (
        <ActionForm action={solveKitchenProblem}><input type="hidden" name="id" value={order.id} /><button className="btn h-9">Resolved</button></ActionForm>
      )}
    </>
  )
}

const until = new Intl.DateTimeFormat('en-GB', { timeZone: TIME_ZONE, weekday: 'short', hour: 'numeric', minute: '2-digit', hour12: true })

function Pause({ until: end }: { until: Date | null }) {
  const paused = end && end > new Date()
  return (
    <ActionForm action={pauseOrders} className="flex items-center gap-2">
      {paused ? (
        <>
          <span className="chip bg-brand text-white">Paused until {until.format(end)}</span>
          <button className="btn h-9">Resume orders</button>
        </>
      ) : (
        <>
          <select name="pause" aria-label="Pause new orders for" className="input !mt-0 !min-h-9 !w-auto">
            {PAUSES.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
          </select>
          <button className="btn h-9">Pause orders</button>
        </>
      )}
    </ActionForm>
  )
}

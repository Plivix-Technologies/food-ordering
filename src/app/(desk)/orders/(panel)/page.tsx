import Link from 'next/link'
import { Alerts } from '@/components/orders/Alerts'
import { OrderAlert } from '@/components/orders/OrderAlert'
import { OrderRow } from '@/components/orders/OrderRow'
import { ActionForm } from '@/components/panel/ActionForm'
import { Pager, Tabs } from '@/components/panel/List'
import { PageHead } from '@/components/panel/Shell'
import { db, restaurants } from '@/db'
import { canMove, type Status } from '@/lib/flow'
import { formId } from '@/lib/forms'
import { deskAlert, orderList } from '@/lib/order-list'
import { requireStaff } from '@/lib/staff'
import { keepSignedIn, moveOrder, solveProblem } from '../actions'

const tabs: { status: Status; label: string }[] = [
  { status: 'new', label: 'New' },
  { status: 'confirmed', label: 'With restaurant' },
  { status: 'preparing', label: 'Preparing' },
  { status: 'ready', label: 'On the way' },
  { status: 'delivered', label: 'Completed' },
  { status: 'cancelled', label: 'Cancelled' },
]

export default async function Desk({ searchParams }: { searchParams: Promise<{ status?: string; restaurant?: string; q?: string; page?: string }> }) {
  await requireStaff()
  const params = await searchParams
  const status = tabs.find((t) => t.status === params.status)?.status ?? 'new'
  const restaurantId = formId(params.restaurant ?? null)
  const q = String(params.q ?? '').trim().slice(0, 60)
  const [{ rows, total, page, pages }, alert, list] = await Promise.all([
    orderList({ status, restaurantId, q, page: formId(params.page ?? null) || 1 }),
    // The alert ignores the filters: a new order must ring whatever is on screen.
    deskAlert(),
    db.select({ id: restaurants.id, name: restaurants.name }).from(restaurants).orderBy(restaurants.name),
  ])
  const href = (s: Status, p = 1) =>
    `/orders?${new URLSearchParams({ status: s, ...(restaurantId ? { restaurant: String(restaurantId) } : {}), ...(q ? { q } : {}), ...(p > 1 ? { page: String(p) } : {}) })}`

  // A stuck order is in one of the first two tabs.
  const find = (code: string) => `/orders?status=${rows.some((o) => o.code === code) ? status : 'confirmed'}&q=${code}`

  return (
    <>
      <PageHead title="Orders" note="This screen updates by itself.">
        <OrderAlert waiting={alert.waiting} newest={alert.newest} idleTitle="Order desk" keepAlive={keepSignedIn} />
      </PageHead>

      <Alerts label="Not accepted after 10 minutes" orders={alert.stuck} href={find} strong />
      <Alerts label="Rejected by the restaurant" orders={alert.rejected} href={(code) => `/orders?status=cancelled&q=${code}`} strong />
      <Alerts label="Problem reported" orders={alert.problems} href={(code) => `/orders?status=delivered&q=${code}`} />

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <Tabs label="Order status" items={tabs.map((t) => ({ label: t.label, href: href(t.status), count: total(t.status), on: t.status === status, alert: t.status === 'new' }))} />
        <form className="flex flex-wrap gap-2">
          <input type="hidden" name="status" value={status} />
          <select key={restaurantId} name="restaurant" defaultValue={restaurantId || ''} aria-label="Restaurant" className="input !mt-0 !min-h-9 sm:!w-48">
            <option value="">All restaurants</option>
            {list.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
          <input key={q} name="q" defaultValue={q} placeholder="Code, name, phone or postcode" aria-label="Search orders" className="input !mt-0 !min-h-9 sm:!w-64" />
          <button className="btn h-9">Filter</button>
        </form>
      </div>

      {rows.length === 0 ? (
        <p className="card text-center text-muted">
          {q || restaurantId ? <>No orders match this filter. <Link href={`/orders?status=${status}`} className="font-semibold text-brand underline">Clear filter</Link></> : status === 'new' ? 'No new orders. This screen rings when one arrives.' : 'No orders here.'}
        </p>
      ) : (
        <ul className="card !p-0">
          {rows.map((o) => (
            <OrderRow key={o.id} order={o} desk>
              {canMove(o.status, 'confirmed') && <Move id={o.id} from={o.status} to="confirmed" label="Confirm" primary />}
              {canMove(o.status, 'preparing') && <Move id={o.id} from={o.status} to="preparing" label="Mark accepted" />}
              {canMove(o.status, 'ready') && <Move id={o.id} from={o.status} to="ready" label={o.fulfilment === 'collection' ? 'Ready to collect' : 'On the way'} primary />}
              {canMove(o.status, 'delivered') && <Move id={o.id} from={o.status} to="delivered" label={o.fulfilment === 'collection' ? 'Collected' : 'Delivered'} primary />}
              {o.problem && !o.problemSolvedAt && (
                <ActionForm action={solveProblem}><input type="hidden" name="id" value={o.id} /><button className="btn h-9">Resolved</button></ActionForm>
              )}
              {canMove(o.status, 'cancelled') && <Move id={o.id} from={o.status} to="cancelled" label="Cancel" ask={`Cancel order ${o.code}?`} />}
            </OrderRow>
          ))}
        </ul>
      )}
      <Pager page={page} pages={pages} total={total(status)} href={(p) => href(status, p)} />
    </>
  )
}

function Move({ id, from, to, label, primary, ask }: { id: number; from: Status; to: Status; label: string; primary?: boolean; ask?: string }) {
  return (
    <ActionForm action={moveOrder} confirm={ask} className="flex max-w-48 flex-wrap">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="from" value={from} />
      <input type="hidden" name="to" value={to} />
      <button className={`btn h-9 ${primary ? 'btn-brand' : ''}`}>{label}</button>
    </ActionForm>
  )
}

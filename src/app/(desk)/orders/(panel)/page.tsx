import { and, count, desc, eq, ilike, or, sql } from 'drizzle-orm'
import { Phone, Plus } from '@phosphor-icons/react/dist/ssr'
import Link from 'next/link'
import { OrderAlert } from '@/components/orders/OrderAlert'
import { ActionForm } from '@/components/panel/ActionForm'
import { PageHead } from '@/components/panel/Shell'
import { db, orders, restaurants } from '@/db'
import { canMove, type Status } from '@/lib/flow'
import { formId } from '@/lib/forms'
import { TIME_ZONE } from '@/lib/hours'
import { gbp } from '@/lib/money'
import { requireStaff } from '@/lib/staff'
import { keepSignedIn, moveOrder } from '../actions'

const tabs: { status: Status; label: string }[] = [
  { status: 'new', label: 'New' },
  { status: 'confirmed', label: 'Confirmed' },
  { status: 'delivered', label: 'Delivered' },
  { status: 'cancelled', label: 'Cancelled' },
]
const when = new Intl.DateTimeFormat('en-GB', { timeZone: TIME_ZONE, day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true })
const PER_PAGE = 100

export default async function Desk({ searchParams }: { searchParams: Promise<{ status?: string; restaurant?: string; q?: string }> }) {
  await requireStaff()
  const params = await searchParams
  const status = tabs.find((t) => t.status === params.status)?.status ?? 'new'
  const restaurantId = formId(params.restaurant ?? null)
  const q = String(params.q ?? '').trim().slice(0, 60)
  const like = `%${q.replace(/[\\%_]/g, '\\$&')}%`
  const scope = and(
    restaurantId ? eq(orders.restaurantId, restaurantId) : undefined,
    q ? or(ilike(orders.code, like), ilike(orders.customerName, like), ilike(orders.phone, like), ilike(orders.postcode, like)) : undefined,
  )

  const [rows, totals, list, [latest]] = await Promise.all([
    db
      .select({ order: orders, restaurant: restaurants.name, restaurantPhone: restaurants.phone })
      .from(orders)
      .innerJoin(restaurants, eq(orders.restaurantId, restaurants.id))
      .where(and(eq(orders.status, status), scope))
      // Oldest first while an order still needs work, newest first once it is finished.
      .orderBy(status === 'new' || status === 'confirmed' ? orders.createdAt : desc(orders.createdAt))
      .limit(PER_PAGE),
    db.select({ status: orders.status, n: count() }).from(orders).where(scope).groupBy(orders.status),
    db.select({ id: restaurants.id, name: restaurants.name }).from(restaurants).orderBy(restaurants.name),
    // The alert ignores the filters: a new order must ring whatever is on screen.
    db
      .select({ waiting: count(), newest: sql<string | null>`max(extract(epoch from ${orders.createdAt}) * 1000)` })
      .from(orders)
      .where(eq(orders.status, 'new')),
  ])
  const total = (s: Status) => totals.find((t) => t.status === s)?.n ?? 0
  const href = (s: Status) => {
    const query = new URLSearchParams({ status: s, ...(restaurantId ? { restaurant: String(restaurantId) } : {}), ...(q ? { q } : {}) })
    return `/orders?${query}`
  }

  return (
    <>
      <PageHead title="Orders" note="This screen updates by itself.">
        <Link href="/orders/new" className="btn btn-brand"><Plus size={16} aria-hidden />Phone order</Link>
      </PageHead>
      <OrderAlert waiting={latest.waiting} newest={Math.round(Number(latest.newest ?? 0))} idleTitle="Order desk" keepAlive={keepSignedIn} />

      <nav aria-label="Order status" className="mb-4 flex gap-1 overflow-x-auto border-b border-line">
        {tabs.map((t) => (
          <Link key={t.status} href={href(t.status)} aria-current={t.status === status ? 'page' : undefined} className={`-mb-px flex shrink-0 items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold ${t.status === status ? 'border-brand' : 'border-transparent text-muted'}`}>
            {t.label}
            <span className={`chip ${t.status === 'new' && total(t.status) ? 'bg-brand text-white' : 'bg-line'}`}>{total(t.status)}</span>
          </Link>
        ))}
      </nav>

      <form className="mb-5 flex flex-wrap gap-2">
        <input type="hidden" name="status" value={status} />
        <select key={restaurantId} name="restaurant" defaultValue={restaurantId || ''} aria-label="Restaurant" className="input !mt-0 sm:!w-64">
          <option value="">All restaurants</option>
          {list.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
        </select>
        <input key={q} name="q" defaultValue={q} placeholder="Code, name, phone or postcode" aria-label="Search orders" className="input !mt-0 sm:!w-72" />
        <button className="btn h-11">Filter</button>
      </form>

      {rows.length === 0 && <p className="card text-center text-muted">No orders here.</p>}
      <ul className="grid items-start gap-4 lg:grid-cols-2 2xl:grid-cols-3">
        {rows.map(({ order, restaurant, restaurantPhone }) => (
          <li key={order.id} className="card">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-semibold">{order.code}</h2>
                <p className="text-sm text-muted">{when.format(order.createdAt)}</p>
              </div>
              <span className="chip bg-page">{order.source === 'call' ? 'Phone' : 'Website'}</span>
            </div>
            <p className="mt-3 font-semibold">{restaurant}{restaurantPhone ? <span className="font-normal text-muted">, {restaurantPhone}</span> : null}</p>
            <ul className="mt-2 border-t border-line pt-2">
              {order.items.map((i) => (
                <li key={i.itemId} className="flex justify-between gap-3 text-sm"><span><strong>{i.quantity} ×</strong> {i.name}</span><span>{gbp(i.price * i.quantity)}</span></li>
              ))}
              <li className="flex justify-between text-sm text-muted"><span>Delivery fee</span><span>{gbp(order.deliveryFee)}</span></li>
              <li className="flex justify-between text-lg font-semibold"><span>Cash on delivery</span><span>{gbp(order.total)}</span></li>
            </ul>
            {order.note ? <p className="mt-2 rounded-xl bg-tint p-3 text-sm font-semibold">Note: {order.note}</p> : null}
            <p className="mt-3 text-sm">{order.customerName}<br />{order.address}, {order.postcode}</p>
            <a href={`tel:${order.phone}`} className="btn mt-3 w-full"><Phone size={16} aria-hidden />{order.phone}</a>
            <div className="mt-2 flex flex-wrap gap-2">
              {canMove(order.status, 'confirmed') && <Move id={order.id} from={order.status} to="confirmed" label="Confirm order" primary />}
              {canMove(order.status, 'delivered') && <Move id={order.id} from={order.status} to="delivered" label="Mark delivered" primary />}
              {canMove(order.status, 'cancelled') && <Move id={order.id} from={order.status} to="cancelled" label="Cancel" ask={`Cancel order ${order.code}?`} />}
            </div>
          </li>
        ))}
      </ul>
      {rows.length === PER_PAGE && <p className="mt-4 text-sm text-muted">Showing {PER_PAGE} orders. Use the search to find others.</p>}
    </>
  )
}

function Move({ id, from, to, label, primary, ask }: { id: number; from: Status; to: Status; label: string; primary?: boolean; ask?: string }) {
  return (
    <ActionForm action={moveOrder} confirm={ask} className={`flex flex-wrap ${primary ? 'flex-1' : ''}`}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="from" value={from} />
      <input type="hidden" name="to" value={to} />
      <button className={`btn ${primary ? 'btn-brand w-full' : ''}`}>{label}</button>
    </ActionForm>
  )
}

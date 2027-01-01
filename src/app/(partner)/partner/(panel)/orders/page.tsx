import { Printer } from '@phosphor-icons/react/dist/ssr'
import Link from 'next/link'
import { OrderAlert } from '@/components/orders/OrderAlert'
import { OrderRow } from '@/components/orders/OrderRow'
import { Pager, Tabs } from '@/components/panel/List'
import { PageHead } from '@/components/panel/Shell'
import type { Status } from '@/lib/flow'
import { formId } from '@/lib/forms'
import { kitchenAlert, orderList } from '@/lib/order-list'
import { requirePartner } from '@/lib/partner'
import { keepSignedIn } from '../../actions'

const tabs: { status: Status; label: string }[] = [
  { status: 'confirmed', label: 'Active' },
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
        <OrderAlert waiting={alert.waiting} newest={alert.newest} idleTitle="Restaurant orders" remind={false} keepAlive={keepSignedIn} />
      </PageHead>

      {alert.stopped.length > 0 && (
        <p role="alert" className="mb-3 rounded-xl bg-brand px-4 py-2.5 font-semibold text-white">Cancelled, do not prepare: {alert.stopped.join(', ')}</p>
      )}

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
              <a href={`/partner/receipt/${o.id}`} target="_blank" rel="noopener" className={`btn h-9 ${o.status === 'confirmed' ? 'btn-brand' : ''}`}><Printer size={16} aria-hidden />Print</a>
            </OrderRow>
          ))}
        </ul>
      )}
      <Pager page={page} pages={pages} total={total(status)} href={(p) => href(status, p)} />
    </>
  )
}

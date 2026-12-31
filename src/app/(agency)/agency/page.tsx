import Link from 'next/link'
import { redirect } from 'next/navigation'
import { MapPin, Phone, Storefront } from '@phosphor-icons/react/dist/ssr'
import { OrderActions } from '@/components/agency/OrderActions'
import { OrderAlert } from '@/components/agency/OrderAlert'
import { rs } from '@/lib/data'
import type { Status } from '@/lib/flow'
import { TIME_ZONE } from '@/lib/hours'
import { getStaff } from '@/lib/staff'

const tabs: [Status, string][] = [['new', 'New'], ['confirmed', 'Confirmed'], ['delivered', 'Delivered'], ['cancelled', 'Cancelled']]

const when = new Intl.DateTimeFormat('en-GB', { timeZone: TIME_ZONE, day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true })

export default async function AgencyOrders({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { payload, user, signedIn } = await getStaff()
  if (!user) {
    if (!signedIn) redirect('/admin/login?redirect=%2Fagency')
    return <p>Your account cannot open the order desk. Ask an admin for the Order agent role.</p>
  }

  const { tab } = await searchParams
  const current = tabs.find(([value]) => value === tab)?.[0] ?? 'new'
  const as = { overrideAccess: false, user } as const
  const open = current === 'new' || current === 'confirmed'
  const [list, counts, newest] = await Promise.all([
    // Waiting orders oldest first, finished ones newest first.
    payload.find({ collection: 'orders', where: { status: { equals: current } }, sort: open ? 'createdAt' : '-updatedAt', limit: open ? 200 : 50, depth: 1, ...as }),
    Promise.all(tabs.map(([value]) => payload.count({ collection: 'orders', where: { status: { equals: value } }, ...as }))),
    payload.find({ collection: 'orders', where: { status: { equals: 'new' } }, sort: '-id', limit: 1, depth: 0, ...as }),
  ])

  return (
    <>
      <OrderAlert waiting={counts[0].totalDocs} newestId={newest.docs[0]?.id ?? 0} />
      <div className="flex flex-wrap gap-2">
        {tabs.map(([value, label], i) => (
          <Link key={value} href={`/agency?tab=${value}`} aria-current={value === current ? 'page' : undefined} className={`rounded-full border px-5 py-2 font-bold ${value === current ? 'border-ink bg-ink text-white' : 'border-line bg-white'}`}>
            {label} ({counts[i].totalDocs})
          </Link>
        ))}
      </div>

      {list.docs.length === 0 && <p className="mt-8 text-muted">{current === 'new' ? 'No new orders. This screen updates by itself.' : 'Nothing here yet.'}</p>}

      <ul className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {list.docs.map((o) => {
          const r = typeof o.restaurant === 'object' ? o.restaurant : null
          return (
            <li key={o.id} className={`flex flex-col rounded-3xl bg-white p-5 shadow-soft ${o.status === 'new' ? 'ring-2 ring-amber' : ''}`}>
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="text-2xl">{o.code}</h2>
                <span className="text-sm text-muted">{when.format(new Date(o.createdAt))}{o.source === 'call' ? ', phone' : ', website'}</span>
              </div>
              <p className="mt-3 font-bold">{o.customerName}</p>
              <a href={`tel:${o.phone}`} className="flex items-center gap-2 text-lg font-extrabold text-rust"><Phone size={18} weight="fill" aria-hidden />{o.phone}</a>
              <p className="mt-1 flex gap-2"><MapPin size={18} className="mt-1 shrink-0" aria-hidden />{o.address}{o.area ? `, ${o.area}` : ''}</p>

              <div className="mt-4 rounded-2xl bg-cream p-3">
                <p className="flex items-center gap-2 font-bold"><Storefront size={18} aria-hidden />{r?.name}</p>
                {r?.phone ? <a href={`tel:${r.phone}`} className="text-sm font-bold text-rust">{r.phone}</a> : null}
                <ul className="mt-2">
                  {o.items.map((i) => (
                    <li key={i.id} className="flex justify-between gap-3"><span>{i.quantity} × {i.name}</span><span>{rs(i.price * i.quantity)}</span></li>
                  ))}
                </ul>
                {o.note ? <p className="mt-2 text-sm font-bold">Note: {o.note}</p> : null}
              </div>

              <dl className="mt-3 text-sm">
                <div className="flex justify-between"><dt>Delivery fee</dt><dd>{rs(o.deliveryFee)}</dd></div>
                <div className="flex justify-between text-lg font-extrabold"><dt>Collect in cash</dt><dd>{rs(o.total)}</dd></div>
                <div className="flex justify-between text-muted"><dt>Commission</dt><dd>{rs(o.commission)}</dd></div>
              </dl>
              <div className="mt-auto"><OrderActions id={o.id} code={o.code} status={o.status} /></div>
            </li>
          )
        })}
      </ul>
    </>
  )
}

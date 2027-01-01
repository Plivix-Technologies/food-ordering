import type { ReactNode } from 'react'
import { TIME_ZONE } from '@/lib/hours'
import { gbp } from '@/lib/money'
import type { OrderRowData } from '@/lib/order-list'
import { waiting } from '@/lib/waiting'

const when = new Intl.DateTimeFormat('en-GB', { timeZone: TIME_ZONE, day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true })

/* One order on one line, so a busy day stays readable. `desk` adds what only the agency needs. */
export function OrderRow({ order, desk, children }: { order: OrderRowData; desk?: boolean; children: ReactNode }) {
  // Only the desk confirms new orders, so only it needs to see how long they have waited.
  const wait = desk && order.status === 'new' ? waiting(order.createdAt) : null
  return (
    <li className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 border-b border-line px-4 py-2.5 text-sm last:border-0 lg:grid-cols-[7rem_minmax(0,1fr)_minmax(0,1.2fr)_4.5rem_auto]">
      <div>
        <h3 className="font-semibold">{order.code}</h3>
        <p className="text-xs text-muted">{when.format(order.createdAt)}</p>
        {desk ? <p className="text-xs text-muted">{order.source === 'call' ? 'Phone' : 'Website'}</p> : null}
      </div>
      <div className="col-span-2 min-w-0 lg:col-span-1">
        <p className="font-medium">{order.customerName}, <a href={`tel:${order.phone}`} className="whitespace-nowrap underline-offset-2 hover:underline">{order.phone}</a></p>
        {order.wantedAt ? <span className="chip mr-1 bg-tint text-brand">For {order.wantedAt}</span> : null}
        {order.fulfilment === 'collection' ? <span className="chip bg-side text-white">Collection</span> : <p className="text-muted">{order.address}, {order.postcode}</p>}
      </div>
      <div className="col-span-2 min-w-0 lg:col-span-1">
        {desk ? <p className="text-xs font-semibold text-muted">{order.restaurant}{order.restaurantPhone ? `, ${order.restaurantPhone}` : ''}</p> : null}
        <p>{order.items.map((i) => `${i.quantity} × ${i.name}${i.options ? ` (${i.options})` : ''}`).join(', ')}</p>
        {order.note ? <p className="mt-1 rounded-lg bg-tint px-2 py-1 font-semibold">Note: {order.note}</p> : null}
      </div>
      <p className="font-semibold lg:text-right" title="Cash to take">{gbp(order.total)}</p>
      <div className="flex flex-wrap items-center justify-end gap-2 lg:min-w-52">
        {wait ? <span className={`chip whitespace-nowrap ${wait.late ? 'bg-tint text-brand' : 'bg-line'}`}>{wait.text}</span> : null}
        {children}
      </div>
    </li>
  )
}

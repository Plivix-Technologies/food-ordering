import type { ReactNode } from 'react'
import { isStuck } from '@/lib/flow'
import { TIME_ZONE } from '@/lib/hours'
import { gbp } from '@/lib/money'
import type { OrderRowData } from '@/lib/order-list'
import { waiting } from '@/lib/waiting'

const when = new Intl.DateTimeFormat('en-GB', { timeZone: TIME_ZONE, day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true })
const clock = new Intl.DateTimeFormat('en-GB', { timeZone: TIME_ZONE, hour: 'numeric', minute: '2-digit', hour12: true })

/* One order on one line, so a busy day stays readable. `desk` adds what only the agency needs. */
export function OrderRow({ order, desk, children }: { order: OrderRowData; desk?: boolean; children: ReactNode }) {
  const unaccepted = order.status === 'new' || order.status === 'confirmed'
  const wait = unaccepted ? waiting(order.createdAt) : null
  const late = isStuck(order.status, order.createdAt)
  const readyBy = order.status === 'preparing' && order.acceptedAt && order.prepMinutes ? clock.format(new Date(+order.acceptedAt + order.prepMinutes * 60_000)) : ''
  return (
    <li className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 border-b border-line px-4 py-2.5 text-sm last:border-0 lg:grid-cols-[7rem_minmax(0,1fr)_minmax(0,1.2fr)_4.5rem_auto]">
      <div>
        <h3 className="font-semibold">{order.code}</h3>
        <p className="text-xs text-muted">{when.format(order.createdAt)}</p>
        {desk && order.confirmedBy ? <p className="text-xs text-muted">{order.confirmedBy === 'auto' ? 'Sent automatically' : `Sent by ${order.confirmedBy}`}</p> : null}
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
        {order.cancelledBy ? <p className="mt-1 text-xs font-semibold text-brand">{order.cancelledBy === 'restaurant' ? `Rejected by the restaurant: ${order.cancelReason}` : `Cancelled by the ${order.cancelledBy}`}</p> : null}
        {order.problem ? <p className={`mt-1 rounded-lg px-2 py-1 ${order.problemSolvedAt ? 'bg-line' : 'bg-brand text-white'}`}>{order.problemSolvedAt ? 'Resolved' : 'Problem'}: {order.problem}</p> : null}
      </div>
      <p className="font-semibold lg:text-right">{gbp(order.total)}<span className={`block text-xs font-medium ${order.payment === 'card' ? 'text-ok' : 'text-muted'}`}>{order.refunded ? 'Refunded' : order.payment === 'card' ? 'Paid online' : 'Cash'}</span></p>
      <div className="flex flex-wrap items-center justify-end gap-2 lg:min-w-52">
        {wait ? <span className={`chip whitespace-nowrap ${late ? 'bg-brand text-white' : 'bg-line'}`}>{wait.text}</span> : null}
        {readyBy ? <span className="chip whitespace-nowrap bg-line">Ready by {readyBy}</span> : null}
        {children}
      </div>
    </li>
  )
}

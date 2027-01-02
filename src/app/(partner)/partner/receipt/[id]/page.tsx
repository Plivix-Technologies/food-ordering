import { and, eq, inArray } from 'drizzle-orm'
import { notFound } from 'next/navigation'
import { PrintOnOpen } from '@/components/partner/PrintOnOpen'
import { db, orders } from '@/db'
import { getHome } from '@/lib/data'
import { TIME_ZONE } from '@/lib/hours'
import { gbp } from '@/lib/money'
import { requirePartner } from '@/lib/partner'

const when = new Intl.DateTimeFormat('en-GB', { timeZone: TIME_ZONE, day: '2-digit', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true })

export default async function Receipt({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id)
  const { restaurant } = await requirePartner()
  if (!Number.isInteger(id) || id < 1 || id > 2_147_483_647) notFound()

  // A restaurant prints only its own orders, and only once they are confirmed.
  const [order] = await db.select().from(orders).where(and(eq(orders.id, id), eq(orders.restaurantId, restaurant.id), inArray(orders.status, ['confirmed', 'preparing', 'ready', 'delivered'])))
  if (!order) notFound()

  const home = await getHome()
  const row = 'flex justify-between gap-2'
  const rule = 'my-2 border-t border-dashed border-black'

  return (
    <>
      {/* Paper for thermal rolls: no margins, and the text follows the roll width (58mm or 80mm). */}
      <style>{'body { background: #fff } @page { margin: 0 } @media print { html, body { margin: 0 } }'}</style>
      <main className="mx-auto w-full max-w-[80mm] bg-white p-[3mm] text-[12px] leading-snug text-black">
        <p className="text-center text-base font-extrabold">{restaurant.name}</p>
        <p className="text-center">Order via {home.brandName}</p>
        <div className={rule} />
        <p className="text-center text-2xl font-extrabold tracking-wider">{order.code}</p>
        <p className="text-center text-base font-extrabold">{order.fulfilment === 'collection' ? 'COLLECTION' : 'DELIVERY'}</p>
        {order.wantedAt && <p className="text-center text-base font-extrabold">WANTED AT {order.wantedAt}</p>}
        <p className="text-center">{when.format(order.confirmedAt || order.createdAt)}</p>
        <div className={rule} />
        <p className="font-bold">{order.customerName}</p>
        <p className="text-sm font-extrabold">{order.phone}</p>
        {order.fulfilment === 'delivery' && <p>{order.address}, {order.postcode}</p>}
        <div className={rule} />
        <ul>
          {order.items.map((i, n) => (
            <li key={n} className={`${row} py-0.5`}>
              <span><strong>{i.quantity} ×</strong> {i.name}{i.options ? <span className="block">{i.options}</span> : null}</span>
              <span className="shrink-0">{gbp(i.price * i.quantity)}</span>
            </li>
          ))}
        </ul>
        {order.note ? <p className="mt-2 font-bold">Note: {order.note}</p> : null}
        <div className={rule} />
        <p className={row}><span>Food</span><span>{gbp(order.subtotal)}</span></p>
        {order.discount > 0 && <p className={row}><span>Discount</span><span>-{gbp(order.discount)}</span></p>}
        {order.fulfilment === 'delivery' && <p className={row}><span>Delivery fee</span><span>{gbp(order.deliveryFee)}</span></p>}
        <p className={`${row} mt-1 text-base font-extrabold`}><span>{order.payment === 'card' ? 'PAID ONLINE' : 'CASH TO COLLECT'}</span><span className="shrink-0">{gbp(order.total)}</span></p>
        <div className={rule} />
        <p className="text-center">Thank you</p>
      </main>
      <PrintOnOpen />
    </>
  )
}

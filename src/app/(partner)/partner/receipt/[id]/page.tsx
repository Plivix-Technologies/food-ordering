import { notFound, redirect } from 'next/navigation'
import { isStaff } from '@/access'
import { PrintOnOpen } from '@/components/partner/PrintOnOpen'
import { getHome, rs } from '@/lib/data'
import { TIME_ZONE } from '@/lib/hours'
import { getPartner } from '@/lib/partner'

const when = new Intl.DateTimeFormat('en-GB', { timeZone: TIME_ZONE, day: '2-digit', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true })

export default async function Receipt({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id)
  const { payload, user, restaurantId } = await getPartner()
  if (!user) redirect('/partner')
  if (!Number.isInteger(id) || (!restaurantId && !isStaff(user))) notFound()

  const order = await payload.findByID({ collection: 'orders', id, depth: 1, disableErrors: true })
  const restaurant = order && typeof order.restaurant === 'object' ? order.restaurant : null
  // A restaurant prints only its own orders, and only once the agency has confirmed them.
  if (!order || !restaurant) notFound()
  if (!isStaff(user) && (restaurant.id !== restaurantId || !['confirmed', 'delivered'].includes(order.status))) notFound()

  const home = await getHome()
  const row = 'flex justify-between gap-2'
  const rule = 'my-2 border-t border-dashed border-black'

  return (
    <>
      {/* Paper for thermal rolls: no margins, and the text follows the roll width (58mm or 80mm). */}
      <style>{'@page { margin: 0 } @media print { html, body { background: #fff; margin: 0 } }'}</style>
      <main className="mx-auto w-full max-w-[80mm] bg-white p-[3mm] font-sans text-[12px] leading-snug text-black">
        <p className="text-center text-base font-extrabold">{restaurant.name}</p>
        <p className="text-center">Order via {home.brandName}</p>
        <div className={rule} />
        <p className="text-center text-2xl font-extrabold tracking-wider">{order.code}</p>
        <p className="text-center">{when.format(new Date(order.confirmedAt || order.createdAt))}</p>
        <div className={rule} />
        <p className="font-bold">{order.customerName}</p>
        <p className="text-sm font-extrabold">{order.phone}</p>
        <p>{order.address}{order.area ? `, ${order.area}` : ''}</p>
        <div className={rule} />
        <ul>
          {order.items.map((i) => (
            <li key={i.id} className={`${row} py-0.5`}>
              <span><strong>{i.quantity} ×</strong> {i.name}</span>
              <span className="shrink-0">{rs(i.price * i.quantity)}</span>
            </li>
          ))}
        </ul>
        {order.note ? <p className="mt-2 font-bold">Note: {order.note}</p> : null}
        <div className={rule} />
        <p className={row}><span>Food</span><span>{rs(order.subtotal)}</span></p>
        <p className={row}><span>Delivery fee</span><span>{rs(order.deliveryFee)}</span></p>
        <p className={`${row} mt-1 text-base font-extrabold`}><span>CASH TO COLLECT</span><span className="shrink-0">{rs(order.total)}</span></p>
        <div className={rule} />
        <p className="text-center">Thank you</p>
      </main>
      <PrintOnOpen />
    </>
  )
}

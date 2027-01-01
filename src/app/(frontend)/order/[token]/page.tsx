import { eq } from 'drizzle-orm'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Check, X } from '@phosphor-icons/react/dist/ssr'
import { OrderAgain } from '@/components/OrderAgain'
import { RefreshStatus } from '@/components/RefreshStatus'
import { ReviewForm } from '@/components/ReviewForm'
import { Stars } from '@/components/Stars'
import { db, orders, restaurants, reviews } from '@/db'
import { getHome } from '@/lib/data'
import { gbp } from '@/lib/money'
import { TIME_ZONE } from '@/lib/hours'

// The link holds a secret token: keep it out of search engines and referrer headers.
export const metadata: Metadata = { title: 'Your order', robots: { index: false }, referrer: 'no-referrer' }

const stepsFor = (pickUp: boolean) =>
  [
    ['new', 'Order placed', 'We will call you to confirm it.'],
    ['confirmed', 'Confirmed', pickUp ? 'The restaurant is preparing your food for collection.' : 'The restaurant is preparing your food.'],
    ['delivered', pickUp ? 'Collected' : 'Delivered', 'Enjoy your meal.'],
  ] as const

export default async function OrderPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  if (!/^[0-9a-f-]{36}$/.test(token)) notFound()
  const [[found], home] = await Promise.all([
    db.select({ order: orders, restaurant: restaurants.name, slug: restaurants.slug, address: restaurants.address }).from(orders).innerJoin(restaurants, eq(restaurants.id, orders.restaurantId)).where(eq(orders.token, token)),
    getHome(),
  ])
  if (!found) notFound()
  const { order } = found
  const [review] = await db.select({ rating: reviews.rating }).from(reviews).where(eq(reviews.orderId, order.id))
  const pickUp = order.fulfilment === 'collection'
  const steps = stepsFor(pickUp)

  const cancelled = order.status === 'cancelled'
  const at = steps.findIndex(([value]) => value === order.status)
  const placed = new Intl.DateTimeFormat('en-GB', { timeZone: TIME_ZONE, day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true }).format(order.createdAt)

  return (
    <div className="mx-auto max-w-xl px-4 pb-6 pt-2 sm:px-6">
      {order.status !== 'delivered' && !cancelled && <RefreshStatus />}
      <div className="rounded-2xl bg-card p-4 text-center">
        <span className={`mx-auto grid size-11 place-items-center rounded-full ${cancelled ? 'bg-card2 text-flame' : 'bg-red text-white'}`}>
          {cancelled ? <X size={22} weight="bold" aria-hidden /> : <Check size={22} weight="bold" aria-hidden />}
        </span>
        <h1 className="mt-2 text-2xl">{cancelled ? 'Order cancelled' : order.status === 'new' ? 'Thank you, your order is in' : steps[at][1]}</h1>
        <p className="text-sm text-fog">Order <strong className="text-snow">{order.code}</strong>, placed {placed}</p>
        {!cancelled && (
          <ol className="mx-auto mt-3 max-w-sm space-y-2 text-left">
            {steps.map(([value, title, text], i) => (
              <li key={value} className={`flex gap-3 ${i <= at ? '' : 'opacity-40'}`}>
                <span className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-full ${i <= at ? 'bg-leaf text-white' : 'border border-white/40'}`}>{i <= at && <Check size={14} weight="bold" aria-hidden />}</span>
                <span><span className="block font-bold">{title}{i === at && <span className="sr-only"> (current)</span>}</span><span className="text-sm text-fog">{text}</span></span>
              </li>
            ))}
          </ol>
        )}
      </div>

      <div className="mt-3 rounded-2xl bg-card p-4">
        <h2 className="text-xl">{found.restaurant}</h2>
        <ul className="mt-1 divide-y divide-white/10 text-sm">
          {order.items.map((i, n) => (
            <li key={n} className="flex justify-between gap-3 py-1"><span>{i.quantity} × {i.name}{i.options ? <span className="block text-xs text-fog">{i.options}</span> : null}</span><span>{gbp(i.price * i.quantity)}</span></li>
          ))}
        </ul>
        <dl className="space-y-1 border-t border-white/10 pt-2">
          {order.discount > 0 && <div className="flex justify-between text-sm text-flame"><dt>Offer discount</dt><dd>-{gbp(order.discount)}</dd></div>}
          {!pickUp && <div className="flex justify-between text-sm"><dt>Delivery fee</dt><dd>{gbp(order.deliveryFee)}</dd></div>}
          <div className="flex justify-between text-lg font-extrabold"><dt>{pickUp ? 'Pay on collection' : 'Pay in cash'}</dt><dd>{gbp(order.total)}</dd></div>
        </dl>
        {order.wantedAt && <p className="mt-2 text-sm font-bold">{pickUp ? 'Collection' : 'Delivery'} wanted at {order.wantedAt}</p>}
        <p className="mt-2 text-sm text-fog">
          {pickUp
            ? `Collect from ${[found.restaurant, found.address].filter(Boolean).join(', ')}. Name ${order.customerName}, phone ${order.phone}.`
            : `Delivering to ${order.customerName}, ${order.address}, ${order.postcode}. Phone ${order.phone}.`}
        </p>
      </div>

      {order.status === 'delivered' && (
        <div className="mt-3 rounded-2xl bg-card p-4">
          {review ? <p className="text-sm">Thank you for your review. <Stars rating={review.rating} /></p> : <ReviewForm token={token} />}
        </div>
      )}
      <div className="mt-3 text-center">
        <OrderAgain restaurantId={order.restaurantId} slug={found.slug} items={order.items} />
      </div>

      <p className="mt-3 text-center text-sm text-fog">
        {home.orderPhone ? <>To change or cancel, call <a href={`tel:${home.orderPhone}`} className="font-bold text-flame">{home.orderPhone}</a>. </> : null}
        <Link href="/" className="font-bold text-flame underline">Back to home</Link>
      </p>
    </div>
  )
}

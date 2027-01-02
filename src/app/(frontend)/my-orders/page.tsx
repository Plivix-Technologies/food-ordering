import { desc, eq } from 'drizzle-orm'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ActionForm } from '@/components/panel/ActionForm'
import { db, orders, restaurants } from '@/db'
import { customerEmail } from '@/lib/customer'
import { TIME_ZONE } from '@/lib/hours'
import { mailOn } from '@/lib/mail'
import { gbp } from '@/lib/money'
import { askCode, enterCode, signOutCustomer } from './actions'

export const metadata: Metadata = { title: 'My orders', robots: { index: false } }

const when = new Intl.DateTimeFormat('en-GB', { timeZone: TIME_ZONE, day: 'numeric', month: 'short', year: 'numeric' })
const names = { unpaid: 'Payment needed', new: 'Placed', confirmed: 'Sent to the restaurant', preparing: 'Preparing', ready: 'On its way or ready', delivered: 'Delivered', cancelled: 'Cancelled' }

export default async function MyOrders({ searchParams }: { searchParams: Promise<{ email?: string }> }) {
  if (!mailOn()) notFound()
  const asked = (await searchParams).email?.slice(0, 120) ?? ''
  const email = await customerEmail()
  const rows = email
    ? await db.select({ token: orders.token, code: orders.code, status: orders.status, total: orders.total, createdAt: orders.createdAt, restaurant: restaurants.name }).from(orders).innerJoin(restaurants, eq(restaurants.id, orders.restaurantId)).where(eq(orders.email, email)).orderBy(desc(orders.createdAt)).limit(30)
    : []
  const input = 'mt-1 w-full rounded-xl border border-white/10 bg-card2 px-3 py-2 outline-none focus:border-white'
  const button = 'rounded-full bg-red px-5 py-2 font-extrabold text-white hover:bg-red-deep'
  return (
    <div className="mx-auto max-w-xl px-4 pb-8 pt-2 sm:px-6">
      <h1 className="text-2xl">My orders</h1>
      {email ? (
        <>
          <p className="text-sm text-fog">Signed in as {email}.</p>
          <ul className="mt-2 divide-y divide-white/10 rounded-2xl bg-card px-4">
            {rows.map((o) => (
              <li key={o.token}><Link href={`/order/${o.token}`} className="flex justify-between gap-3 py-2.5 hover:text-flame"><span><strong>{o.restaurant}</strong><span className="block text-sm text-fog">{o.code}, {when.format(o.createdAt)}, {names[o.status]}</span></span><strong>{gbp(o.total)}</strong></Link></li>
            ))}
            {!rows.length && <li className="py-3 text-fog">No orders with this email yet.</li>}
          </ul>
          <form action={signOutCustomer} className="mt-3"><button className="text-sm font-bold underline">Sign out</button></form>
        </>
      ) : asked ? (
        <ActionForm action={enterCode} className="mt-2 grid gap-2 rounded-2xl bg-card p-4">
          <input type="hidden" name="email" value={asked} />
          <label className="font-bold">The 6-digit code we sent to {asked}<input name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} required className={`${input} font-normal`} /></label>
          <button className={button}>Show my orders</button>
          <Link href="/my-orders" className="text-center text-sm underline">Use another email</Link>
        </ActionForm>
      ) : (
        <ActionForm action={askCode} className="mt-2 grid gap-2 rounded-2xl bg-card p-4">
          <p className="text-sm text-fog">No password needed. We email you a code.</p>
          <label className="font-bold">Email<input name="email" type="email" autoComplete="email" required className={`${input} font-normal`} /></label>
          <button className={button}>Send code</button>
        </ActionForm>
      )}
    </div>
  )
}

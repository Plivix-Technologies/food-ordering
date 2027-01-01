'use client'

import { HandCoins } from '@phosphor-icons/react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { type FormEvent, useEffect, useRef, useState } from 'react'
import { placeOrder } from '@/app/(frontend)/checkout/[slug]/actions'
import { art } from '@/lib/art'
import { gbp } from '@/lib/money'
import { cartLines, discountFor, type DishOptions } from '@/lib/order'
import { useFulfilment } from '@/lib/use-fulfilment'
import { FulfilmentToggle } from './FulfilmentToggle'
import { Picture } from './Picture'

type Item = { id: number; name: string; price: number; section: string; image: { src: string; alt: string } | null; options: DishOptions }
type Props = { slug: string; restaurantId: number; deliveryFee: number; minimumOrder: number; open: boolean; items: Item[]; collection: boolean; address: string; offerPercent: number; offerMinimum: number; slots: string[] }

const stored = <T,>(key: string, empty: T): T => {
  try {
    return JSON.parse(localStorage.getItem(key) || 'null') ?? empty
  } catch {
    return empty
  }
}
// randomUUID needs HTTPS; getRandomValues also works on plain http during development.
const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('')

export function CheckoutForm({ slug, restaurantId, deliveryFee, minimumOrder, open, items, collection, address, offerPercent, offerMinimum, slots }: Props) {
  const [fulfilment, setFulfilment] = useFulfilment(restaurantId, collection)
  const pickUp = fulfilment === 'collection'
  const router = useRouter()
  const [cart, setCart] = useState<Record<string, number> | null>(null)
  const [saved, setSaved] = useState<Record<string, string>>({})
  const [problem, setProblem] = useState<{ error: string; field?: string } | null>(null)
  const [sending, setSending] = useState(false)
  const requestId = useRef('')
  const key = `cart-${restaurantId}`

  useEffect(() => {
    setCart(stored(key, {}))
    setSaved(stored('delivery-details', {}))
  }, [key])

  if (!cart) return <p className="mt-4 text-fog">Loading your order…</p>

  const lines = cartLines(cart, items)
  const subtotal = lines.reduce((sum, l) => sum + l.price * l.quantity, 0)
  const discount = discountFor(subtotal, { offerPercent, offerMinimum })
  const fee = pickUp ? 0 : deliveryFee
  const total = subtotal - discount + fee

  if (lines.length === 0) {
    return (
      <p className="mt-4">
        Your order is empty. <Link href={`/restaurant/${slug}`} className="font-bold text-flame underline">Add a dish from the menu</Link>.
      </p>
    )
  }

  const blocked = !open ? 'This restaurant is closed right now.' : !pickUp && subtotal < minimumOrder ? `Add ${gbp(minimumOrder - subtotal)} more to reach the minimum order.` : ''

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const customer = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>
    setSending(true)
    setProblem(null)
    requestId.current ||= newId()
    try {
      const result = await placeOrder({ slug, fulfilment, requestId: requestId.current, customer, lines: lines.map((l) => ({ id: l.item.id, quantity: l.quantity, size: l.size, extras: l.extras })), wantedAt: customer.wantedAt, expectedTotal: total })
      if ('error' in result) {
        setProblem(result)
        if (result.field === 'prices') router.refresh()
        else if (result.field) document.getElementById(result.field)?.focus()
        setSending(false)
        return
      }
      try {
        const { name, phone, address = saved.address, postcode = saved.postcode } = customer
        localStorage.setItem('delivery-details', JSON.stringify({ name, phone, address, postcode }))
        localStorage.removeItem(key)
        localStorage.removeItem('last-cart')
        window.dispatchEvent(new Event('cart-change'))
      } catch {
        // The order is placed; storage is only a convenience.
      }
      router.push(`/order/${result.token}`)
    } catch {
      setProblem({ error: 'The order did not go through. Check your internet connection and try again.' })
      setSending(false)
    }
  }

  const field = 'mt-1 w-full rounded-xl border bg-card2 px-3 py-2 outline-none focus:border-white'
  const border = (name: string) => (problem?.field === name ? 'border-flame' : 'border-white/10')

  return (
    <form onSubmit={submit} className="mt-3 grid gap-3 lg:grid-cols-[1fr_22rem]">
      <fieldset className="grid h-fit gap-3 rounded-2xl bg-card p-4 sm:grid-cols-2">
        <legend className="sr-only">Your details</legend>
        {collection && <div className="sm:col-span-2"><FulfilmentToggle value={fulfilment} onChange={setFulfilment} dark /></div>}
        <label className="block font-bold">Your name
          <input id="name" name="name" autoComplete="name" required defaultValue={saved.name} className={`${field} ${border('name')} font-normal`} />
        </label>
        <label className="block font-bold">Phone number
          <input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" required placeholder="07400 123456" defaultValue={saved.phone} className={`${field} ${border('phone')} font-normal`} />
        </label>
        {!pickUp && (
          <>
        <label className="block font-bold sm:col-span-2">Delivery address
          <textarea id="address" name="address" rows={2} autoComplete="street-address" required placeholder="Flat or house number, street, town" defaultValue={saved.address} className={`${field} ${border('address')} font-normal`} />
        </label>
        <label className="block font-bold">Postcode
          <input id="postcode" name="postcode" autoComplete="postal-code" required placeholder="M1 4BT" defaultValue={saved.postcode} className={`${field} ${border('postcode')} font-normal uppercase`} />
        </label>
          </>
        )}
        {slots.length > 0 && (
          <label className="block font-bold sm:col-span-2">{pickUp ? 'Collection time' : 'Delivery time'}
            <select id="wantedAt" name="wantedAt" className={`${field} border-white/10 font-normal`}>
              <option value="">As soon as possible</option>
              {slots.map((t) => <option key={t} value={t}>Today at {t}</option>)}
            </select>
          </label>
        )}
        <label className="block font-bold sm:col-span-2">Note for the restaurant <span className="font-normal text-fog">(optional)</span>
          <textarea name="note" rows={2} maxLength={300} placeholder="Less spicy, ring the bell twice" className={`${field} border-white/10 font-normal`} />
        </label>
        <p className="flex items-center gap-2 rounded-xl bg-card2 px-3 py-2 text-sm sm:col-span-2">
          <HandCoins size={22} weight="duotone" className="shrink-0" aria-hidden />
          <span><strong>{pickUp ? 'Pay on collection' : 'Cash on delivery'}.</strong> {pickUp ? `Collect from ${address || 'the restaurant'}.` : 'Pay when your food arrives.'}</span>
        </p>
      </fieldset>

      <aside aria-label="Order summary" className="h-fit rounded-2xl bg-card p-4 lg:sticky lg:top-20">
        <h2 className="text-xl">Order summary</h2>
        <ul className="mt-2 divide-y divide-white/10">
          {lines.map((l) => (
            <li key={l.key} className="flex items-center gap-2 py-1.5">
              <Picture image={l.item.image} fallback={art(l.item.name, l.item.section)} className="size-10 shrink-0 rounded-lg" />
              <span className="min-w-0 flex-1 text-sm"><span className="block font-bold">{l.item.name}</span>{l.label && <span className="block text-xs text-fog">{l.label}</span>}{l.quantity} × {gbp(l.price)}</span>
              <span className="font-bold">{gbp(l.price * l.quantity)}</span>
            </li>
          ))}
        </ul>
        <dl className="space-y-1 border-t border-white/10 pt-2 text-sm">
          <div className="flex justify-between"><dt>Subtotal</dt><dd>{gbp(subtotal)}</dd></div>
          {discount > 0 && <div className="flex justify-between text-flame"><dt>Offer, {offerPercent}% off</dt><dd>-{gbp(discount)}</dd></div>}
          {!pickUp && <div className="flex justify-between"><dt>Delivery fee</dt><dd>{gbp(fee)}</dd></div>}
          <div className="flex justify-between border-t border-white/10 pt-2 text-lg font-extrabold"><dt>Total</dt><dd>{gbp(total)}</dd></div>
        </dl>
        <p role="alert" className="mt-2 text-sm font-bold text-flame empty:hidden">{problem?.error || blocked}</p>
        <button type="submit" disabled={sending || Boolean(blocked)} className="mt-2 w-full rounded-full bg-red text-white py-2.5 font-extrabold hover:bg-red-deep disabled:bg-card2 disabled:text-fog">
          {sending ? 'Placing your order…' : 'Place order'}
        </button>
      </aside>
    </form>
  )
}

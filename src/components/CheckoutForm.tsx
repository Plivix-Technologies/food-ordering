'use client'

import { HandCoins } from '@phosphor-icons/react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { type FormEvent, useEffect, useRef, useState } from 'react'
import { placeOrder } from '@/app/(frontend)/checkout/[slug]/actions'
import { art } from '@/lib/art'
import { gbp } from '@/lib/money'
import { Picture } from './Picture'

type Item = { id: number; name: string; price: number; section: string; image: { src: string; alt: string } | null }
type Props = { slug: string; restaurantId: number; deliveryFee: number; minimumOrder: number; open: boolean; items: Item[] }

const stored = <T,>(key: string, empty: T): T => {
  try {
    return JSON.parse(localStorage.getItem(key) || 'null') ?? empty
  } catch {
    return empty
  }
}
// randomUUID needs HTTPS; getRandomValues also works on plain http during development.
const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('')

export function CheckoutForm({ slug, restaurantId, deliveryFee, minimumOrder, open, items }: Props) {
  const router = useRouter()
  const [cart, setCart] = useState<Record<number, number> | null>(null)
  const [saved, setSaved] = useState<Record<string, string>>({})
  const [problem, setProblem] = useState<{ error: string; field?: string } | null>(null)
  const [sending, setSending] = useState(false)
  const requestId = useRef('')
  const key = `cart-${restaurantId}`

  useEffect(() => {
    setCart(stored(key, {}))
    setSaved(stored('delivery-details', {}))
  }, [key])

  if (!cart) return <p className="mt-8 text-fog">Loading your order…</p>

  const lines = items.filter((i) => cart[i.id] > 0)
  const subtotal = lines.reduce((sum, i) => sum + i.price * cart[i.id], 0)
  const total = subtotal + deliveryFee

  if (lines.length === 0) {
    return (
      <p className="mt-8">
        Your order is empty. <Link href={`/restaurant/${slug}`} className="font-bold text-flame underline">Add a dish from the menu</Link>.
      </p>
    )
  }

  const blocked = !open ? 'This restaurant is closed right now.' : subtotal < minimumOrder ? `Add ${gbp(minimumOrder - subtotal)} more to reach the minimum order.` : ''

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const customer = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>
    setSending(true)
    setProblem(null)
    requestId.current ||= newId()
    try {
      const result = await placeOrder({ slug, requestId: requestId.current, customer, lines: lines.map((i) => ({ id: i.id, quantity: cart![i.id] })), expectedTotal: total })
      if ('error' in result) {
        setProblem(result)
        if (result.field === 'prices') router.refresh()
        else if (result.field) document.getElementById(result.field)?.focus()
        setSending(false)
        return
      }
      try {
        const { name, phone, address, postcode } = customer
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

  const field = 'mt-1 w-full rounded-2xl border bg-card px-4 py-3 outline-none focus:border-white'
  const border = (name: string) => (problem?.field === name ? 'border-flame' : 'border-white/10')

  return (
    <form onSubmit={submit} className="mt-6 grid gap-6 lg:grid-cols-[1fr_24rem]">
      <fieldset className="space-y-4 rounded-3xl bg-card p-6 shadow-lg shadow-black/30">
        <legend className="sr-only">Delivery details</legend>
        <h2 className="text-2xl">Delivery details</h2>
        <label className="block font-bold">Your name
          <input id="name" name="name" autoComplete="name" required defaultValue={saved.name} className={`${field} ${border('name')} font-normal`} />
        </label>
        <label className="block font-bold">Phone number
          <input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" required placeholder="07400 123456" defaultValue={saved.phone} className={`${field} ${border('phone')} font-normal`} />
        </label>
        <label className="block font-bold">Delivery address
          <textarea id="address" name="address" rows={3} autoComplete="street-address" required placeholder="Flat or house number, street, town" defaultValue={saved.address} className={`${field} ${border('address')} font-normal`} />
        </label>
        <label className="block font-bold">Postcode
          <input id="postcode" name="postcode" autoComplete="postal-code" required placeholder="M1 4BT" defaultValue={saved.postcode} className={`${field} ${border('postcode')} font-normal uppercase`} />
        </label>
        <label className="block font-bold">Note for the restaurant <span className="font-normal text-fog">(optional)</span>
          <textarea name="note" rows={2} maxLength={300} placeholder="Less spicy, ring the bell twice" className={`${field} border-white/10 font-normal`} />
        </label>
        <div className="flex items-center gap-3 rounded-2xl bg-card2 p-4">
          <HandCoins size={32} weight="duotone" aria-hidden />
          <p><span className="block font-bold">Cash on delivery</span><span className="text-sm text-fog">Pay when your food arrives.</span></p>
        </div>
      </fieldset>

      <aside aria-label="Order summary" className="h-fit rounded-3xl bg-card p-6 shadow-lg shadow-black/30 lg:sticky lg:top-24">
        <h2 className="text-2xl">Order summary</h2>
        <ul className="mt-4 divide-y divide-white/10">
          {lines.map((i) => (
            <li key={i.id} className="flex items-center gap-3 py-3">
              <Picture image={i.image} fallback={art(i.name, i.section)} className="size-14 shrink-0 rounded-xl" />
              <span className="min-w-0 flex-1 text-sm"><span className="block font-bold">{i.name}</span>{cart[i.id]} × {gbp(i.price)}</span>
              <span className="font-bold">{gbp(i.price * cart[i.id])}</span>
            </li>
          ))}
        </ul>
        <dl className="space-y-2 border-t border-white/10 pt-4">
          <div className="flex justify-between"><dt>Subtotal</dt><dd>{gbp(subtotal)}</dd></div>
          <div className="flex justify-between"><dt>Delivery fee</dt><dd>{gbp(deliveryFee)}</dd></div>
          <div className="flex justify-between border-t border-white/10 pt-3 text-xl font-extrabold"><dt>Total</dt><dd>{gbp(total)}</dd></div>
        </dl>
        <p role="alert" className="mt-3 text-sm font-bold text-flame">{problem?.error || blocked}</p>
        <button type="submit" disabled={sending || Boolean(blocked)} className="mt-3 w-full rounded-full bg-red text-white py-3.5 font-extrabold hover:bg-red-deep disabled:bg-card2 disabled:text-fog">
          {sending ? 'Placing your order…' : 'Place order'}
        </button>
      </aside>
    </form>
  )
}

'use client'

import { HandCoins } from '@phosphor-icons/react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { type FormEvent, useEffect, useRef, useState } from 'react'
import { checkArea, placeOrder } from '@/app/(frontend)/checkout/[slug]/actions'
import { art } from '@/lib/art'
import { emptyCarts } from '@/lib/cart'
import { gbp } from '@/lib/money'
import { delivers, readDistrict } from '@/lib/browse'
import { cartLines, type Customer, type DishOptions, fieldProblem, MIN_ORDER, normalizePostcode } from '@/lib/order'
import { useFulfilment } from '@/lib/use-fulfilment'
import { FulfilmentToggle } from './FulfilmentToggle'
import { Picture } from './Picture'

type Item = { id: number; name: string; price: number; section: string; image: { src: string; alt: string } | null; options: DishOptions }
type Props = { name: string; postcodes: string; ranged: boolean; slug: string; restaurantId: number; deliveryFee: number; minimumOrder: number; open: boolean; items: Item[]; collection: boolean; address: string; phone: string; slots: string[]; card: boolean }

const stored = <T,>(key: string, empty: T): T => {
  try {
    return JSON.parse(localStorage.getItem(key) || 'null') ?? empty
  } catch {
    return empty
  }
}
// randomUUID needs HTTPS; getRandomValues also works on plain http during development.
const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('')

export function CheckoutForm({ name: restaurantName, postcodes, ranged, slug, restaurantId, deliveryFee, minimumOrder, open, items, collection, address, phone: restaurantPhone, slots, card }: Props) {
  const [fulfilment, setFulfilment] = useFulfilment(restaurantId, collection)
  const pickUp = fulfilment === 'collection'
  const router = useRouter()
  const [cart, setCart] = useState<Record<string, number> | null>(null)
  const [saved, setSaved] = useState<Record<string, string>>({})
  const [problem, setProblem] = useState<{ error: string; field?: string } | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [sending, setSending] = useState(false)
  const requestId = useRef('')
  const key = `cart-${restaurantId}`

  useEffect(() => {
    setCart(stored(key, {}))
    // Typed but unsent details first, then the last order's, then the postcode used to search.
    const postcode = stored<string>('searched-postcode', '')
    let draft: Record<string, string> = {}
    try {
      draft = JSON.parse(sessionStorage.getItem('checkout-draft') || '{}')
    } catch {
      // A missing draft only means typing again.
    }
    const searched: Record<string, string> = postcode ? { postcode } : {}
    setSaved({ ...searched, ...stored<Record<string, string>>('delivery-details', {}), ...draft })
  }, [key])

  if (!cart) return <p className="mt-4 text-fog">Loading your order…</p>

  const lines = cartLines(cart, items)
  const subtotal = lines.reduce((sum, l) => sum + l.price * l.quantity, 0)
  const fee = pickUp ? 0 : deliveryFee
  const total = subtotal + fee

  if (lines.length === 0) {
    return (
      <p className="mt-4">
        Your order is empty. <Link href={`/restaurant/${slug}`} className="font-bold text-flame underline">Add a dish from the menu</Link>.
      </p>
    )
  }

  const minimum = pickUp ? MIN_ORDER : Math.max(minimumOrder, MIN_ORDER)
  const blocked = !open ? 'This restaurant is closed right now.' : subtotal < minimum ? `Add ${gbp(minimum - subtotal)} more to reach the minimum order.` : ''

  // What is wrong with one field, including an address the restaurant does not reach.
  const check = (field: string, value: string) => {
    const wrong = fieldProblem(field as keyof Customer, value)
    if (wrong || field !== 'postcode' || ranged || delivers(postcodes, readDistrict(value)) !== false) return wrong
    return `${restaurantName} does not deliver to ${readDistrict(value)}.${collection ? ' You can choose collection above.' : ''}`
  }
  const shownError = (field: string) => errors[field] || (problem?.field === field ? problem.error : '')
  const describe = (field: string) => ({
    'aria-invalid': shownError(field) ? true : undefined,
    'aria-describedby': shownError(field) ? `${field}-error` : undefined,
    onBlur: (e: { target: { value: string } }) => {
      // Leaving an untouched field is not a mistake yet.
      const value = e.target.value
      if (!value.trim()) return
      setErrors((all) => ({ ...all, [field]: check(field, value) }))
      // A distance range can only be checked on the server.
      if (field === 'postcode' && ranged && normalizePostcode(value)) void checkArea(slug, value).then((wrong) => wrong && setErrors((all) => ({ ...all, postcode: wrong })))
    },
  })
  const message = (field: string) => (shownError(field) ? <span id={`${field}-error`} role="alert" className="mt-1 block text-sm font-medium text-flame">{shownError(field)}</span> : null)

  // Keep what was typed while the customer goes back to the menu, and clear an error once fixed.
  const typed = (event: FormEvent<HTMLFormElement>) => {
    const { name: field, value } = event.target as HTMLInputElement
    if (errors[field] && !check(field, value)) setErrors((all) => ({ ...all, [field]: '' }))
    if (problem?.field === field) setProblem(null)
    try {
      sessionStorage.setItem('checkout-draft', JSON.stringify(Object.fromEntries(new FormData(event.currentTarget))))
    } catch {
      // Storage is only a convenience.
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const customer = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>
    const found = Object.fromEntries((pickUp ? ['name', 'phone', 'email'] : ['name', 'phone', 'email', 'address', 'postcode']).map((f) => [f, check(f, customer[f] ?? '')]))
    setErrors(found)
    setProblem(null)
    const first = Object.keys(found).find((f) => found[f])
    if (first) return document.getElementById(first)?.focus()
    setSending(true)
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
        localStorage.setItem('delivery-details', JSON.stringify({ name, phone, email: customer.email, address, postcode }))
        if (result.card) localStorage.setItem('pay-token', result.token)
        else emptyCarts(localStorage)
        localStorage.setItem('last-order', JSON.stringify({ token: result.token, slug, restaurant: restaurantName, at: Date.now() }))
        sessionStorage.removeItem('checkout-draft')
        window.dispatchEvent(new Event('cart-change'))
      } catch {
        // The order is placed; storage is only a convenience.
      }
      if (result.payUrl) window.location.assign(result.payUrl)
      else router.push(`/order/${result.token}`)
    } catch {
      setProblem({ error: 'The order did not go through. Check your internet connection and try again.' })
      setSending(false)
    }
  }

  const field = 'mt-1 w-full rounded-xl border bg-card2 px-3 py-2 outline-none focus:border-white'
  const border = (name: string) => (shownError(name) ? 'border-flame' : 'border-white/10')

  return (
    <form onSubmit={submit} onInput={typed} noValidate className="mt-3 grid gap-3 lg:grid-cols-[1fr_22rem]">
      <fieldset className="grid h-fit gap-3 rounded-2xl bg-card p-4 sm:grid-cols-2">
        <legend className="sr-only">Your details</legend>
        <p className="text-sm text-fog sm:col-span-2">All fields are required unless marked optional.</p>
        {collection && <div className="sm:col-span-2"><FulfilmentToggle value={fulfilment} onChange={setFulfilment} dark /></div>}
        <label className="block font-bold">Your name
          <input id="name" name="name" autoComplete="name" required defaultValue={saved.name} {...describe('name')} className={`${field} ${border('name')} font-normal`} />
          {message('name')}
        </label>
        <label className="block font-bold">Phone number
          <input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" required placeholder="07400 123456" defaultValue={saved.phone} {...describe('phone')} className={`${field} ${border('phone')} font-normal`} />
          {message('phone') ?? <span className="mt-1 block text-xs font-normal text-fog">The restaurant calls this number if needed.</span>}
        </label>
        <label className="block font-bold sm:col-span-2">Email
          <input id="email" name="email" type="email" inputMode="email" autoComplete="email" required placeholder="you@example.com" defaultValue={saved.email} {...describe('email')} className={`${field} ${border('email')} font-normal`} />
          {message('email') ?? <span className="mt-1 block text-xs font-normal text-fog">Your order updates go here.</span>}
        </label>
        {!pickUp && (
          <>
        <label className="block font-bold sm:col-span-2">Delivery address
          <textarea id="address" name="address" rows={2} autoComplete="street-address" required placeholder="Flat or house number, street, town" defaultValue={saved.address} {...describe('address')} className={`${field} ${border('address')} font-normal`} />
          {message('address')}
        </label>
        <label className="block font-bold">Postcode
          <input id="postcode" name="postcode" autoComplete="postal-code" required placeholder="M1 4BT" defaultValue={saved.postcode} {...describe('postcode')} className={`${field} ${border('postcode')} font-normal uppercase`} />
          {message('postcode')}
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
          <textarea name="note" defaultValue={saved.note} rows={2} maxLength={300} placeholder="Less spicy, ring the bell twice" className={`${field} border-white/10 font-normal`} />
        </label>
        <p className="flex items-center gap-2 rounded-xl bg-card2 px-3 py-2 text-sm sm:col-span-2">
          <HandCoins size={22} weight="duotone" className="shrink-0" aria-hidden />
          {card
            ? <span><strong>Pay online by card.</strong> You pay on Stripe&apos;s secure page after this step.{pickUp ? ` Collect from ${address || 'the restaurant'}.` : ''}</span>
            : <span><strong>{pickUp ? 'Pay on collection' : 'Cash on delivery'}.</strong> {pickUp ? `Collect from ${address || 'the restaurant'}.` : 'Pay when your food arrives.'}</span>}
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
          {!pickUp && <div className="flex justify-between"><dt>Delivery fee</dt><dd>{gbp(fee)}</dd></div>}
          <div className="flex justify-between border-t border-white/10 pt-2 text-lg font-extrabold"><dt>Total</dt><dd>{gbp(total)}</dd></div>
        </dl>
        <p role="alert" className="mt-2 text-sm font-bold text-flame empty:hidden">{(!problem?.field || problem.field === 'prices' || problem.field === 'wantedAt' ? problem?.error : '') || blocked}</p>
        <p className="mt-2 text-xs text-fog">Have a food allergy? Please call the restaurant before you order{restaurantPhone ? <>: <a href={`tel:${restaurantPhone}`} className="font-bold text-flame">{restaurantPhone}</a></> : ''}.</p>
        <button type="submit" disabled={sending || Boolean(blocked)} className="mt-2 w-full rounded-full bg-red text-white py-2.5 font-extrabold hover:bg-red-deep disabled:bg-card2 disabled:text-fog">
          {sending ? 'Placing your order…' : card ? 'Continue to payment' : 'Place order'}
        </button>
      </aside>
    </form>
  )
}

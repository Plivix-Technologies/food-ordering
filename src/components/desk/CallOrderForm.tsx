'use client'

import Link from 'next/link'
import { type FormEvent, useRef, useState } from 'react'
import { placeCallOrder } from '@/app/(desk)/orders/actions'
import { FulfilmentToggle } from '@/components/FulfilmentToggle'
import { gbp } from '@/lib/money'
import type { Fulfilment } from '@/lib/order'

type Section = { id: number; name: string; items: { id: number; name: string; price: number }[] }
type Props = { restaurantId: number; deliveryFee: number; minimumOrder: number; collection: boolean; sections: Section[] }

// Not crypto.randomUUID: that only exists on https.
const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('')

export function CallOrderForm({ restaurantId, deliveryFee, minimumOrder, collection, sections }: Props) {
  const [fulfilment, setFulfilment] = useState<Fulfilment>('delivery')
  const [query, setQuery] = useState('')
  const pickUp = fulfilment === 'collection'
  const fee = pickUp ? 0 : deliveryFee
  const [quantity, setQuantity] = useState<Record<number, number>>({})
  const [error, setError] = useState('')
  const [done, setDone] = useState('')
  const [sending, setSending] = useState(false)
  const requestId = useRef('')

  const lines = sections.flatMap((s) => s.items).filter((i) => quantity[i.id] > 0)
  const subtotal = lines.reduce((sum, i) => sum + i.price * quantity[i.id], 0)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const customer = Object.fromEntries(new FormData(event.currentTarget))
    setSending(true)
    setError('')
    requestId.current ||= newId()
    try {
      const result = await placeCallOrder({
        restaurantId,
        fulfilment,
        requestId: requestId.current,
        customer,
        lines: lines.map((i) => ({ id: i.id, quantity: quantity[i.id] })),
        expectedTotal: subtotal + fee,
      })
      if ('error' in result) setError(result.error)
      else setDone(result.code)
    } catch {
      setError('The order did not save. Check your connection and try again.')
    }
    setSending(false)
  }

  if (done) {
    return (
      <div className="card mt-4">
        <h2 className="text-2xl font-semibold">Order {done} is confirmed</h2>
        <Link href="/orders?status=confirmed" className="btn btn-brand mt-4">See confirmed orders</Link>
      </div>
    )
  }

  return (
    <form onSubmit={submit} className="mt-4 grid items-start gap-4 lg:grid-cols-[1fr_22rem]">
      <div className="card">
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search dishes" aria-label="Search dishes" className="input !mt-0 mb-2" />
        {sections.every((s) => s.items.length === 0) && <p className="text-muted">This restaurant has no dishes available.</p>}
        <div className="grid gap-x-6 xl:grid-cols-2">
          {sections.map((s) => ({ ...s, items: s.items.filter((i) => i.name.toLowerCase().includes(query.trim().toLowerCase()) || quantity[i.id] > 0) })).filter((s) => s.items.length > 0).map((s) => (
            <fieldset key={s.id} className="mt-2">
              <legend className="text-sm font-semibold">{s.name}</legend>
              {s.items.map((i) => (
                <label key={i.id} className="flex items-center gap-2 border-b border-line py-1 text-sm">
                  <span className="flex-1">{i.name}</span>
                  <span className="text-muted">{gbp(i.price)}</span>
                  <input type="number" min={0} max={50} step={1} inputMode="numeric" aria-label={`Quantity of ${i.name}`} value={quantity[i.id] || ''} placeholder="0"
                    onChange={(e) => setQuantity((q) => ({ ...q, [i.id]: Number(e.target.value) }))} className="input !mt-0 !min-h-8 !w-16 !py-1 text-center font-semibold" />
                </label>
              ))}
            </fieldset>
          ))}
        </div>
      </div>

      <div className="card space-y-2">
        {collection && <FulfilmentToggle value={fulfilment} onChange={setFulfilment} />}
        <label className="field">Caller name<input name="name" required className="input" /></label>
        <label className="field">Phone number<input name="phone" type="tel" required className="input" /></label>
        {!pickUp && (
          <>
            <label className="field">Delivery address<textarea name="address" rows={2} required className="input" /></label>
            <label className="field">Postcode<input name="postcode" required className="input" /></label>
          </>
        )}
        <label className="field">Note<textarea name="note" rows={2} maxLength={300} className="input" /></label>
        <dl className="border-t border-line pt-3 text-sm">
          <div className="flex justify-between"><dt>Food</dt><dd>{gbp(subtotal)}</dd></div>
          {!pickUp && <div className="flex justify-between"><dt>Delivery fee</dt><dd>{gbp(fee)}</dd></div>}
          <div className="flex justify-between text-lg font-semibold"><dt>{pickUp ? 'Pay on collection' : 'Cash on delivery'}</dt><dd>{gbp(subtotal + fee)}</dd></div>
        </dl>
        {!pickUp && lines.length > 0 && subtotal < minimumOrder && <p className="text-sm font-medium text-warn">Below this restaurant&apos;s minimum of {gbp(minimumOrder)}.</p>}
        <p role="alert" className="text-sm font-medium text-brand">{error}</p>
        <button disabled={sending || lines.length === 0} className="btn btn-brand h-11 w-full">{sending ? 'Saving…' : 'Confirm phone order'}</button>
      </div>
    </form>
  )
}

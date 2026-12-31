'use client'

import Link from 'next/link'
import { type FormEvent, useRef, useState } from 'react'
import { placeCallOrder } from '@/app/(agency)/agency/actions'

type Section = { id: number; name: string; items: { id: number; name: string; price: number }[] }
type Props = { restaurantId: number; deliveryFee: number; minimumOrder: number; sections: Section[] }

const rs = (n: number) => `Rs ${n.toLocaleString('en-PK')}`
const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('')

export function CallOrderForm({ restaurantId, deliveryFee, minimumOrder, sections }: Props) {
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
        requestId: requestId.current,
        customer,
        lines: lines.map((i) => ({ id: i.id, quantity: quantity[i.id] })),
        expectedTotal: subtotal + deliveryFee,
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
      <div className="mt-6 rounded-3xl bg-white p-6 shadow-soft">
        <h2 className="text-2xl">Order {done} is confirmed</h2>
        <Link href="/agency?tab=confirmed" className="mt-4 inline-block rounded-full bg-amber px-6 py-3 font-extrabold">See confirmed orders</Link>
      </div>
    )
  }

  const field = 'mt-1 w-full rounded-2xl border border-line bg-white px-4 py-2.5 font-normal outline-none focus:border-ink'
  return (
    <form onSubmit={submit} className="mt-6 grid gap-6 lg:grid-cols-[1fr_24rem]">
      <div className="space-y-5 rounded-3xl bg-white p-5 shadow-soft">
        {sections.map((s) => (
          <fieldset key={s.id}>
            <legend className="text-lg font-extrabold">{s.name}</legend>
            {s.items.map((i) => (
              <label key={i.id} className="flex items-center justify-between gap-3 border-b border-line py-2">
                <span className="flex-1">{i.name}</span>
                <span className="text-muted">{rs(i.price)}</span>
                <input type="number" min={0} max={50} step={1} inputMode="numeric" aria-label={`Quantity of ${i.name}`} value={quantity[i.id] || ''} placeholder="0"
                  onChange={(e) => setQuantity((q) => ({ ...q, [i.id]: Number(e.target.value) }))} className="w-20 rounded-xl border border-line px-3 py-2 text-center font-bold" />
              </label>
            ))}
          </fieldset>
        ))}
      </div>

      <div className="h-fit space-y-3 rounded-3xl bg-white p-5 shadow-soft">
        <label className="block font-bold">Caller name<input name="name" required className={field} /></label>
        <label className="block font-bold">Phone number<input name="phone" type="tel" required className={field} /></label>
        <label className="block font-bold">Delivery address<textarea name="address" rows={3} required className={field} /></label>
        <label className="block font-bold">Area or landmark<input name="area" className={field} /></label>
        <label className="block font-bold">Note<textarea name="note" rows={2} maxLength={300} className={field} /></label>
        <dl className="border-t border-line pt-3">
          <div className="flex justify-between"><dt>Food</dt><dd>{rs(subtotal)}</dd></div>
          <div className="flex justify-between"><dt>Delivery fee</dt><dd>{rs(deliveryFee)}</dd></div>
          <div className="flex justify-between text-xl font-extrabold"><dt>Tell the caller</dt><dd>{rs(subtotal + deliveryFee)}</dd></div>
        </dl>
        {lines.length > 0 && subtotal < minimumOrder && <p className="text-sm font-bold text-rust">Below this restaurant's minimum of {rs(minimumOrder)}.</p>}
        <p role="alert" className="text-sm font-bold text-rust">{error}</p>
        <button type="submit" disabled={sending || lines.length === 0} className="w-full rounded-full bg-amber py-3.5 font-extrabold hover:bg-amber-deep disabled:bg-cream disabled:text-muted">
          {sending ? 'Saving…' : 'Confirm phone order'}
        </button>
      </div>
    </form>
  )
}

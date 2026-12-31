'use client'

import { MagnifyingGlass, Minus, Plus } from '@phosphor-icons/react'
import { useEffect, useRef, useState } from 'react'
import { Picture } from './Picture'

export type MenuSection = {
  id: number
  name: string
  items: { id: number; name: string; description: string; price: number; available: boolean; image: { src: string; alt: string } | null }[]
}

type Props = { restaurantId: number; sections: MenuSection[]; deliveryFee: number; minimumOrder: number; open: boolean }

const rs = (n: number) => `Rs ${n.toLocaleString('en-PK')}`

export function Menu({ restaurantId, sections, deliveryFee, minimumOrder, open }: Props) {
  const [query, setQuery] = useState('')
  const [cart, setCart] = useState<Record<number, number>>({})
  const [loaded, setLoaded] = useState(false)
  const [cartInView, setCartInView] = useState(false)
  const cartRef = useRef<HTMLElement>(null)
  const key = `cart-${restaurantId}`

  useEffect(() => {
    try {
      setCart(JSON.parse(localStorage.getItem(key) || '{}'))
    } catch {
      setCart({})
    }
    setLoaded(true)
  }, [key])

  useEffect(() => {
    if (!loaded) return
    try {
      localStorage.setItem(key, JSON.stringify(cart))
    } catch {
      // The cart still works for this visit when storage is blocked.
    }
  }, [cart, key, loaded])

  // The floating "View order" bar steps aside once the order itself is on screen.
  useEffect(() => {
    if (!cartRef.current) return
    const observer = new IntersectionObserver(([entry]) => setCartInView(entry.isIntersecting))
    observer.observe(cartRef.current)
    return () => observer.disconnect()
  }, [])

  const change = (id: number, by: number) =>
    setCart((c) => {
      const next = { ...c, [id]: Math.max(0, (c[id] || 0) + by) }
      if (!next[id]) delete next[id]
      return next
    })

  const lines = sections.flatMap((s) => s.items).filter((i) => i.available && cart[i.id])
  const subtotal = lines.reduce((sum, i) => sum + i.price * cart[i.id], 0)
  const count = lines.reduce((sum, i) => sum + cart[i.id], 0)
  const visible = sections
    .map((s) => ({ ...s, items: s.items.filter((i) => `${i.name} ${i.description}`.toLowerCase().includes(query.toLowerCase())) }))
    .filter((s) => s.items.length)

  return (
    <>
      <nav aria-label="Menu categories" className="sticky top-0 z-10 border-y border-line bg-paper">
        <div className="no-scrollbar mx-auto flex max-w-6xl items-center gap-5 overflow-x-auto px-4 py-3">
          <label className="flex shrink-0 items-center gap-2 rounded-full border border-line bg-white px-3 py-1.5">
            <MagnifyingGlass size={16} aria-hidden />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search menu" aria-label="Search menu" className="w-32 bg-transparent text-sm outline-none" />
          </label>
          {visible.map((s) => (
            <a key={s.id} href={`#c${s.id}`} className="shrink-0 font-semibold hover:text-anar">{s.name}</a>
          ))}
        </div>
      </nav>

      <div className="mx-auto grid max-w-6xl gap-8 px-4 lg:grid-cols-[1fr_20rem]">
        <div>
          {visible.length === 0 && <p className="pt-8 text-muted">No dish matches this search.</p>}
          {visible.map((s) => (
            <section key={s.id} id={`c${s.id}`} className="scroll-mt-20 pt-8">
              <h2 className="text-2xl font-bold">{s.name}</h2>
              <ul className="mt-2 grid gap-x-8 md:grid-cols-2">
                {s.items.map((i) => (
                  <li key={i.id} className={`flex gap-4 border-b border-line py-4 ${i.available ? '' : 'opacity-55'}`}>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-bold">{i.name}</h3>
                      <p className="line-clamp-2 text-sm text-muted">{i.description}</p>
                      <p className="mt-2 font-semibold">{rs(i.price)}</p>
                    </div>
                    {i.image && <Picture image={i.image} name={i.name} className="size-24 rounded-lg" />}
                    {i.available ? (
                      <button type="button" onClick={() => change(i.id, 1)} aria-label={`Add ${i.name}`} className="grid size-10 shrink-0 place-items-center self-end rounded-full bg-anar text-white hover:bg-anar-dark">
                        <Plus size={20} weight="bold" />
                      </button>
                    ) : (
                      <span className="self-end text-sm font-semibold">Sold out</span>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <aside ref={cartRef} id="cart" aria-label="Your order" className="h-fit scroll-mt-20 rounded-2xl border border-line bg-white p-5 lg:sticky lg:top-20 lg:mt-8">
          <h2 className="text-xl font-bold">Your order</h2>
          {lines.length === 0 ? (
            <p className="mt-2 text-muted">Add a dish to start your order.</p>
          ) : (
            <>
              <ul className="mt-3 space-y-3">
                {lines.map((i) => (
                  <li key={i.id} className="flex items-center gap-2 text-sm">
                    <span className="flex-1">{i.name}</span>
                    <button type="button" onClick={() => change(i.id, -1)} aria-label={`Remove one ${i.name}`} className="rounded-full border border-line p-1"><Minus size={14} /></button>
                    <span className="w-5 text-center font-semibold">{cart[i.id]}</span>
                    <button type="button" onClick={() => change(i.id, 1)} aria-label={`Add one ${i.name}`} className="rounded-full border border-line p-1"><Plus size={14} /></button>
                  </li>
                ))}
              </ul>
              <dl className="mt-4 space-y-1 border-t border-line pt-3 text-sm">
                <div className="flex justify-between"><dt>Food</dt><dd>{rs(subtotal)}</dd></div>
                <div className="flex justify-between"><dt>Delivery</dt><dd>{rs(deliveryFee)}</dd></div>
                <div className="flex justify-between text-base font-bold"><dt>Total</dt><dd>{rs(subtotal + deliveryFee)}</dd></div>
              </dl>
              {subtotal < minimumOrder && <p className="mt-3 text-sm text-anar">Add {rs(minimumOrder - subtotal)} more to reach the minimum order.</p>}
              {!open && <p className="mt-3 text-sm text-anar">This restaurant is closed right now.</p>}
              <p className="mt-3 rounded-lg bg-paper p-3 text-sm">Online checkout is not ready yet.</p>
            </>
          )}
        </aside>
      </div>

      {count > 0 && !cartInView && (
        <a href="#cart" className="fixed inset-x-3 bottom-3 z-20 flex justify-between rounded-full bg-ink px-5 py-3 font-bold text-white lg:hidden">
          <span>View order ({count})</span>
          <span>{rs(subtotal + deliveryFee)}</span>
        </a>
      )}
    </>
  )
}

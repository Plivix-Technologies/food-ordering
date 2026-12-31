'use client'

import { MagnifyingGlass, Minus, Plus, ShoppingBag, Trash } from '@phosphor-icons/react'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { art } from '@/lib/art'
import { Picture } from './Picture'

export type MenuSection = {
  id: number
  name: string
  items: { id: number; name: string; description: string; price: number; available: boolean; image: { src: string; alt: string } | null }[]
}

type Props = { slug: string; restaurantId: number; sections: MenuSection[]; deliveryFee: number; minimumOrder: number; open: boolean }

const rs = (n: number) => `Rs ${n.toLocaleString('en-PK')}`

export function Menu({ slug, restaurantId, sections, deliveryFee, minimumOrder, open }: Props) {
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

  // Tell the header which order is in progress.
  useEffect(() => {
    if (!loaded) return
    const total = Object.values(cart).reduce((a, b) => a + b, 0)
    try {
      if (total) localStorage.setItem('last-cart', JSON.stringify({ slug, count: total }))
      else if (JSON.parse(localStorage.getItem('last-cart') || 'null')?.slug === slug) localStorage.removeItem('last-cart')
      window.dispatchEvent(new Event('cart-change'))
    } catch {
      // The header badge is a convenience only.
    }
  }, [cart, slug, loaded])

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

  const remove = (id: number) =>
    setCart((c) => {
      const next = { ...c }
      delete next[id]
      return next
    })

  const step = 'grid size-8 place-items-center rounded-full hover:bg-card2'

  return (
    <>
      <nav aria-label="Menu categories" className="pointer-events-none sticky top-[5.25rem] z-10 mx-auto max-w-7xl px-4 pt-3 sm:px-6">
        <div className="no-scrollbar pointer-events-auto mx-auto flex w-fit max-w-full items-center gap-1 overflow-x-auto rounded-full border border-white/12 bg-card/95 p-2 shadow-xl shadow-black/40 backdrop-blur">
          <label className="flex h-11 shrink-0 items-center gap-2 rounded-full bg-card2 px-4">
            <MagnifyingGlass size={17} aria-hidden />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search menu" aria-label="Search menu" className="w-28 bg-transparent text-sm outline-none sm:w-36" />
          </label>
          {visible.map((s) => (
            <a key={s.id} href={`#c${s.id}`} className="flex h-11 shrink-0 items-center rounded-full px-5 text-[15px] font-medium text-snow/80 hover:bg-white/8 hover:text-snow">{s.name}</a>
          ))}
        </div>
      </nav>

      <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-[1fr_23rem]">
        <div>
          {visible.length === 0 && <p className="pt-8 text-fog">No dish matches this search.</p>}
          {visible.map((s) => (
            <section key={s.id} id={`c${s.id}`} className="scroll-mt-20 pt-8">
              <h2 className="text-3xl">{s.name}</h2>
              <ul className="mt-4 grid gap-4 md:grid-cols-2">
                {s.items.map((i) => (
                  <li key={i.id} className={`flex gap-4 rounded-3xl bg-card p-3 shadow-lg shadow-black/30 ${i.available ? '' : 'opacity-60'}`}>
                    <Picture image={i.image} fallback={art(i.name, s.name)} className="size-28 shrink-0 rounded-2xl" />
                    <div className="flex min-w-0 flex-1 flex-col py-1">
                      <h3 className="font-bold leading-snug">{i.name}</h3>
                      <p className="line-clamp-2 text-sm text-fog">{i.description}</p>
                      <div className="mt-auto flex items-center justify-between pt-2">
                        <span className="text-lg font-extrabold">{rs(i.price)}</span>
                        {i.available ? (
                          <button type="button" onClick={() => change(i.id, 1)} aria-label={`Add ${i.name}`} className="grid size-10 place-items-center rounded-full bg-red text-white hover:bg-red-deep">
                            <Plus size={20} weight="bold" />
                          </button>
                        ) : (
                          <span className="text-sm font-bold">Sold out</span>
                        )}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <aside ref={cartRef} id="cart" aria-label="Your order" className="h-fit scroll-mt-20 rounded-3xl bg-card p-6 shadow-lg shadow-black/30 lg:sticky lg:top-40 lg:mt-8 lg:max-h-[calc(100vh-11rem)] lg:overflow-y-auto">
          <h2 className="text-2xl">Your order{count ? ` (${count})` : ''}</h2>
          {lines.length === 0 ? (
            <div className="py-8 text-center text-fog">
              <ShoppingBag size={44} weight="duotone" className="mx-auto mb-3 text-red" aria-hidden />
              Add a dish to start your order.
            </div>
          ) : (
            <>
              <ul className="mt-4 divide-y divide-white/10">
                {lines.map((i) => (
                  <li key={i.id} className="flex gap-3 py-4">
                    <Picture image={i.image} fallback={art(i.name)} className="size-16 shrink-0 rounded-xl" />
                    <div className="min-w-0 flex-1">
                      <div className="flex justify-between gap-2">
                        <span className="text-sm font-bold">{i.name}</span>
                        <button type="button" onClick={() => remove(i.id)} aria-label={`Remove ${i.name}`} className="h-fit text-fog hover:text-snow"><Trash size={18} /></button>
                      </div>
                      <p className="text-sm">{rs(i.price)}</p>
                      <div className="mt-1 inline-flex items-center gap-1 rounded-full border border-white/10">
                        <button type="button" onClick={() => change(i.id, -1)} aria-label={`One less ${i.name}`} className={step}><Minus size={14} weight="bold" /></button>
                        <span className="w-6 text-center text-sm font-bold">{cart[i.id]}</span>
                        <button type="button" onClick={() => change(i.id, 1)} aria-label={`One more ${i.name}`} className={step}><Plus size={14} weight="bold" /></button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
              <dl className="space-y-2 border-t border-white/10 pt-4">
                <div className="flex justify-between"><dt>Subtotal</dt><dd>{rs(subtotal)}</dd></div>
                <div className="flex justify-between"><dt>Delivery fee</dt><dd>{rs(deliveryFee)}</dd></div>
                <div className="flex justify-between border-t border-white/10 pt-3 text-xl font-extrabold"><dt>Total</dt><dd>{rs(subtotal + deliveryFee)}</dd></div>
              </dl>
              {subtotal < minimumOrder && <p className="mt-3 text-sm text-flame">Add {rs(minimumOrder - subtotal)} more to reach the minimum order.</p>}
              {!open && <p className="mt-3 text-sm text-flame">This restaurant is closed right now.</p>}
              {open && subtotal >= minimumOrder ? (
                <Link href={`/checkout/${slug}`} className="mt-4 block rounded-full bg-red text-white py-3.5 text-center font-extrabold hover:bg-red-deep">Checkout</Link>
              ) : (
                <button type="button" disabled className="mt-4 w-full rounded-full bg-card2 py-3 font-bold text-fog">Checkout</button>
              )}
            </>
          )}
        </aside>
      </div>

      {count > 0 && !cartInView && (
        <a href="#cart" className="fixed inset-x-3 bottom-3 z-20 flex justify-between rounded-full bg-red text-white px-6 py-4 font-extrabold shadow-lg shadow-black/30 lg:hidden">
          <span>View order ({count})</span>
          <span>{rs(subtotal + deliveryFee)}</span>
        </a>
      )}
    </>
  )
}

'use client'

import { MagnifyingGlass, Minus, Plus, ShoppingBag, Trash } from '@phosphor-icons/react'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { art } from '@/lib/art'
import { flyToCart } from '@/lib/fly'
import { gbp } from '@/lib/money'
import { cartLines, discountFor, type DishOptions, hasOptions } from '@/lib/order'
import { useFulfilment } from '@/lib/use-fulfilment'
import { FulfilmentToggle } from './FulfilmentToggle'
import { OptionPicker, type Pickable } from './OptionPicker'
import { Picture } from './Picture'

export type MenuSection = {
  id: number
  name: string
  items: { id: number; name: string; description: string; price: number; available: boolean; image: { src: string; alt: string } | null; options: DishOptions; allergens: string[] }[]
}

type Props = { slug: string; restaurantId: number; sections: MenuSection[]; deliveryFee: number; minimumOrder: number; open: boolean; collection: boolean; offerPercent: number; offerMinimum: number }


export function Menu({ slug, restaurantId, sections, deliveryFee, minimumOrder, open, collection, offerPercent, offerMinimum }: Props) {
  const [picking, setPicking] = useState<Pickable | null>(null)
  const [fulfilment, setFulfilment] = useFulfilment(restaurantId, collection)
  const pickUp = fulfilment === 'collection'
  const fee = pickUp ? 0 : deliveryFee
  const minimum = pickUp ? 0 : minimumOrder
  const [query, setQuery] = useState('')
  const [cart, setCart] = useState<Record<string, number>>({})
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

  const change = (id: string, by: number) =>
    setCart((c) => {
      const next = { ...c, [id]: Math.min(50, Math.max(0, (c[id] || 0) + by)) }
      if (!next[id]) delete next[id]
      return next
    })

  const lines = cartLines(cart, sections.flatMap((s) => s.items))
  const subtotal = lines.reduce((sum, l) => sum + l.price * l.quantity, 0)
  const count = lines.reduce((sum, l) => sum + l.quantity, 0)
  const discount = discountFor(subtotal, { offerPercent, offerMinimum })
  const visible = sections
    .map((s) => ({ ...s, items: s.items.filter((i) => `${i.name} ${i.description}`.toLowerCase().includes(query.toLowerCase())) }))
    .filter((s) => s.items.length)

  const remove = (id: string) =>
    setCart((c) => {
      const next = { ...c }
      delete next[id]
      return next
    })

  const step = 'grid size-7 place-items-center rounded-full hover:bg-card2'

  return (
    <>
      <nav aria-label="Menu categories" className="under-header pointer-events-none sticky top-[var(--header)] z-10 mx-auto max-w-7xl px-4 pt-1 sm:px-6">
        <div className="no-scrollbar pointer-events-auto mx-auto flex w-fit max-w-full items-center gap-1 overflow-x-auto rounded-full border border-white/12 bg-card/95 p-1 shadow-xl shadow-black/40 backdrop-blur">
          <label className="flex h-9 shrink-0 items-center gap-2 rounded-full bg-card2 px-3">
            <MagnifyingGlass size={17} aria-hidden />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search menu" aria-label="Search menu" className="w-28 bg-transparent text-sm outline-none sm:w-36" />
          </label>
          {visible.map((s) => (
            <a key={s.id} href={`#c${s.id}`} className="flex h-9 shrink-0 items-center rounded-full px-3.5 text-sm font-medium text-snow/80 hover:bg-white/8 hover:text-snow">{s.name}</a>
          ))}
        </div>
      </nav>

      <div className="mx-auto grid max-w-7xl gap-4 px-4 pb-6 sm:px-6 lg:grid-cols-[1fr_20rem]">
        <div>
          {visible.length === 0 && <p className="pt-4 text-fog">No dish matches this search.</p>}
          {visible.map((s) => (
            <section key={s.id} id={`c${s.id}`} className="scroll-mt-14 pt-4">
              <h2 className="text-xl">{s.name}</h2>
              <ul className="mt-2 grid gap-2 md:grid-cols-2">
                {s.items.map((i) => (
                  <li key={i.id} data-dish={i.id} className={`flex gap-3 rounded-2xl bg-card p-2 ${i.available ? '' : 'opacity-60'}`}>
                    <Picture reveal image={i.image} fallback={art(i.name, s.name)} className="size-20 shrink-0 rounded-xl" />
                    <div className="flex min-w-0 flex-1 flex-col">
                      <h3 className="font-bold leading-snug">{i.name}</h3>
                      <p className="line-clamp-1 text-sm text-fog">{i.description}</p>
                      {i.allergens.length > 0 && <p className="text-xs text-fog">Contains: {i.allergens.join(', ')}</p>}
                      <div className="mt-auto flex items-center justify-between pt-1">
                        <span className="font-extrabold">{i.options.sizes.length > 1 && <span className="text-xs font-medium text-fog">from </span>}{gbp(i.price)}</span>
                        {i.available ? (
                          <button type="button" onClick={(e) => {
                            if (hasOptions(i.options)) return setPicking(i)
                            change(String(i.id), 1)
                            flyToCart(e.currentTarget.closest('li')?.querySelector('img'))
                          }} aria-label={`Add ${i.name}`} className="grid size-8 place-items-center rounded-full bg-red text-white hover:bg-red-deep">
                            <Plus size={16} weight="bold" />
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

        <aside ref={cartRef} id="cart" aria-label="Your order" className="h-fit scroll-mt-14 rounded-2xl bg-card p-4 lg:sticky lg:top-32 lg:mt-4 lg:max-h-[calc(100vh-9rem)] lg:overflow-y-auto">
          <h2 className="text-xl">Your order{count ? ` (${count})` : ''}</h2>
          {collection && <div className="mt-2"><FulfilmentToggle value={fulfilment} onChange={setFulfilment} dark /></div>}
          {lines.length === 0 ? (
            <div className="py-3 text-center text-sm text-fog">
              <ShoppingBag size={28} weight="duotone" className="mx-auto mb-1 text-red" aria-hidden />
              Add a dish to start your order.
            </div>
          ) : (
            <>
              <ul className="mt-2 divide-y divide-white/10">
                {lines.map((l) => (
                  <li key={l.key} className="flex gap-2 py-2">
                    <Picture image={l.item.image} fallback={art(l.item.name)} className="size-10 shrink-0 rounded-lg" />
                    <div className="min-w-0 flex-1">
                      <div className="flex justify-between gap-2">
                        <span className="text-sm font-bold">{l.item.name}{l.label && <span className="block text-xs font-normal text-fog">{l.label}</span>}</span>
                        <button type="button" onClick={() => remove(l.key)} aria-label={`Remove ${l.item.name}`} className="h-fit text-fog hover:text-snow"><Trash size={18} /></button>
                      </div>
                      <div className="mt-1 flex items-center justify-between">
                        <div className="inline-flex items-center gap-1 rounded-full border border-white/10">
                          <button type="button" onClick={() => change(l.key, -1)} aria-label={`One less ${l.item.name}`} className={step}><Minus size={14} weight="bold" /></button>
                          <span className="w-6 text-center text-sm font-bold">{l.quantity}</span>
                          <button type="button" onClick={() => change(l.key, 1)} aria-label={`One more ${l.item.name}`} className={step}><Plus size={14} weight="bold" /></button>
                        </div>
                        <span className="text-sm">{gbp(l.price * l.quantity)}</span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
              <dl className="space-y-1 border-t border-white/10 pt-2 text-sm">
                <div className="flex justify-between"><dt>Subtotal</dt><dd>{gbp(subtotal)}</dd></div>
                {discount > 0 && <div className="flex justify-between text-flame"><dt>Offer, {offerPercent}% off</dt><dd>-{gbp(discount)}</dd></div>}
                {!pickUp && <div className="flex justify-between"><dt>Delivery fee</dt><dd>{gbp(fee)}</dd></div>}
                <div className="flex justify-between border-t border-white/10 pt-2 text-lg font-extrabold"><dt>Total</dt><dd>{gbp(subtotal - discount + fee)}</dd></div>
              </dl>
              {offerPercent > 0 && !discount && <p className="mt-2 text-sm text-flame">Add {gbp(offerMinimum - subtotal)} more for {offerPercent}% off.</p>}
              {subtotal < minimum && <p className="mt-2 text-sm text-flame">Add {gbp(minimum - subtotal)} more to reach the minimum order.</p>}
              {!open && <p className="mt-2 text-sm text-flame">This restaurant is closed right now.</p>}
              {open && subtotal >= minimum ? (
                <Link href={`/checkout/${slug}`} className="mt-2 block rounded-full bg-red text-white py-2.5 text-center font-extrabold hover:bg-red-deep">Checkout</Link>
              ) : (
                <button type="button" disabled className="mt-2 w-full rounded-full bg-card2 py-2.5 font-bold text-fog">Checkout</button>
              )}
            </>
          )}
        </aside>
      </div>

      {count > 0 && !cartInView && (
        <a href="#cart" className="fixed inset-x-3 bottom-3 z-20 flex justify-between rounded-full bg-red text-white px-5 py-3 font-extrabold shadow-lg shadow-black/30 lg:hidden">
          <span>View order ({count})</span>
          <span>{gbp(subtotal - discount + fee)}</span>
        </a>
      )}

      {picking && <OptionPicker dish={picking} onAdd={(key, quantity) => {
        change(key, quantity)
        flyToCart(document.querySelector<HTMLImageElement>(`[data-dish="${picking.id}"] img`))
      }} onClose={() => setPicking(null)} />}
    </>
  )
}

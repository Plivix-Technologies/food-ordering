'use client'

import { Check, Minus, Plus, ShoppingCart } from '@phosphor-icons/react'
import Link from 'next/link'
import { useState } from 'react'
import { flyToCart } from '@/lib/fly'
import { Picture } from './Picture'

export type Dish = {
  id: number
  name: string
  description: string
  price: string
  category: string
  restaurant: { id: number; name: string; slug: string }
  image: { src: string; alt: string } | null
  fallback: string
  choices: boolean
}

const PAGE = 10

/* Adds to the same saved order the restaurant page uses. */
function addToCart(dish: Dish, quantity: number) {
  try {
    const key = `cart-${dish.restaurant.id}`
    const cart: Record<number, number> = JSON.parse(localStorage.getItem(key) || '{}')
    cart[dish.id] = Math.min(50, (cart[dish.id] || 0) + quantity)
    localStorage.setItem(key, JSON.stringify(cart))
    localStorage.setItem('last-cart', JSON.stringify({ slug: dish.restaurant.slug, count: Object.values(cart).reduce((a, b) => a + b, 0) }))
    window.dispatchEvent(new Event('cart-change'))
    return true
  } catch {
    return false
  }
}

function Card({ dish }: { dish: Dish }) {
  const [quantity, setQuantity] = useState(1)
  const [added, setAdded] = useState(false)
  const href = `/restaurant/${dish.restaurant.slug}`
  const step = 'grid size-7 place-items-center rounded-full hover:bg-white/10'

  const add = (button: HTMLElement) => {
    // Without storage the order cannot be kept here, so open the menu instead.
    if (!addToCart(dish, quantity)) return window.location.assign(href)
    flyToCart(button.closest('li')?.querySelector('img'))
    setAdded(true)
    setQuantity(1)
    setTimeout(() => setAdded(false), 1800)
  }

  return (
    <li className="flex flex-col rounded-2xl bg-card p-2.5">
      <Picture reveal image={dish.image} fallback={dish.fallback} className="mb-2 h-24 w-full rounded-xl sm:h-28" />
      <h3 className="text-sm font-bold leading-snug"><Link href={href} className="hover:text-flame">{dish.name}</Link></h3>
      <p className="truncate text-xs text-fog">{dish.restaurant.name}</p>
      <p className="mt-1 font-extrabold">{dish.price}</p>
      {dish.choices ? (
        <Link href={href} className="mt-auto rounded-full bg-card2 py-1.5 text-center text-sm font-bold hover:bg-white/10">Choose options</Link>
      ) : (
      <div className="mt-auto flex flex-wrap items-center justify-between gap-1 pt-1.5">
        <span className="flex items-center rounded-full bg-card2">
          <button type="button" onClick={() => setQuantity((q) => Math.max(1, q - 1))} aria-label={`One less ${dish.name}`} className={step}><Minus size={13} weight="bold" /></button>
          <span className="w-5 text-center text-sm font-bold">{quantity}</span>
          <button type="button" onClick={() => setQuantity((q) => Math.min(50, q + 1))} aria-label={`One more ${dish.name}`} className={step}><Plus size={13} weight="bold" /></button>
        </span>
        <button type="button" onClick={(e) => add(e.currentTarget)} aria-label={`Add ${dish.name} to your order`} className="grid h-7 w-10 place-items-center rounded-full bg-leaf text-white hover:brightness-110">
          {added ? <Check size={18} weight="bold" /> : <ShoppingCart size={18} weight="bold" />}
        </button>
      </div>
      )}
      <p role="status" className="sr-only">{added ? `${dish.name} added to your order` : ''}</p>
    </li>
  )
}

export function DishBoard({ dishes, heading: Heading = 'h2' }: { dishes: Dish[]; heading?: 'h1' | 'h2' }) {
  const categories = [...new Set(dishes.map((d) => d.category))]
  const [category, setCategory] = useState('')
  const [limit, setLimit] = useState(PAGE)
  const matching = category ? dishes.filter((d) => d.category === category) : dishes
  const tab = (on: boolean) => `h-9 shrink-0 rounded-full px-3.5 text-sm ${on ? 'bg-snow font-semibold text-coal' : 'font-medium text-snow/80 hover:bg-white/8 hover:text-snow'}`
  const pick = (name: string) => {
    setCategory(name)
    setLimit(PAGE)
  }

  return (
    <section aria-labelledby="menu-title" className="pt-6">
      <Heading id="menu-title" className="text-2xl uppercase">Menu</Heading>
      <div className="no-scrollbar mt-2 flex w-fit max-w-full gap-1 overflow-x-auto rounded-full border border-white/12 bg-card p-1">
        {['', ...categories].map((name) => (
          <button key={name} type="button" aria-pressed={category === name} onClick={() => pick(name)} className={tab(category === name)}>{name || 'All'}</button>
        ))}
      </div>
      <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-5">
        {matching.slice(0, limit).map((d) => <Card key={d.id} dish={d} />)}
      </ul>
      {matching.length > limit && (
        <p className="mt-3 text-center">
          <button type="button" onClick={() => setLimit((n) => n + PAGE)} className="rounded-full border border-white/30 px-6 py-2 text-sm font-bold hover:border-white">Show more</button>
        </p>
      )}
    </section>
  )
}

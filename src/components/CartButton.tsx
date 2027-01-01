'use client'

import { ShoppingCart } from '@phosphor-icons/react'
import Link from 'next/link'
import { useEffect, useState } from 'react'

/* Header cart: remembers the restaurant you were last ordering from. */
export function CartButton() {
  const [cart, setCart] = useState<{ slug: string; count: number } | null>(null)

  useEffect(() => {
    const read = () => {
      try {
        setCart(JSON.parse(localStorage.getItem('last-cart') || 'null'))
      } catch {
        setCart(null)
      }
    }
    read()
    window.addEventListener('cart-change', read)
    return () => window.removeEventListener('cart-change', read)
  }, [])

  const count = cart?.count || 0
  return (
    <Link data-cart-button href={count ? `/restaurant/${cart!.slug}#cart` : '/#menu'} aria-label={`Your order, ${count} items`} className="flex h-9 items-center gap-2 rounded-full bg-snow px-3 text-sm font-semibold text-coal hover:bg-white sm:px-4">
      <ShoppingCart size={20} weight="bold" aria-hidden />
      <span className="hidden sm:inline">Your order</span>
      {count > 0 && <span key={count} className="count-pop grid h-6 min-w-6 place-items-center rounded-full bg-red px-1.5 text-xs font-bold text-white">{count}</span>}
    </Link>
  )
}

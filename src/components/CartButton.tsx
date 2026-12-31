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
    <Link href={count ? `/restaurant/${cart!.slug}#cart` : '/#restaurants'} aria-label={`Your order, ${count} items`} className="relative grid size-11 place-items-center rounded-full hover:bg-card2">
      <ShoppingCart size={24} />
      {count > 0 && <span className="absolute right-0 top-0 grid h-5 min-w-5 place-items-center rounded-full bg-red px-1 text-xs font-bold text-white">{count}</span>}
    </Link>
  )
}

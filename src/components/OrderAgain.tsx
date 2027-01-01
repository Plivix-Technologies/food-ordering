'use client'

import { ArrowClockwise } from '@phosphor-icons/react'
import { lineKey } from '@/lib/order'

/* Puts the same dishes back in the cart. The menu page drops anything no longer offered. */
export function OrderAgain({ restaurantId, slug, items }: { restaurantId: number; slug: string; items: { itemId: number; quantity: number; size?: string; extras?: string[] }[] }) {
  const again = () => {
    try {
      const cart = Object.fromEntries(items.map((i) => [lineKey(i.itemId, i.size, i.extras), i.quantity]))
      localStorage.setItem(`cart-${restaurantId}`, JSON.stringify(cart))
    } catch {
      // Without storage the menu simply opens with an empty order.
    }
    window.location.assign(`/restaurant/${slug}#cart`)
  }
  return (
    <button type="button" onClick={again} className="inline-flex items-center gap-2 rounded-full bg-red px-6 py-2.5 font-extrabold text-white hover:bg-red-deep">
      <ArrowClockwise size={18} weight="bold" aria-hidden />Order again
    </button>
  )
}

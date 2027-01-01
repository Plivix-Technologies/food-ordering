'use client'

import { ArrowClockwise } from '@phosphor-icons/react'
import { emptyCarts } from '@/lib/cart'

/* Back to the same menu with an empty cart, so the customer chooses afresh. */
export function OrderAgain({ slug }: { slug: string }) {
  const again = () => {
    try {
      emptyCarts(localStorage)
    } catch {
      // Without storage there is no cart to empty.
    }
    window.location.assign(`/restaurant/${slug}`)
  }
  return (
    <button type="button" onClick={again} className="inline-flex items-center gap-2 rounded-full bg-red px-6 py-2.5 font-extrabold text-white hover:bg-red-deep">
      <ArrowClockwise size={18} weight="bold" aria-hidden />Order again
    </button>
  )
}

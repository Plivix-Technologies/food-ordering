'use client'

import { Receipt } from '@phosphor-icons/react'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { type LastOrder as Saved, readLastOrder } from '@/lib/cart'

/* A returning visitor's way back to their latest order. It links to the menu and never refills the cart. */
export function LastOrder() {
  const [order, setOrder] = useState<Saved | null>(null)

  useEffect(() => {
    try {
      setOrder(readLastOrder(localStorage.getItem('last-order')))
    } catch {
      // Without storage there is nothing to show.
    }
  }, [])

  if (!order) return null
  return (
    <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl bg-card px-4 py-2.5 text-sm">
      <Receipt size={20} weight="duotone" className="text-flame" aria-hidden />
      <p className="min-w-0 flex-1">Your last order was from <strong>{order.restaurant}</strong></p>
      <Link href={`/order/${order.token}`} className="rounded-full border border-white/20 px-3 py-1.5 font-bold hover:border-white">View order</Link>
      <Link href={`/restaurant/${order.slug}`} className="rounded-full bg-red px-3 py-1.5 font-bold text-white hover:bg-red-deep">Order from them again</Link>
    </div>
  )
}

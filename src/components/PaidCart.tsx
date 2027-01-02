'use client'

import { useEffect } from 'react'
import { emptyCarts } from '@/lib/cart'

/* A card order keeps the cart until the money is in; then this empties it, once. */
export function PaidCart({ token }: { token: string }) {
  useEffect(() => {
    try {
      if (localStorage.getItem('pay-token') !== token) return
      emptyCarts(localStorage)
      localStorage.removeItem('pay-token')
      window.dispatchEvent(new Event('cart-change'))
    } catch {
      // Storage is only a convenience.
    }
  }, [token])
  return null
}

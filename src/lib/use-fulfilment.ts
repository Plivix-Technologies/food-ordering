'use client'

import { useEffect, useState } from 'react'
import { type Fulfilment, readFulfilment } from './order'

// The visitor's choice, carried from the menu to the checkout for the same restaurant.
export function useFulfilment(restaurantId: number, offered: boolean) {
  const [choice, setChoice] = useState<Fulfilment>('delivery')
  const key = `fulfilment-${restaurantId}`
  useEffect(() => {
    try {
      setChoice(readFulfilment(localStorage.getItem(key)))
    } catch {
      // Storage blocked: delivery until the visitor chooses.
    }
  }, [key])
  const choose = (value: Fulfilment) => {
    setChoice(value)
    try {
      localStorage.setItem(key, value)
    } catch {
      // The choice still holds on this page.
    }
  }
  return [offered ? choice : 'delivery', choose] as const
}

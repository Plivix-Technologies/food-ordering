'use client'

import { useEffect } from 'react'

/* A full postcode used to search is filled in again at checkout. */
export function RememberPostcode({ value }: { value: string }) {
  useEffect(() => {
    try {
      localStorage.setItem('searched-postcode', JSON.stringify(value))
    } catch {
      // Storage is only a convenience.
    }
  }, [value])
  return null
}

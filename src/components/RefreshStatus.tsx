'use client'

import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

/* Keeps the order status current while the page is open. */
export function RefreshStatus() {
  const router = useRouter()
  useEffect(() => {
    const timer = setInterval(() => document.visibilityState === 'visible' && router.refresh(), 30_000)
    return () => clearInterval(timer)
  }, [router])
  return null
}

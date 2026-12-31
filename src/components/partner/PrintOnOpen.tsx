'use client'

import { useEffect } from 'react'

export function PrintOnOpen() {
  useEffect(() => {
    // Wait for the fonts so the receipt does not print half drawn.
    void document.fonts.ready.then(() => window.print())
  }, [])

  return (
    <p className="p-4 text-center print:hidden">
      <button type="button" onClick={() => window.print()} className="btn btn-brand">Print</button>
    </p>
  )
}

import type { Metadata } from 'next'
import React from 'react'
import '@/components/panel/panel.css'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Restaurant panel', robots: { index: false } }

export default function PartnerLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}

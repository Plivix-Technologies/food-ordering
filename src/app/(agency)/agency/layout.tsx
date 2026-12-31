import type { Metadata } from 'next'
import Link from 'next/link'
import React from 'react'
import { PhonePlus, Receipt, SignOut } from '@phosphor-icons/react/dist/ssr'
import '../../(frontend)/styles.css'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Agency orders', robots: { index: false } }

export default function AgencyLayout({ children }: { children: React.ReactNode }) {
  const link = 'flex items-center gap-2 rounded-full px-4 py-2 font-bold hover:bg-white/10'
  return (
    <html lang="en">
      <body>
        <header className="bg-ink text-white">
          <nav aria-label="Agency" className="mx-auto flex max-w-7xl flex-wrap items-center gap-2 px-4 py-3 sm:px-6">
            <Link href="/agency" className="mr-auto text-xl font-extrabold">Order desk</Link>
            <Link href="/agency" className={link}><Receipt size={20} aria-hidden />Orders</Link>
            <Link href="/agency/new" className={link}><PhonePlus size={20} aria-hidden />Phone order</Link>
            <a href="/admin" className={link}>Menus and settings</a>
            <a href="/admin/logout" className={link}><SignOut size={20} aria-hidden />Sign out</a>
          </nav>
        </header>
        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">{children}</main>
      </body>
    </html>
  )
}

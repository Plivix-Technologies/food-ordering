import type { Metadata } from 'next'
import Link from 'next/link'
import React from 'react'
import { MagnifyingGlass } from '@phosphor-icons/react/dist/ssr'
import { getHome } from '@/lib/data'
import './styles.css'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const home = await getHome()
  return { title: home.brandName, description: home.intro || undefined }
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const home = await getHome()
  return (
    <html lang="en">
      <body>
        <header className="border-b border-line bg-paper">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-4">
            <Link href="/" className="font-display text-2xl font-extrabold text-anar">
              {home.brandName}
            </Link>
            <form action="/" role="search" className="order-last flex w-full items-center gap-2 rounded-full border border-line bg-white px-4 py-2 sm:order-none sm:ml-auto sm:w-80">
              <MagnifyingGlass size={18} className="text-muted" aria-hidden />
              <input name="q" aria-label="Search restaurants" placeholder="Search restaurants" className="w-full bg-transparent outline-none" />
            </form>
            {home.orderPhone ? (
              <a href={`tel:${home.orderPhone}`} className="ml-auto font-semibold sm:ml-0">
                Call to order: {home.orderPhone}
              </a>
            ) : null}
          </div>
        </header>
        <main>{children}</main>
        <footer className="mt-16">
          <div className="weave" aria-hidden />
          <p className="mx-auto max-w-6xl px-4 py-8 text-sm text-muted">
            {home.brandName}. Restaurants deliver your order, and you pay cash on delivery.
          </p>
        </footer>
      </body>
    </html>
  )
}

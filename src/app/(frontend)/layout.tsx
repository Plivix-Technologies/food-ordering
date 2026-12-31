import type { Metadata } from 'next'
import Link from 'next/link'
import React from 'react'
import { ForkKnife, MagnifyingGlass, Phone } from '@phosphor-icons/react/dist/ssr'
import { CartButton } from '@/components/CartButton'
import { getCuisines, getHome } from '@/lib/data'
import './styles.css'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const home = await getHome()
  return { title: home.brandName, description: home.intro || undefined }
}

const nav = [
  ['Home', '/'],
  ['Menu', '/#menu'],
  ['Restaurants', '/#restaurants'],
  ['How it works', '/#how'],
]

function Logo({ name }: { name: string }) {
  return (
    <Link href="/" className="flex items-center gap-2 text-2xl font-extrabold tracking-tight">
      <span className="grid size-10 place-items-center rounded-full bg-red text-white"><ForkKnife size={22} weight="fill" aria-hidden /></span>
      {name}
    </Link>
  )
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [home, cuisines] = await Promise.all([getHome(), getCuisines()])
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body className="site">
        <header className="border-b border-white/10 bg-coal">
          <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-4 sm:px-6">
            <Logo name={home.brandName} />
            <nav aria-label="Main" className="mx-auto hidden gap-8 font-semibold md:flex">
              {nav.map(([label, href]) => <Link key={href} href={href} className="hover:text-flame">{label}</Link>)}
            </nav>
            <div className="ml-auto flex items-center gap-1 md:ml-0">
              <Link href="/#search" aria-label="Search" className="grid size-11 place-items-center rounded-full hover:bg-card2"><MagnifyingGlass size={24} /></Link>
              <CartButton />
              {home.orderPhone ? (
                <a href={`tel:${home.orderPhone}`} className="ml-2 flex items-center gap-2 rounded-full border border-white/25 px-4 py-2.5 text-sm font-bold hover:border-white">
                  <Phone size={18} weight="fill" aria-hidden /><span className="hidden sm:inline">{home.orderPhone}</span><span className="sm:hidden">Call</span>
                </a>
              ) : null}
            </div>
          </div>
        </header>
        <main>{children}</main>
        <footer className="border-t border-white/10 bg-[#0d0d10] text-snow">
          <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
            <div>
              <Logo name={home.brandName} />
              <p className="mt-4 max-w-xs text-white/70">Restaurants cook and deliver your order. You pay cash when it arrives.</p>
            </div>
            <div>
              <h3 className="font-bold">Explore</h3>
              <ul className="mt-3 space-y-2 text-white/70">
                {nav.map(([label, href]) => <li key={href}><Link href={href} className="hover:text-flame">{label}</Link></li>)}
              </ul>
            </div>
            <div>
              <h3 className="font-bold">Cuisines</h3>
              <ul className="mt-3 space-y-2 text-white/70">
                {cuisines.slice(0, 6).map((c) => <li key={c.id}><Link href={`/?cuisine=${c.slug}#restaurants`} className="hover:text-flame">{c.name}</Link></li>)}
              </ul>
            </div>
            <div>
              <h3 className="font-bold">Order by phone</h3>
              <p className="mt-3 text-white/70">{home.orderPhone || 'Order online any time the restaurant is open.'}</p>
            </div>
          </div>
          <p className="border-t border-white/15 py-5 text-center text-sm text-white/60">© {new Date().getFullYear()} {home.brandName}</p>
        </footer>
      </body>
    </html>
  )
}

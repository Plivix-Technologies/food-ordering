import type { Metadata } from 'next'
import Link from 'next/link'
import React from 'react'
import { ForkKnife, Phone } from '@phosphor-icons/react/dist/ssr'
import { CartButton } from '@/components/CartButton'
import { SiteNav } from '@/components/SiteNav'
import { Motion } from '@/components/Motion'
import { getCuisines, getHome } from '@/lib/data'
import { mailOn } from '@/lib/mail'
import { stripeOn } from '@/lib/stripe'
import './styles.css'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const home = await getHome()
  return { title: home.brandName, description: home.intro || undefined }
}

const nav = [
  ['Home', '/'],
  ['Menu', '/menu'],
  ['Restaurants', '/restaurants'],
  ['How it works', '/how-it-works'],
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
  const links = mailOn() ? [...nav, ['My orders', '/my-orders']] : nav
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body className="site">
        <a href="#content" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-full focus:bg-snow focus:px-4 focus:py-2 focus:font-bold focus:text-coal">Skip to content</a>
        {/* A floating pill that stays with the visitor while the page scrolls under it. */}
        <header className="pointer-events-none sticky top-0 z-30 flex items-center justify-center px-3 py-1.5 md:h-16 md:py-0 sm:px-6">
          <div className="pointer-events-auto flex w-full flex-wrap items-center gap-x-2 gap-y-1 rounded-3xl border border-white/12 bg-card/95 p-1 shadow-xl shadow-black/40 backdrop-blur md:w-auto md:flex-nowrap md:rounded-full">
            <Link href="/" className="flex items-center gap-2.5 pr-2 font-extrabold tracking-tight">
              <span className="grid size-9 place-items-center rounded-full bg-red text-white"><ForkKnife size={18} weight="fill" aria-hidden /></span>
              {home.brandName}
            </Link>
            <SiteNav links={links} />
            <div className="ml-auto flex items-center gap-2 md:ml-0">
              {home.orderPhone ? (
                <a href={`tel:${home.orderPhone}`} aria-label={`Call ${home.orderPhone}`} title={home.orderPhone} className="grid size-9 place-items-center rounded-full border border-white/20 hover:border-white">
                  <Phone size={20} weight="fill" aria-hidden />
                </a>
              ) : null}
              <CartButton />
            </div>
          </div>
        </header>
        <main id="content" tabIndex={-1} className="outline-none">{children}</main>
        <Motion />
        <footer className="border-t border-white/10 bg-[#0d0d10] text-snow">
          <div className="mx-auto grid max-w-7xl grid-cols-2 gap-4 px-4 py-6 text-sm sm:px-6 lg:grid-cols-4">
            <div>
              <Logo name={home.brandName} />
              <p className="mt-2 max-w-xs text-white/70">Order for delivery or collection and {stripeOn() ? 'pay securely online' : 'pay in cash'}.</p>
            </div>
            <div>
              <h3 className="font-bold">Explore</h3>
              <ul className="mt-1.5 space-y-0.5 text-white/70">
                {links.map(([label, href]) => <li key={href}><Link href={href} className="hover:text-flame">{label}</Link></li>)}
              </ul>
            </div>
            <div>
              <h3 className="font-bold">Cuisines</h3>
              <ul className="mt-1.5 space-y-0.5 text-white/70">
                {cuisines.slice(0, 6).map((c) => <li key={c.id}><Link href={`/restaurants?cuisine=${c.slug}`} className="hover:text-flame">{c.name}</Link></li>)}
              </ul>
            </div>
            <div>
              <h3 className="font-bold">Need help?</h3>
              <p className="mt-1.5 text-white/70">{home.orderPhone || 'Order online any time the restaurant is open.'}</p>
            </div>
          </div>
          <p className="border-t border-white/15 py-2.5 text-center text-sm text-white/60">© {new Date().getFullYear()} {home.brandName}</p>
        </footer>
      </body>
    </html>
  )
}

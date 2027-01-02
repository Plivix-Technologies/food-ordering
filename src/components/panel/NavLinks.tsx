'use client'

import { BookOpenText, Calculator, ChartBar, Star, CookingPot, CreditCard, FileText, GearSix, Globe, House, Phone, Receipt, Storefront, UsersThree } from '@phosphor-icons/react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

const icons = { home: House, orders: Receipt, menu: BookOpenText, settings: GearSix, restaurants: Storefront, website: Globe, cuisines: CookingPot, staff: UsersThree, phone: Phone, reports: ChartBar, reviews: Star, agreement: FileText, payments: CreditCard, statements: Calculator }
export type NavItem = { label: string; href: string; icon: keyof typeof icons }

export function NavLinks({ items }: { items: NavItem[] }) {
  const path = usePathname()
  return (
    <nav aria-label="Panel" className="flex gap-1 overflow-x-auto md:flex-col">
      {items.map(({ label, href, icon }, i) => {
        const Icon = icons[icon]
        // The first item is the panel root, which every other path also starts with.
        const on = i === 0 ? path === href : path.startsWith(href)
        return (
          <Link key={href} href={href} aria-current={on ? 'page' : undefined} className={`flex shrink-0 items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-sm font-medium ${on ? 'bg-white/12 text-white' : 'text-white/70 hover:bg-white/6 hover:text-white'}`}>
            <Icon size={19} weight={on ? 'fill' : 'regular'} aria-hidden />{label}
          </Link>
        )
      })}
    </nav>
  )
}

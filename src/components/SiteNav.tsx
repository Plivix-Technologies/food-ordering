'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

/* The website's pages. On a phone they sit in their own row under the name. */
export function SiteNav({ links }: { links: string[][] }) {
  const path = usePathname()
  return (
    <nav aria-label="Main" className="no-scrollbar order-last flex w-full items-center justify-between overflow-x-auto md:order-none md:mx-2 md:w-auto md:justify-start lg:mx-6">
      {links.map(([label, href]) => {
        const here = path === href
        return (
          <Link key={href} href={href} aria-current={here ? 'page' : undefined} className={`shrink-0 rounded-full px-3 py-1.5 text-sm md:py-2 md:text-[15px] lg:px-4 ${here ? 'bg-white/10 font-semibold text-snow' : 'font-medium text-snow/80 hover:bg-white/8 hover:text-snow'}`}>
            {label}
          </Link>
        )
      })}
    </nav>
  )
}

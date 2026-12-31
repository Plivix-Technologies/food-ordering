import type { ReactNode } from 'react'
import { SignOut } from '@phosphor-icons/react/dist/ssr'
import { NavLinks, type NavItem } from './NavLinks'

/* The frame every panel uses: a dark sidebar, and the page in a light rounded sheet inside it. */
export function Shell({ title, subtitle, nav, who, signOut, children }: { title: string; subtitle: string; nav: NavItem[]; who: { name: string; email: string }; signOut: () => Promise<void>; children: ReactNode }) {
  return (
    <div className="min-h-screen md:flex md:p-2">
      <aside className="flex shrink-0 flex-col gap-4 p-3 text-white md:sticky md:top-2 md:h-[calc(100vh-1rem)] md:w-60">
        <div className="flex items-center gap-3 px-2">
          <span className="grid size-10 place-items-center rounded-xl bg-brand text-lg font-bold">{title.slice(0, 1).toUpperCase()}</span>
          <span className="min-w-0"><span className="block truncate font-semibold">{title}</span><span className="block text-xs text-white/60">{subtitle}</span></span>
        </div>
        <NavLinks items={nav} />
        <div className="flex items-center gap-3 rounded-xl px-2 py-2 md:mt-auto">
          <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{who.name}</span><span className="block truncate text-xs text-white/60">{who.email}</span></span>
          <form action={signOut}><button aria-label="Sign out" title="Sign out" className="grid size-9 cursor-pointer place-items-center rounded-lg hover:bg-white/10"><SignOut size={18} /></button></form>
        </div>
      </aside>
      <main className="min-h-screen min-w-0 flex-1 rounded-t-2xl bg-page p-4 sm:p-8 md:min-h-[calc(100vh-1rem)] md:rounded-2xl">{children}</main>
    </div>
  )
}

export function PageHead({ title, note, children }: { title: string; note?: string; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
        {note ? <p className="mt-1 text-sm text-muted">{note}</p> : null}
      </div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  )
}

import type { ReactNode } from 'react'
import { SignOut } from '@phosphor-icons/react/dist/ssr'
import { NavLinks, type NavItem } from './NavLinks'

/* The frame every panel uses: a dark sidebar, and the page in a light rounded sheet inside it. */
export function Shell({ title, subtitle, nav, who, signOut, children }: { title: string; subtitle: string; nav: NavItem[]; who: { name: string; email: string }; signOut: () => Promise<void>; children: ReactNode }) {
  return (
    <div className="min-h-screen md:flex md:p-1.5">
      <aside className="print:hidden flex shrink-0 flex-col gap-2 p-2 text-white md:sticky md:top-1.5 md:h-[calc(100vh-0.75rem)] md:w-52">
        <div className="flex items-center gap-3 px-2">
          <span className="grid size-8 place-items-center rounded-lg bg-brand font-bold">{title.slice(0, 1).toUpperCase()}</span>
          <span className="min-w-0"><span className="block truncate font-semibold">{title}</span><span className="block text-xs text-white/60">{subtitle}</span></span>
        </div>
        <NavLinks items={nav} />
        <div className="flex items-center gap-2 rounded-xl px-2 py-1 md:mt-auto">
          <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{who.name}</span><span className="block truncate text-xs text-white/60">{who.email}</span></span>
          <form action={signOut}><button aria-label="Sign out" title="Sign out" className="grid size-9 cursor-pointer place-items-center rounded-lg hover:bg-white/10"><SignOut size={18} /></button></form>
        </div>
      </aside>
      <main className="min-h-screen min-w-0 flex-1 rounded-t-xl bg-page p-3 md:min-h-[calc(100vh-0.75rem)] md:rounded-xl">{children}</main>
    </div>
  )
}

export function PageHead({ title, note, children }: { title: string; note?: string; children?: ReactNode }) {
  return (
    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
        {note ? <p className="text-xs text-muted">{note}</p> : null}
      </div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  )
}

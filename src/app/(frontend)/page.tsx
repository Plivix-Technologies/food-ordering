import Link from 'next/link'
import { ArrowRight, HandCoins, MagnifyingGlass, Moped, Storefront, UserCircle } from '@phosphor-icons/react/dist/ssr'
import { Picture } from '@/components/Picture'
import { RestaurantCard } from '@/components/RestaurantCard'
import { art } from '@/lib/art'
import { getCuisines, getDishes, getHome, getRestaurants, picture, rs } from '@/lib/data'
import { isOpen } from '@/lib/hours'

type Params = { q?: string; cuisine?: string; open?: string }

/* eslint-disable @next/next/no-img-element */
function HeroArt() {
  return (
    <div aria-hidden className="relative mx-auto aspect-square w-full max-w-[30rem]">
      <div className="absolute inset-[6%] rounded-full bg-gradient-to-br from-[#ffd98a] to-amber" />
      <img src="/food/drink.webp" alt="" className="absolute right-[10%] top-[8%] w-[38%] rotate-6 drop-shadow-2xl" />
      <img src="/food/fries.webp" alt="" className="absolute left-[8%] top-[14%] w-[40%] -rotate-12 drop-shadow-2xl" />
      <img src="/food/burger.webp" alt="" className="absolute bottom-[8%] left-[18%] w-[64%] drop-shadow-2xl" />
      <img src="/food/drumstick.webp" alt="" className="absolute bottom-[6%] right-0 w-[28%] rotate-12 drop-shadow-2xl" />
      <p className="absolute -top-1 left-[36%] -rotate-12 font-hand text-3xl leading-none">Fresh &amp; tasty</p>
    </div>
  )
}

const steps = [
  [Storefront, 'Pick a restaurant', 'Open any menu and add the dishes you want.'],
  [UserCircle, 'Tell us where', 'Your name, phone number and address. No account needed.'],
  [HandCoins, 'Pay on delivery', 'The restaurant brings your food and you pay in cash.'],
] as const

export default async function Home({ searchParams }: { searchParams: Promise<Params> }) {
  const { q = '', cuisine = '', open = '' } = await searchParams
  const [home, cuisines, restaurants, dishes] = await Promise.all([getHome(), getCuisines(), getRestaurants(), getDishes()])
  const filtering = Boolean(q || cuisine || open)
  const term = String(q).toLowerCase()
  const shown = restaurants
    .filter(
      (r) =>
        r.name.toLowerCase().includes(term) &&
        (!cuisine || (r.cuisines || []).some((c) => typeof c === 'object' && c.slug === cuisine)) &&
        (!open || isOpen(r)),
    )
    .sort((a, b) => Number(b.featured) - Number(a.featured))
  const banner = picture(home.bannerImage)
  const promo = picture(home.promoImage)
  const link = (next: Params) => {
    const s = new URLSearchParams(Object.entries({ q, cuisine, open, ...next }).filter(([, v]) => v) as [string, string][])
    return s.size ? `/?${s}#restaurants` : '/#restaurants'
  }
  const chip = (on: boolean) => `rounded-full border px-5 py-2 text-sm font-bold ${on ? 'border-ink bg-ink text-white' : 'border-line bg-white hover:border-ink'}`

  return (
    <>
      {!filtering && (
        <section className="bg-gradient-to-br from-paper via-cream to-[#fbe2ae]">
          <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:py-14">
            <div>
              <h1 className="max-w-xl text-5xl leading-[1.04] sm:text-7xl">{home.headline}</h1>
              <p className="mt-5 max-w-md text-lg text-muted">{home.intro}</p>
              <form id="search" action="/" role="search" className="mt-8 flex max-w-lg scroll-mt-24 items-center gap-3 rounded-full bg-white p-2 pl-5 shadow-soft">
                <MagnifyingGlass size={22} aria-hidden />
                <input name="q" aria-label="Search restaurants" placeholder="Search restaurants" className="w-full bg-transparent py-2 outline-none" />
                <button aria-label="Search" className="grid size-12 shrink-0 place-items-center rounded-full bg-amber hover:bg-amber-deep"><ArrowRight size={22} weight="bold" /></button>
              </form>
              <ul className="mt-8 flex flex-wrap gap-x-8 gap-y-3 text-sm font-semibold">
                <li className="flex items-center gap-2"><Moped size={26} weight="duotone" aria-hidden />Delivered by the restaurant</li>
                <li className="flex items-center gap-2"><HandCoins size={26} weight="duotone" aria-hidden />Cash on delivery</li>
                <li className="flex items-center gap-2"><UserCircle size={26} weight="duotone" aria-hidden />No account needed</li>
              </ul>
            </div>
            {banner ? <Picture image={banner} fallback="/food/burger.webp" className="aspect-[4/3] w-full rounded-[2.5rem] shadow-soft" /> : <HeroArt />}
          </div>
        </section>
      )}

      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <section id="categories" aria-label="Categories" className="scroll-mt-4 pt-10">
          <ul className="no-scrollbar flex gap-5 overflow-x-auto pb-3 lg:justify-between">
            {cuisines.map((c) => (
              <li key={c.id} className="shrink-0">
                <Link href={link({ cuisine: cuisine === c.slug ? '' : c.slug || '' })} aria-current={cuisine === c.slug || undefined} className="group block w-32 text-center">
                  <Picture image={picture(c.image)} fallback={art(c.name)} className={`mx-auto size-28 rounded-full ring-4 transition group-hover:scale-105 ${cuisine === c.slug ? 'ring-amber' : 'ring-transparent'}`} />
                  <span className="mt-3 block font-bold">{c.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {!filtering && dishes.length > 0 && (
          <section aria-labelledby="dishes" className="pt-14">
            <h2 id="dishes" className="text-4xl">Dishes to try</h2>
            <ul className="mt-6 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
              {dishes.map((d) => {
                const r = typeof d.restaurant === 'object' ? d.restaurant : null
                if (!r) return null
                return (
                  <li key={d.id}>
                    <Link href={`/restaurant/${r.slug}`} className="group flex h-full flex-col overflow-hidden rounded-3xl bg-white shadow-soft transition hover:-translate-y-1">
                      <Picture image={picture(d.image)} fallback={art(d.name)} className="aspect-[4/3] w-full" />
                      <span className="flex grow flex-col p-4">
                        <span className="font-bold leading-snug group-hover:text-rust">{d.name}</span>
                        <span className="text-sm text-muted">{r.name}</span>
                        <span className="mt-auto flex items-center justify-between pt-3">
                          <span className="text-lg font-extrabold">{rs(d.price)}</span>
                          <span aria-hidden className="grid size-9 place-items-center rounded-full bg-amber"><ArrowRight size={18} weight="bold" /></span>
                        </span>
                      </span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </section>
        )}

        <section id="restaurants" aria-labelledby="all-title" className="scroll-mt-4 pt-14">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="all-title" className="text-4xl">{filtering ? 'Results' : 'Restaurants'}</h2>
            <div className="flex gap-2">
              <Link href={link({ open: open ? '' : '1' })} className={chip(Boolean(open))}>Open now</Link>
              {filtering && <Link href="/#restaurants" className={chip(false)}>Clear filters</Link>}
            </div>
          </div>
          {shown.length === 0 ? (
            <p className="mt-6 text-muted">No restaurant matches this. Clear the filters to see all of them.</p>
          ) : (
            <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {shown.map((r) => <RestaurantCard key={r.id} restaurant={r} />)}
            </div>
          )}
        </section>

        {home.promoTitle && (
          <section className="mt-16 grid items-center gap-6 overflow-hidden rounded-[2.5rem] bg-gradient-to-r from-cream to-[#fbd791] p-8 sm:p-12 md:grid-cols-[1.2fr_1fr]">
            <div>
              <h2 className="max-w-md text-4xl sm:text-5xl">{home.promoTitle}</h2>
              <p className="mt-4 max-w-sm text-lg text-muted">{home.promoText}</p>
              <a href="#restaurants" className="mt-6 inline-flex rounded-full bg-amber px-7 py-3 font-bold hover:bg-amber-deep">Order now</a>
            </div>
            {promo ? (
              <Picture image={promo} fallback="/food/salad.webp" className="aspect-[4/3] w-full rounded-3xl" />
            ) : (
              <div aria-hidden className="flex items-end justify-center">
                <img src="/food/salad.webp" alt="" className="w-3/5 max-w-64 drop-shadow-2xl" />
                <img src="/food/pizza.webp" alt="" className="-ml-10 w-2/5 max-w-44 rotate-12 drop-shadow-2xl" />
              </div>
            )}
          </section>
        )}

        <section id="how" aria-labelledby="how-title" className="scroll-mt-4 pt-16">
          <h2 id="how-title" className="text-4xl">How it works</h2>
          <ol className="mt-6 grid gap-6 md:grid-cols-3">
            {steps.map(([Icon, title, text]) => (
              <li key={title} className="flex gap-4 rounded-3xl bg-cream p-6">
                <span className="grid size-14 shrink-0 place-items-center rounded-full bg-white"><Icon size={28} weight="duotone" aria-hidden /></span>
                <span><span className="block text-lg font-bold">{title}</span><span className="text-muted">{text}</span></span>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </>
  )
}

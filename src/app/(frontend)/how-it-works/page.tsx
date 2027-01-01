import type { Metadata } from 'next'
import { HandCoins, Moped, UserCircle } from '@phosphor-icons/react/dist/ssr'
import { Picture } from '@/components/Picture'
import { getHome, picture } from '@/lib/data'

export async function generateMetadata(): Promise<Metadata> {
  return { title: `How it works | ${(await getHome()).brandName}` }
}

export default async function HowItWorksPage() {
  const home = await getHome()
  const promo = picture(home.promoImage)
  return (
    <section aria-labelledby="promo-title" className="slate">
      <div className="mx-auto grid max-w-7xl items-center gap-4 px-4 py-10 sm:px-6 md:min-h-[30rem] md:grid-cols-[1.4fr_1fr]">
        <div>
          <h1 id="promo-title" className="max-w-lg text-2xl sm:text-3xl">{home.promoTitle}</h1>
          <p className="mt-1 max-w-md text-fog">{home.promoText}</p>
          <ul className="mt-4 grid gap-3 sm:grid-cols-3">
            {([
              [Moped, 'Delivery or collection', 'Delivered by the restaurant, or pick it up.'],
              [HandCoins, 'Pay in cash', 'When it arrives, or when you collect.'],
              [UserCircle, 'No account', 'Just your name and phone number.'],
            ] as const).map(([Icon, title, text]) => (
              <li key={title} className="flex items-start gap-2 sm:block">
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-red text-white"><Icon size={18} weight="fill" aria-hidden /></span>
                <span><span className="block font-bold sm:mt-2">{title}</span><span className="text-sm text-fog">{text}</span></span>
              </li>
            ))}
          </ul>
        </div>
        <Picture reveal image={promo} fallback="/cut/karahi.webp" className="hidden h-56 w-full rounded-2xl md:block" />
      </div>
    </section>
  )
}

import type { Icon } from '@phosphor-icons/react'
import { BowlFood, BowlSteam, CookingPot, Fire, ForkKnife, Hamburger, Pizza } from '@phosphor-icons/react/dist/ssr'

// Shown until a picture is uploaded for the cuisine.
const icons: Record<string, Icon> = { biryani: BowlFood, karahi: CookingPot, bbq: Fire, burgers: Hamburger, pizza: Pizza, chinese: BowlSteam }

export function CuisineIcon({ slug }: { slug: string }) {
  const Glyph = icons[slug] ?? ForkKnife
  return <Glyph size={40} weight="duotone" />
}

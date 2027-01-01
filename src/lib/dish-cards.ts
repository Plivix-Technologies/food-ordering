import type { Dish } from '@/components/DishBoard'
import { art } from './art'
import { getDishes } from './data'
import { gbp } from './money'
import { hasOptions } from './order'

export type DishCard = Dish & { featured: boolean; amount: number }

/* Every dish as the website shows it. */
export async function getDishCards(): Promise<DishCard[]> {
  return (await getDishes()).map((d) => ({
    id: d.id,
    name: d.name,
    description: d.description,
    price: `${d.options.sizes.length > 1 ? 'From ' : ''}${gbp(d.price)}`,
    choices: hasOptions(d.options),
    amount: d.price,
    featured: d.showOnHome,
    category: d.category,
    restaurant: { id: d.restaurant.id, name: d.restaurant.name, slug: d.restaurant.slug },
    image: d.image,
    fallback: art(d.name, d.category),
  }))
}

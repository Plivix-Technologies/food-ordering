import 'dotenv/config'
import { categories, cuisines, db, dishes, restaurantCuisines, restaurants, settings } from '../src/db'
import { slugify } from '../src/lib/slug'

// Demo content only, so the pages have something to show. Remove it before going live.
await db.insert(settings).values({ id: 1 }).onConflictDoNothing()
if ((await db.select().from(restaurants).limit(1)).length) {
  console.log('Restaurants already exist, nothing added.')
  process.exit(0)
}

const cuisine: Record<string, number> = {}
for (const [sort, name] of ['Indian', 'Pakistani', 'Burgers', 'Pizza', 'Chinese', 'Grill'].entries()) {
  const [row] = await db.insert(cuisines).values({ name, slug: slugify(name), sort }).returning()
  cuisine[name] = row.id
}

type Dish = [string, number, string]
const demo: { name: string; cuisines: string[]; featured: boolean; fee: number; min: number; mins: number; menu: Record<string, Dish[]> }[] = [
  {
    name: 'Demo Biryani House', cuisines: ['Pakistani', 'Indian'], featured: true, fee: 250, min: 1200, mins: 35,
    menu: {
      Biryani: [['Chicken biryani', 895, 'Single portion with raita'], ['Lamb biryani', 1095, 'Single portion with raita'], ['Family biryani pot', 3200, 'Serves four to five']],
      Sides: [['Raita', 150, ''], ['Kachumber salad', 250, '']],
    },
  },
  {
    name: 'Demo Karahi Grill', cuisines: ['Pakistani', 'Grill'], featured: true, fee: 300, min: 1500, mins: 45,
    menu: {
      Karahi: [['Chicken karahi, half', 1150, 'Cooked to order'], ['Lamb karahi, half', 1450, 'Cooked to order']],
      Grill: [['Seekh kebab, 4 pieces', 750, ''], ['Chicken tikka', 650, '']],
      Bread: [['Butter naan', 175, ''], ['Tandoori roti', 100, '']],
    },
  },
  {
    name: 'Demo Burger Yard', cuisines: ['Burgers'], featured: false, fee: 199, min: 1000, mins: 30,
    menu: {
      Burgers: [['Zinger burger', 795, 'Crispy chicken, mayo, lettuce'], ['Double beef burger', 995, 'Two patties with cheese']],
      Sides: [['Fries', 325, ''], ['Cold drink', 150, '']],
    },
  },
]

for (const r of demo) {
  const [restaurant] = await db.insert(restaurants).values({
    name: r.name, slug: slugify(r.name), featured: r.featured, deliveryFee: r.fee, minimumOrder: r.min, deliveryMinutes: r.mins, opensAt: '11:00', closesAt: '02:00',
  }).returning()
  await db.insert(restaurantCuisines).values(r.cuisines.map((c) => ({ restaurantId: restaurant.id, cuisineId: cuisine[c] })))
  for (const [sort, [name, list]] of Object.entries(r.menu).entries()) {
    const [category] = await db.insert(categories).values({ restaurantId: restaurant.id, name, sort }).returning()
    for (const [dish, price, description] of list) await db.insert(dishes).values({ restaurantId: restaurant.id, categoryId: category.id, name: dish, price, description })
  }
}
console.log('Demo restaurants added.')
process.exit(0)

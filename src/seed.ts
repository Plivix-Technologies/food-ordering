import config from '@payload-config'
import { getPayload } from 'payload'

// Demo content only, so the pages have something to show. Delete it from the admin panel before going live.
const payload = await getPayload({ config })

if ((await payload.count({ collection: 'restaurants' })).totalDocs > 0) {
  console.log('Restaurants already exist, nothing added.')
  process.exit(0)
}

const cuisine: Record<string, number> = {}
for (const [i, name] of ['Biryani', 'Karahi', 'BBQ', 'Burgers', 'Pizza', 'Chinese'].entries()) {
  const doc = await payload.create({ collection: 'cuisines', data: { name, order: i } })
  cuisine[name] = doc.id
}

type Dish = [string, number, string]
const demo: { name: string; cuisines: string[]; featured: boolean; fee: number; min: number; mins: number; menu: Record<string, Dish[]> }[] = [
  {
    name: 'Demo Biryani House', cuisines: ['Biryani'], featured: true, fee: 120, min: 500, mins: 35,
    menu: {
      Biryani: [['Chicken biryani', 420, 'Single plate with raita'], ['Beef biryani', 520, 'Single plate with raita'], ['Family biryani pot', 1850, 'Serves four to five']],
      Sides: [['Raita', 80, ''], ['Kachumber salad', 100, '']],
    },
  },
  {
    name: 'Demo Karahi Point', cuisines: ['Karahi', 'BBQ'], featured: true, fee: 150, min: 1000, mins: 45,
    menu: {
      Karahi: [['Chicken karahi, half', 950, 'Cooked to order'], ['Mutton karahi, half', 1850, 'Cooked to order']],
      BBQ: [['Seekh kabab, 4 pieces', 640, ''], ['Chicken tikka, leg', 360, '']],
      Bread: [['Roghni naan', 70, ''], ['Tandoori roti', 30, '']],
    },
  },
  {
    name: 'Demo Burger Yard', cuisines: ['Burgers'], featured: false, fee: 100, min: 400, mins: 30,
    menu: {
      Burgers: [['Zinger burger', 480, 'Crispy chicken, mayo, lettuce'], ['Double beef burger', 750, 'Two patties with cheese']],
      Sides: [['Fries', 220, ''], ['Cold drink', 100, '']],
    },
  },
]

for (const r of demo) {
  const restaurant = await payload.create({
    collection: 'restaurants',
    data: {
      name: r.name, featured: r.featured, published: true, cuisines: r.cuisines.map((c) => cuisine[c]),
      deliveryFee: r.fee, minimumOrder: r.min, deliveryMinutes: r.mins, availability: 'auto',
      opensAt: '11:00', closesAt: '02:00',
    },
  })
  for (const [order, [categoryName, dishes]] of Object.entries(r.menu).entries()) {
    const category = await payload.create({ collection: 'categories', data: { restaurant: restaurant.id, name: categoryName, order } })
    for (const [name, price, description] of dishes) {
      await payload.create({ collection: 'menu-items', data: { restaurant: restaurant.id, category: category.id, name, price, description, available: true } })
    }
  }
}
console.log('Demo restaurants added.')
process.exit(0)

import 'dotenv/config'
import { and, eq, inArray, like } from 'drizzle-orm'
import { categories, cuisines, db, dishes, orders, restaurantCuisines, restaurants, reviews, settings } from '../src/db'
import { commissionFor } from '../src/lib/order'
import { slugify } from '../src/lib/slug'

/*
 * Dummy data to show how the system looks when busy. Everything is marked: restaurant slugs and
 * order request ids start with "demo-". Real restaurants and orders are never changed.
 * `pnpm demo` adds it, `pnpm demo --remove` takes all of it away again.
 */
const demoRestaurants = () => db.select().from(restaurants).where(like(restaurants.slug, 'demo-%'))

if (process.argv.includes('--remove')) {
  const ids = (await demoRestaurants()).map((r) => r.id)
  await db.delete(orders).where(like(orders.requestId, 'demo-%'))
  if (ids.length) {
    await db.delete(orders).where(inArray(orders.restaurantId, ids))
    await db.delete(restaurants).where(inArray(restaurants.id, ids))
  }
  console.log(`Removed ${ids.length} demo restaurants and their orders.`)
  process.exit(0)
}

await db.insert(settings).values({ id: 1 }).onConflictDoNothing()

const cuisine: Record<string, number> = {}
for (const [sort, name] of ['Indian', 'Pakistani', 'Burgers', 'Pizza', 'Chinese', 'Grill'].entries()) {
  await db.insert(cuisines).values({ name, slug: slugify(name), sort }).onConflictDoNothing()
  const [row] = await db.select().from(cuisines).where(eq(cuisines.slug, slugify(name)))
  cuisine[name] = row.id
}

type Dish = [name: string, price: number, description?: string]
type Demo = {
  name: string; cuisines: string[]; featured?: boolean; fee: number; min: number; mins: number
  postcodes: string; offer?: [percent: number, minimum: number]; menu: Record<string, Dish[]>
}
const demo: Demo[] = [
  { name: 'Demo Biryani House', cuisines: ['Pakistani', 'Indian'], featured: true, fee: 250, min: 1200, mins: 35, postcodes: 'BB5, BB1, BB2', menu: {
    Biryani: [['Chicken biryani', 895, 'Single portion with raita'], ['Lamb biryani', 1095, 'Single portion with raita'], ['Family biryani pot', 3200, 'Serves four to five']],
    Sides: [['Raita', 150], ['Kachumber salad', 250]] } },
  { name: 'Demo Karahi Grill', cuisines: ['Pakistani', 'Grill'], featured: true, fee: 300, min: 1500, mins: 45, postcodes: 'BB5, BB6', offer: [10, 2000], menu: {
    Karahi: [['Chicken karahi, half', 1150, 'Cooked to order'], ['Lamb karahi, half', 1450, 'Cooked to order']],
    Grill: [['Seekh kebab, 4 pieces', 750], ['Chicken tikka', 650]],
    Bread: [['Butter naan', 175], ['Tandoori roti', 100]] } },
  { name: 'Demo Burger Yard', cuisines: ['Burgers'], fee: 199, min: 1000, mins: 30, postcodes: 'BB5, BB1', menu: {
    Burgers: [['Zinger burger', 795, 'Crispy chicken, mayo, lettuce'], ['Double beef burger', 995, 'Two patties with cheese']],
    Sides: [['Fries', 325], ['Cold drink', 150]] } },
  { name: 'Demo Pizza Corner', cuisines: ['Pizza'], featured: true, fee: 0, min: 1400, mins: 40, postcodes: 'BB1, BB2, BB3', offer: [15, 2500], menu: {
    Pizza: [['Margherita pizza', 850, 'Tomato and mozzarella'], ['Pepperoni pizza', 1050, 'Beef pepperoni'], ['Chicken tikka pizza', 1150, 'Onion and green pepper']],
    Sides: [['Garlic bread', 395], ['Potato wedges', 350], ['Cold drink', 150]] } },
  { name: 'Demo Dragon Wok', cuisines: ['Chinese'], fee: 250, min: 1200, mins: 50, postcodes: 'BB5, BB3, BB4', menu: {
    Noodles: [['Chicken chow mein', 850], ['Vegetable chow mein', 750]],
    Mains: [['Chilli chicken', 925, 'Medium hot'], ['Egg fried rice', 425], ['Sweet and sour chicken', 895]] } },
  { name: 'Demo Tikka Express', cuisines: ['Grill', 'Indian'], fee: 150, min: 900, mins: 25, postcodes: 'BB5', menu: {
    Grill: [['Chicken tikka wrap', 695], ['Mixed kebab box', 1195, 'Seekh, tikka and wings'], ['Chicken wings, 8', 595]],
    Sides: [['Masala fries', 375], ['Mango lassi', 295]] } },
  { name: 'Demo Curry Leaf', cuisines: ['Indian'], fee: 200, min: 1500, mins: 55, postcodes: 'BB1, BB6, BB7', offer: [20, 3000], menu: {
    Curries: [['Butter chicken', 995], ['Lamb korma', 1150], ['Daal tarka', 695]],
    'Rice and bread': [['Pilau rice', 350], ['Garlic naan', 225]] } },
  { name: 'Demo Slice and Stack', cuisines: ['Burgers', 'Pizza'], fee: 0, min: 800, mins: 20, postcodes: 'BB2, BB3', menu: {
    Burgers: [['Classic beef burger', 695], ['Grilled chicken burger', 725]],
    Extras: [['Loaded fries', 495], ['Chocolate cake', 325], ['Milkshake', 350]] } },
]

const existing = await demoRestaurants()
for (const r of demo) {
  const slug = slugify(r.name)
  const values = { postcodes: r.postcodes, offerPercent: r.offer?.[0] ?? 0, offerMinimum: r.offer?.[1] ?? 0, commissionValue: 1200 }
  const found = existing.find((x) => x.slug === slug)
  if (found) {
    // Only fill what has not been set by hand.
    if (!found.postcodes) await db.update(restaurants).set({ postcodes: r.postcodes, ...(found.offerPercent ? {} : { offerPercent: values.offerPercent, offerMinimum: values.offerMinimum }) }).where(eq(restaurants.id, found.id))
    continue
  }
  const [restaurant] = await db.insert(restaurants).values({
    ...values, name: r.name, slug, featured: Boolean(r.featured), deliveryFee: r.fee, minimumOrder: r.min, deliveryMinutes: r.mins,
    address: 'Demo address, Accrington', opensAt: '11:00', closesAt: '02:00',
  }).returning()
  await db.insert(restaurantCuisines).values(r.cuisines.map((c) => ({ restaurantId: restaurant.id, cuisineId: cuisine[c] })))
  for (const [sort, [name, list]] of Object.entries(r.menu).entries()) {
    const [category] = await db.insert(categories).values({ restaurantId: restaurant.id, name, sort }).returning()
    await db.insert(dishes).values(list.map(([dish, price, description = '']) => ({ restaurantId: restaurant.id, categoryId: category.id, name: dish, price, description })))
  }
}

if (!(await db.select({ id: orders.id }).from(orders).where(like(orders.requestId, 'demo-%')).limit(1)).length) {
  const all = await demoRestaurants()
  const letters = 'ABCDEFGHJKMNPQRSTUVWXYZ'
  for (let i = 0; i < 40; i++) {
    const restaurant = all[i % all.length]
    const menu = await db.select().from(dishes).where(and(eq(dishes.restaurantId, restaurant.id), eq(dishes.available, true))).orderBy(dishes.id)
    if (!menu.length) continue
    const items = [menu[i % menu.length], menu[(i + 2) % menu.length]]
      .filter((d, n, list) => list.indexOf(d) === n)
      .map((d, n) => ({ itemId: d.id, name: d.name, price: d.price, quantity: n ? 1 : 1 + (i % 3) }))
    const subtotal = items.reduce((sum, l) => sum + l.price * l.quantity, 0)
    const collect = i % 5 === 4
    const deliveryFee = collect ? 0 : restaurant.deliveryFee
    // The newest few are still waiting, the rest are history.
    const status = i < 3 ? 'new' : i < 8 ? 'confirmed' : i % 11 === 0 ? 'cancelled' : 'delivered'
    const at = new Date(Date.now() - (i < 8 ? (i + 1) * 4 * 60_000 : (i - 7) * 9 * 3_600_000))
    const number = String(i + 1).padStart(2, '0')
    const [order] = await db.insert(orders).values({
      code: `DM${letters[i % letters.length]}${letters[(i * 7) % letters.length]}${number}`,
      token: crypto.randomUUID(), requestId: `demo-order-${number}-${Date.now()}`, restaurantId: restaurant.id, status,
      source: i % 4 === 0 ? 'call' : 'web', fulfilment: collect ? 'collection' : 'delivery',
      customerName: `Demo Customer ${number}`,
      // Numbers Ofcom keeps for fiction: they reach nobody.
      phone: `07700900${String(100 + i)}`,
      address: collect ? '' : `${i + 1} Demo Street, Accrington`, postcode: collect ? '' : 'BB5 1AA',
      items, subtotal, deliveryFee, total: subtotal + deliveryFee,
      commission: commissionFor(restaurant.commissionType, restaurant.commissionValue, subtotal),
      createdAt: at, updatedAt: at,
      confirmedAt: status === 'new' || status === 'cancelled' ? null : at,
      deliveredAt: status === 'delivered' ? new Date(at.getTime() + 40 * 60_000) : null,
    }).returning()
    // Star ratings only: no made-up written reviews.
    if (status === 'delivered' && i % 2 === 0) await db.insert(reviews).values({ orderId: order.id, restaurantId: restaurant.id, rating: [5, 4, 4, 5, 3][i % 5], createdAt: at })
  }
}
console.log('Demo data is ready.')
process.exit(0)

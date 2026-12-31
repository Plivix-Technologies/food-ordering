import 'dotenv/config'

// Usage: NEW_USER_PASSWORD=... pnpm create-user email "Name" admin|agent|restaurant [restaurant-slug]
const [email, name, role, slug] = process.argv.slice(2)
const password = process.env.NEW_USER_PASSWORD
if (!email || !name || !['admin', 'agent', 'restaurant'].includes(role) || !password || (role === 'restaurant' && !slug)) {
  console.error('Usage: NEW_USER_PASSWORD=... pnpm create-user email "Name" admin|agent|restaurant [restaurant-slug]')
  process.exit(1)
}
const { eq } = await import('drizzle-orm')
const { db, restaurants } = await import('../src/db')
const { createUser } = await import('../src/lib/users')
const [restaurant] = slug ? await db.select().from(restaurants).where(eq(restaurants.slug, slug)) : []
if (role === 'restaurant' && !restaurant) throw new Error(`No restaurant with the address "${slug}".`)
await createUser({ email, name, password, role: role as 'admin' | 'agent' | 'restaurant', restaurantId: restaurant?.id })
console.log('Account created.')
process.exit(0)

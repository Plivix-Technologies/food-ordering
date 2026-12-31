import 'dotenv/config'

// Runs on every start. Does nothing once an admin exists, so it can never take over an account.
const email = process.env.ADMIN_EMAIL?.trim()
const password = process.env.ADMIN_PASSWORD
const { eq } = await import('drizzle-orm')
const { db, user } = await import('../src/db')

if (!(await db.select({ id: user.id }).from(user).where(eq(user.role, 'admin')).limit(1)).length) {
  if (!email || !password) console.log('No admin account yet. Set ADMIN_EMAIL and ADMIN_PASSWORD, then deploy again.')
  else if (password.length < 10) console.log('ADMIN_PASSWORD needs at least 10 characters. No account made.')
  else {
    const { createUser } = await import('../src/lib/users')
    try {
      await createUser({ email, password, name: 'Admin', role: 'admin' })
      console.log('Admin account created.')
    } catch (error) {
      // A bad value must not stop the website from starting.
      console.error('Admin account not created:', (error as Error).message)
    }
  }
}
process.exit(0)

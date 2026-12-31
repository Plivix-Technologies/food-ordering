import { drizzleAdapter } from '@better-auth/drizzle-adapter'
import { betterAuth } from 'better-auth'
import { nextCookies } from 'better-auth/next-js'
import * as schema from '../db/schema'
import { db } from '../db'

/*
 * Two sign-ins over the same users, each with its own cookie, so signing in to the restaurant
 * screen never signs anyone out of the staff screens. No HTTP handler is mounted: the only way
 * in is through our own server actions, which check the role and limit attempts.
 */
const create = (cookiePrefix: string) =>
  betterAuth({
    database: drizzleAdapter(db, { provider: 'pg', schema }),
    secret: process.env.AUTH_SECRET,
    baseURL: process.env.APP_URL || 'http://localhost:3000',
    emailAndPassword: { enabled: true, disableSignUp: true, minPasswordLength: 10 },
    session: { expiresIn: 60 * 60 * 24 * 7, updateAge: 60 * 60 * 24 },
    advanced: { cookiePrefix },
    plugins: [nextCookies()],
  })

export const staffAuth = create('staff')
export const partnerAuth = create('partner')

'use server'

import { eq } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { db, orders, reviews } from '@/db'

/* Only someone holding the order's secret link can review it, once, after the food has arrived. */
export async function submitReview(input: unknown): Promise<{ error?: string }> {
  const { token, rating, comment } = (input ?? {}) as { token?: unknown; rating?: unknown; comment?: unknown }
  if (typeof token !== 'string' || !/^[0-9a-f-]{36}$/.test(token) || !Number.isInteger(rating) || (rating as number) < 1 || (rating as number) > 5) return { error: 'Choose 1 to 5 stars.' }
  const [order] = await db.select({ id: orders.id, restaurantId: orders.restaurantId, status: orders.status }).from(orders).where(eq(orders.token, token))
  if (!order || order.status !== 'delivered') return { error: 'You can review an order after it arrives.' }
  await db
    .insert(reviews)
    .values({ orderId: order.id, restaurantId: order.restaurantId, rating: rating as number, comment: typeof comment === 'string' ? comment.trim().slice(0, 300) : '' })
    .onConflictDoNothing()
  revalidatePath(`/order/${token}`)
  return {}
}

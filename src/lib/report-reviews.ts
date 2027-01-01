import { desc, eq } from 'drizzle-orm'
import { db, orders, restaurants, reviews } from '../db'

// The newest 100 reviews, for the agency, or one restaurant's own.
export const panelReviews = (restaurantId?: number) =>
  db
    .select({ id: reviews.id, rating: reviews.rating, comment: reviews.comment, hidden: reviews.hidden, restaurant: restaurants.name, code: orders.code, customer: orders.customerName })
    .from(reviews)
    .innerJoin(orders, eq(orders.id, reviews.orderId))
    .innerJoin(restaurants, eq(restaurants.id, reviews.restaurantId))
    .where(restaurantId ? eq(reviews.restaurantId, restaurantId) : undefined)
    .orderBy(desc(reviews.createdAt))
    .limit(100)

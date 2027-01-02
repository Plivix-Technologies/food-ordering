import { boolean, integer, jsonb, pgTable, primaryKey, serial, text, timestamp, index, doublePrecision, real } from 'drizzle-orm/pg-core'

const at = (name: string) => timestamp(name, { withTimezone: true })
const created = () => at('created_at').notNull().defaultNow()
const updated = () => at('updated_at').notNull().defaultNow().$onUpdate(() => new Date())

export const restaurants = pgTable('restaurants', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  published: boolean('published').notNull().default(true),
  featured: boolean('featured').notNull().default(false),
  cover: text('cover'),
  address: text('address').notNull().default(''),
  phone: text('phone').notNull().default(''),
  deliveryArea: text('delivery_area').notNull().default(''),
  // Postcode districts it delivers to, as typed: 'BB5, BB1'. Empty means not set.
  postcodes: text('postcodes').notNull().default(''),
  // All money is whole pence.
  deliveryFee: integer('delivery_fee').notNull().default(0),
  minimumOrder: integer('minimum_order').notNull().default(1000),
  deliveryMinutes: integer('delivery_minutes'),
  // Customers may order and pick up the food themselves.
  collection: boolean('collection').notNull().default(true),
  pausedUntil: at('paused_until'),
  // The restaurant's own postcode and how far it delivers from it, in a straight line.
  postcode: text('postcode').notNull().default(''),
  latitude: doublePrecision('latitude'),
  longitude: doublePrecision('longitude'),
  rangeMiles: real('range_miles'),
  // Percent off the food once it reaches offerMinimum. 0 means no offer.
  offerPercent: integer('offer_percent').notNull().default(0),
  offerMinimum: integer('offer_minimum').notNull().default(0),
  opensAt: text('opens_at').notNull().default('12:00'),
  closesAt: text('closes_at').notNull().default('23:00'),
  availability: text('availability', { enum: ['auto', 'open', 'closed'] }).notNull().default('auto'),
  // Percent: basis points (1250 = 12.5%). Fixed: pence.
  commissionType: text('commission_type', { enum: ['percent', 'fixed'] }).notNull().default('percent'),
  commissionValue: integer('commission_value').notNull().default(1000),
  // A new commission that starts only when the restaurant signs for it.
  pendingCommissionType: text('pending_commission_type', { enum: ['percent', 'fixed'] }),
  pendingCommissionValue: integer('pending_commission_value'),
  stripeAccountId: text('stripe_account_id').notNull().default(''),
  createdAt: created(),
  updatedAt: updated(),
})

export const cuisines = pgTable('cuisines', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  sort: integer('sort').notNull().default(0),
})

export const restaurantCuisines = pgTable(
  'restaurant_cuisines',
  {
    restaurantId: integer('restaurant_id').notNull().references(() => restaurants.id, { onDelete: 'cascade' }),
    cuisineId: integer('cuisine_id').notNull().references(() => cuisines.id, { onDelete: 'cascade' }),
  },
  (t) => [primaryKey({ columns: [t.restaurantId, t.cuisineId] })],
)

export const categories = pgTable('categories', {
  id: serial('id').primaryKey(),
  restaurantId: integer('restaurant_id').notNull().references(() => restaurants.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  sort: integer('sort').notNull().default(0),
})

export const dishes = pgTable(
  'dishes',
  {
    id: serial('id').primaryKey(),
    restaurantId: integer('restaurant_id').notNull().references(() => restaurants.id, { onDelete: 'cascade' }),
    categoryId: integer('category_id').notNull().references(() => categories.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    description: text('description').notNull().default(''),
    price: integer('price').notNull(),
    image: text('image'),
    available: boolean('available').notNull().default(true),
    // With sizes, `price` is the cheapest size.
    options: jsonb('options').$type<{ sizes: { name: string; price: number }[]; extras: { name: string; price: number }[] }>().notNull().default({ sizes: [], extras: [] }),
    allergens: jsonb('allergens').$type<string[]>().notNull().default([]),
    showOnHome: boolean('show_on_home').notNull().default(false),
    createdAt: created(),
  },
  (t) => [index().on(t.restaurantId)],
)

export const settings = pgTable('settings', {
  id: integer('id').primaryKey().default(1),
  brandName: text('brand_name').notNull().default('Dastarkhwan'),
  headline: text('headline').notNull().default('Good food, delivered to your door'),
  intro: text('intro').notNull().default('Pick a restaurant, choose your dishes and pay cash when the food arrives.'),
  bannerImage: text('banner_image'),
  promoTitle: text('promo_title').notNull().default('Hungry for something new?'),
  promoText: text('promo_text').notNull().default('Browse every menu in one place and order from the kitchen you like.'),
  promoImage: text('promo_image'),
  orderPhone: text('order_phone').notNull().default(''),
})

// The agency's agreement template. One row.
export const agreement = pgTable('agreement', {
  id: integer('id').primaryKey().default(1),
  agencyName: text('agency_name').notNull().default(''),
  // Empty means the built-in starting text.
  template: text('template').notNull().default(''),
  payoutTerms: text('payout_terms').notNull().default(''),
  // Percent of the card processing fee that the restaurant pays.
  cardFeeShare: integer('card_fee_share').notNull().default(50),
  version: integer('version').notNull().default(1),
  updatedAt: updated(),
})

// Each signature keeps the full text that was signed: it is both sides' copy.
export const signatures = pgTable(
  'signatures',
  {
    id: serial('id').primaryKey(),
    restaurantId: integer('restaurant_id').notNull().references(() => restaurants.id, { onDelete: 'cascade' }),
    version: integer('version').notNull(),
    commissionType: text('commission_type', { enum: ['percent', 'fixed'] }).notNull(),
    commissionValue: integer('commission_value').notNull(),
    cardFeeShare: integer('card_fee_share').notNull(),
    body: text('body').notNull(),
    signerName: text('signer_name').notNull(),
    signerRole: text('signer_role').notNull(),
    signerEmail: text('signer_email').notNull(),
    ip: text('ip').notNull().default(''),
    signedAt: at('signed_at').notNull().defaultNow(),
  },
  (t) => [index().on(t.restaurantId)],
)

export type OrderItem = { itemId: number; name: string; price: number; quantity: number; size?: string; extras?: string[]; options?: string }

export const orders = pgTable(
  'orders',
  {
    id: serial('id').primaryKey(),
    code: text('code').notNull().unique(),
    token: text('token').notNull().unique(),
    requestId: text('request_id').notNull().unique(),
    // A restaurant with orders cannot be deleted: the money record must stay.
    restaurantId: integer('restaurant_id').notNull().references(() => restaurants.id, { onDelete: 'restrict' }),
    status: text('status', { enum: ['unpaid', 'new', 'confirmed', 'preparing', 'ready', 'delivered', 'cancelled'] }).notNull().default('new'),
    source: text('source', { enum: ['web', 'call'] }).notNull(),
    fulfilment: text('fulfilment', { enum: ['delivery', 'collection'] }).notNull().default('delivery'),
    paymentMethod: text('payment_method', { enum: ['cash', 'card'] }).notNull().default('cash'),
    customerName: text('customer_name').notNull(),
    phone: text('phone').notNull(),
    address: text('address').notNull(),
    postcode: text('postcode').notNull(),
    note: text('note').notNull().default(''),
    items: jsonb('items').$type<OrderItem[]>().notNull(),
    subtotal: integer('subtotal').notNull(),
    discount: integer('discount').notNull().default(0),
    // Time of day the customer asked for, '14:30'. Empty means as soon as possible.
    wantedAt: text('wanted_at').notNull().default(''),
    deliveryFee: integer('delivery_fee').notNull(),
    total: integer('total').notNull(),
    commission: integer('commission').notNull(),
    confirmedAt: at('confirmed_at'),
    // Who sent it to the restaurant: a staff name, or 'auto'.
    confirmedBy: text('confirmed_by').notNull().default(''),
    acceptedAt: at('accepted_at'),
    prepMinutes: integer('prep_minutes'),
    readyAt: at('ready_at'),
    cancelledBy: text('cancelled_by', { enum: ['', 'agency', 'restaurant', 'customer'] }).notNull().default(''),
    cancelReason: text('cancel_reason').notNull().default(''),
    // The customer reads this out when the food arrives.
    deliveryCode: text('delivery_code').notNull().default(''),
    problem: text('problem').notNull().default(''),
    problemAt: at('problem_at'),
    problemSolvedAt: at('problem_solved_at'),
    deliveredAt: at('delivered_at'),
    email: text('email').notNull().default(''),
    // Card payment. An order waits as 'unpaid' until Stripe confirms the money.
    payment: text('payment', { enum: ['cash', 'card'] }).notNull().default('cash'),
    paidAt: at('paid_at'),
    stripeSession: text('stripe_session').notNull().default(''),
    stripePayment: text('stripe_payment').notNull().default(''),
    // Stripe sends the restaurant its share at once.
    transferred: boolean('transferred').notNull().default(false),
    cardFee: integer('card_fee').notNull().default(0),
    restaurantFee: integer('restaurant_fee').notNull().default(0),
    refunded: integer('refunded').notNull().default(0),
    createdAt: created(),
    updatedAt: updated(),
  },
  (t) => [index().on(t.restaurantId, t.status)],
)

export const refunds = pgTable('refunds', {
  id: serial('id').primaryKey(),
  orderId: integer('order_id').notNull().references(() => orders.id, { onDelete: 'cascade' }),
  amount: integer('amount').notNull(),
  // Whether the restaurant's share was taken back as well.
  reverse: boolean('reverse').notNull().default(true),
  byName: text('by_name').notNull(),
  stripeId: text('stripe_id').notNull().default(''),
  createdAt: created(),
})

// One-time sign-in codes for customers who want to see their past orders.
export const loginCodes = pgTable('login_codes', {
  email: text('email').primaryKey(),
  codeHash: text('code_hash').notNull(),
  expiresAt: at('expires_at').notNull(),
  attempts: integer('attempts').notNull().default(0),
})

export const reviews = pgTable(
  'reviews',
  {
    id: serial('id').primaryKey(),
    orderId: integer('order_id').notNull().unique().references(() => orders.id, { onDelete: 'cascade' }),
    restaurantId: integer('restaurant_id').notNull().references(() => restaurants.id, { onDelete: 'cascade' }),
    rating: integer('rating').notNull(),
    comment: text('comment').notNull().default(''),
    hidden: boolean('hidden').notNull().default(false),
    createdAt: created(),
  },
  (t) => [index().on(t.restaurantId)],
)

/* Login tables, in the shape Better Auth expects. */
export const user = pgTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('email_verified').notNull().default(false),
  image: text('image'),
  role: text('role').notNull().default('restaurant'),
  restaurantId: integer('restaurant_id').references(() => restaurants.id, { onDelete: 'set null' }),
  createdAt: created(),
  updatedAt: updated(),
})

export const session = pgTable('session', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
  token: text('token').notNull().unique(),
  expiresAt: at('expires_at').notNull(),
  ipAddress: text('ip_address'),
  userAgent: text('user_agent'),
  createdAt: created(),
  updatedAt: updated(),
})

export const account = pgTable('account', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
  accountId: text('account_id').notNull(),
  providerId: text('provider_id').notNull(),
  accessToken: text('access_token'),
  refreshToken: text('refresh_token'),
  idToken: text('id_token'),
  accessTokenExpiresAt: at('access_token_expires_at'),
  refreshTokenExpiresAt: at('refresh_token_expires_at'),
  scope: text('scope'),
  password: text('password'),
  createdAt: created(),
  updatedAt: updated(),
})

export const verification = pgTable('verification', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: at('expires_at').notNull(),
  createdAt: created(),
  updatedAt: updated(),
})

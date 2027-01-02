/* The few Stripe calls the system makes. Card payment is on only when both keys are set. */
export const stripeOn = () => Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET)

export async function stripe<T = Record<string, any>>(path: string, params?: Record<string, string | number | boolean>, idempotencyKey?: string): Promise<T> {
  const response = await fetch(`${process.env.STRIPE_API_BASE || 'https://api.stripe.com'}/v1/${path}`, {
    method: params ? 'POST' : 'GET',
    headers: {
      Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`,
      ...(params ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}),
      ...(idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {}),
    },
    body: params ? new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)])) : undefined,
    signal: AbortSignal.timeout(15_000),
    cache: 'no-store',
  })
  const data = await response.json()
  if (!response.ok) throw new Error(data?.error?.message || `Stripe refused the request (${response.status}).`)
  return data as T
}

// A restaurant with its own Stripe account gets its money straight away.
export async function canReceive(accountId: string) {
  if (!accountId) return false
  const account = await stripe(`accounts/${encodeURIComponent(accountId)}`)
  return account.capabilities?.transfers === 'active'
}

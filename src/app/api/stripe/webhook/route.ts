import { signedByStripe } from '@/lib/pay'
import { markPaid } from '@/lib/payments'

export async function POST(request: Request) {
  const body = await request.text()
  if (!signedByStripe(body, request.headers.get('stripe-signature') ?? '', process.env.STRIPE_WEBHOOK_SECRET ?? '')) return new Response('Bad signature', { status: 400 })
  const event = JSON.parse(body)
  if (event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') await markPaid(event.data.object)
  return new Response('ok')
}

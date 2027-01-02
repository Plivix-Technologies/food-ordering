import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft } from '@phosphor-icons/react/dist/ssr'
import { CheckoutForm } from '@/components/CheckoutForm'
import { getMenu } from '@/lib/data'
import { isOpen, timeSlots } from '@/lib/hours'
import { stripeOn } from '@/lib/stripe'

export const metadata: Metadata = { title: 'Checkout', robots: { index: false } }

export default async function CheckoutPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const menu = await getMenu(slug)
  if (!menu) notFound()
  const { restaurant: r, sections, phone } = menu

  return (
    <div className="mx-auto max-w-5xl px-4 pb-6 pt-1 sm:px-6">
      <Link href={`/restaurant/${slug}`} className="inline-flex items-center gap-2 text-sm font-bold hover:text-flame">
        <ArrowLeft size={18} weight="bold" aria-hidden />Back to the menu
      </Link>
      <h1 className="mt-1 text-2xl">Checkout <span className="text-base font-medium text-fog">{r.name}</span></h1>
      <CheckoutForm
        slug={slug}
        card={stripeOn()}
        name={r.name}
        postcodes={r.postcodes}
        ranged={Boolean(r.rangeMiles)}
        restaurantId={r.id}
        deliveryFee={r.deliveryFee}
        minimumOrder={r.minimumOrder}
        open={isOpen(r)}
        collection={r.collection}
        address={r.address}
        phone={phone}
        slots={timeSlots(r)}
        items={sections.flatMap((s) => s.items.filter((i) => i.available).map((i) => ({ id: i.id, name: i.name, price: i.price, section: s.name, image: i.image, options: i.options })))}
      />
    </div>
  )
}

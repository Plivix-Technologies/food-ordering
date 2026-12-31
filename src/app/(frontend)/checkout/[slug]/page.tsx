import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft } from '@phosphor-icons/react/dist/ssr'
import { CheckoutForm } from '@/components/CheckoutForm'
import { getMenu, picture } from '@/lib/data'
import { isOpen } from '@/lib/hours'

export const metadata: Metadata = { title: 'Checkout', robots: { index: false } }

export default async function CheckoutPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const menu = await getMenu(slug)
  if (!menu) notFound()
  const { restaurant: r, sections } = menu

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <Link href={`/restaurant/${slug}`} className="inline-flex items-center gap-2 font-bold hover:text-rust">
        <ArrowLeft size={18} weight="bold" aria-hidden />Back to the menu
      </Link>
      <h1 className="mt-3 text-4xl sm:text-5xl">Checkout</h1>
      <p className="mt-1 text-muted">{r.name}</p>
      <CheckoutForm
        slug={slug}
        restaurantId={r.id}
        deliveryFee={r.deliveryFee || 0}
        minimumOrder={r.minimumOrder || 0}
        open={isOpen(r)}
        items={sections.flatMap((s) => s.items.filter((i) => i.available !== false).map((i) => ({ id: i.id, name: i.name, price: i.price, section: s.name, image: picture(i.image) })))}
      />
    </div>
  )
}

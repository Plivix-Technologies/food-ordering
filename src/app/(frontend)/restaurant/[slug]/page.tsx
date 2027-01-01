import { Clock, Moped, Receipt, ShoppingBag } from '@phosphor-icons/react/dist/ssr'
import { notFound } from 'next/navigation'
import { Menu } from '@/components/Menu'
import { Picture } from '@/components/Picture'
import { art } from '@/lib/art'
import { getMenu } from '@/lib/data'
import { gbp } from '@/lib/money'
import { isOpen } from '@/lib/hours'

export default async function RestaurantPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const menu = await getMenu(slug)
  if (!menu) notFound()
  const { restaurant: r, sections } = menu
  const open = isOpen(r)
  const cuisines = r.cuisines.map((c) => c.name)

  return (
    <>
      <section className="slate">
        <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3 sm:px-6">
          <Picture image={r.cover} fallback={art(...cuisines, r.name)} className="size-20 shrink-0 rounded-2xl sm:h-24 sm:w-36" />
          <div className="min-w-0">
            <h1 className="text-2xl sm:text-3xl">{r.name}</h1>
            <p className="text-sm text-fog">{[cuisines.join(', '), r.address].filter(Boolean).join(' · ')}</p>
            <ul className="mt-2 flex flex-wrap gap-1.5 text-xs font-bold">
              <li className={`rounded-full bg-card px-2.5 py-1 ${open ? 'text-[#8fd14f]' : 'text-flame'}`}>{open ? 'Open now' : `Closed, opens at ${r.opensAt}`}</li>
              {r.deliveryMinutes ? <li className="flex items-center gap-1.5 rounded-full bg-card px-2.5 py-1"><Clock size={14} aria-hidden />{r.deliveryMinutes} min</li> : null}
              <li className="flex items-center gap-1.5 rounded-full bg-card px-2.5 py-1"><Moped size={14} aria-hidden />{gbp(r.deliveryFee)} delivery</li>
              <li className="flex items-center gap-1.5 rounded-full bg-card px-2.5 py-1"><Receipt size={14} aria-hidden />{gbp(r.minimumOrder)} delivery minimum</li>
              {r.collection && <li className="flex items-center gap-1.5 rounded-full bg-card px-2.5 py-1"><ShoppingBag size={14} aria-hidden />Collection available</li>}
            </ul>
          </div>
        </div>
      </section>
      <Menu
        slug={slug}
        restaurantId={r.id}
        deliveryFee={r.deliveryFee || 0}
        minimumOrder={r.minimumOrder || 0}
        open={open}
        collection={r.collection}
        sections={sections.map((s) => ({
          id: s.id,
          name: s.name,
          items: s.items.map((i) => ({
            id: i.id,
            name: i.name,
            description: i.description,
            price: i.price,
            available: i.available,
            image: i.image,
          })),
        }))}
      />
    </>
  )
}

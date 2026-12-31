import { Clock, Moped, Receipt } from '@phosphor-icons/react/dist/ssr'
import { notFound } from 'next/navigation'
import { Menu } from '@/components/Menu'
import { Picture } from '@/components/Picture'
import { art } from '@/lib/art'
import { getMenu, picture, rs } from '@/lib/data'
import { isOpen } from '@/lib/hours'

export default async function RestaurantPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const menu = await getMenu(slug)
  if (!menu) notFound()
  const { restaurant: r, sections } = menu
  const open = isOpen(r)
  const cuisines = (r.cuisines || []).flatMap((c) => (typeof c === 'object' ? [c.name] : []))

  return (
    <>
      <section className="bg-gradient-to-br from-paper via-cream to-[#fbe2ae]">
        <div className="mx-auto grid max-w-7xl items-center gap-6 px-4 py-8 sm:px-6 md:grid-cols-[1fr_24rem]">
          <div>
            <h1 className="text-4xl sm:text-6xl">{r.name}</h1>
            <p className="mt-2 text-lg text-muted">{cuisines.join(', ')}</p>
            <ul className="mt-6 flex flex-wrap gap-3 text-sm font-bold">
              <li className={`rounded-full bg-white px-4 py-2 ${open ? 'text-dhania' : 'text-rust'}`}>{open ? 'Open now' : `Closed, opens at ${r.opensAt}`}</li>
              {r.deliveryMinutes ? <li className="flex items-center gap-2 rounded-full bg-white px-4 py-2"><Clock size={17} aria-hidden />{r.deliveryMinutes} min</li> : null}
              <li className="flex items-center gap-2 rounded-full bg-white px-4 py-2"><Moped size={17} aria-hidden />{rs(r.deliveryFee || 0)} delivery</li>
              <li className="flex items-center gap-2 rounded-full bg-white px-4 py-2"><Receipt size={17} aria-hidden />{rs(r.minimumOrder || 0)} minimum</li>
            </ul>
          </div>
          <Picture image={picture(r.cover)} fallback={art(...cuisines, r.name)} className="aspect-[16/10] w-full rounded-3xl shadow-soft" />
        </div>
      </section>
      <Menu
        slug={slug}
        restaurantId={r.id}
        deliveryFee={r.deliveryFee || 0}
        minimumOrder={r.minimumOrder || 0}
        open={open}
        sections={sections.map((s) => ({
          id: s.id,
          name: s.name,
          items: s.items.map((i) => ({
            id: i.id,
            name: i.name,
            description: i.description || '',
            price: i.price,
            available: i.available !== false,
            image: picture(i.image),
          })),
        }))}
      />
    </>
  )
}

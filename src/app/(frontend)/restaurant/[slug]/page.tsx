import { notFound } from 'next/navigation'
import { Menu } from '@/components/Menu'
import { Picture } from '@/components/Picture'
import { getMenu, picture, rs } from '@/lib/data'
import { isOpen } from '@/lib/hours'

export default async function RestaurantPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const menu = await getMenu(slug)
  if (!menu) notFound()
  const { restaurant: r, sections } = menu
  const open = isOpen(r)
  const cover = picture(r.cover)

  return (
    <>
      <div className="mx-auto max-w-6xl px-4 py-6">
        {cover && <Picture image={cover} name={r.name} className="mb-5 aspect-[3/1] w-full rounded-2xl" />}
        <h1 className="text-3xl font-extrabold sm:text-5xl">{r.name}</h1>
        <p className="mt-2 text-muted">{(r.cuisines || []).flatMap((c) => (typeof c === 'object' ? [c.name] : [])).join(', ')}</p>
        <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-sm font-semibold">
          <li className={open ? 'text-dhania' : 'text-anar'}>{open ? 'Open now' : `Closed, opens at ${r.opensAt}`}</li>
          {r.deliveryMinutes ? <li>{r.deliveryMinutes} min delivery</li> : null}
          <li>{rs(r.deliveryFee || 0)} delivery fee</li>
          <li>{rs(r.minimumOrder || 0)} minimum order</li>
        </ul>
      </div>
      <Menu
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

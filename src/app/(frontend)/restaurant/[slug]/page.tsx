import { Clock, Moped, Receipt, ShoppingBag, Star } from '@phosphor-icons/react/dist/ssr'
import { notFound } from 'next/navigation'
import { Menu } from '@/components/Menu'
import { Stars } from '@/components/Stars'
import { Picture } from '@/components/Picture'
import { art } from '@/lib/art'
import { getHome, getMenu, getReviews } from '@/lib/data'
import { gbp } from '@/lib/money'
import { isOpen } from '@/lib/hours'

export default async function RestaurantPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const menu = await getMenu(slug)
  if (!menu) notFound()
  const { restaurant: r, sections } = menu
  const open = isOpen(r)
  const [home, reviews] = await Promise.all([getHome(), getReviews(r.id)])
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
              {r.offerPercent > 0 && <li className="rounded-full bg-red px-2.5 py-1 text-white">{r.offerPercent}% off{r.offerMinimum ? ` over ${gbp(r.offerMinimum)}` : ''}</li>}
              {r.rating && <li className="flex items-center gap-1 rounded-full bg-card px-2.5 py-1"><Star size={14} weight="fill" aria-hidden />{r.rating.average} ({r.rating.count})</li>}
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
        offerPercent={r.offerPercent}
        offerMinimum={r.offerMinimum}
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
            options: i.options,
            allergens: i.allergens,
          })),
        }))}
      />
      <div className="mx-auto max-w-7xl px-4 pb-6 sm:px-6">
        <p className="text-sm text-fog">Allergies? Check each dish, and call us before ordering if you are not sure{home.orderPhone ? <>: <a href={`tel:${home.orderPhone}`} className="font-bold text-flame">{home.orderPhone}</a></> : ''}.</p>
        {reviews.length > 0 && (
          <section aria-labelledby="reviews" className="mt-4">
            <h2 id="reviews" className="text-xl">Reviews</h2>
            <ul className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {reviews.map((v) => (
                <li key={v.id} className="rounded-2xl bg-card p-3">
                  <p className="flex items-center gap-2 text-sm"><Stars rating={v.rating} /><strong>{v.name}</strong></p>
                  {v.comment && <p className="mt-1 text-sm text-fog">{v.comment}</p>}
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </>
  )
}

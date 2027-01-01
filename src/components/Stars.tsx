import { Star } from '@phosphor-icons/react/dist/ssr'

export function Stars({ rating }: { rating: number }) {
  return (
    <span role="img" aria-label={`${rating} out of 5`} className="inline-flex text-flame">
      {[1, 2, 3, 4, 5].map((n) => <Star key={n} size={14} weight={n <= rating ? 'fill' : 'regular'} aria-hidden />)}
    </span>
  )
}

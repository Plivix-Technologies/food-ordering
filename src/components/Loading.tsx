/* Shapes of the cards to come, so a slow page does not look broken. */
export function Loading() {
  return (
    <div role="status" aria-label="Loading" className="mx-auto grid max-w-7xl grid-cols-2 gap-3 px-4 py-6 sm:px-6 md:grid-cols-4">
      {Array.from({ length: 8 }, (_, i) => <div key={i} className="h-44 animate-pulse rounded-2xl bg-card motion-reduce:animate-none" />)}
    </div>
  )
}

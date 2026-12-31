/* A picture from the admin panel. Until one is uploaded, a stand-in photo. */
export function Picture({ image, fallback, className }: { image: { src: string; alt: string } | null; fallback: string; className: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={image?.src ?? fallback} alt={image?.alt ?? ''} loading="lazy" className={`bg-cream object-cover ${className}`} />
}

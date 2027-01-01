/*
 * A picture from the admin panel. Until one is uploaded, a stand-in photo with no background,
 * which sits whole on the dark page instead of being cropped.
 */
export function Picture({ image, fallback, className, reveal }: { image: { src: string; alt: string } | null; fallback: string; className: string; reveal?: boolean }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={image?.src ?? fallback} alt={image?.alt ?? ''} loading="lazy" data-reveal={reveal || undefined} className={`${image ? 'object-cover' : 'food-shadow object-contain p-2'} ${className}`} />
}

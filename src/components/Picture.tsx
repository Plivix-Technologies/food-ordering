/* A picture from the admin panel. Until one is uploaded, an illustration on a warm backdrop. */
export function Picture({ image, fallback, className }: { image: { src: string; alt: string } | null; fallback: string; className: string }) {
  if (image) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={image.src} alt={image.alt} loading="lazy" className={`object-cover ${className}`} />
  }
  return (
    <div aria-hidden className={`backdrop grid place-items-center overflow-hidden ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={fallback} alt="" className="h-[68%] w-auto max-w-[80%] object-contain drop-shadow-[0_12px_14px_rgba(120,70,10,0.28)]" />
    </div>
  )
}

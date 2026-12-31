import type { ReactNode } from 'react'

/* A picture from the admin panel, or a lettered (or icon) tile until one is uploaded. */
export function Picture({ image, name, className, icon }: { image: { src: string; alt: string } | null; name: string; className: string; icon?: ReactNode }) {
  if (image) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={image.src} alt={image.alt} loading="lazy" className={`object-cover ${className}`} />
  }
  return (
    <div aria-hidden className={`grid place-items-center bg-[#f6e7cf] font-display text-3xl font-extrabold text-anar ${className}`}>
      {icon ?? name.replace(/^Demo /, '').charAt(0)}
    </div>
  )
}

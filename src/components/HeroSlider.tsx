'use client'

import { ArrowLeft, ArrowRight } from '@phosphor-icons/react'
import Link from 'next/link'
import { useState } from 'react'

export type Slide = {
  title: string
  text: string
  image: { src: string; alt: string } | null
  fallback: string
  price?: string
  primary: [label: string, href: string]
  secondary: [label: string, href: string]
}

const two = (n: number) => String(n).padStart(2, '0')

/* Large dish on the right, moved only by the visitor. */
export function HeroSlider({ slides }: { slides: Slide[] }) {
  const [at, setAt] = useState(0)
  const slide = slides[at] ?? slides[0]
  const go = (by: number) => setAt((i) => (i + by + slides.length) % slides.length)
  const arrow = 'grid size-9 place-items-center rounded-full border border-white/20 hover:border-white'

  return (
    <section aria-roledescription="carousel" aria-label="Featured" className="slate overflow-hidden">
      <div className="mx-auto grid max-w-7xl items-center gap-3 px-4 py-4 sm:px-6 md:grid-cols-[1fr_1.1fr]">
        <div aria-live="polite" className="order-2 md:order-1">
          <h1 className="max-w-xl text-3xl leading-[1.1] sm:text-4xl">{slide.title}</h1>
          <p className="mt-2 max-w-md text-fog">{slide.text}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href={slide.primary[1]} className="rounded-full bg-red px-5 py-2.5 font-bold text-white hover:bg-red-deep">{slide.primary[0]}</Link>
            <Link href={slide.secondary[1]} className="rounded-full border border-white/30 px-5 py-2.5 font-bold hover:border-white">{slide.secondary[0]}</Link>
          </div>
        </div>

        <div className="relative order-1 md:order-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            key={at}
            src={slide.image?.src ?? slide.fallback}
            alt={slide.image?.alt ?? ''}
            className={`mx-auto h-44 w-full sm:h-64 ${slide.image ? 'rounded-3xl object-cover' : 'food-shadow object-contain'}`}
          />
          {slide.price && <p className="absolute left-2 top-2 rounded-full bg-red px-3 py-1 font-extrabold text-white sm:left-6">{slide.price}</p>}
        </div>

        {slides.length > 1 && (
          <div className="order-3 flex items-center gap-2 md:col-start-2 md:justify-end">
            <button type="button" onClick={() => go(-1)} aria-label="Previous" className={arrow}><ArrowLeft size={20} /></button>
            <button type="button" onClick={() => go(1)} aria-label="Next" className={arrow}><ArrowRight size={20} /></button>
            <p className="ml-2 text-sm font-bold tabular-nums"><span className="text-xl">{two(at + 1)}</span><span className="text-flame"> / {two(slides.length)}</span></p>
          </div>
        )}
      </div>
    </section>
  )
}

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
  const arrow = 'grid size-11 place-items-center rounded-full border border-white/20 hover:border-white'

  return (
    <section aria-roledescription="carousel" aria-label="Featured" className="slate overflow-hidden">
      <div className="mx-auto grid max-w-7xl items-center gap-6 px-4 py-10 sm:px-6 md:min-h-[34rem] md:grid-cols-[1fr_1.1fr] md:py-14">
        <div aria-live="polite" className="order-2 md:order-1">
          <div key={at} className="hero-text">
          <h1 className="max-w-xl text-4xl leading-[1.05] sm:text-5xl lg:text-6xl">{slide.title}</h1>
          <p className="mt-5 max-w-md text-fog sm:text-lg">{slide.text}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={slide.primary[1]} className="rounded-full bg-red px-7 py-3.5 font-bold text-white hover:bg-red-deep">{slide.primary[0]}</Link>
            <Link href={slide.secondary[1]} className="rounded-full border border-white/30 px-7 py-3.5 font-bold hover:border-white">{slide.secondary[0]}</Link>
          </div>
          </div>
        </div>

        <div className="relative order-1 md:order-2">
          <div key={at} className="plate-in">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={slide.image?.src ?? slide.fallback}
              alt={slide.image?.alt ?? ''}
              className={`mx-auto h-64 w-full sm:h-96 ${slide.image ? 'rounded-3xl object-cover' : 'drift food-shadow object-contain'}`}
            />
          </div>
          {slide.price && <p className="absolute left-2 top-2 rounded-full bg-red px-5 py-2 text-lg font-extrabold text-white sm:left-6">{slide.price}</p>}
        </div>

        {slides.length > 1 && (
          <div className="order-3 flex items-center gap-3 md:col-start-2 md:justify-end">
            <button type="button" onClick={() => go(-1)} aria-label="Previous" className={arrow}><ArrowLeft size={20} /></button>
            <button type="button" onClick={() => go(1)} aria-label="Next" className={arrow}><ArrowRight size={20} /></button>
            <p className="ml-3 font-bold tabular-nums"><span className="text-3xl">{two(at + 1)}</span><span className="text-flame"> / {two(slides.length)}</span></p>
          </div>
        )}
      </div>
    </section>
  )
}

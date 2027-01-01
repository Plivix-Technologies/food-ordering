'use client'

import { ArrowUp } from '@phosphor-icons/react'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'

const EASE = 'cubic-bezier(0.16, 1, 0.3, 1)'

/*
 * Scroll effects for the website: headings rise into place, photos open like a curtain,
 * the header steps out of the way on the way down. Anything already on screen is left alone,
 * so a page never blinks, and nothing is hidden if this script does not run.
 */
export function Motion() {
  const path = usePathname()
  const [far, setFar] = useState(false)

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const waiting = new Map<Element, HTMLElement[]>()
    const observer = new IntersectionObserver(
      (entries) => {
        entries
          .filter((e) => e.isIntersecting)
          .forEach((entry, n) => {
            const delay = Math.min(n * 70, 420)
            for (const el of waiting.get(entry.target) ?? []) {
              el.removeAttribute('data-wait')
              if (el.tagName === 'IMG') {
                el.animate([{ clipPath: 'inset(0 100% 0 0 round 12px)', scale: '1.12' }, { clipPath: 'inset(0 0 0 0 round 12px)', scale: '1' }], { duration: 1000, delay, easing: EASE, fill: 'backwards' })
              } else {
                el.animate([{ translate: '0 100%', clipPath: 'inset(0 0 100% 0)' }, { translate: '0 0', clipPath: 'inset(0 0 -20% 0)' }], { duration: 800, delay, easing: EASE, fill: 'backwards' })
              }
            }
            waiting.delete(entry.target)
            observer.unobserve(entry.target)
          })
      },
      { rootMargin: '0px 0px -8% 0px' },
    )
    // Watch the parent: a fully clipped or shifted element may never report itself as visible.
    for (const el of document.querySelectorAll<HTMLElement>('main h2, main img[data-reveal]')) {
      const box = el.parentElement
      if (!box || el.closest('aside, dialog') || el.getBoundingClientRect().top < innerHeight) continue
      el.setAttribute('data-wait', '')
      waiting.set(box, [...(waiting.get(box) ?? []), el])
      observer.observe(box)
    }
    return () => {
      observer.disconnect()
      waiting.forEach((els) => els.forEach((el) => el.removeAttribute('data-wait')))
    }
  }, [path])

  useEffect(() => {
    const header = document.querySelector('body > header')
    let last = scrollY
    const away = (on: boolean) => {
      header?.toggleAttribute('data-away', on)
      document.body.toggleAttribute('data-away', on)
    }
    const move = () => {
      setFar(scrollY > 900)
      if (scrollY < 160) away(false)
      else if (scrollY > last + 6) away(!header?.contains(document.activeElement))
      else if (scrollY < last - 6) away(false)
      last = scrollY
    }
    const show = () => away(false)
    addEventListener('scroll', move, { passive: true })
    header?.addEventListener('focusin', show)
    return () => {
      removeEventListener('scroll', move)
      header?.removeEventListener('focusin', show)
    }
  }, [])

  if (!far) return null
  return (
    <button type="button" onClick={() => scrollTo({ top: 0 })} aria-label="Back to top" className="rise-in fixed bottom-20 left-3 z-20 grid size-11 place-items-center rounded-full border border-white/20 bg-card/95 shadow-lg shadow-black/40 hover:border-white lg:bottom-4 lg:left-4">
      <ArrowUp size={20} weight="bold" aria-hidden />
    </button>
  )
}

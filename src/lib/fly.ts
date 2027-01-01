/* A copy of the dish photo travels to the header cart, so the visitor sees where it went. */
export function flyToCart(photo: HTMLImageElement | null | undefined) {
  const cart = document.querySelector<HTMLElement>('[data-cart-button]')
  const header = cart?.closest('header')
  if (!photo || !cart || !header || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  header.removeAttribute('data-away')
  document.body.removeAttribute('data-away')

  const from = photo.getBoundingClientRect()
  const to = cart.getBoundingClientRect()
  const x = to.left + to.width / 2 - (from.left + from.width / 2)
  // Where the cart sits once the header is back, even if it is still sliding down.
  const y = to.top - header.getBoundingClientRect().top + to.height / 2 - (from.top + from.height / 2)

  const copy = photo.cloneNode() as HTMLImageElement
  copy.alt = ''
  copy.setAttribute('aria-hidden', 'true')
  copy.removeAttribute('data-wait')
  Object.assign(copy.style, { position: 'fixed', left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`, height: `${from.height}px`, margin: '0', pointerEvents: 'none', zIndex: '60' })
  document.body.appendChild(copy)
  copy
    .animate(
      [
        { transform: 'none', opacity: 1 },
        { transform: `translate(${x * 0.55}px, ${y * 0.8}px) scale(0.42)`, opacity: 1, offset: 0.6 },
        { transform: `translate(${x}px, ${y}px) scale(0.06)`, opacity: 0.4 },
      ],
      { duration: 620, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' },
    )
    .finished.catch(() => undefined)
    .finally(() => copy.remove())
}

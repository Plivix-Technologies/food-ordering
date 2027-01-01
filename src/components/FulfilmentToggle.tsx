'use client'

import type { Fulfilment } from '@/lib/order'

/* Delivery or collection. Used on the website (`dark`) and on the phone order form. */
export function FulfilmentToggle({ value, onChange, dark }: { value: Fulfilment; onChange: (value: Fulfilment) => void; dark?: boolean }) {
  const option = (key: Fulfilment, label: string) => {
    const on = value === key
    const look = dark ? (on ? 'bg-snow text-coal' : 'text-snow/80 hover:text-snow') : on ? 'bg-[#17171c] text-white' : 'text-[#6d6a72]'
    return (
      <button type="button" aria-pressed={on} onClick={() => onChange(key)} className={`h-8 flex-1 cursor-pointer rounded-full text-sm font-semibold ${look}`}>{label}</button>
    )
  }
  return (
    <div role="group" aria-label="Delivery or collection" className={`flex gap-1 rounded-full border p-1 ${dark ? 'border-white/12 bg-card2' : 'border-[#e6e3e1] bg-[#f6f5f4]'}`}>
      {option('delivery', 'Delivery')}
      {option('collection', 'Collection')}
    </div>
  )
}

'use client'

import { Minus, Plus, X } from '@phosphor-icons/react'
import { useEffect, useRef, useState } from 'react'
import { gbp } from '@/lib/money'
import { type DishOptions, lineKey, unitPrice } from '@/lib/order'

export type Pickable = { id: number; name: string; price: number; options: DishOptions }

export type Chosen = { size: string; extras: string[]; quantity: number }

/* Asks for the size and extras before a dish goes into the order. `chosen` is set when changing a cart line. */
export function OptionPicker({ dish, chosen, onAdd, onClose }: { dish: Pickable; chosen?: Chosen; onAdd: (key: string, quantity: number) => void; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [size, setSize] = useState(chosen?.size ?? dish.options.sizes[0]?.name ?? '')
  const [extras, setExtras] = useState<string[]>(chosen?.extras ?? [])
  const [quantity, setQuantity] = useState(chosen?.quantity ?? 1)
  const price = unitPrice(dish, size, extras) ?? dish.price

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal()
  }, [])

  const row = 'flex cursor-pointer items-center gap-2 rounded-xl bg-card2 px-3 py-2 text-sm'
  const step = 'grid size-9 place-items-center rounded-full hover:bg-white/10'

  return (
    <dialog ref={dialog} onClose={onClose} aria-label={dish.name} className="m-auto w-[min(26rem,calc(100vw-1.5rem))] rounded-2xl bg-card p-4 text-snow backdrop:bg-black/70">
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-xl">{dish.name}</h2>
        <button type="button" onClick={onClose} aria-label="Close" className={step}><X size={18} weight="bold" /></button>
      </div>
      {dish.options.sizes.length > 0 && (
        <fieldset className="mt-2 space-y-1">
          <legend className="mb-1 text-sm font-bold">Size</legend>
          {dish.options.sizes.map((s) => (
            <label key={s.name} className={row}><input type="radio" name="size" checked={size === s.name} onChange={() => setSize(s.name)} /><span className="flex-1">{s.name}</span>{gbp(s.price)}</label>
          ))}
        </fieldset>
      )}
      {dish.options.extras.length > 0 && (
        <fieldset className="mt-3 space-y-1">
          <legend className="mb-1 text-sm font-bold">Extras</legend>
          {dish.options.extras.map((e) => (
            <label key={e.name} className={row}><input type="checkbox" checked={extras.includes(e.name)} onChange={(event) => setExtras((list) => (event.target.checked ? [...list, e.name] : list.filter((n) => n !== e.name)))} /><span className="flex-1">{e.name}</span>+ {gbp(e.price)}</label>
          ))}
        </fieldset>
      )}
      <div className="mt-3 flex items-center gap-2">
        <span className="flex items-center rounded-full border border-white/15">
          <button type="button" onClick={() => setQuantity((q) => Math.max(1, q - 1))} aria-label="One less" className={step}><Minus size={14} weight="bold" /></button>
          <span className="w-6 text-center font-bold">{quantity}</span>
          <button type="button" onClick={() => setQuantity((q) => Math.min(50, q + 1))} aria-label="One more" className={step}><Plus size={14} weight="bold" /></button>
        </span>
        <button type="button" onClick={() => { onAdd(lineKey(dish.id, size, extras), quantity); onClose() }} className="flex-1 rounded-full bg-red py-2.5 font-extrabold text-white hover:bg-red-deep">{chosen ? 'Update' : 'Add'} {gbp(price * quantity)}</button>
      </div>
    </dialog>
  )
}

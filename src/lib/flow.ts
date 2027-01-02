export type Status = 'unpaid' | 'new' | 'confirmed' | 'preparing' | 'ready' | 'delivered' | 'cancelled'

// new: waiting for the agency. confirmed: with the restaurant. ready: on the way, or waiting to be collected.
const moves: Record<Status, Status[]> = {
  // Only a payment moves an unpaid order.
  unpaid: [],
  new: ['confirmed', 'cancelled'],
  confirmed: ['preparing', 'cancelled'],
  preparing: ['ready', 'cancelled'],
  ready: ['delivered', 'cancelled'],
  delivered: [],
  cancelled: [],
}

export const canMove = (from: string, to: string) => Object.hasOwn(moves, from) && moves[from as Status].includes(to as Status)
export const customerCanCancel = (status: string) => status === 'new' || status === 'confirmed'
export const isFinished = (status: string) => status === 'delivered' || status === 'cancelled'

// Minutes. The agency has the first few; after that the order goes to the restaurant by itself.
export const AUTO_FORWARD_AFTER = 5
export const STUCK_AFTER = 10

export const isStuck = (status: string, createdAt: Date, now = new Date()) =>
  (status === 'new' || status === 'confirmed') && +now - +createdAt >= STUCK_AFTER * 60_000

export const PREP_TIMES = [15, 20, 30, 45, 60]
export const REJECT_REASONS = ['Too busy', 'A dish has run out', 'Closing soon', 'Address is too far', 'Other']
export const isRejectReason = (value: string) => REJECT_REASONS.includes(value)

export const PAUSES = [{ value: '30', label: '30 minutes' }, { value: '60', label: '1 hour' }, { value: 'today', label: 'Rest of today' }]

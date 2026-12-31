export type Status = 'new' | 'confirmed' | 'delivered' | 'cancelled'

const moves: Record<Status, Status[]> = {
  new: ['confirmed', 'cancelled'],
  confirmed: ['delivered', 'cancelled'],
  delivered: [],
  cancelled: [],
}

export const canMove = (from: string, to: string) => Object.hasOwn(moves, from) && moves[from as Status].includes(to as Status)

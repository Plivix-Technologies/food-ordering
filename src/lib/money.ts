/* Money is kept as whole pence. */
const format = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' })

export const gbp = (pence: number) => format.format(pence / 100)

// Reads what a person types in a price box: "4", "4.5", "£4.50". Returns pence, or null.
export function parsePounds(value: unknown): number | null {
  const match = String(value ?? '').trim().replace(/^£\s*/, '').match(/^(\d{1,5})(?:\.(\d{1,2}))?$/)
  return match ? Number(match[1]) * 100 + Number((match[2] || '').padEnd(2, '0')) : null
}

export const poundsInput = (pence: number) => (pence / 100).toFixed(2)

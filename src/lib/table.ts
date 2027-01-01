/* Search, paging and export for the panel lists. */

export function paginate<T>(rows: T[], page: number, size: number) {
  const pages = Math.max(1, Math.ceil(rows.length / size))
  const current = Math.min(Math.max(page || 1, 1), pages)
  return { rows: rows.slice((current - 1) * size, current * size), page: current, pages, total: rows.length }
}

export function matches(q: string, ...values: unknown[]) {
  const term = q.trim().toLowerCase()
  return !term || values.some((v) => String(v ?? '').toLowerCase().includes(term))
}

export const readQuery = (value: unknown) => String(value ?? '').trim().slice(0, 60)

// Text starting like a formula is quoted off, because names and reviews come from the public.
const cell = (value: string | number) => {
  const text = typeof value === 'string' && /^[=+\-@\t\r]/.test(value) ? `'${value}` : String(value)
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

// The leading mark makes Excel read the file as UTF-8.
export const toCsv = (headers: string[], rows: (string | number)[][]) => '\uFEFF' + [headers, ...rows].map((r) => r.map(cell).join(',') + '\r\n').join('')

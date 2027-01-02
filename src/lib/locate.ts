import type { Point } from './area'
import { readDistrict } from './browse'
import { normalizePostcode } from './order'

const found = new Map<string, Point | 'unknown'>()

/*
 * Where a UK postcode or district is, from postcodes.io. 'unknown': no such place.
 * null: the lookup could not be reached, so nothing can be said.
 */
export async function locate(value: string, get: typeof fetch = fetch): Promise<Point | 'unknown' | null> {
  const full = normalizePostcode(value)
  const key = full ?? readDistrict(value)
  if (!key) return 'unknown'
  const known = found.get(key)
  if (known) return known
  try {
    const response = await get(`https://api.postcodes.io/${full ? 'postcodes' : 'outcodes'}/${encodeURIComponent(key)}`, { signal: AbortSignal.timeout(4000) })
    if (response.status !== 404 && !response.ok) return null
    const result = response.status === 404 ? null : (await response.json())?.result
    const point = typeof result?.latitude === 'number' && typeof result?.longitude === 'number' ? { latitude: result.latitude, longitude: result.longitude } : 'unknown'
    if (found.size > 5000) found.clear()
    found.set(key, point)
    return point
  } catch {
    return null
  }
}

/* Distances for delivery ranges. Used in the browser and on the server. */

export type Point = { latitude: number; longitude: number }

// Straight line over the globe, in miles.
export function milesBetween(a: Point, b: Point) {
  const rad = (degrees: number) => (degrees * Math.PI) / 180
  const h = Math.sin(rad(b.latitude - a.latitude) / 2) ** 2 + Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(rad(b.longitude - a.longitude) / 2) ** 2
  return 3958.8 * 2 * Math.asin(Math.sqrt(h))
}

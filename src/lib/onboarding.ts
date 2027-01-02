/* What is still missing before a restaurant is ready. Warnings only: nothing here blocks publishing. */
export function onboardingGaps(
  r: { address: string; phone: string; cover: string | null; postcode: string; rangeMiles: number | null; postcodes: string },
  has: { dishes: number; logins: number; agreement: 'signed' | 'changed' | 'unsigned' },
) {
  return [
    has.agreement === 'unsigned' && 'The agreement is not signed.',
    has.agreement === 'changed' && 'The agreement needs a new signature.',
    !has.logins && 'There is no restaurant login.',
    !has.dishes && 'The menu has no dishes.',
    !r.address && 'The address is missing.',
    !r.phone && 'The phone number is missing. Customers need it for allergy questions.',
    !(r.postcode && r.rangeMiles) && !r.postcodes && 'The delivery area is not set.',
    !r.cover && 'There is no cover picture.',
  ].filter((x): x is string => Boolean(x))
}

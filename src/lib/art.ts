// Stand-in photos (AI generated, background removed), shown only until a real picture is uploaded in the admin panel.
// Order matters: the first pattern that matches a name wins.
const rules: [RegExp, string][] = [
  [/zinger/, 'zinger'], [/burger/, 'burger'], [/fries|chips/, 'fries'], [/pizza/, 'pizza'],
  [/drink|cola|juice|lassi|water|shake/, 'drink'],
  [/beef (biryani|pulao)/, 'beef-biryani'], [/biryani|pulao|family deg/, 'biryani'],
  [/mutton (karahi|handi)/, 'mutton-karahi'], [/karahi|handi|qorma|korma|daal|nihari/, 'karahi'],
  [/tikka|wing|broast|chicken piece/, 'tikka'], [/kabab|kebab|bbq|boti/, 'kabab'],
  [/naan|roti|paratha|bread/, 'naan'], [/salad|kachumber/, 'salad'], [/raita|soup|chutney/, 'raita'],
  [/noodle|chowmein|chow mein|pasta/, 'noodles'], [/chinese|chilli/, 'chilli-chicken'],
  [/cake|sweet|dessert|kheer/, 'cake'], [/rice/, 'rice'],
]

export function art(...names: (string | null | undefined)[]): string {
  for (const name of names) {
    const hit = name && rules.find(([pattern]) => pattern.test(name.toLowerCase()))
    if (hit) return `/cut/${hit[1]}.webp`
  }
  return '/cut/biryani.webp'
}

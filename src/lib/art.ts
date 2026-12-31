// Stand-in illustrations, shown only until a real picture is uploaded in the admin panel.
const rules: [RegExp, string][] = [
  [/burger|zinger/, 'burger'], [/fries|chips/, 'fries'], [/pizza/, 'pizza'],
  [/drink|cola|juice|lassi|water|shake/, 'drink'], [/biryani|pulao/, 'curry'],
  [/karahi|handi|qorma|korma|daal|nihari|deg|pot/, 'pot'], [/tikka|wing|broast|chicken piece/, 'drumstick'],
  [/kabab|kebab|bbq|boti/, 'meat'], [/naan|roti|paratha|bread/, 'flatbread'],
  [/salad|kachumber/, 'salad'], [/raita|soup|chutney/, 'bowl'], [/chinese/, 'takeout'],
  [/noodle|chowmein|pasta/, 'noodles'], [/cake|sweet|dessert|kheer/, 'cake'], [/rice/, 'rice'],
]

export function art(...names: (string | null | undefined)[]): string {
  for (const name of names) {
    const hit = name && rules.find(([pattern]) => pattern.test(name.toLowerCase()))
    if (hit) return `/food/${hit[1]}.webp`
  }
  return '/food/curry.webp'
}

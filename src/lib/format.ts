export const money = new Intl.NumberFormat('en-NP', { style: 'currency', currency: 'NPR', maximumFractionDigits: 0 })

export function formatPrice(value: string | number | null | undefined) {
  return value === null || value === undefined ? '—' : money.format(Number(value))
}

// Clothing sizes in the order people expect (XS before S before M…). Numeric
// sizes such as waist 28/30/32 sort by number; anything else keeps its place.
const SIZE_ORDER = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', '2XL', 'XXXL', '3XL', '4XL']
export function sizeRank(size: string) {
  const upper = size.trim().toUpperCase()
  const index = SIZE_ORDER.indexOf(upper)
  if (index >= 0) return index
  const numeric = Number.parseFloat(upper)
  if (Number.isFinite(numeric)) return 100 + numeric
  return 1000
}
export function bySize<T extends { size: string }>(a: T, b: T) { return sizeRank(a.size) - sizeRank(b.size) }

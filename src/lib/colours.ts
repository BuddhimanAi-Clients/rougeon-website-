import { bySize } from './format'
import type { Product } from '../types/catalog'

const SWATCHES: Record<string, string> = {
  black: '#16171a', white: '#ffffff', 'off-white': '#f5f1e6', grey: '#9a9a9a', gray: '#9a9a9a', charcoal: '#3b3d42', navy: '#1f2a52', blue: '#2f5bd3', sky: '#8cc4ec',
  green: '#1f5a3a', 'olive green': '#4d5a2a', olive: '#6b7a34', red: '#c8312f', maroon: '#7a1f2b', pink: '#f2a7c3', babypink: '#f7c6d6', 'baby pink': '#f7c6d6',
  purple: '#7a4bc4', lavender: '#b9a6e0', brown: '#7a4f2c', beige: '#d9c6a3', cream: '#f1e7cf', sand: '#d8c29a', khaki: '#b3a17a', yellow: '#f2c230', mustard: '#c9a227', orange: '#ec7a2c',
}
const MIXED = 'conic-gradient(#e33d3d, #f2c230, #2f7a46, #2f5bd3, #7a4bc4, #e33d3d)'
const same = (a: string | null, b: string) => a !== null && a.toLowerCase() === b.toLowerCase()

/** The CSS background for a colour dot. "Black/Grey" is split in two; an unknown name gets a rainbow. */
export function swatchOf(colour: string) {
  const parts = colour.toLowerCase().split('/').map((part) => SWATCHES[part.trim()])
  if (parts.some((part) => !part)) return MIXED
  return parts.length > 1 ? `linear-gradient(135deg, ${parts[0]} 50%, ${parts[1]} 50%)` : parts[0]
}

export function coloursOf(product: Product) {
  return [...new Set([...product.variants].sort(bySize).map((variant) => variant.color))]
}

export function colourInStock(product: Product, colour: string) {
  return product.variants.some((variant) => variant.color === colour && variant.available)
}

/** The biggest discount of a colour's sizes; 0 when it is not on sale. */
export function colourPercent(product: Product, colour: string) {
  return Math.max(0, ...product.variants.filter((variant) => variant.color === colour).map((variant) => variant.sale?.percent ?? 0))
}

/**
 * The colour shown first, on cards and on the product page: in stock, with its
 * own photo when there is one. When colours have different discounts the best
 * one leads, or the one with the discount being shopped for.
 */
export function defaultColour(product: Product, discount?: number) {
  const wanted = (colour: string) => {
    if (discount && product.variants.some((variant) => variant.color === colour && variant.sale?.percent === discount)) return 100
    return colourPercent(product, colour)
  }
  const colours = coloursOf(product)
  if (product.sale?.isUpTo) colours.sort((a, b) => wanted(b) - wanted(a))
  const pictured = (product.media ?? []).flatMap((image) => colours.find((colour) => same(image.color, colour)) ?? [])
  const available = (list: string[]) => list.find((colour) => colourInStock(product, colour))
  if (product.sale?.isUpTo) return available(colours) ?? colours[0] ?? ''
  return available(pictured) ?? available(colours) ?? pictured[0] ?? colours[0] ?? ''
}

/** That colour's own photos, then the general ones. A colour without photos falls back to the general set. */
export function photosOf(product: Product, colour: string) {
  const media = product.media ?? []
  if (media.length === 0) return product.images
  const own = media.filter((image) => same(image.color, colour)).map((image) => image.url)
  const general = media.filter((image) => image.color === null).map((image) => image.url)
  if (own.length > 0) return [...own, ...general]
  return general.length > 0 ? general : media.map((image) => image.url)
}

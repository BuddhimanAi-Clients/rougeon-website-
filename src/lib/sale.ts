import type { CSSProperties } from 'react'
import type { CurrentSale, SaleColors } from '../types/sale'
import type { CartItem } from '../types/commerce'

export const SALE_HREF = '/shop?onSale=true'

const nepalTime = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kathmandu', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit', hour12: true })

export function saleEnds(endsAt: string) {
  return `Ends ${nepalTime.format(new Date(endsAt))}`
}

export function saleOffer(sale: CurrentSale) {
  return `${sale.isUpTo ? 'Up to ' : ''}${sale.percent}% off ${sale.coversEverything ? 'everything' : 'selected styles'}`
}

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((at) => { const value = parseInt(hex.slice(at, at + 2), 16) / 255; return value <= .03928 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4 })
  return .2126 * r + .7152 * g + .0722 * b
}
const contrast = (a: string, b: string) => { const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y); return (high + .05) / (low + .05) }
const textOn = (background: string) => contrast('#ffffff', background) >= contrast('#0b0b0d', background) ? '#ffffff' : '#0b0b0d'

/** An admin's own colours in place of the theme's. Text stays readable whatever was picked; keep in step with the admin's bannerVars. */
export function saleVars(colors: SaleColors | null | undefined): CSSProperties | undefined {
  if (!colors) return undefined
  const { background, accent } = colors
  const text = textOn(background)
  const pop = contrast(accent, background) >= 2.5 ? accent : text
  return { '--sale-bg': background, '--sale-fg': text, '--sale-figure': pop, '--sale-pop': pop, '--sale-pop-fg': textOn(pop), '--sale-bar': background, '--sale-bar-fg': text } as CSSProperties
}

const round = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100

/**
 * What the membership tier takes off a bag, the way checkout works it out: on a
 * sale that does not combine with membership, the member pays the sale price or
 * their tier price, whichever is lower.
 */
export function memberDiscount(items: CartItem[], percent: number) {
  if (!(percent > 0)) return 0
  let base = 0
  let beyondSale = 0
  for (const item of items) {
    if (item.product.membershipDiscountEligible === false) continue
    const lineTotal = Number(item.lineTotal)
    if (!item.variant.originalPrice || item.product.sale?.stackWithMembership) { base += lineTotal; continue }
    const original = Number(item.variant.originalPrice) * item.qty
    beyondSale += Math.max(0, round(original * percent / 100) - (original - lineTotal))
  }
  return round(round(base * percent / 100) + beyondSale)
}

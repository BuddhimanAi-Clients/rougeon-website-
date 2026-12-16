import type { Product } from '../types/catalog'
import type { CurrentSale } from '../types/sale'
import type { CartItem } from '../types/commerce'

export const SALE_HREF = '/shop?onSale=true'

const nepalTime = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kathmandu', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit', hour12: true })

export function saleEnds(endsAt: string) {
  return `Ends ${nepalTime.format(new Date(endsAt))}`
}

export function saleOffer(sale: CurrentSale) {
  return `${sale.percent}% off ${sale.coversEverything ? 'everything' : 'selected styles'}`
}

/** The first photo without a background; a plain JPG would cover the big number with a rectangle. */
export function cutoutPhoto(products: Product[]) {
  return products.flatMap((product) => product.images).find((image) => /\.(png|webp)(\?|$)/i.test(image))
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

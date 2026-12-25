import type { Metadata } from 'next'
import type { CurrentSale } from '../types/sale'
import { fetchCurrentSales, fetchSiteImages, fetchSiteTheme } from './server-api'
import { openGraphWith, SITE_NAME } from './site'

/** Raise this when the card's design changes, so chat apps fetch the new picture. */
const CARD_DESIGN = 'd2'

const nepalDay = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kathmandu', day: 'numeric', month: 'short' })

/** The words of the link preview while an offer runs; the biggest live offer wins. Null when nothing is on sale. */
export async function currentOffer() {
  const [sales, theme] = await Promise.all([fetchCurrentSales(), fetchSiteTheme()])
  const sale = sales.reduce<CurrentSale | null>((best, item) => (!best || item.percent > best.percent ? item : best), null)
  if (!sale) return null
  return {
    title: theme === 'christmas' ? 'Christmas sale' : sale.name,
    percent: sale.percent,
    upTo: Boolean(sale.isUpTo),
    ends: sale.endsAt ? nepalDay.format(new Date(sale.endsAt)) : null,
  }
}

/**
 * The link preview of the home page and the campaign links: the offer card while
 * a sale is live, else the admin's own photo. Apps remember a picture by its
 * address, so the address changes with the offer.
 */
export async function shareOpenGraph(): Promise<NonNullable<Metadata['openGraph']>> {
  const [offer, images] = await Promise.all([currentOffer(), fetchSiteImages()])
  if (!offer) return openGraphWith(images?.['share-preview'])
  const off = `${offer.upTo ? 'Up to ' : ''}${offer.percent}% off`
  const version = new URLSearchParams({ v: [CARD_DESIGN, offer.title, offer.percent, offer.upTo ? 'upto' : 'flat', offer.ends ?? 'open'].join('-').toLowerCase().replace(/[^a-z0-9]+/g, '-') })
  return {
    ...openGraphWith(null),
    title: `${offer.title}: ${off.toLowerCase()} | ${SITE_NAME}`,
    description: `${off}${offer.ends ? ` until ${offer.ends}` : ''}. Delivery all over Nepal.`,
    images: [{ url: `/share/offer?${version}`, width: 1200, height: 630, alt: `${offer.title}: ${off}`, type: 'image/jpeg' }],
  }
}

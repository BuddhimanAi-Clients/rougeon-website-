/** Public address of the storefront, without a trailing slash. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://www.rogueon.store').replace(/\/$/, '')
/** The shop's Meta Pixel, "Rogueon Website" (a public number, seen by every browser). */
export const META_PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID || '1188836034115102'
export const SITE_NAME = 'ROGUEON'
export const SITE_TITLE = 'ROGUEON | Official Store'
export const SITE_DESCRIPTION = 'Streetwear from Nepal. Break ★ Rules ★ Repeat. Shop the latest ROGUEON drop with delivery across Nepal.'
export const DEFAULT_OG_IMAGE = '/og/store.jpg'

export const STORE = {
  address: 'Sambala Complex, Boudha, Kathmandu',
  locality: 'Kathmandu',
  country: 'NP',
  phone: '+9779761846811',
  email: 'rogueonnepal@gmail.com',
  instagram: 'https://www.instagram.com/rogueonofficial/',
}

/** The link preview image: the admin's photo when there is one, else the built-in card. */
export function openGraphWith(shareImage: string | null | undefined) {
  return shareImage ? { ...defaultOpenGraph, images: [{ url: shareImage, alt: SITE_NAME }] } : defaultOpenGraph
}

export function absoluteUrl(path: string) {
  if (/^https?:\/\//i.test(path)) return path
  return `${SITE_URL}${path.startsWith('/') ? '' : '/'}${path}`
}

/**
 * Next.js replaces (does not merge) a page's `openGraph`, so every page spreads
 * these defaults to keep the site name, locale and preview image.
 */
export const defaultOpenGraph = {
  type: 'website' as const,
  siteName: SITE_NAME,
  locale: 'en_NP',
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  images: [{ url: DEFAULT_OG_IMAGE, width: 1200, height: 630, alt: SITE_NAME, type: 'image/jpeg' }],
}

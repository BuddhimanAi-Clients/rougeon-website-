import { API_BASE_URL } from './api'
import { META_PIXEL_ID, SITE_URL } from './site'

/*
 * Counts visits for the "Ad visits" page in Admin, and tells Meta what visitors
 * from its ads did (the Meta Pixel). Neither may ever slow down or break the
 * shop, so every failure here is ignored.
 */

type Fbq = ((...args: unknown[]) => void) & { callMethod?: (...args: unknown[]) => void; queue: unknown[]; push: unknown; loaded: boolean; version: string; disablePushState?: boolean }
declare global { interface Window { fbq?: Fbq; _fbq?: Fbq } }

type Item = { id: string; name: string; price: number; qty?: number }
type VisitEvent = { type: 'product_view' | 'add_to_cart'; productId: string } | { type: 'checkout' } | { type: 'order'; orderId: string }

/** Short links used in our own messages, counted as if they carried these tags. */
const CAMPAIGN_LINKS: Record<string, string> = {
  '/sale': '?utm_source=instagram&utm_medium=dm&utm_campaign=dm-winback-sale',
  '/new': '?utm_source=instagram&utm_medium=dm&utm_campaign=dm-winback',
}

/** The home page, at its own address or under a campaign link. */
export const isHomeRoute = (segments: string[]) => segments.length === 0 || (segments.length === 1 && `/${segments[0]}` in CAMPAIGN_LINKS)

const VISIT_KEY = 'rogueon-visit'
const AD_KEY = 'rogueon-ad'
/** Which ad that was, so a visitor coming back by themselves is still counted for it. */
const AD_CAMPAIGN_KEY = 'rogueon-ad-campaign'
const VISIT_ENDS_AFTER_MS = 30 * 60_000
const AD_COUNTS_FOR_MS = 7 * 24 * 60 * 60_000
const PAID = /^(paid|cpc|ppc|cpm|ads?|paid[-_ ]?social)$/i
/** Pages whose address can hold an order number or a sign-in code: Meta is told nothing there. */
const PRIVATE_PAGES = /^\/(account|auth|orders|payment)(\/|$)/

let visit: { id: string; seenAt: number; arrival: string } | null = null
let sent: Promise<unknown> = Promise.resolve()

const post = (path: string, body: object) => fetch(`${API_BASE_URL}/api/v1/visits${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), keepalive: true, credentials: 'omit' }).catch(() => undefined)

/** The visit this page belongs to: the open one, or a new one after 30 quiet minutes or a new tagged link. */
function currentVisit() {
  const now = Date.now()
  const own = new URLSearchParams(window.location.search)
  const search = own.has('utm_source') ? window.location.search : CAMPAIGN_LINKS[window.location.pathname] ?? ''
  const query = new URLSearchParams(search)
  const arrival = search.slice(0, 500)
  visit ??= JSON.parse(sessionStorage.getItem(VISIT_KEY) ?? 'null')
  if (!visit || now - visit.seenAt > VISIT_ENDS_AFTER_MS || (arrival && arrival !== visit.arrival)) {
    visit = { id: crypto.randomUUID(), seenAt: now, arrival }
    const utm = (name: string, max: number) => query.get(name)?.trim().slice(0, max) || undefined
    if (PAID.test(utm('utm_medium', 60) ?? '')) {
      localStorage.setItem(AD_KEY, String(now))
      localStorage.setItem(AD_CAMPAIGN_KEY, utm('utm_campaign', 120) ?? '')
    }
    const recentAd = now - Number(localStorage.getItem(AD_KEY) ?? 0) < AD_COUNTS_FOR_MS
    const from = document.referrer ? new URL(document.referrer).hostname : ''
    sent = post('', {
      id: visit.id,
      path: window.location.pathname.slice(0, 200),
      utmSource: utm('utm_source', 60),
      utmMedium: utm('utm_medium', 60),
      utmCampaign: utm('utm_campaign', 120),
      referrer: from && from !== window.location.hostname ? from.slice(0, 120) : undefined,
      recentAd,
      adCampaign: recentAd ? localStorage.getItem(AD_CAMPAIGN_KEY) || undefined : undefined,
    })
  }
  visit.seenAt = now
  sessionStorage.setItem(VISIT_KEY, JSON.stringify(visit))
  return visit.id
}

function record(event: VisitEvent) {
  try {
    const id = currentVisit()
    // After the visit itself is stored, or the event would have nothing to belong to.
    void sent.then(() => post(`/${id}/events`, event))
  } catch { /* storage blocked: this visit is simply not counted */ }
}

/** Meta's loader, started on first use and only on the real shop, never on previews or a developer's computer. */
function pixel(...args: unknown[]) {
  try {
    if (!META_PIXEL_ID || window.location.protocol !== 'https:' || window.location.hostname !== new URL(SITE_URL).hostname || PRIVATE_PAGES.test(window.location.pathname)) return
    if (!window.fbq) {
      const fbq = ((...call: unknown[]) => { if (fbq.callMethod) fbq.callMethod(...call); else fbq.queue.push(call) }) as Fbq
      fbq.queue = []
      fbq.push = fbq
      fbq.loaded = true
      fbq.version = '2.0'
      // Pages are reported below, so the private ones can be left out.
      fbq.disablePushState = true
      window.fbq = window._fbq = fbq
      // Without this Meta also reads button labels and page details by itself.
      fbq('set', 'autoConfig', false, META_PIXEL_ID)
      fbq('init', META_PIXEL_ID)
      const script = document.createElement('script')
      script.async = true
      script.src = 'https://connect.facebook.net/en_US/fbevents.js'
      document.head.append(script)
    }
    window.fbq(...args)
  } catch { /* an ad blocker must not break the shop */ }
}

/** What Meta matches with the catalogue: our product ids are the catalogue's content ids. */
const contents = (items: Item[], value = items.reduce((total, item) => total + item.price * (item.qty ?? 1), 0)) => ({
  content_type: 'product',
  content_ids: [...new Set(items.map((item) => item.id))],
  contents: items.map((item) => ({ id: item.id, quantity: item.qty ?? 1 })),
  ...(items.length === 1 ? { content_name: items[0].name } : {}),
  currency: 'NPR',
  value,
})

export function trackPage() {
  try { currentVisit() } catch { /* as above */ }
  pixel('track', 'PageView')
}

export function trackProductView(item: Item) {
  record({ type: 'product_view', productId: item.id })
  pixel('track', 'ViewContent', contents([item]))
}

export function trackAddToBag(item: Item) {
  record({ type: 'add_to_cart', productId: item.id })
  pixel('track', 'AddToCart', contents([item]))
}

export function trackCheckout(items: Item[]) {
  record({ type: 'checkout' })
  pixel('track', 'InitiateCheckout', contents(items))
}

export function trackOrder(orderId: string, items: Item[], value: number) {
  record({ type: 'order', orderId })
  pixel('track', 'Purchase', contents(items, value), { eventID: orderId })
}

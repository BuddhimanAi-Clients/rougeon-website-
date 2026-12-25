import type { Metadata } from 'next'
import Home from '../page'
import { shareOpenGraph } from '../../lib/share-offer'

export const revalidate = 300

/**
 * The home page under the short link our Instagram messages carry while an offer runs
 * (see CAMPAIGN_LINKS in lib/tracking.ts). Its own address, because chat apps
 * keep a link's preview for days: /sale and /new never show each other's.
 */
export async function generateMetadata(): Promise<Metadata> {
  return { alternates: { canonical: '/' }, openGraph: { ...await shareOpenGraph(), url: '/sale' } }
}

export default function Sale() {
  return <Home />
}

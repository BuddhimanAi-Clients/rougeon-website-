import type { Metadata } from 'next'
import Home from '../page'
import { shareOpenGraph } from '../../lib/share-offer'

export const revalidate = 300

/**
 * The home page under the short link our Instagram messages carry when no offer runs
 * (see CAMPAIGN_LINKS in lib/tracking.ts). Its own address, because chat apps
 * keep a link's preview for days: /sale and /new never show each other's.
 */
export async function generateMetadata(): Promise<Metadata> {
  return { alternates: { canonical: '/' }, openGraph: { ...await shareOpenGraph(), url: '/new' } }
}

export default function New() {
  return <Home />
}

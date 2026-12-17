import type { Metadata } from 'next'
import { MembershipPage } from '../../views/MembershipPage'
import { fetchMembershipTiers, fetchSiteImages } from '../../lib/server-api'
import { openGraphWith } from '../../lib/site'

export const revalidate = 300

export async function generateMetadata(): Promise<Metadata> {
  const description = 'Join ROGUEON membership for free. Every order, online or in store, moves you up a tier for a bigger discount and a better birthday gift.'
  return {
    title: 'Membership',
    description,
    alternates: { canonical: '/membership' },
    openGraph: { ...openGraphWith((await fetchSiteImages())?.['share-preview']), title: 'Membership | ROGUEON', description, url: '/membership' },
  }
}

export default async function Membership() {
  return <MembershipPage initialTiers={(await fetchMembershipTiers()) ?? undefined} />
}

import type { Metadata } from 'next'
import { HomePage } from '../views/HomePage'
import { fetchCategories, fetchMembershipTiers, fetchProducts, fetchSiteImages } from '../lib/server-api'
import { openGraphWith } from '../lib/site'

export const revalidate = 300

export async function generateMetadata(): Promise<Metadata> {
  return {
    alternates: { canonical: '/' },
    openGraph: { ...openGraphWith((await fetchSiteImages())?.['share-preview']), url: '/' },
  }
}

export default async function Home() {
  const [products, categories, tiers] = await Promise.all([fetchProducts({ sort: 'newest', limit: '8' }), fetchCategories(), fetchMembershipTiers()])
  return <HomePage initialProducts={products ?? undefined} initialCategories={categories ?? undefined} initialTiers={tiers ?? undefined} />
}

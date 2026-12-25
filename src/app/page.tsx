import type { Metadata } from 'next'
import { HomePage } from '../views/HomePage'
import { fetchCategories, fetchCurrentSales, fetchDiscounts, fetchMembershipTiers, fetchProducts } from '../lib/server-api'
import { shareOpenGraph } from '../lib/share-offer'

export const revalidate = 300

export async function generateMetadata(): Promise<Metadata> {
  return {
    alternates: { canonical: '/' },
    openGraph: { ...await shareOpenGraph(), url: '/' },
  }
}

export default async function Home() {
  const [products, categories, tiers] = await Promise.all([fetchProducts({ sort: 'newest', limit: '8' }), fetchCategories(), fetchMembershipTiers()])
  const isSale = (await fetchCurrentSales()).length > 0
  const [saleProducts, discounts] = isSale ? await Promise.all([fetchProducts({ onSale: 'true', limit: '8' }), fetchDiscounts()]) : []
  return <HomePage initialProducts={products ?? undefined} initialCategories={categories ?? undefined} initialTiers={tiers ?? undefined} initialSaleProducts={saleProducts ?? undefined} initialDiscounts={discounts ?? undefined} />
}

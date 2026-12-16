import type { Metadata } from 'next'
import { HomePage } from '../views/HomePage'
import { fetchCategories, fetchProducts, fetchSiteImages } from '../lib/server-api'
import { openGraphWith } from '../lib/site'

export const revalidate = 300

export async function generateMetadata(): Promise<Metadata> {
  return {
    alternates: { canonical: '/' },
    openGraph: { ...openGraphWith((await fetchSiteImages())?.['share-preview']), url: '/' },
  }
}

export default async function Home() {
  const [products, categories] = await Promise.all([fetchProducts({ sort: 'newest', limit: '8' }), fetchCategories()])
  return <HomePage initialProducts={products ?? undefined} initialCategories={categories ?? undefined} />
}

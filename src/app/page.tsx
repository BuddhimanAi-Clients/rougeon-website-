import type { Metadata } from 'next'
import { HomePage } from '../views/HomePage'
import { fetchCategories, fetchProducts } from '../lib/server-api'
import { defaultOpenGraph } from '../lib/site'

export const revalidate = 300

export const metadata: Metadata = {
  alternates: { canonical: '/' },
  openGraph: { ...defaultOpenGraph, url: '/' },
}

export default async function Home() {
  const [products, categories] = await Promise.all([fetchProducts({ sort: 'newest', limit: '8' }), fetchCategories()])
  return <HomePage initialProducts={products ?? undefined} initialCategories={categories ?? undefined} />
}

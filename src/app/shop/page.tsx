import type { Metadata } from 'next'
import { Suspense } from 'react'
import { CatalogPage } from '../../views/CatalogPage'
import { fetchCategories, fetchProducts, flattenCategories, fetchSiteImages } from '../../lib/server-api'
import { JsonLd } from '../../components/seo/JsonLd'
import { SITE_URL, absoluteUrl, openGraphWith } from '../../lib/site'

type SearchParams = Promise<Record<string, string | string[] | undefined>>

function single(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value
}

/** The query the client will use, in the same order, so the server's first page can be reused. */
function toQuery(params: Record<string, string | string[] | undefined>) {
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    const first = single(value)
    if (first !== undefined) query.set(key, first)
  }
  return query
}

export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const params = await searchParams
  const categorySlug = single(params.categorySlug)
  const search = single(params.search)
  const categories = categorySlug ? await fetchCategories() : null
  const category = categorySlug ? flattenCategories(categories ?? []).find((item) => item.slug === categorySlug) : undefined
  const onSale = single(params.onSale) === 'true'
  const title = category ? `${category.name} | Shop` : onSale ? 'Sale' : 'Shop'
  const description = category
    ? `Shop ${category.name} from ROGUEON. Streetwear from Nepal with delivery across the country and cash on delivery.`
    : onSale
    ? 'ROGUEON sale: hoodies, tees, jackets and more at reduced prices, with delivery across Nepal and cash on delivery.'
    : 'Shop the full ROGUEON collection: hoodies, tees, jackets and more. Streetwear from Nepal with delivery across the country.'
  // A category is its own page; search results, sorting and other filters are not.
  const canonical = category ? `/shop?categorySlug=${encodeURIComponent(category.slug)}` : onSale ? '/shop?onSale=true' : '/shop'
  return {
    title,
    description,
    alternates: { canonical },
    robots: search || (categorySlug && !category) ? { index: false, follow: true } : undefined,
    openGraph: { ...openGraphWith((await fetchSiteImages())?.['share-preview']), title: `${title} | ROGUEON`, description, url: canonical, ...(category?.imageUrl ? { images: [{ url: category.imageUrl, alt: category.name }] } : {}) },
  }
}

export default async function Shop({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams
  const query = toQuery(params)
  const [categories, firstPage] = await Promise.all([
    fetchCategories(),
    fetchProducts({ limit: '12', page: '1', ...Object.fromEntries(query) }),
  ])
  const categorySlug = query.get('categorySlug')
  const category = categorySlug ? flattenCategories(categories ?? []).find((item) => item.slug === categorySlug) : undefined
  const breadcrumbs = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'Shop', item: absoluteUrl('/shop') },
      ...(category ? [{ '@type': 'ListItem', position: 3, name: category.name, item: absoluteUrl(`/shop?categorySlug=${encodeURIComponent(category.slug)}`) }] : []),
    ],
  }
  return (
    <>
      <JsonLd data={breadcrumbs} />
      <Suspense>
        <CatalogPage initialCategories={categories ?? undefined} initialPage={firstPage ?? undefined} initialQuery={query.toString()} />
      </Suspense>
    </>
  )
}

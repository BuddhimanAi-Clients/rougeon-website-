import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { cache } from 'react'
import { ProductDetailPage } from '../../../views/ProductDetailPage'
import { JsonLd } from '../../../components/seo/JsonLd'
import { fetchProduct } from '../../../lib/server-api'
import { SITE_NAME, SITE_URL, absoluteUrl, defaultOpenGraph } from '../../../lib/site'
import type { Product } from '../../../types/catalog'

export const revalidate = 300

// Built on first visit and cached, then refreshed in the background every five minutes.
export async function generateStaticParams() {
  return []
}

type Params = Promise<{ slug: string }>

// generateMetadata and the page share one request per render.
const loadProduct = cache((slug: string) => fetchProduct(slug))

function photos(product: Product) {
  const urls = product.media?.length ? product.media.map((image) => image.url) : product.images
  return [...new Set(urls)].map(absoluteUrl)
}

/** First sentences of the description, cut at a word boundary for search snippets. */
function summary(product: Product) {
  const text = product.description.replace(/\s+/g, ' ').trim()
  const fallback = `${product.name} by ROGUEON, ${product.category.name}. Streetwear from Nepal with delivery across the country.`
  if (!text) return fallback
  if (text.length <= 160) return text
  return `${text.slice(0, 157).replace(/\s+\S*$/, '')}…`
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params
  const product = await loadProduct(slug)
  if (product === null) return { title: 'Product not found', robots: { index: false, follow: true } }
  if (!product) return { title: 'Product', alternates: { canonical: `/products/${encodeURIComponent(slug)}` } }
  const description = summary(product)
  const canonical = `/products/${encodeURIComponent(product.slug)}`
  // The preview picture comes from opengraph-image.tsx (photo, name, price and
  // sizes on one card). Setting images here would override it, so leave them out.
  const { images: _storeImage, ...openGraphDefaults } = defaultOpenGraph
  void _storeImage
  return {
    title: product.name,
    description,
    alternates: { canonical },
    openGraph: {
      ...openGraphDefaults,
      title: `${product.name} | ${SITE_NAME}`,
      description,
      url: canonical,
    },
    twitter: { card: 'summary_large_image', title: `${product.name} | ${SITE_NAME}`, description },
    other: product.minPrice ? { 'product:price:amount': product.minPrice, 'product:price:currency': 'NPR' } : undefined,
  }
}

function productJsonLd(product: Product) {
  const url = absoluteUrl(`/products/${product.slug}`)
  const images = photos(product)
  // One offer per size/colour, so search can show the price and stock.
  const offers = product.variants.map((variant) => ({
    '@type': 'Offer',
    sku: variant.sku,
    price: Number(variant.price).toFixed(2),
    priceCurrency: 'NPR',
    ...(variant.originalPrice && product.sale?.endsAt ? { priceValidUntil: product.sale.endsAt } : {}),
    availability: variant.available ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
    itemCondition: 'https://schema.org/NewCondition',
    url,
    seller: { '@id': `${SITE_URL}/#store` },
    shippingDetails: { '@type': 'OfferShippingDetails', shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'NP' } },
  }))
  const prices = product.variants.map((variant) => Number(variant.price)).filter(Number.isFinite)
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'ProductGroup',
        '@id': `${url}#product`,
        name: product.name,
        description: product.description || undefined,
        url,
        image: images,
        brand: { '@type': 'Brand', name: SITE_NAME },
        category: product.category.name,
        productGroupID: product.id,
        variesBy: ['https://schema.org/size', 'https://schema.org/color'],
        hasVariant: product.variants.map((variant, index) => ({
          '@type': 'Product',
          name: `${product.name}, ${variant.color} / ${variant.size}`,
          sku: variant.sku,
          color: variant.color,
          size: variant.size,
          image: images[0],
          offers: offers[index],
        })),
        offers: prices.length ? { '@type': 'AggregateOffer', priceCurrency: 'NPR', lowPrice: Math.min(...prices).toFixed(2), highPrice: Math.max(...prices).toFixed(2), offerCount: prices.length } : undefined,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
          { '@type': 'ListItem', position: 2, name: product.category.name, item: absoluteUrl(`/shop?categorySlug=${encodeURIComponent(product.category.slug)}`) },
          { '@type': 'ListItem', position: 3, name: product.name, item: url },
        ],
      },
    ],
  }
}

export default async function ProductRoute({ params }: { params: Params }) {
  const { slug } = await params
  const product = await loadProduct(slug)
  // Unknown products answer with a real 404 so search engines drop them.
  if (product === null) notFound()
  return (
    <>
      {product && <JsonLd data={productJsonLd(product)} />}
      <ProductDetailPage slug={slug} initialProduct={product ?? undefined} />
    </>
  )
}

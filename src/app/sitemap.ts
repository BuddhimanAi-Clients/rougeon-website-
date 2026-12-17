import type { MetadataRoute } from 'next'
import { fetchAllProducts, fetchCategories, flattenCategories } from '../lib/server-api'
import { absoluteUrl } from '../lib/site'

// Rebuilt at most once an hour.
export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, categories] = await Promise.all([fetchAllProducts(), fetchCategories()])
  const now = new Date()
  return [
    { url: absoluteUrl('/'), lastModified: now, changeFrequency: 'daily', priority: 1 },
    { url: absoluteUrl('/shop'), lastModified: now, changeFrequency: 'daily', priority: 0.9 },
    { url: absoluteUrl('/membership'), lastModified: now, changeFrequency: 'monthly', priority: 0.6 },
    ...flattenCategories(categories ?? []).map((category) => ({
      url: absoluteUrl(`/shop?categorySlug=${encodeURIComponent(category.slug)}`),
      lastModified: now,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
    ...products.map((product) => {
      const image = product.media?.[0]?.url ?? product.images[0]
      return {
        url: absoluteUrl(`/products/${encodeURIComponent(product.slug)}`),
        lastModified: new Date(product.createdAt),
        changeFrequency: 'weekly' as const,
        priority: 0.7,
        images: image ? [absoluteUrl(image)] : undefined,
      }
    }),
  ]
}

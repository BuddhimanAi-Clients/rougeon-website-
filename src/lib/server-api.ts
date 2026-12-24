import 'server-only'
import type { PaginatedProducts, Product } from '../types/catalog'
import type { ApiData, Category } from '../types/commerce'
import type { CurrentSale, Discount } from '../types/sale'
import type { SiteImageMap } from './site-photos'
import type { SiteTextMap } from './site-text'
import { isTheme } from './themes'
import type { MembershipTier } from '../types/membership'

// The Next.js server reads the public catalogue to render pages and SEO tags.
// It never sends cookies, so the responses are the same for every visitor and
// can be cached.
const API = (process.env.INTERNAL_API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000').replace(/\/$/, '')

/** How long a rendered catalogue page may be reused before it is refreshed. */
export const CATALOG_REVALIDATE_SECONDS = 300
/** The sale banner follows the admin panel more closely. */
const SALES_REVALIDATE_SECONDS = 60

async function get<T>(path: string, revalidate = CATALOG_REVALIDATE_SECONDS): Promise<T | null> {
  try {
    const response = await fetch(`${API}${path}`, { next: { revalidate }, signal: AbortSignal.timeout(8_000) })
    if (!response.ok) return null
    return (await response.json()) as T
  } catch {
    // The API being down must not break the page: the browser fetches again.
    return null
  }
}

/** A product, `null` when it does not exist, or `undefined` when the API could not be reached. */
export async function fetchProduct(slug: string): Promise<Product | null | undefined> {
  try {
    const response = await fetch(`${API}/api/v1/products/${encodeURIComponent(slug)}`, { next: { revalidate: CATALOG_REVALIDATE_SECONDS }, signal: AbortSignal.timeout(8_000) })
    if (response.status === 404 || response.status === 400) return null
    if (!response.ok) return undefined
    return ((await response.json()) as ApiData<Product>).data
  } catch {
    return undefined
  }
}

export async function fetchCategories() {
  return (await get<ApiData<Category[]>>('/api/v1/categories'))?.data ?? null
}

export async function fetchCurrentSales() {
  const sales = (await get<ApiData<CurrentSale[]>>('/api/v1/sales/current', SALES_REVALIDATE_SECONDS))?.data ?? []
  return sales.filter((sale) => !sale.endsAt || new Date(sale.endsAt).getTime() > Date.now())
}

export async function fetchDiscounts() {
  return (await get<ApiData<Discount[]>>('/api/v1/sales/discounts', SALES_REVALIDATE_SECONDS))?.data ?? null
}

/** Photos replaced from the admin panel; checked as often as the sale banner. */
export async function fetchSiteImages() {
  return (await get<ApiData<SiteImageMap>>('/api/v1/site-images', SALES_REVALIDATE_SECONDS))?.data ?? null
}

/** Wording changed from the admin panel; checked as often as the photos. */
export async function fetchSiteTexts() {
  return (await get<ApiData<SiteTextMap>>('/api/v1/site-texts', SALES_REVALIDATE_SECONDS))?.data ?? null
}

/** The seasonal look chosen in the admin panel, so its colours are in the first paint. */
export async function fetchSiteTheme() {
  const theme = (await get<ApiData<{ theme: string | null }>>('/api/v1/site-theme', SALES_REVALIDATE_SECONDS))?.data.theme
  return isTheme(theme) ? theme : null
}

/** The membership tiers an administrator set up. */
export async function fetchMembershipTiers() {
  return (await get<ApiData<MembershipTier[]>>('/api/v1/membership-tiers'))?.data ?? null
}

export async function fetchProducts(query: Record<string, string>) {
  return get<PaginatedProducts>(`/api/v1/products?${new URLSearchParams(query)}`)
}

/** Every active product, page by page, for the sitemap. */
export async function fetchAllProducts(maxPages = 50) {
  const products: Product[] = []
  for (let page = 1; page <= maxPages; page += 1) {
    const result = await fetchProducts({ page: String(page), limit: '100', sort: 'newest' })
    if (!result) break
    products.push(...result.data)
    if (result.pagination.page >= result.pagination.totalPages) break
  }
  return products
}

export function flattenCategories(categories: Category[]): Category[] {
  return categories.flatMap((category) => [category, ...flattenCategories(category.children ?? [])])
}

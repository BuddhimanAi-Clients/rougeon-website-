import { bySize } from '../../lib/format'
import { fetchProduct } from '../../lib/server-api'
import { SITE_NAME, SITE_URL } from '../../lib/site'

/**
 * The products shown under our Meta ads, in the format Meta's catalogue reads.
 * Meta fetches this address on a schedule, so prices and sold-out products
 * follow the shop. Not cached itself, so an error is never kept (the product
 * requests are). The ids must match the ones src/lib/tracking.ts sends.
 */

/** Named here because several products share a name in the shop. */
const ADVERTISED: Array<[slug: string, title: string]> = [
  ['project-reign', 'Project Reign Hoodie'],
  ['neverblink-hoodie', 'Neverblink Hoodie'],
  ['project-bloom-jacket', 'Project Bloom Jacket'],
  ['neverblink', 'Neverblink Longsleeve'],
  ['calligraphy-waffle', 'Calligraphy Waffle'],
  ['blackout-utility-v2', 'Blackout Utility V2'],
  ['whiteout-utility-v2', 'Whiteout Utility V2'],
  ['project-reign-tshirt', 'Project Reign T-shirt'],
  ['cross', 'Cross Bound Hoodie'],
  ['star-heritage-varsity', 'Star Heritage Varsity Jacket'],
]

const COLUMNS = ['id', 'title', 'description', 'availability', 'condition', 'price', 'link', 'image_link', 'brand']
const cell = (value: string) => `"${value.replace(/\s+/g, ' ').trim().replaceAll('"', '""')}"`

export async function GET() {
  const products = await Promise.all(ADVERTISED.map(async ([slug, title]) => ({ title, product: await fetchProduct(slug) })))
  // Meta deletes whatever is missing from the list, so half a list is worse than none.
  if (products.some(({ product }) => product === undefined)) return new Response('The shop could not be reached', { status: 503, headers: { 'Cache-Control': 'no-store' } })

  const rows = products.flatMap(({ title, product }) => {
    const image = product?.media?.[0]?.url ?? product?.images[0]
    if (!product?.minPrice || !image) return []
    const sizes = [...new Set([...product.variants].sort(bySize).filter((variant) => variant.available).map((variant) => variant.size))]
    return [[
      product.id,
      title,
      `${sizes.length ? `Sizes ${sizes.join(', ')}. ` : ''}Delivery all over Nepal.`,
      product.available ? 'in stock' : 'out of stock',
      'new',
      `${Number(product.minPrice).toFixed(2)} NPR`,
      `${SITE_URL}/products/${product.slug}`,
      image,
      SITE_NAME,
    ]]
  })
  const csv = [COLUMNS, ...rows].map((row) => row.map(cell).join(',')).join('\n')
  return new Response(`${csv}\n`, { headers: { 'Content-Type': 'text/csv; charset=utf-8' } })
}

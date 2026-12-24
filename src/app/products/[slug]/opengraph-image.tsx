import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { ImageResponse } from 'next/og'
import sharp from 'sharp'
import { fetchProduct } from '../../../lib/server-api'
import { bySize, formatPrice } from '../../../lib/format'
import type { Product } from '../../../types/catalog'

/**
 * The picture shown when a product link is shared on WhatsApp, Messenger,
 * Viber, Facebook, X or iMessage: the product photo beside its name, price,
 * sizes and the brand. 1200×630 is the size every one of them shows large.
 * It is sent as a JPEG of about 100 KB because WhatsApp often drops preview
 * images over 300 KB, and a PNG with a photo in it is several times that.
 */
export const alt = 'ROGUEON product'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/jpeg'
export const revalidate = 300

const INK = '#0b0b0d'
const PAPER = '#f4f3ef'
const MUTED = '#6f706f'
const SALE = '#c4161f'

async function fonts() {
  const [anton, inter, interBold] = await Promise.all([
    readFile(join(process.cwd(), 'assets/og/anton-latin-400-normal.woff')),
    readFile(join(process.cwd(), 'assets/og/inter-latin-400-normal.woff')),
    readFile(join(process.cwd(), 'assets/og/inter-latin-700-normal.woff')),
  ])
  return [
    { name: 'Anton', data: anton, weight: 400 as const, style: 'normal' as const },
    { name: 'Inter', data: inter, weight: 400 as const, style: 'normal' as const },
    { name: 'Inter', data: interBold, weight: 700 as const, style: 'normal' as const },
  ]
}

/** The product's first photo, cropped square and inlined, or a campaign photo when it cannot be fetched. */
async function photo(product: Product | null | undefined) {
  const url = product?.media?.[0]?.url ?? product?.images[0]
  let source: Buffer | null = null
  if (url) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(6_000) })
      if (response.ok) source = Buffer.from(await response.arrayBuffer())
    } catch { /* fall back below */ }
  }
  source ??= await readFile(join(process.cwd(), 'public/media/look/6077.jpg'))
  const square = await sharp(source).resize(630, 630, { fit: 'cover', position: 'attention' }).jpeg({ quality: 82 }).toBuffer()
  return `data:image/jpeg;base64,${square.toString('base64')}`
}

function priceLine(product: Product) {
  const prices = product.variants.map((variant) => Number(variant.price)).filter(Number.isFinite)
  if (!prices.length) return product.minPrice ? formatPrice(product.minPrice) : ''
  const low = Math.min(...prices)
  return low === Math.max(...prices) ? formatPrice(low) : `From ${formatPrice(low)}`
}

/** Each size once, in order, and whether any colour of it is in stock. */
function sizes(product: Product) {
  const seen = new Map<string, boolean>()
  for (const variant of [...product.variants].sort(bySize)) seen.set(variant.size, (seen.get(variant.size) ?? false) || variant.available)
  return [...seen].slice(0, 7)
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const product = await fetchProduct(slug)
  const [fontData, image, star] = await Promise.all([fonts(), photo(product), readFile(join(process.cwd(), 'public/brand/star.png'))])
  const starUri = `data:image/png;base64,${star.toString('base64')}`
  const name = product?.name ?? 'ROGUEON'
  const nameSize = name.length > 26 ? 64 : name.length > 16 ? 78 : 96
  const soldOut = product ? !product.available : false

  const png = new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', background: PAPER, fontFamily: 'Inter', color: INK }}>
        <div style={{ width: 630, height: 630, display: 'flex', position: 'relative' }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- rendered to an image, not HTML */}
          <img src={image} width={630} height={630} alt="" style={{ objectFit: 'cover' }} />
          {soldOut && <div style={{ position: 'absolute', top: 28, left: 28, display: 'flex', padding: '10px 16px', background: INK, color: '#fff', fontSize: 20, fontWeight: 700, letterSpacing: 3 }}>SOLD OUT</div>}
        </div>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: '44px 48px 0' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- rendered to an image, not HTML */}
            <img src={starUri} width={40} height={40} alt="" />
            <div style={{ display: 'flex', fontFamily: 'Anton', fontSize: 36, letterSpacing: 1 }}>ROGUEON</div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', marginTop: 'auto' }}>
            {product && <div style={{ display: 'flex', fontSize: 20, fontWeight: 700, letterSpacing: 4, color: MUTED, textTransform: 'uppercase' }}>{product.category.name}</div>}
            <div style={{ display: 'flex', marginTop: 10, fontFamily: 'Anton', fontSize: nameSize, lineHeight: 1.02, textTransform: 'uppercase' }}>{name}</div>
            {product && <div style={{ display: 'flex', marginTop: 18, alignItems: 'center', gap: 16, fontSize: 34, fontWeight: 700, color: product.sale ? SALE : INK }}>{priceLine(product)}{product.sale && product.minOriginalPrice && <div style={{ display: 'flex', fontSize: 24, fontWeight: 400, color: MUTED, textDecoration: 'line-through' }}>{formatPrice(product.minOriginalPrice)}</div>}{product.sale && <div style={{ display: 'flex', padding: '6px 14px', background: SALE, color: '#fff', fontSize: 24 }}>{`${product.sale.isUpTo ? 'Up to ' : '-'}${product.sale.percent}%`}</div>}</div>}
            {product && <div style={{ display: 'flex', gap: 8, marginTop: 22 }}>
              {sizes(product).map(([label, inStock]) => (
                <div key={label} style={{ display: 'flex', minWidth: 52, height: 44, padding: '0 10px', alignItems: 'center', justifyContent: 'center', border: `2px solid ${inStock ? INK : '#c9c9c6'}`, color: inStock ? INK : '#a9a9a6', fontSize: 18, fontWeight: 700, textDecoration: inStock ? 'none' : 'line-through' }}>{label}</div>
              ))}
            </div>}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '34px -48px 0', padding: '0 48px', height: 76, background: INK, color: '#fff', fontSize: 19 }}>
            <div style={{ display: 'flex' }}>Cash on delivery across Nepal</div>
            <div style={{ display: 'flex', fontWeight: 700 }}>rogueon.store</div>
          </div>
        </div>
      </div>
    ),
    { ...size, fonts: fontData },
  )
  const jpeg = await sharp(Buffer.from(await png.arrayBuffer())).jpeg({ quality: 84, mozjpeg: true }).toBuffer()
  return new Response(new Uint8Array(jpeg), {
    headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400' },
  })
}

import type { ProductSale } from './sale'

export type ProductVariant = {
  id: string
  sku: string
  size: string
  color: string
  /** What the customer pays, sale included. */
  price: string
  /** The normal price while the variant is on sale. */
  originalPrice?: string | null
  /** The offer this colour and size is in. Missing on an older API. */
  sale?: ProductSale | null
  available: boolean
  stockQty: number
}

export type Product = {
  id: string
  name: string
  slug: string
  description: string
  images: string[]
  /** Photos with the colour they show; a null colour suits every colour. */
  media?: Array<{ url: string; color: string | null }>
  createdAt: string
  category: {
    id: string
    name: string
    slug: string
  }
  variants: ProductVariant[]
  minPrice: string | null
  minOriginalPrice?: string | null
  sale?: ProductSale | null
  available: boolean
}

export type PaginatedProducts = {
  data: Product[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

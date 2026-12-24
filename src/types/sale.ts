export type SaleTheme = 'classic' | 'midnight' | 'festive' | 'dashain'

/** A product in an offer's banner, in the colour that is on sale. */
export type SaleProduct = { name: string; slug: string; color: string; imageUrl: string | null; percent: number; price: string; originalPrice: string | null }

/** A discount customers can shop by, and how many products have it. */
export type Discount = { percent: number; products: number }

/** The admin's own banner colours, in place of the theme's. */
export type SaleColors = { background: string; accent: string }

/** A live sale, as shown in the banner. */
export type CurrentSale = {
  id: string
  name: string
  headline: string | null
  percent: number
  /** Products in the sale have different discounts and `percent` is the biggest. */
  isUpTo?: boolean
  scope: 'all' | 'categories' | 'products'
  /** False when the sale leaves anything out, so the banner never says "everything" by mistake. */
  coversEverything: boolean
  startsAt: string
  endsAt: string | null
  showCountdown: boolean
  theme: SaleTheme
  // Missing on an older API.
  colors?: SaleColors | null
  bannerStyle?: 'products' | 'photo'
  bannerImageUrl?: string | null
  products?: SaleProduct[]
}

/** The sale a product is in. */
export type ProductSale = {
  id: string
  name: string
  percent: number
  /** Other colours or sizes of the product have a smaller discount, or none. */
  isUpTo?: boolean
  endsAt: string | null
  showCountdown: boolean
  theme: SaleTheme
  stackWithMembership: boolean
}

export type SaleTheme = 'classic' | 'midnight' | 'festive' | 'dashain'

/** A live sale, as shown in the banner. */
export type CurrentSale = {
  id: string
  name: string
  headline: string | null
  percent: number
  scope: 'all' | 'categories' | 'products'
  /** False when the sale leaves anything out, so the banner never says "everything" by mistake. */
  coversEverything: boolean
  startsAt: string
  endsAt: string | null
  showCountdown: boolean
  theme: SaleTheme
}

/** The sale a product is in. */
export type ProductSale = {
  id: string
  name: string
  percent: number
  endsAt: string | null
  showCountdown: boolean
  theme: SaleTheme
  stackWithMembership: boolean
}

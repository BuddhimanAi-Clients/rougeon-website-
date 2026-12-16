import { formatPrice } from '../lib/format'

/** A price, with the normal price struck through beside it while the item is on sale. */
export function Price({ price, original, prefix = '' }: { price: string | number | null | undefined; original?: string | number | null; prefix?: string }) {
  if (!original) return <>{prefix}{formatPrice(price)}</>
  return (
    <span className="sf-price">
      <span className="sf-price__now"><span className="sr-only">Sale price </span>{prefix}{formatPrice(price)}</span>{' '}
      <s className="sf-price__was"><span className="sr-only">Normal price </span>{formatPrice(original)}</s>
    </span>
  )
}

/** The discount as a price tag. */
export function SaleTag({ percent }: { percent: number }) {
  return <span className="sf-sale-tag" aria-label={`${percent}% off`}>−{percent}%</span>
}

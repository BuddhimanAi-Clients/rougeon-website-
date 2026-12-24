'use client'

import { useRef, useState } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { ArrowRight } from 'lucide-react'
import { ProductCard } from './ProductCard'
import { useActivePill } from '../hooks/useActivePill'
import { useDiscounts } from '../hooks/useSales'
import { apiRequest } from '../lib/api'
import { Link } from '../lib/router'
import { SALE_HREF } from '../lib/sale'
import type { PaginatedProducts } from '../types/catalog'
import type { Discount } from '../types/sale'

const SHOWN = 8

/** Home page, straight under the offer: what is on sale, to narrow down by discount. */
export function SaleProducts({ initialProducts, initialDiscounts }: { initialProducts?: PaginatedProducts; initialDiscounts?: Discount[] }) {
  const [percent, setPercent] = useState(0)
  const discounts = useDiscounts(initialDiscounts)
  // A discount can disappear while its button is chosen.
  const chosen = discounts.some((item) => item.percent === percent) ? percent : 0
  const products = useQuery({
    queryKey: ['products', 'home', 'sale', chosen],
    queryFn: () => apiRequest<PaginatedProducts>(`/api/v1/products?onSale=true&limit=${SHOWN}${chosen ? `&discount=${chosen}` : ''}`),
    initialData: chosen ? undefined : initialProducts,
    initialDataUpdatedAt: 0,
    placeholderData: keepPreviousData,
  })
  const pills = useActivePill(String(chosen))
  const section = useRef<HTMLElement>(null)
  const list = products.data?.data ?? []
  const total = products.data?.pagination.total ?? 0

  function pick(next: number) {
    setPercent(next)
    // A shorter list must not leave the shopper in the section below it.
    const top = section.current?.getBoundingClientRect().top ?? 0
    if (top < 0) section.current?.scrollIntoView({ block: 'start', behavior: 'instant' })
  }

  if (!products.isPending && list.length === 0 && !chosen) return null
  return (
    <section className="sf-section sf-sale-products" aria-labelledby="sale-products-title" ref={section}>
      <div className="sf-section__head">
        <h2 id="sale-products-title" className="sf-display">Shop by discount</h2>
        <Link className="sf-link" to={SALE_HREF}>View all <ArrowRight /></Link>
      </div>
      {discounts.length > 1 && (
        <div className="sf-pills" ref={pills} role="group" aria-label="Show products by discount">
          <button type="button" className={`sf-pill sf-pill--discount ${chosen === 0 ? 'active' : ''}`} aria-pressed={chosen === 0} onClick={() => pick(0)}>All offers</button>
          {discounts.map((item) => (
            <button type="button" key={item.percent} className={`sf-pill sf-pill--discount ${chosen === item.percent ? 'active' : ''}`} aria-pressed={chosen === item.percent} onClick={() => pick(item.percent)} aria-label={`${item.percent}% off, ${item.products} ${item.products === 1 ? 'product' : 'products'}`}><b>{item.percent}% off</b><small>{item.products}</small></button>
          ))}
        </div>
      )}
      <div className={products.isPlaceholderData ? 'sf-arrivals is-loading' : 'sf-arrivals'} aria-busy={products.isPlaceholderData}>
        <div className="sf-grid">{products.isPending
          ? Array.from({ length: 4 }).map((_, index) => <div className="sf-skeleton" key={index} />)
          : list.map((product, index) => <ProductCard product={product} discount={products.isPlaceholderData ? undefined : chosen || undefined} priority={index < 4} key={`${product.id}:${chosen}`} />)}</div>
        {total > SHOWN && <div className="sf-load-more"><Link className="sf-button sf-button--large sf-view-all" to={chosen ? `${SALE_HREF}&discount=${chosen}` : SALE_HREF}>{chosen ? `View all ${chosen}% off` : 'View all offers'} ({total}) <ArrowRight /></Link></div>}
      </div>
    </section>
  )
}

'use client'

import { Img } from './Img'
import { useQuery } from '@tanstack/react-query'
import { ArrowRight } from 'lucide-react'
import { Link } from '../lib/router'
import { apiRequest } from '../lib/api'
import { SALE_HREF, saleEnds, saleOffer } from '../lib/sale'
import { useSitePhoto } from '../lib/site-images'
import { ProductCard } from './ProductCard'
import { SaleCountdown } from './SaleCountdown'
import type { PaginatedProducts } from '../types/catalog'
import type { CurrentSale } from '../types/sale'

/** The strip above the header while a sale is on. The whole strip opens the sale. */
export function SaleBar({ sale }: { sale: CurrentSale }) {
  return (
    <Link className="sf-sale-bar" data-sale-theme={sale.theme} to={SALE_HREF}>
      <span className="sf-sale-bar__name"><i className="brand-star" aria-hidden="true" />{sale.name}</span>
      <strong>{saleOffer(sale)}</strong>
      {sale.endsAt && sale.showCountdown && <span className="sf-sale-bar__time"><span>Ends in</span> <SaleCountdown endsAt={sale.endsAt} compact /></span>}
      <span className="sf-sale-bar__cta">Shop the sale <ArrowRight aria-hidden="true" /></span>
    </Link>
  )
}

/** The panel shared by the home page and the sale page: the percentage in huge type beside a campaign photo chosen by the theme. */
export function SalePanel({ sale, heading: Heading, cta }: { sale: CurrentSale; heading: 'h1' | 'h2'; cta: boolean }) {
  const photo = useSitePhoto()
  return (
    <div className="sf-sale-panel" data-sale-theme={sale.theme}>
      <Img size="full" sizes="(max-width: 760px) 100vw, 50vw" className="sf-sale-panel__photo" src={photo(`sale-${sale.theme}`)} alt="" decoding="async" />
      <div className="sf-sale-panel__copy">
        <Heading className="sf-display">{sale.name}</Heading>
        <p className="sr-only">{saleOffer(sale)}</p>
        <p className="sf-sale-panel__figure" aria-hidden="true">
          <span>{sale.percent}</span>
          <span><em>%</em><b>Off</b></span>
        </p>
        <p className="sf-sale-panel__headline"><strong>{sale.coversEverything ? 'On everything.' : 'On selected styles.'}</strong> {sale.headline}</p>
        <div className="sf-sale-panel__foot">
          {sale.endsAt && (
            <div className="sf-sale-panel__time">
              {sale.showCountdown && <SaleCountdown endsAt={sale.endsAt} />}
              <small>{saleEnds(sale.endsAt)}</small>
            </div>
          )}
          {cta && <Link className="sf-button sf-sale-panel__cta" to={SALE_HREF}>Shop the sale <ArrowRight /></Link>}
        </div>
      </div>
    </div>
  )
}

export function HomeSale({ sale }: { sale: CurrentSale }) {
  const products = useQuery({
    queryKey: ['products', 'sale', 4],
    queryFn: () => apiRequest<PaginatedProducts>('/api/v1/products?onSale=true&limit=4'),
  })
  const list = products.data?.data ?? []
  return (
    <section aria-label={`${sale.name} sale`}>
      <SalePanel sale={sale} heading="h2" cta />
      {list.length > 0 && (
        <div className="sf-section sf-sale-rail">
          <div className="sf-grid">{list.map((product) => <ProductCard product={product} key={product.id} />)}</div>
        </div>
      )}
    </section>
  )
}

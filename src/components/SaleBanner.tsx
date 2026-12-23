'use client'

import { Img } from './Img'
import { useQuery } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { Link } from '../lib/router'
import { apiRequest } from '../lib/api'
import { SALE_HREF, saleEnds, saleOffer } from '../lib/sale'
import { useSitePhoto } from '../lib/site-images'
import { ProductCard } from './ProductCard'
import { SaleCountdown } from './SaleCountdown'
import type { PaginatedProducts } from '../types/catalog'
import type { CurrentSale } from '../types/sale'

/** The strip above the header while a sale is on. The whole strip opens the sale. */
export function SaleBar({ sales }: { sales: CurrentSale[] }) {
  const sale = sales[0]
  if (sales.length > 1) {
    return (
      <Link className="sf-sale-bar" data-sale-theme={sale.theme} to={SALE_HREF}>
        <span className="sf-sale-bar__name"><i className="brand-star" aria-hidden="true" />{sales.length} offers live</span>
        <strong>Up to {sale.percent}% off</strong>
        <span className="sf-sale-bar__cta">Shop the sale <ArrowRight aria-hidden="true" /></span>
      </Link>
    )
  }
  return (
    <Link className="sf-sale-bar" data-sale-theme={sale.theme} to={SALE_HREF}>
      <span className="sf-sale-bar__name"><i className="brand-star" aria-hidden="true" />{sale.name}</span>
      {/* "Up to 70% off" is long enough on a phone without the "selected styles". */}
      <strong>{sale.isUpTo ? `Up to ${sale.percent}% off` : saleOffer(sale)}</strong>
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
        {sale.isUpTo && <p className="sf-sale-panel__upto" aria-hidden="true">Up to</p>}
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

/** One panel for a single sale; a slider with one panel per sale when several are running. It only moves when the shopper moves it. */
export function SalePanels({ sales, heading, cta }: { sales: CurrentSale[]; heading: 'h1' | 'h2'; cta: boolean }) {
  const track = useRef<HTMLDivElement>(null)
  const [index, setIndex] = useState(0)
  if (sales.length === 1) return <SalePanel sale={sales[0]} heading={heading} cta={cta} />

  const last = sales.length - 1
  const current = Math.min(index, last)
  const go = (to: number) => {
    const element = track.current
    element?.scrollTo({ left: to * element.clientWidth })
  }
  return (
    <div className="sf-sale-slider" role="group" aria-roledescription="carousel" aria-label="Current offers">
      <div className="sf-sale-slider__track" ref={track} onScroll={(event) => setIndex(Math.round(event.currentTarget.scrollLeft / Math.max(event.currentTarget.clientWidth, 1)))}>
        {sales.map((sale, i) => (
          <div className="sf-sale-slider__slide" role="group" aria-roledescription="slide" aria-label={`${i + 1} of ${sales.length}`} inert={i !== current} key={sale.id}>
            <SalePanel sale={sale} heading={i === 0 ? heading : 'h2'} cta={cta} />
          </div>
        ))}
      </div>
      <div className="sf-sale-slider__nav">
        <button type="button" aria-label="Previous offer" disabled={current === 0} onClick={() => go(current - 1)}><ArrowLeft aria-hidden="true" /></button>
        <div className="sf-sale-slider__dots">
          {sales.map((sale, i) => <button type="button" aria-label={`Show ${sale.name}`} aria-current={i === current} onClick={() => go(i)} key={sale.id} />)}
        </div>
        <button type="button" aria-label="Next offer" disabled={current === last} onClick={() => go(current + 1)}><ArrowRight aria-hidden="true" /></button>
      </div>
    </div>
  )
}

export function HomeSale({ sales }: { sales: CurrentSale[] }) {
  const products = useQuery({
    queryKey: ['products', 'sale', 4],
    queryFn: () => apiRequest<PaginatedProducts>('/api/v1/products?onSale=true&limit=4'),
  })
  const list = products.data?.data ?? []
  return (
    <section aria-label={sales.length === 1 ? `${sales[0].name} sale` : 'Current offers'}>
      <SalePanels sales={sales} heading="h2" cta />
      {list.length > 0 && (
        <div className="sf-section sf-sale-rail">
          <div className="sf-grid">{list.map((product) => <ProductCard product={product} key={product.id} />)}</div>
        </div>
      )}
    </section>
  )
}

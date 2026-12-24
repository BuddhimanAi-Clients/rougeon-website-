'use client'

import { Img } from './Img'
import { useRef, useState } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { Link } from '../lib/router'
import { SALE_HREF, saleEnds, saleOffer, saleVars } from '../lib/sale'
import { useAutoStep } from '../hooks/useAutoStep'
import { useSitePhoto } from '../lib/site-images'
import { SaleReel } from './SaleReel'
import { SaleCountdown } from './SaleCountdown'
import type { CurrentSale } from '../types/sale'

/** The strip above the header while a sale is on. The whole strip opens the sale. */
export function SaleBar({ sales }: { sales: CurrentSale[] }) {
  const sale = sales[0]
  if (sales.length > 1) {
    return (
      <Link className="sf-sale-bar" data-sale-theme={sale.theme} style={saleVars(sale.colors)} to={SALE_HREF}>
        <span className="sf-sale-bar__name"><i className="brand-star" aria-hidden="true" />{sales.length} offers live</span>
        <strong>Up to {sale.percent}% off</strong>
        <span className="sf-sale-bar__cta">Shop the sale <ArrowRight aria-hidden="true" /></span>
      </Link>
    )
  }
  return (
    <Link className="sf-sale-bar" data-sale-theme={sale.theme} style={saleVars(sale.colors)} to={SALE_HREF}>
      <span className="sf-sale-bar__name"><i className="brand-star" aria-hidden="true" />{sale.name}</span>
      {/* "Up to 70% off" is long enough on a phone without the "selected styles". */}
      <strong>{sale.isUpTo ? `Up to ${sale.percent}% off` : saleOffer(sale)}</strong>
      {sale.endsAt && sale.showCountdown && <span className="sf-sale-bar__time"><span>Ends in</span> <SaleCountdown endsAt={sale.endsAt} compact /></span>}
      <span className="sf-sale-bar__cta">Shop the sale <ArrowRight aria-hidden="true" /></span>
    </Link>
  )
}

type PanelProps = { sale: CurrentSale; heading: 'h1' | 'h2'; compact: boolean; isActive: boolean }

/**
 * One offer: the biggest discount in huge type beside its products swiping past,
 * or beside a campaign photo when the admin chose that. `compact` is the lower
 * version above the sale page's own product list.
 */
function SalePanel({ sale, heading: Heading, compact, isActive }: PanelProps) {
  const photo = useSitePhoto()
  const products = sale.products ?? []
  const showsPhoto = sale.bannerStyle === 'photo' || products.length === 0
  return (
    <div className={`sf-offer ${compact ? 'sf-offer--compact' : ''}`} data-sale-theme={sale.theme} style={saleVars(sale.colors)}>
      <div className="sf-offer__copy">
        <Heading className="sf-display">{sale.name}</Heading>
        <p className="sr-only">{saleOffer(sale)}</p>
        <p className="sf-offer__figure" aria-hidden="true">
          {sale.isUpTo && <span className="sf-offer__upto">Up<br />to</span>}
          <span className="sf-offer__number">{sale.percent}</span>
          <span className="sf-offer__off"><em>%</em><b>Off</b></span>
        </p>
        {!compact && <p className={`sf-offer__headline ${sale.headline ? '' : 'is-default'}`}>{sale.headline || (sale.coversEverything ? 'On everything in the shop.' : 'On selected styles.')}</p>}
        <div className="sf-offer__foot">
          {!compact && <Link className="sf-button sf-offer__cta" to={SALE_HREF}>Shop the sale <ArrowRight /></Link>}
          {sale.endsAt && (sale.showCountdown
            ? <p className="sf-offer__time"><span>Ends in</span> <SaleCountdown endsAt={sale.endsAt} compact /></p>
            : <p className="sf-offer__time">{saleEnds(sale.endsAt)}</p>)}
        </div>
      </div>
      {showsPhoto
        ? <Img size="full" sizes="(max-width: 760px) 100vw, 60vw" className="sf-offer__photo" src={sale.bannerImageUrl ?? photo(`sale-${sale.theme}`)} alt="" decoding="async" />
        : <SaleReel products={products} isActive={isActive} />}
    </div>
  )
}

const OFFER_MS = 9_000

/** The banner of one offer; with several running, one after the other, by itself until the shopper chooses one. */
export function SalePanels({ sales, heading, compact = false }: { sales: CurrentSale[]; heading: 'h1' | 'h2'; compact?: boolean }) {
  const track = useRef<HTMLDivElement>(null)
  const [index, setIndex] = useState(0)
  const [chosen, setChosen] = useState(false)
  const last = sales.length - 1
  const current = Math.min(index, last)
  const go = (to: number) => {
    const element = track.current
    element?.scrollTo({ left: to * element.clientWidth, behavior: 'smooth' })
  }
  useAutoStep(track, () => go(current === last ? 0 : current + 1), OFFER_MS, sales.length > 1 && !chosen)
  if (sales.length === 1) return <SalePanel sale={sales[0]} heading={heading} compact={compact} isActive />

  const choose = (to: number) => { setChosen(true); go(to) }
  return (
    <div className="sf-sale-slider" role="group" aria-roledescription="carousel" aria-label="Current offers">
      <div className="sf-sale-slider__track" ref={track} onScroll={(event) => setIndex(Math.round(event.currentTarget.scrollLeft / Math.max(event.currentTarget.clientWidth, 1)))}>
        {sales.map((sale, i) => (
          <div className="sf-sale-slider__slide" role="group" aria-roledescription="slide" aria-label={`${i + 1} of ${sales.length}`} inert={i !== current} key={sale.id}>
            <SalePanel sale={sale} heading={i === 0 ? heading : 'h2'} compact={compact} isActive={i === current} />
          </div>
        ))}
      </div>
      <div className="sf-sale-slider__nav">
        <button type="button" aria-label="Previous offer" disabled={current === 0} onClick={() => choose(current - 1)}><ArrowLeft aria-hidden="true" /></button>
        <div className="sf-sale-slider__dots">
          {sales.map((sale, i) => <button type="button" aria-label={`Show ${sale.name}`} aria-current={i === current} onClick={() => choose(i)} key={sale.id} />)}
        </div>
        <button type="button" aria-label="Next offer" disabled={current === last} onClick={() => choose(current + 1)}><ArrowRight aria-hidden="true" /></button>
      </div>
    </div>
  )
}

'use client'

import { useRef, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import { Img } from './Img'
import { useAutoStep } from '../hooks/useAutoStep'
import { formatPrice } from '../lib/format'
import { Link } from '../lib/router'
import type { SaleProduct } from '../types/sale'

const STEP_MS = 1_900
/** Fewer products than this stand still: there is nothing to swipe to. */
const MOVES_FROM = 3

/**
 * The products of an offer swiping past by themselves, like a film. The list is
 * there twice, so after the last product the first one follows without a jump.
 */
export function SaleReel({ products, isActive }: { products: SaleProduct[]; isActive: boolean }) {
  const track = useRef<HTMLDivElement>(null)
  const [paused, setPaused] = useState(false)
  const moves = products.length >= MOVES_FROM
  const [current, setCurrent] = useState(0)
  const stepOf = (element: HTMLElement) => {
    const [first, second] = element.children as unknown as HTMLElement[]
    return first && second ? second.offsetLeft - first.offsetLeft : 0
  }

  useAutoStep(track, () => {
    const element = track.current
    if (!element) return
    const step = stepOf(element)
    if (!step) return
    const loop = step * products.length
    // The second copy looks the same as the first, so going back is not seen.
    if (element.scrollLeft >= loop - 1) element.scrollTo({ left: element.scrollLeft - loop, behavior: 'instant' })
    element.scrollTo({ left: (Math.round(element.scrollLeft / step) + 1) * step, behavior: 'smooth' })
  }, STEP_MS, moves && isActive && !paused)

  return (
    <div className={`sf-reel ${moves ? 'is-moving' : ''}`} data-count={Math.min(products.length, MOVES_FROM)}>
      <div className="sf-reel__track" ref={track} onScroll={(event) => {
        const step = stepOf(event.currentTarget)
        if (step) setCurrent(Math.round(event.currentTarget.scrollLeft / step))
      }}>
        {(moves ? [...products, ...products] : products).map((product, index) => {
          const isCopy = index >= products.length
          return (
            <Link className={`sf-reel__item ${moves && index === current ? 'is-current' : ''}`} to={`/products/${product.slug}?colour=${encodeURIComponent(product.color)}`} key={index} aria-hidden={isCopy || undefined} tabIndex={isCopy ? -1 : undefined}>
              <span className="sf-reel__photo">{product.imageUrl ? <Img size="card" sizes="(max-width: 760px) 50vw, 25vw" src={product.imageUrl} alt="" loading={index < 3 ? 'eager' : 'lazy'} decoding="async" draggable={false} /> : <i>R</i>}</span>
              <strong className="sf-reel__percent">{product.percent}%<small> off</small></strong>
              <span className="sf-reel__info"><b>{product.name}</b><span><span className="sr-only">Sale price </span>{formatPrice(product.price)} {product.originalPrice && <s><span className="sr-only">Normal price </span>{formatPrice(product.originalPrice)}</s>}</span></span>
            </Link>
          )
        })}
      </div>
      {moves && <button type="button" className="sf-reel__pause" onClick={() => setPaused(!paused)} aria-label={paused ? 'Play the moving products' : 'Pause the moving products'}>{paused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}</button>}
    </div>
  )
}

'use client'

import { useEffect, useRef, useState } from 'react'
import { Img } from './Img'
import { useAutoStep } from '../hooks/useAutoStep'
import { formatPrice } from '../lib/format'
import { Link } from '../lib/router'
import type { SaleProduct } from '../types/sale'

/** A new product every STEP_MS, of which the swipe itself takes SWIPE_MS. */
const STEP_MS = 1_200
const SWIPE_MS = 480
/** Fewer products than this stand still: there is nothing to swipe to. */
const MOVES_FROM = 3
/** The most products side by side (`--reel-n` in storefront.css), never more than the offer has. */
const MOST_SHOWN = 5

/**
 * The products of an offer swiping past by themselves, like a film. The list is
 * there twice, so after the last product the first one follows without a jump.
 */
export function SaleReel({ products, isActive }: { products: SaleProduct[]; isActive: boolean }) {
  const track = useRef<HTMLDivElement>(null)
  const moves = products.length >= MOVES_FROM
  const [current, setCurrent] = useState(0)
  const stepOf = (element: HTMLElement) => {
    const [first, second] = element.children as unknown as HTMLElement[]
    return first && second ? second.getBoundingClientRect().left - first.getBoundingClientRect().left : 0
  }

  // Moved by hand: the browser's own smooth scrolling becomes a jump when Windows "Animation effects"
  // is off. Like the hero film the reel keeps moving then.
  const stopSwipe = useRef<() => void>(() => undefined)
  useEffect(() => () => stopSwipe.current(), [])
  function swipe(element: HTMLElement, to: number) {
    stopSwipe.current()
    const from = element.scrollLeft
    const start = performance.now()
    let frame = 0
    // Snapping would pull every frame back to the nearest product.
    element.style.scrollSnapType = 'none'
    const stop = () => {
      cancelAnimationFrame(frame)
      element.style.scrollSnapType = ''
      element.removeEventListener('pointerdown', stop)
      element.removeEventListener('wheel', stop)
    }
    const move = (now: number) => {
      const part = Math.min(1, Math.max(0, now - start) / SWIPE_MS)
      element.scrollLeft = from + (to - from) * (1 - (1 - part) ** 4)
      if (part < 1) frame = requestAnimationFrame(move)
      else stop()
    }
    // The shopper's own swipe takes over at once.
    element.addEventListener('pointerdown', stop)
    element.addEventListener('wheel', stop, { passive: true })
    stopSwipe.current = stop
    frame = requestAnimationFrame(move)
  }

  useAutoStep(track, () => {
    const element = track.current
    if (!element) return
    const step = stepOf(element)
    if (!step) return
    const loop = step * products.length
    // The second copy looks the same as the first, so going back is not seen.
    if (element.scrollLeft >= loop - 1) element.scrollTo({ left: element.scrollLeft - loop, behavior: 'instant' })
    swipe(element, (Math.round(element.scrollLeft / step) + 1) * step)
  }, STEP_MS, moves && isActive, false)

  return (
    <div className={`sf-reel ${moves ? 'is-moving' : ''}`} data-count={Math.min(products.length, MOST_SHOWN)}>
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
    </div>
  )
}

'use client'

import { useState } from 'react'
import { Img } from './Img'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Link } from '../lib/router'
import { apiRequest } from '../lib/api'
import { cartQueryKey } from '../hooks/useCart'
import { openCartDrawer } from '../lib/cart-drawer'
import { colourInStock, colourPercent, coloursOf, defaultColour, photosOf, swatchOf } from '../lib/colours'
import { bySize } from '../lib/format'
import { trackAddToBag } from '../lib/tracking'
import { Price, SaleTag } from './Price'
import type { Product } from '../types/catalog'
import type { ApiData, Cart } from '../types/commerce'

const NEW_FOR_DAYS = 21
const MAX_DOTS = 5

/** `discount`: the discount being shopped for, so the card opens on the colour that has it. */
export function ProductCard({ product, priority = false, discount }: { product: Product; priority?: boolean; discount?: number }) {
  const queryClient = useQueryClient()
  const colours = coloursOf(product)
  // Until a dot is tapped the card shows the colour the product page opens on.
  const [picked, setPicked] = useState('')
  const colour = picked && colours.includes(picked) ? picked : defaultColour(product, discount)
  const [first, second] = photosOf(product, colour)
  // When colours have different discounts, the price and tag are those of the colour in the photo.
  const isMixed = Boolean(product.sale?.isUpTo)
  const priced = isMixed ? product.variants.filter((variant) => variant.color === colour) : product.variants
  const prices = priced.map((variant) => Number(variant.price))
  const cheapest = priced.find((variant) => Number(variant.price) === Math.min(...prices))
  const percent = isMixed ? colourPercent(product, colour) : product.sale?.percent ?? 0
  const isUpTo = isMixed && priced.some((variant) => (variant.sale?.percent ?? 0) < percent)
  const hasRange = prices.length > 1 && Math.min(...prices) !== Math.max(...prices)
  const lowStock = product.available && product.variants.filter((variant) => variant.available).every((variant) => variant.stockQty <= 3)
  const isNew = Date.now() - new Date(product.createdAt).getTime() < NEW_FOR_DAYS * 86_400_000
  // Quick add offers the sizes of the colour in the photo, and names it when there are others.
  const quickSizes = product.variants.filter((variant) => variant.color === colour).sort(bySize)
  const quickColour = colours.length > 1 ? colour : ''

  const quickAdd = useMutation({
    mutationFn: async (variantId: string) => (await apiRequest<ApiData<Cart>>('/api/v1/cart/items', { method: 'POST', body: JSON.stringify({ variantId, qty: 1 }) })).data,
    onSuccess: (cart, variantId) => { queryClient.setQueryData(cartQueryKey, cart); openCartDrawer(); trackAddToBag({ id: product.id, name: product.name, price: Number(product.variants.find((variant) => variant.id === variantId)?.price ?? 0) }) },
    onError: (error) => toast.error(error.message),
  })

  const href = `/products/${product.slug}${picked || (discount && isMixed) ? `?colour=${encodeURIComponent(colour)}` : ''}`
  return (
    <article className={`sf-card ${!product.available ? 'is-sold-out' : ''}`}>
      <div className="sf-card__media">
        <Link to={href} tabIndex={-1} aria-hidden="true">
          {first ? <Img size="card" sizes="(max-width: 760px) 50vw, 25vw" className="sf-card__img" key={first} src={first} alt="" loading={priority ? 'eager' : 'lazy'} decoding="async" /> : <span className="sf-card__fallback">R</span>}
          {second && <Img size="card" sizes="(max-width: 760px) 50vw, 25vw" className="sf-card__img sf-card__img--hover" key={second} src={second} alt="" loading="lazy" decoding="async" />}
        </Link>
        <div className="sf-card__badges">
          {percent > 0 && product.available && <SaleTag percent={percent} isUpTo={isUpTo} />}
          {!product.available ? <span className="sf-badge sf-badge--dark">Sold out</span> : lowStock ? <span className="sf-badge">Low stock</span> : isNew ? <span className="sf-badge">New</span> : null}
        </div>
        {product.available && quickSizes.length > 0 && (
          <div className="sf-card__quick" aria-label={`Quick add ${product.name}${quickColour ? ` in ${quickColour}` : ''}`}>
            <span>Quick add{quickColour && ` · ${quickColour}`}</span>
            <div>{quickSizes.map((variant) => (
              <button type="button" key={variant.id} disabled={!variant.available || quickAdd.isPending} onClick={() => quickAdd.mutate(variant.id)} aria-label={`Add ${quickColour ? `${quickColour}, ` : ''}size ${variant.size} to bag`}>{variant.size}</button>
            ))}</div>
          </div>
        )}
      </div>
      <div className="sf-card__info">
        <h3><Link to={href}>{product.name}</Link></h3>
        <p className="sf-card__price"><Price price={cheapest?.price ?? product.minPrice} original={cheapest ? cheapest.originalPrice : product.minOriginalPrice} prefix={hasRange ? 'From ' : ''} /></p>
        <p className="sf-card__meta">{product.category.name}{colours.length > 1 ? ` · ${colours.length} colours` : ''}</p>
        {colours.length > 1 && (
          <div className="sf-card__colours" role="group" aria-label={`Colours of ${product.name}`}>
            {colours.slice(0, MAX_DOTS).map((item) => {
              const inStock = colourInStock(product, item)
              return <button type="button" key={item} className={inStock ? undefined : 'is-out'} aria-pressed={item === colour} aria-label={inStock ? item : `${item}, sold out`} title={inStock ? item : `${item} (sold out)`} onClick={() => setPicked(item)}><i style={{ background: swatchOf(item) }} /></button>
            })}
            {colours.length > MAX_DOTS && <Link to={href} aria-label={`${colours.length - MAX_DOTS} more colours`}>+{colours.length - MAX_DOTS}</Link>}
          </div>
        )}
      </div>
    </article>
  )
}

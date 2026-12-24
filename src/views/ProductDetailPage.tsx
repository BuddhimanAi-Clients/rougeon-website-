'use client'

import { Img } from '../components/Img'
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ShareButton } from '../components/ShareButton'
import { Banknote, Heart, MessageCircle, Minus, Plus, QrCode, ShoppingBag, Truck } from 'lucide-react'
import { toast } from 'sonner'
import { Link, useNavigate } from '../lib/router'
import { cartQueryKey } from '../hooks/useCart'
import { apiRequest } from '../lib/api'
import { authClient } from '../lib/auth-client'
import { openCartDrawer } from '../lib/cart-drawer'
import { colourPercent, coloursOf, defaultColour, photosOf, swatchOf } from '../lib/colours'
import { bySize, formatPrice } from '../lib/format'
import { trackAddToBag, trackProductView } from '../lib/tracking'
import type { PaginatedProducts, Product } from '../types/catalog'
import type { ApiData, Cart } from '../types/commerce'
import { Price, SaleTag } from '../components/Price'
import { SaleCountdown } from '../components/SaleCountdown'
import { saleEnds } from '../lib/sale'
import { ProductGallery } from '../components/ProductGallery'
import { ProductCard } from '../components/ProductCard'

const WHATSAPP = 'https://wa.me/9779761846811'

// The colour picked on a product card arrives as ?colour=. It is read in the
// browser so the page itself stays static.
const noSubscription = () => () => {}
const linkedColour = () => new URLSearchParams(window.location.search).get('colour') ?? ''
const noColour = () => ''

export function ProductDetailPage({ slug, initialProduct }: { slug: string; initialProduct?: Product }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { data: session } = authClient.useSession()
  const [colourChoice, setColourChoice] = useState('')
  const [variantId, setVariantId] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [sizeError, setSizeError] = useState(false)
  const buyBox = useRef<HTMLDivElement>(null)
  const [showSticky, setShowSticky] = useState(false)

  const product = useQuery({
    queryKey: ['product', slug],
    queryFn: async () => (await apiRequest<ApiData<Product>>(`/api/v1/products/${encodeURIComponent(slug)}`)).data,
    // The server-rendered copy shows at once; stock is re-checked in the browser straight away.
    initialData: initialProduct,
    initialDataUpdatedAt: 0,
  })
  const data = product.data
  const variants = useMemo(() => [...(data?.variants ?? [])].sort(bySize), [data])
  const colours = useMemo(() => data ? coloursOf(data) : [], [data])
  const fromLink = useSyncExternalStore(noSubscription, linkedColour, noColour)
  // Start on the colour picked on the card, or one that has stock, so the photos and sizes shown are buyable.
  const selectedColour = colourChoice || colours.find((colour) => colour === fromLink) || (data ? defaultColour(data) : '')
  const sizesForColour = variants.filter((variant) => variant.color === selectedColour)
  // A size is chosen deliberately (research shows a preselected size gets
  // bought by mistake). With only one size there is nothing to choose.
  const onlyOption = sizesForColour.length === 1 ? sizesForColour[0] : undefined
  const selectedVariant = sizesForColour.find((variant) => variant.id === variantId) ?? onlyOption
  // When colours have different discounts, the price is that of the chosen colour.
  const isMixed = Boolean(data?.sale?.isUpTo)
  const priced = isMixed ? sizesForColour : variants
  const prices = priced.map((variant) => Number(variant.price))
  const cheapest = selectedVariant ?? priced.find((variant) => Number(variant.price) === Math.min(...prices))
  const priceLabel = selectedVariant ? formatPrice(selectedVariant.price) : prices.length && Math.min(...prices) !== Math.max(...prices) ? `From ${formatPrice(Math.min(...prices))}` : formatPrice(cheapest?.price ?? data?.minPrice)

  const shownPrice = Number(cheapest?.price ?? data?.minPrice ?? 0)
  const shownOriginal = cheapest ? cheapest.originalPrice : data?.minOriginalPrice
  const sale = isMixed ? cheapest?.sale : data?.sale
  const pricePrefix = priceLabel.startsWith('From') ? 'From ' : ''

  // Photos follow the chosen colour.
  const galleryImages = useMemo(() => data ? photosOf(data, selectedColour) : [], [data, selectedColour])

  const related = useQuery({
    queryKey: ['products', 'related', data?.category.slug],
    enabled: Boolean(data?.category.slug),
    queryFn: () => apiRequest<PaginatedProducts>(`/api/v1/products?${new URLSearchParams({ categorySlug: data!.category.slug, limit: '5', sort: 'newest' })}`),
  })
  const relatedProducts = (related.data?.data ?? []).filter((item) => item.id !== data?.id).slice(0, 4)

  // Once per product: a background refresh of the same product is not another view.
  const viewed = useRef('')
  useEffect(() => {
    if (!data || viewed.current === data.id) return
    viewed.current = data.id
    trackProductView({ id: data.id, name: data.name, price: Number(data.minPrice ?? 0) })
  }, [data])

  // The mobile buy bar appears once the main "Add to bag" button scrolls away.
  useEffect(() => {
    const element = buyBox.current
    if (!element || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(([entry]) => setShowSticky(!entry.isIntersecting && entry.boundingClientRect.top < 0))
    observer.observe(element)
    return () => observer.disconnect()
  }, [data?.id])

  const addToCart = useMutation({
    mutationFn: async () => {
      if (!selectedVariant) throw new Error('Select a size first')
      return (await apiRequest<ApiData<Cart>>('/api/v1/cart/items', { method: 'POST', body: JSON.stringify({ variantId: selectedVariant.id, qty: quantity }) })).data
    },
    onSuccess: (cart) => { queryClient.setQueryData(cartQueryKey, cart); openCartDrawer(); if (data && selectedVariant) trackAddToBag({ id: data.id, name: data.name, price: Number(selectedVariant.price), qty: quantity }) },
    onError: (error) => toast.error(error.message),
  })
  const addToWishlist = useMutation({
    mutationFn: () => selectedVariant ? apiRequest('/api/v1/wishlist/items', { method: 'POST', body: JSON.stringify({ variantId: selectedVariant.id }) }) : Promise.reject(new Error('Select a size to save it')),
    onSuccess: () => toast.success('Saved to your wishlist'),
    onError: (error) => toast.error(error.message),
  })

  function add() {
    if (!selectedVariant) { setSizeError(true); buyBox.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }); return }
    addToCart.mutate()
  }

  if (product.isPending) return <div className="sf-pdp sf-pdp--loading"><div className="sf-skeleton" /><div className="sf-skeleton" /></div>
  // A failed background refresh keeps the product already on screen.
  if (!data) return <div className="sf-empty sf-empty--page"><p>Product not found.</p><span>It may have sold out or moved.</span><Link className="sf-button" to="/shop">Back to shop</Link></div>

  const stockNote = !selectedVariant ? null : !selectedVariant.available ? 'Sold out' : selectedVariant.stockQty <= 3 ? `Only ${selectedVariant.stockQty} left` : 'In stock, ready to ship'
  const buttonLabel = !data.available ? 'Sold out' : !selectedVariant ? 'Select a size' : !selectedVariant.available ? 'Sold out' : addToCart.isPending ? 'Adding…' : <>Add to bag<span className="sf-hide-mobile"> · {formatPrice(Number(selectedVariant.price) * quantity)}</span></>

  return (
    <>
      <div className="sf-pdp">
        <nav className="sf-breadcrumbs sf-pdp__crumbs" aria-label="Breadcrumb"><Link to="/">Home</Link><span aria-hidden="true">/</span><Link to={`/shop?categorySlug=${data.category.slug}`}>{data.category.name}</Link><span aria-hidden="true">/</span><span aria-current="page">{data.name}</span></nav>

        <div className="sf-pdp__media">
          <div className="sf-pdp__carousel"><ProductGallery images={galleryImages} name={data.name} /></div>
          <div className="sf-pdp__stack">
            {galleryImages.length === 0 ? <div className="sf-card__fallback">R</div> : galleryImages.map((image, index) => <Img size="full" sizes="(max-width: 900px) 100vw, 55vw" key={image} src={image} alt={`${data.name} view ${index + 1}`} loading={index < 2 ? 'eager' : 'lazy'} />)}
          </div>
        </div>

        <div className="sf-pdp__info">
          <div className="sf-pdp__sticky">
            <div className="sf-pdp__meta">
              <p className="sf-eyebrow">{data.category.name}</p>
              <ShareButton path={`/products/${data.slug}`} title={`${data.name} | ROGUEON`} text={`${data.name} · ${priceLabel} at ROGUEON`} />
            </div>
            <h1 className="sf-pdp__title">{data.name}</h1>
            <div className="sf-pdp__pricing">
              <p className="sf-pdp__price"><Price price={shownPrice} original={shownOriginal} prefix={pricePrefix} />{sale && shownOriginal && <SaleTag percent={sale.percent} />}</p>
              {sale && shownOriginal && (
                <p className="sf-pdp__sale">
                  <strong>{sale.name}: you save {formatPrice(Number(shownOriginal) - shownPrice)}</strong>
                  {sale.endsAt && <span>{sale.showCountdown ? <>Ends in <SaleCountdown endsAt={sale.endsAt} compact /></> : saleEnds(sale.endsAt)}</span>}
                </p>
              )}
            </div>

            {colours.length > 1 && (
              <fieldset className="sf-options">
                <legend>Colour <span>{selectedColour}</span></legend>
                <div>{colours.map((colour) => {
                  const inStock = variants.some((variant) => variant.color === colour && variant.available)
                  return <button type="button" key={colour} className={`sf-option ${selectedColour === colour ? 'active' : ''} ${!inStock ? 'is-out' : ''}`} aria-pressed={selectedColour === colour} onClick={() => { setColourChoice(colour); setVariantId(''); setQuantity(1) }}><i className="sf-dot" style={{ background: swatchOf(colour) }} aria-hidden="true" />{colour}{isMixed && colourPercent(data, colour) > 0 && <b className="sf-option__sale">−{colourPercent(data, colour)}%</b>}</button>
                })}</div>
              </fieldset>
            )}

            {!(onlyOption && /one\s*size/i.test(onlyOption.size)) && (
              <fieldset className={`sf-options ${sizeError && !selectedVariant ? 'has-error' : ''}`}>
                <legend>Size {selectedVariant && <span>{selectedVariant.size}</span>}<a className="sf-options__help" href={WHATSAPP} target="_blank" rel="noreferrer">Size help</a></legend>
                <div>{sizesForColour.map((variant) => (
                  <button type="button" key={variant.id} className={`sf-option sf-option--size ${selectedVariant?.id === variant.id ? 'active' : ''} ${!variant.available ? 'is-out' : ''}`} disabled={!variant.available} aria-pressed={selectedVariant?.id === variant.id} aria-label={`${variant.size}${variant.available ? '' : ', sold out'}`} onClick={() => { setVariantId(variant.id); setQuantity(1); setSizeError(false) }}>{variant.size}</button>
                ))}</div>
                {sizeError && !selectedVariant && <p className="sf-field-error" role="alert">Please choose a size.</p>}
              </fieldset>
            )}

            {stockNote && <p className={`sf-stock ${selectedVariant && selectedVariant.stockQty <= 3 ? 'is-low' : ''}`}><i aria-hidden="true" />{stockNote}</p>}

            <div className="sf-buy" ref={buyBox}>
              <div className="sf-qty sf-qty--large">
                <button type="button" aria-label="Decrease quantity" disabled={quantity <= 1} onClick={() => setQuantity(Math.max(1, quantity - 1))}><Minus /></button>
                <span aria-live="polite">{quantity}</span>
                <button type="button" aria-label="Increase quantity" disabled={!selectedVariant} onClick={() => { if (selectedVariant && quantity >= selectedVariant.stockQty) toast.error(`Only ${selectedVariant.stockQty} available`); else setQuantity(quantity + 1) }}><Plus /></button>
              </div>
              <button className="sf-button sf-button--block sf-button--large" type="button" disabled={!data.available || Boolean(selectedVariant && !selectedVariant.available) || addToCart.isPending} onClick={add}><ShoppingBag /> {buttonLabel}</button>
              <button className="sf-icon-button sf-icon-button--boxed" type="button" aria-label="Save to wishlist" disabled={addToWishlist.isPending} onClick={() => session ? addToWishlist.mutate() : navigate(`/auth/sign-in?next=${encodeURIComponent(`/products/${slug}`)}`)}><Heart /></button>
            </div>

            <ul className="sf-assurances">
              <li><Truck aria-hidden="true" /> Delivery across Nepal, fee shown at checkout</li>
              <li><Banknote aria-hidden="true" /> Cash on delivery available</li>
              <li><QrCode aria-hidden="true" /> Or pay in full by QR</li>
            </ul>

            <div className="sf-accordion">
              <details open><summary>Description</summary><p>{data.description}</p></details>
              <details><summary>Size &amp; fit</summary><p>Our pieces are cut for a relaxed, streetwear fit. Between sizes? Message us on <a href={WHATSAPP} target="_blank" rel="noreferrer">WhatsApp</a> with your height and usual size and we&apos;ll help you choose.</p></details>
              <details><summary>Delivery &amp; payment</summary><p>We deliver across Nepal, to your door or to the nearest courier branch. The delivery fee is calculated at checkout for your area. Pay the full amount by QR, or choose cash on delivery.</p></details>
              <details><summary>Need help?</summary><p><MessageCircle aria-hidden="true" className="sf-inline-icon" /> Chat with us on <a href={WHATSAPP} target="_blank" rel="noreferrer">WhatsApp</a> or visit the store in Boudha, Kathmandu.</p></details>
            </div>
          </div>
        </div>
      </div>

      {relatedProducts.length > 0 && (
        <section className="sf-section" aria-labelledby="related-title">
          <div className="sf-section__head"><div><p className="sf-eyebrow">More {data.category.name}</p><h2 id="related-title" className="sf-display">You may also like</h2></div></div>
          <div className="sf-grid">{relatedProducts.map((item) => <ProductCard product={item} key={item.id} />)}</div>
        </section>
      )}

      <div className={`sf-sticky-buy ${showSticky ? 'show' : ''}`} aria-hidden={!showSticky} inert={!showSticky}>
        <div><strong>{data.name}</strong><span>{selectedVariant ? `${selectedVariant.size} · ` : ''}<Price price={shownPrice} original={shownOriginal} prefix={pricePrefix} /></span></div>
        <button className="sf-button" type="button" disabled={!data.available || addToCart.isPending} onClick={add}>{selectedVariant ? 'Add to bag' : 'Select size'}</button>
      </div>
    </>
  )
}

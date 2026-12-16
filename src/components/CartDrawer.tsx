'use client'

import { Img } from './Img'
import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowRight, Minus, Plus, ShoppingBag, Truck, X } from 'lucide-react'
import { toast } from 'sonner'
import { Link } from '../lib/router'
import { cartQueryKey, useCart } from '../hooks/useCart'
import { ApiError, apiRequest } from '../lib/api'
import { closeCartDrawer, useCartDrawerOpen } from '../lib/cart-drawer'
import { formatPrice } from '../lib/format'
import { Price } from './Price'
import type { ApiData, Cart } from '../types/commerce'

/** The slide-in bag: opens after "Add to bag" and from the bag icon. */
export function CartDrawer() {
  const open = useCartDrawerOpen()
  const pathname = usePathname()
  const cart = useCart()
  const queryClient = useQueryClient()
  const closeButton = useRef<HTMLButtonElement>(null)

  const update = useMutation({
    mutationFn: async ({ id, qty }: { id: string; qty: number }) => (await apiRequest<ApiData<Cart>>(`/api/v1/cart/items/${id}`, { method: 'PATCH', body: JSON.stringify({ qty }) })).data,
    onSuccess: (data) => queryClient.setQueryData(cartQueryKey, data),
    onError: (error) => toast.error(error.message),
  })
  const remove = useMutation({
    mutationFn: (id: string) => apiRequest(`/api/v1/cart/items/${id}`, { method: 'DELETE' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: cartQueryKey }),
    onError: (error) => toast.error(error.message),
  })

  // Moving to another page closes the bag.
  useEffect(() => { closeCartDrawer() }, [pathname])

  useEffect(() => {
    if (!open) return
    const previous = document.activeElement as HTMLElement | null
    closeButton.current?.focus()
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') closeCartDrawer() }
    document.addEventListener('keydown', onKey)
    document.documentElement.classList.add('scroll-locked')
    return () => {
      document.removeEventListener('keydown', onKey)
      document.documentElement.classList.remove('scroll-locked')
      previous?.focus?.()
    }
  }, [open])

  const items = cart.data?.items ?? []
  const staff = cart.error instanceof ApiError && cart.error.code === 'CUSTOMER_ACCESS_REQUIRED'

  return (
    <>
      <div className={`sf-drawer-backdrop ${open ? 'open' : ''}`} onClick={closeCartDrawer} aria-hidden="true" />
      <aside className={`sf-cart-drawer ${open ? 'open' : ''}`} role="dialog" aria-modal="true" aria-label="Shopping bag" aria-hidden={!open} inert={!open}>
        <header className="sf-cart-drawer__head">
          <h2>Your bag {cart.data ? <span>({cart.data.itemCount})</span> : null}</h2>
          <button ref={closeButton} className="sf-icon-button" type="button" aria-label="Close bag" onClick={closeCartDrawer}><X /></button>
        </header>

        {staff ? (
          <div className="sf-cart-drawer__empty"><p>Staff accounts can't shop on the store.</p><span>Sign out to use a bag as a guest or customer.</span></div>
        ) : items.length === 0 ? (
          <div className="sf-cart-drawer__empty">
            <ShoppingBag aria-hidden="true" />
            <p>Your bag is empty.</p>
            <Link className="sf-button" to="/shop" onClick={closeCartDrawer}>Shop new arrivals <ArrowRight /></Link>
          </div>
        ) : (
          <>
            <ul className="sf-cart-drawer__lines">
              {items.map((item) => (
                <li className="sf-cart-line" key={item.id}>
                  <Link className="sf-cart-line__image" to={`/products/${item.product.slug}`} onClick={closeCartDrawer}>
                    {item.product.images[0] ? <Img size="small" src={item.product.images[0]} alt="" /> : <span aria-hidden="true">R</span>}
                  </Link>
                  <div className="sf-cart-line__body">
                    <div className="sf-cart-line__top">
                      <Link to={`/products/${item.product.slug}`} onClick={closeCartDrawer}>{item.product.name}</Link>
                      <strong><Price price={item.lineTotal} original={item.variant.originalPrice && Number(item.variant.originalPrice) * item.qty} /></strong>
                    </div>
                    <p>{item.variant.color} / {item.variant.size.toUpperCase()}</p>
                    {item.product.sale && <p className="sf-sale-note">{item.product.sale.name}, {item.product.sale.percent}% off</p>}
                    {!item.variant.available && <p className="sf-warning">Only {item.variant.stockQty} left. Lower the quantity to check out.</p>}
                    <div className="sf-cart-line__actions">
                      <div className="sf-qty" aria-label={`Quantity of ${item.product.name}`}>
                        <button type="button" aria-label="Decrease quantity" disabled={item.qty <= 1 || update.isPending} onClick={() => update.mutate({ id: item.id, qty: item.qty - 1 })}><Minus /></button>
                        <span aria-live="polite">{item.qty}</span>
                        <button type="button" aria-label="Increase quantity" disabled={update.isPending} onClick={() => { if (item.qty >= item.variant.stockQty) toast.error(`Only ${item.variant.stockQty} available`); else update.mutate({ id: item.id, qty: item.qty + 1 }) }}><Plus /></button>
                      </div>
                      <button className="sf-text-button" type="button" disabled={remove.isPending} onClick={() => remove.mutate(item.id)}>Remove</button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <footer className="sf-cart-drawer__foot">
              <div className="sf-cart-drawer__subtotal"><span>Subtotal</span><strong>{formatPrice(cart.data?.subtotal)}</strong></div>
              {Number(cart.data?.savings) > 0 && <p className="sf-savings">You save {formatPrice(cart.data?.savings)}</p>}
              <p className="sf-muted"><Truck aria-hidden="true" /> Delivery fee is calculated at checkout.</p>
              <Link className="sf-button sf-button--block" to="/checkout" onClick={closeCartDrawer}>Checkout <ArrowRight /></Link>
              <Link className="sf-button sf-button--ghost sf-button--block" to="/cart" onClick={closeCartDrawer}>View bag</Link>
            </footer>
          </>
        )}
      </aside>
    </>
  )
}

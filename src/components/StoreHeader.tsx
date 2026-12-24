'use client'

import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { usePathname } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { ArrowRight, Heart, LogOut, Menu, Search, ShoppingBag, UserRound, X } from 'lucide-react'
import { Link, useNavigate } from '../lib/router'
import { authClient } from '../lib/auth-client'
import { apiRequest } from '../lib/api'
import { useCart } from '../hooks/useCart'
import { useScrollLock } from '../hooks/useScrollLock'
import { openCartDrawer } from '../lib/cart-drawer'
import { SALE_HREF } from '../lib/sale'
import { useSiteText } from '../lib/site-text'
import { SaleBar } from './SaleBanner'
import { SaleTag } from './Price'
import type { ApiData, Category } from '../types/commerce'
import type { CurrentSale } from '../types/sale'


export function StoreHeader({ initialCategories, sales, isHome }: { initialCategories?: Category[]; sales: CurrentSale[]; isHome: boolean }) {
  const sale = sales[0] as CurrentSale | undefined
  const t = useSiteText()
  const announcements = [t('bar.1'), t('bar.2'), t('bar.3')]
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [term, setTerm] = useState('')
  const searchInput = useRef<HTMLInputElement>(null)
  const pathname = usePathname()
  const navigate = useNavigate()
  const { data: session } = authClient.useSession()
  const cart = useCart()
  const categories = useQuery({
    queryKey: ['categories'],
    queryFn: async () => (await apiRequest<ApiData<Category[]>>('/api/v1/categories')).data,
    initialData: initialCategories,
    initialDataUpdatedAt: 0,
  })
  const shopCategories = (categories.data ?? []).flatMap((category) => category.children.length ? category.children : [category]).slice(0, 6)
  const count = cart.data?.itemCount ?? 0

  useEffect(() => { setMenuOpen(false); setSearchOpen(false) }, [pathname])
  // The page behind the open menu must not scroll with it (mobile).
  useScrollLock(menuOpen)
  useEffect(() => { if (searchOpen) searchInput.current?.focus() }, [searchOpen])
  useEffect(() => {
    if (!menuOpen && !searchOpen) return
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') { setMenuOpen(false); setSearchOpen(false) } }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [menuOpen, searchOpen])

  function submitSearch(event: FormEvent) {
    event.preventDefault()
    const value = term.trim()
    setSearchOpen(false)
    navigate(value ? `/shop?search=${encodeURIComponent(value)}` : '/shop')
  }

  return (
    <>
      {/* The home page opens with the whole offer, so the bar would only repeat it. */}
      {sales.length > 0 && !isHome ? <SaleBar sales={sales} /> : (
        <div className="sf-announcement" role="region" aria-label="Store information">
          <div className="sf-announcement__track">
            {[...announcements, ...announcements].map((text, index) => <span key={index} aria-hidden={index >= announcements.length}>{text}<i aria-hidden="true">★</i></span>)}
          </div>
        </div>
      )}
      <header className="sf-header">
        <div className="sf-header__inner">
          <button className="sf-icon-button sf-header__menu" type="button" aria-label="Open menu" aria-expanded={menuOpen} onClick={() => setMenuOpen(true)}><Menu /></button>
          <Link className="sf-logo sf-logo--mark" to="/" aria-label="ROGUEON home"><i className="brand-star" aria-hidden="true" /></Link>
          <nav className="sf-nav" aria-label="Primary navigation">
            {sale && <Link className="sf-nav__sale" to={SALE_HREF}>Sale <SaleTag percent={sale.percent} isUpTo={sale.isUpTo} /></Link>}
            <Link className={pathname === '/shop' ? 'active' : ''} to="/shop">Shop all</Link>
            {shopCategories.map((category) => <Link key={category.id} to={`/shop?categorySlug=${category.slug}`}>{category.name}</Link>)}
            <Link to="/#story">Our story</Link>
          </nav>
          <div className="sf-header__actions">
            <button className="sf-icon-button" type="button" aria-label="Search" data-tip="Search" aria-expanded={searchOpen} onClick={() => setSearchOpen((value) => !value)}><Search /></button>
            <Link className="sf-icon-button sf-hide-mobile" to={session ? '/account?tab=wishlist' : '/auth/sign-in'} aria-label="Wishlist" data-tip="Wishlist"><Heart /></Link>
            <Link className="sf-icon-button sf-hide-mobile" to={session ? '/account' : '/auth/sign-in'} aria-label={session ? 'Account' : 'Sign in'} data-tip={session ? 'Account' : 'Sign in'}><UserRound /></Link>
            <button className="sf-icon-button sf-bag" type="button" aria-label={`Open bag, ${count} ${count === 1 ? 'item' : 'items'}`} data-tip={count ? `Bag (${count})` : 'Bag'} onClick={openCartDrawer}>
              <ShoppingBag />{count > 0 && <span className="sf-bag__count">{count}</span>}
            </button>
          </div>
        </div>
        <div className={`sf-search ${searchOpen ? 'open' : ''}`} inert={!searchOpen}>
          <form onSubmit={submitSearch} role="search">
            <Search aria-hidden="true" />
            <input ref={searchInput} value={term} onChange={(event) => setTerm(event.target.value)} placeholder="Search hoodies, tees, cargos…" aria-label="Search products" />
            <button type="submit" className="sf-button sf-button--small">Search</button>
            <button type="button" className="sf-icon-button" aria-label="Close search" onClick={() => setSearchOpen(false)}><X /></button>
          </form>
        </div>
      </header>

      <div className={`sf-drawer-backdrop ${menuOpen ? 'open' : ''}`} onClick={() => setMenuOpen(false)} aria-hidden="true" />
      <aside className={`sf-menu-drawer ${menuOpen ? 'open' : ''}`} aria-label="Menu" aria-hidden={!menuOpen} inert={!menuOpen}>
        <div className="sf-menu-drawer__head">
          <span className="sf-logo"><i className="brand-star" aria-hidden="true" />ROGUEON</span>
          <button className="sf-icon-button" type="button" aria-label="Close menu" onClick={() => setMenuOpen(false)}><X /></button>
        </div>
        <nav className="sf-menu-drawer__nav" aria-label="Mobile navigation">
          {sale && <Link className="sf-menu-drawer__sale" to={SALE_HREF}><span>Sale <SaleTag percent={sale.percent} isUpTo={sale.isUpTo} /></span> <ArrowRight /></Link>}
          <Link to="/shop">Shop all <ArrowRight /></Link>
          {shopCategories.map((category) => <Link key={category.id} to={`/shop?categorySlug=${category.slug}`}>{category.name} <ArrowRight /></Link>)}
        </nav>
        <div className="sf-menu-drawer__secondary">
          <Link to={session ? '/account' : '/auth/sign-in'}><UserRound /> {session ? 'My account' : 'Sign in / Create account'}</Link>
          <Link to={session ? '/account?tab=wishlist' : '/auth/sign-in'}><Heart /> Wishlist</Link>
          <Link to="/orders"><ShoppingBag /> Track orders</Link>
          <Link to="/#story">Our story</Link>
          {session && <button type="button" onClick={async () => { await authClient.signOut(); window.location.assign('/') }}><LogOut /> Sign out</button>}
        </div>
      </aside>
    </>
  )
}

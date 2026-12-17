'use client'

import { useQuery } from '@tanstack/react-query'
import { Link } from '../lib/router'
import { apiRequest } from '../lib/api'
import { STORE } from '../lib/site'
import { useSiteText } from '../lib/site-text'
import type { ApiData, Category } from '../types/commerce'

export function StoreFooter() {
  const t = useSiteText()
  // Shares the cached category list with the header.
  const categories = useQuery({ queryKey: ['categories'], queryFn: async () => (await apiRequest<ApiData<Category[]>>('/api/v1/categories')).data })
  const shopCategories = (categories.data ?? []).flatMap((category) => category.children.length ? category.children : [category]).slice(0, 6)

  return (
    <footer className="sf-footer">
      <div className="sf-footer__slogan" aria-hidden="true"><span>Break</span><i>★</i><span>Rules</span><i>★</i><span>Repeat</span></div>
      <div className="sf-footer__grid">
        <div className="sf-footer__brand">
          <Link className="sf-logo" to="/"><i className="brand-star" aria-hidden="true" />ROGUEON<sup aria-hidden="true">®</sup></Link>
          <p>{t('footer.about')}</p>
          <a className="sf-footer__social" href={STORE.instagram} target="_blank" rel="noreferrer">Instagram: @rogueonofficial</a>
        </div>
        <nav aria-label="Shop">
          <h2>Shop</h2>
          <Link to="/shop">Shop all</Link>
          <Link to="/shop?sort=newest">New arrivals</Link>
          {shopCategories.map((category) => <Link key={category.id} to={`/shop?categorySlug=${category.slug}`}>{category.name}</Link>)}
        </nav>
        <nav aria-label="Help">
          <h2>Help</h2>
          <Link to="/membership">Membership perks</Link>
          <Link to="/orders">Track your order</Link>
          <Link to="/account">My account</Link>
          <a href="https://wa.me/9779761846811" target="_blank" rel="noreferrer">WhatsApp us</a>
          <a href={`mailto:${STORE.email}`}>{STORE.email}</a>
        </nav>
        <div>
          <h2>Visit the store</h2>
          <address>{STORE.address}</address>
          <a href="tel:+9779761846811">+977 976-1846811</a>
        </div>
      </div>
      <div className="sf-footer__bottom">
        <span>© {new Date().getFullYear()} ROGUEON. All rights reserved.</span>
        <span>{t('footer.note')}</span>
      </div>
    </footer>
  )
}

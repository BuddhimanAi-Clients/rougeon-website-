'use client'

import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { usePathname } from 'next/navigation'
import { CartDrawer } from './CartDrawer'
import { StoreFooter } from './StoreFooter'
import { StoreHeader } from './StoreHeader'
import { SeasonalTheme } from './seasonal/SeasonalTheme'
import { ServerSales, useSales, useSaleWatcher } from '../hooks/useSales'
import type { Category } from '../types/commerce'
import type { CurrentSale } from '../types/sale'

// A new page starts at the top; a link such as /#story scrolls to that section.
function useScrollOnNavigate() {
  const pathname = usePathname()
  useEffect(() => {
    const hash = window.location.hash
    if (!hash) return
    const timer = window.setTimeout(() => document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView({ behavior: 'smooth' }), 80)
    return () => window.clearTimeout(timer)
  }, [pathname])
}

export function StoreLayout({ children, categories, sales: initialSales }: { children: ReactNode; categories?: Category[]; sales?: CurrentSale[] }) {
  useScrollOnNavigate()
  const sales = useSales(initialSales)
  useSaleWatcher(sales)
  return (
    <ServerSales value={initialSales}>
    <div className={`store-shell ${sales.length ? 'has-sale' : ''}`}>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <StoreHeader initialCategories={categories} sale={sales[0]} />
      <main id="main-content">{children}</main>
      <StoreFooter />
      <CartDrawer />
      <SeasonalTheme />
    </div>
    </ServerSales>
  )
}

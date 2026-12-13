'use client'

import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { usePathname } from 'next/navigation'
import { StoreFooter } from './StoreFooter'
import { StoreHeader } from './StoreHeader'

// A new page starts at the top; a link such as /#manifesto scrolls to that section.
function useScrollOnNavigate() {
  const pathname = usePathname()
  useEffect(() => {
    const hash = window.location.hash
    if (!hash) return
    const timer = window.setTimeout(() => document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView({ behavior: 'smooth' }), 80)
    return () => window.clearTimeout(timer)
  }, [pathname])
}

export function StoreLayout({ children }: { children: ReactNode }) {
  useScrollOnNavigate()
  return (
    <div className="store-shell">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <StoreHeader />
      <main id="main-content">{children}</main>
      <StoreFooter />
    </div>
  )
}

'use client'

import { useEffect } from 'react'

// Several overlays can be open at once (menu, cart, film), so the page stays
// locked until the last one closes.
let openLocks = 0

/** Stops the page behind an open drawer or overlay from scrolling. */
export function useScrollLock(active: boolean) {
  useEffect(() => {
    if (!active) return
    const root = document.documentElement
    if (openLocks === 0) {
      // Keep the layout still on desktops where hiding the scrollbar would widen the page.
      const scrollbar = window.innerWidth - root.clientWidth
      if (scrollbar > 0) root.style.setProperty('--scrollbar-gap', `${scrollbar}px`)
      root.classList.add('scroll-locked')
    }
    openLocks += 1
    return () => {
      openLocks -= 1
      if (openLocks === 0) {
        root.classList.remove('scroll-locked')
        root.style.removeProperty('--scrollbar-gap')
      }
    }
  }, [active])
}

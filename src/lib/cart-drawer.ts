'use client'

import { useSyncExternalStore } from 'react'

// One shared open/closed flag for the slide-in bag, so the product page can
// open it after "Add to bag" and the header can open it from the bag icon.
let open = false
const listeners = new Set<() => void>()

function emit() { listeners.forEach((listener) => listener()) }

export function openCartDrawer() { open = true; emit() }
export function closeCartDrawer() { open = false; emit() }

export function useCartDrawerOpen() {
  return useSyncExternalStore(
    (listener) => { listeners.add(listener); return () => listeners.delete(listener) },
    () => open,
    () => false,
  )
}

import { useEffect, useRef } from 'react'

/** Keeps the chosen category pill in sight inside its sideways-scrolling row, without moving the page. */
export function useActivePill(active: string) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const element = ref.current
    const pill = element?.querySelector<HTMLElement>('.active')
    if (!element || !pill) return
    const row = element.getBoundingClientRect(); const box = pill.getBoundingClientRect()
    element.scrollBy({ left: box.left + box.width / 2 - (row.left + row.width / 2), behavior: 'smooth' })
  }, [active])
  return ref
}

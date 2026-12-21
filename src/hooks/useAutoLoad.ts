import { useEffect, useRef } from 'react'

/** Loads the next page shortly before the marker element is reached. `key` changes after every page, so a short page loads the next one too. */
export function useAutoLoad(enabled: boolean, load: () => void, key: number) {
  const marker = useRef<HTMLDivElement>(null)
  const latest = useRef(load)
  useEffect(() => { latest.current = load })
  useEffect(() => {
    const element = marker.current
    if (!enabled || !element || typeof IntersectionObserver === 'undefined') return
    // The huge top margin counts a marker already scrolled past, as after a fast flick to the footer.
    const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) latest.current() }, { rootMargin: '1000000px 0px 900px' })
    observer.observe(element)
    return () => observer.disconnect()
  }, [enabled, key])
  return marker
}

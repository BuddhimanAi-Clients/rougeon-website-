import { useEffect, useRef } from 'react'
import type { RefObject } from 'react'

const TOUCH_REST = 2_500

/**
 * Calls `step` every `delay` ms while the element is on screen and nobody is
 * using it: keyboard focus inside it, a recent touch or press and, unless
 * `holdOnHover` is off, a mouse over it holds it.
 */
export function useAutoStep(element: RefObject<HTMLElement | null>, step: () => void, delay: number, isOn: boolean, holdOnHover = true) {
  const latest = useRef(step)
  useEffect(() => { latest.current = step })

  useEffect(() => {
    const target = element.current
    if (!target || !isOn) return
    let inView = false
    let hovered = false
    let touchedAt = 0
    const observer = new IntersectionObserver(([entry]) => { inView = entry.isIntersecting }, { threshold: 0.35 })
    observer.observe(target)
    const enter = (event: PointerEvent) => { if (holdOnHover && event.pointerType === 'mouse') hovered = true }
    const leave = () => { hovered = false }
    const touch = () => { touchedAt = Date.now() }
    target.addEventListener('pointerenter', enter)
    target.addEventListener('pointerleave', leave)
    target.addEventListener('pointerdown', touch)
    target.addEventListener('touchstart', touch, { passive: true })
    target.addEventListener('touchend', touch, { passive: true })
    const timer = window.setInterval(() => {
      const isUsed = hovered || Date.now() - touchedAt < TOUCH_REST || Boolean(target.querySelector(':focus-visible'))
      if (inView && !document.hidden && !isUsed) latest.current()
    }, delay)
    return () => {
      window.clearInterval(timer)
      observer.disconnect()
      target.removeEventListener('pointerenter', enter)
      target.removeEventListener('pointerleave', leave)
      target.removeEventListener('pointerdown', touch)
      target.removeEventListener('touchstart', touch)
      target.removeEventListener('touchend', touch)
    }
  }, [element, delay, isOn, holdOnHover])
}

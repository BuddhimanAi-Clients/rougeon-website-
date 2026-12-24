import { useEffect, useRef } from 'react'
import type { RefObject } from 'react'

/** How long it waits after a swipe or press by hand. */
const HAND_REST = 800
/** A finger has to move this far (px) before its direction counts. */
const DIRECTION_FROM = 8

type Options = {
  /** A mouse over the element holds it. */
  holdOnHover?: boolean
  /** The shopper started to swipe the element sideways. */
  onSwipe?: () => void
}

/**
 * Calls `step` every `delay` ms while the element is on screen and nobody is
 * using it: keyboard focus inside it, a sideways swipe, a mouse press and, unless
 * `holdOnHover` is off, a mouse over it holds it. A finger that scrolls the page
 * up or down over it does not.
 */
export function useAutoStep(element: RefObject<HTMLElement | null>, step: () => void, delay: number, isOn: boolean, { holdOnHover = true, onSwipe }: Options = {}) {
  const latest = useRef({ step, onSwipe })
  useEffect(() => { latest.current = { step, onSwipe } })

  useEffect(() => {
    const target = element.current
    if (!target || !isOn) return
    let inView = false
    let hovered = false
    let usedAt = 0
    let start: { x: number; y: number } | null = null
    let isSwiping = false
    const observer = new IntersectionObserver(([entry]) => { inView = entry.isIntersecting }, { threshold: 0.1 })
    observer.observe(target)
    const enter = (event: PointerEvent) => { if (holdOnHover && event.pointerType === 'mouse') hovered = true }
    const leave = () => { hovered = false }
    const press = (event: PointerEvent) => { if (event.pointerType === 'mouse') usedAt = Date.now() }
    const touchStart = (event: TouchEvent) => { start = { x: event.touches[0].clientX, y: event.touches[0].clientY } }
    const touchMove = (event: TouchEvent) => {
      if (!start) return
      const x = Math.abs(event.touches[0].clientX - start.x)
      const y = Math.abs(event.touches[0].clientY - start.y)
      if (Math.max(x, y) < DIRECTION_FROM) return
      // The first direction decides for the whole touch.
      start = null
      if (x <= y) return
      isSwiping = true
      latest.current.onSwipe?.()
    }
    const touchEnd = () => {
      if (isSwiping) usedAt = Date.now()
      isSwiping = false
      start = null
    }
    target.addEventListener('pointerenter', enter)
    target.addEventListener('pointerleave', leave)
    target.addEventListener('pointerdown', press)
    target.addEventListener('touchstart', touchStart, { passive: true })
    target.addEventListener('touchmove', touchMove, { passive: true })
    target.addEventListener('touchend', touchEnd, { passive: true })
    target.addEventListener('touchcancel', touchEnd, { passive: true })
    const timer = window.setInterval(() => {
      const isUsed = hovered || isSwiping || Date.now() - usedAt < HAND_REST || Boolean(target.querySelector(':focus-visible'))
      if (inView && !document.hidden && !isUsed) latest.current.step()
    }, delay)
    return () => {
      window.clearInterval(timer)
      observer.disconnect()
      target.removeEventListener('pointerenter', enter)
      target.removeEventListener('pointerleave', leave)
      target.removeEventListener('pointerdown', press)
      target.removeEventListener('touchstart', touchStart)
      target.removeEventListener('touchmove', touchMove)
      target.removeEventListener('touchend', touchEnd)
      target.removeEventListener('touchcancel', touchEnd)
    }
  }, [element, delay, isOn, holdOnHover])
}

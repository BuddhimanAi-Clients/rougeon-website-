'use client'

import { ArrowDown } from 'lucide-react'

/**
 * A small rotating seal on the corner of the opening film: the headline words
 * around the brand star. Decoration only, so it is hidden from screen readers.
 */
export function HeroBadge({ text }: { text: string }) {
  const words = text.trim().split(/\s+/).join(' ★ ').toUpperCase()
  return (
    <div className="sf-hero__badge" aria-hidden="true">
      <svg viewBox="0 0 120 120" focusable="false">
        <defs><path id="sf-hero-badge-path" d="M 60,60 m -47,0 a 47,47 0 1,1 94,0 a 47,47 0 1,1 -94,0" /></defs>
        <text><textPath href="#sf-hero-badge-path" textLength="292" lengthAdjust="spacing">{`${words} ★ `}</textPath></text>
      </svg>
      <i className="brand-star" />
    </div>
  )
}

/** Scrolls to whatever comes after the opening banner. */
export function ScrollCue() {
  return (
    <button
      type="button"
      className="sf-hero__cue"
      onClick={(event) => event.currentTarget.closest('.sf-hero')?.nextElementSibling?.scrollIntoView({ behavior: 'smooth' })}
    >
      <span>Scroll</span><i aria-hidden="true"><ArrowDown /></i>
    </button>
  )
}

'use client'

import { useEffect, useRef, useState } from 'react'
import { Check, Link2, Mail, Share2 } from 'lucide-react'
import { toast } from 'sonner'

/** `path` is made absolute in the browser, so previews and production each share their own address. */
type Props = { path: string; title: string; text: string }

/**
 * Phones get their own share sheet (WhatsApp, Viber, Messenger, Instagram…).
 * Desktops get a short menu of the apps people in Nepal share with, plus copy link.
 * The link shows a preview card with the photo, name, price and sizes
 * (see app/products/[slug]/opengraph-image.tsx).
 */
export function ShareButton({ path, title, text }: Props) {
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDown = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false) }
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false) }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('pointerdown', onDown); document.removeEventListener('keydown', onKey) }
  }, [open])

  const absolute = () => new URL(path, window.location.origin).toString()

  async function share() {
    const url = absolute()
    const touch = window.matchMedia('(pointer: coarse)').matches
    if (touch && typeof navigator.share === 'function') {
      try { await navigator.share({ title, text, url }); return }
      catch (error) { if ((error as DOMException).name === 'AbortError') return }
    }
    setOpen((value) => !value)
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(absolute())
      setCopied(true)
      toast.success('Link copied')
      window.setTimeout(() => { setCopied(false); setOpen(false) }, 1200)
    } catch {
      toast.error('Could not copy. Hold the address bar to copy the link.')
    }
  }

  // The menu only renders after a click, so window is available here.
  const url = open ? absolute() : ''
  const message = `${text} ${url}`
  const targets = [
    { label: 'WhatsApp', href: `https://wa.me/?text=${encodeURIComponent(message)}`, mark: 'WA' },
    { label: 'Facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`, mark: 'f' },
    { label: 'Viber', href: `viber://forward?text=${encodeURIComponent(message)}`, mark: 'V' },
    { label: 'X', href: `https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`, mark: 'X' },
  ]

  return (
    <div className="sf-share" ref={root}>
      <button type="button" className="sf-share__toggle" aria-haspopup="menu" aria-expanded={open} onClick={share}>
        <Share2 aria-hidden="true" /> Share
      </button>
      {open && (
        <div className="sf-share__menu" role="menu" aria-label="Share this product">
          {targets.map((target) => (
            <a key={target.label} role="menuitem" href={target.href} target="_blank" rel="noopener noreferrer" onClick={() => setOpen(false)}>
              <span className="sf-share__mark" aria-hidden="true">{target.mark}</span>{target.label}
            </a>
          ))}
          <a role="menuitem" href={`mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(message)}`} onClick={() => setOpen(false)}>
            <span className="sf-share__mark" aria-hidden="true"><Mail /></span>Email
          </a>
          <button type="button" role="menuitem" onClick={copy}>
            <span className="sf-share__mark" aria-hidden="true">{copied ? <Check /> : <Link2 />}</span>{copied ? 'Copied' : 'Copy link'}
          </button>
        </div>
      )}
    </div>
  )
}

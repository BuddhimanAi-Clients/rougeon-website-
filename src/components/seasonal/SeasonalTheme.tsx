'use client'

import { useQuery } from '@tanstack/react-query'
import { Sparkles } from 'lucide-react'
import { usePathname } from 'next/navigation'
import { isHomeRoute } from '../../lib/tracking'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { CSSProperties } from 'react'
import { apiRequest } from '../../lib/api'
import { isTheme } from '../../lib/themes'
import type { ThemeName } from '../../lib/themes'
import { Decorations } from './decorations'
import { sceneFor } from './particles'
import './seasonal.css'

const PREVIEW_KEY = 'rogueon-theme-preview'
const OFF_KEY = 'rogueon-effects-off'
// Nothing should move while someone is paying.
const QUIET_PAGES = /^\/(checkout|payment)(\/|$)/

/** `?theme=christmas` shows a theme to this tab only, which is how the admin previews one. */
function previewTheme(): ThemeName | null {
  const asked = new URLSearchParams(window.location.search).get('theme')
  if (isTheme(asked)) { sessionStorage.setItem(PREVIEW_KEY, asked); return asked }
  if (asked === 'off') { sessionStorage.removeItem(PREVIEW_KEY); return null }
  const kept = sessionStorage.getItem(PREVIEW_KEY)
  return isTheme(kept) ? kept : null
}

const noSubscription = () => () => undefined

function Effects({ theme, home }: { theme: ThemeName; home: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [top, setTop] = useState(0)
  // Hanging decorations lift away once the shopper scrolls into the products.
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const element = canvas.current
    const context = element?.getContext('2d')
    if (!element || !context) return
    const scene = sceneFor(theme)
    let width = 0
    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      const w = element.clientWidth, h = element.clientHeight
      element.width = w * ratio
      element.height = h * ratio
      context.setTransform(ratio, 0, 0, ratio, 0, 0)
      // Phone browsers resize as their address bar hides; only a new width rebuilds the scene.
      if (w !== width) { width = w; scene.resize(w, h) }
    }
    resize()
    let request = 0, last = performance.now()
    const loop = (time: number) => {
      const dt = Math.min((time - last) / 1000, .05)
      last = time
      context.clearRect(0, 0, element.clientWidth, element.clientHeight)
      scene.frame(context, dt, time)
      request = requestAnimationFrame(loop)
    }
    const visibility = () => {
      cancelAnimationFrame(request)
      if (!document.hidden) { last = performance.now(); request = requestAnimationFrame(loop) }
    }
    visibility()
    window.addEventListener('resize', resize)
    document.addEventListener('visibilitychange', visibility)
    return () => {
      cancelAnimationFrame(request)
      window.removeEventListener('resize', resize)
      document.removeEventListener('visibilitychange', visibility)
    }
  }, [theme])

  // Lights, garlands and baubles hang from the bottom edge of the header, wherever that is.
  useEffect(() => {
    const measure = () => {
      setTop(Math.max(0, document.querySelector('.sf-header')?.getBoundingClientRect().bottom ?? 0))
      setScrolled(window.scrollY > 140)
    }
    measure()
    window.addEventListener('scroll', measure, { passive: true })
    window.addEventListener('resize', measure)
    return () => { window.removeEventListener('scroll', measure); window.removeEventListener('resize', measure) }
  }, [])

  return (
    <div className="ss" aria-hidden="true" data-theme-effect={theme} data-scrolled={scrolled || undefined} style={{ '--ss-top': `${top}px` } as CSSProperties}>
      <canvas ref={canvas} />
      <Decorations theme={theme} home={home} />
    </div>
  )
}

/** The seasonal look chosen in the admin panel, with a way for a shopper to switch it off. */
export function SeasonalTheme() {
  const pathname = usePathname()
  const inBrowser = useSyncExternalStore(noSubscription, () => true, () => false)
  const [off, setOff] = useState(() => typeof window !== 'undefined' && localStorage.getItem(OFF_KEY) === '1')
  const setting = useQuery({
    queryKey: ['site-theme'],
    queryFn: async () => (await apiRequest<{ data: { theme: string | null } }>('/api/v1/site-theme')).data.theme,
    retry: false,
  })
  const theme = inBrowser ? previewTheme() ?? (isTheme(setting.data) ? setting.data : null) : null
  // The theme's colours (seasonal.css, html[data-season]) stay on even with effects off.
  // The server already painted its last known theme; it is only corrected once the answer is in.
  const known = Boolean(theme) || setting.isSuccess
  useEffect(() => {
    if (!known) return
    if (theme) document.documentElement.dataset.season = theme
    else delete document.documentElement.dataset.season
  }, [theme, known])
  if (!inBrowser || QUIET_PAGES.test(pathname)) return null
  if (!theme) return null

  function toggle() {
    localStorage.setItem(OFF_KEY, off ? '0' : '1')
    setOff(!off)
  }
  return (
    <>
      {!off && <Effects theme={theme} home={isHomeRoute(pathname.split('/').filter(Boolean))} key={theme} />}
      <button type="button" className="ss-off" onClick={toggle} aria-label={off ? 'Turn festive effects on' : 'Turn festive effects off'}>
        <Sparkles aria-hidden="true" /><span>{off ? 'Effects on' : 'Effects off'}</span>
      </button>
    </>
  )
}

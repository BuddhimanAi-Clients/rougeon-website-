'use client'

import { Img } from './Img'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { X } from 'lucide-react'
import { FILMS } from '../lib/films'
import { useSitePhoto, useSiteVideo } from '../lib/site-images'

const noSubscription = () => () => undefined

/** Only a real refusal counts; a play() interrupted by pause() (AbortError) is not a block. */
const isBlocked = (error: unknown) => (error as DOMException)?.name === 'NotAllowedError'

/**
 * Only data saving keeps the still frame. Reduced motion does not: Windows
 * turns it on whenever "Animation effects" is off (common on laptops), which
 * would hide the film from many visitors. The film is muted and slow.
 */
function prefersStill() {
  return (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true
}

/** False on the server and with data saving on; then only the still frame shows. */
function useMotionAllowed() {
  return useSyncExternalStore(noSubscription, () => !prefersStill(), () => false)
}

/**
 * Muted, inline autoplay that every browser allows (Chrome, Safari on iPhone,
 * Firefox, Edge, Brave): the video starts muted and plays only while at least
 * a quarter of it is on screen. If the browser still refuses (iPhone Low Power
 * Mode, or a browser set to block all autoplay), the first touch or click
 * anywhere on the page starts it. No video has a pause or play button.
 */
function useMutedAutoplay(video: React.RefObject<HTMLVideoElement | null>, active: boolean) {
  const allowed = useMotionAllowed()
  const [inView, setInView] = useState(false)
  const [blocked, setBlocked] = useState(false)

  useEffect(() => {
    const element = video.current
    if (!element || !allowed) return
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.25 })
    observer.observe(element)
    return () => observer.disconnect()
  }, [video, allowed])

  useEffect(() => {
    const element = video.current
    if (!element || !allowed) return
    if (!active || !inView) { element.pause(); return }
    if (element.paused) element.play().then(() => setBlocked(false)).catch((error) => { if (isBlocked(error)) setBlocked(true) })
  }, [video, allowed, active, inView])

  useEffect(() => {
    if (!blocked || !active || !inView) return
    const start = () => { video.current?.play().then(() => setBlocked(false)).catch(() => undefined) }
    const events = ['touchend', 'click'] as const
    events.forEach((name) => document.addEventListener(name, start))
    return () => events.forEach((name) => document.removeEventListener(name, start))
  }, [video, blocked, active, inView])

  return { allowed }
}

/** The admin's video when there is one; otherwise phones get the 540p file (about 2.4 MB) and larger screens the 720p one. */
function FilmSources({ custom }: { custom: string | null }) {
  if (custom) return <source src={custom} />
  return (
    <>
      <source src={FILMS.hero.webm540} type="video/webm" media="(max-width: 760px)" />
      <source src={FILMS.hero.mp4540} type="video/mp4" media="(max-width: 760px)" />
      <source src={FILMS.hero.webm} type="video/webm" />
      <source src={FILMS.hero.mp4} type="video/mp4" />
    </>
  )
}

/**
 * The hero film: muted, looping, no controls. It pauses off screen and while
 * the full film is open.
 */
export function HeroLoop({ suspended }: { suspended: boolean }) {
  // A <video> does not pick up new sources by itself, so a new file gets a new player.
  const custom = useSiteVideo('home-hero-video')
  return <HeroPlayer suspended={suspended} custom={custom} key={custom ?? 'built-in'} />
}

function HeroPlayer({ suspended, custom }: { suspended: boolean; custom: string | null }) {
  const video = useRef<HTMLVideoElement>(null)
  const photo = useSitePhoto()
  const { allowed } = useMutedAutoplay(video, !suspended)
  return (
    <>
      {/* The film layer sits under the gradient and the text. On desktop the vertical film stands right, blending into a blurred backdrop made from the same footage. */}
      <div className="sf-hero__media">
        <Img size="small" className="sf-hero__ambient" src={photo('home-hero-backdrop')} alt="" aria-hidden="true" />
        <div className="sf-hero__frame">
          <video ref={video} className="sf-hero__film" muted loop playsInline preload={allowed ? 'auto' : 'none'} poster={posterFor(photo('home-hero-poster'), custom)} aria-hidden="true">
            <FilmSources custom={custom} />
          </video>
        </div>
      </div>
    </>
  )
}

/** A built-in still belongs to the built-in video, so it is not shown in front of a replacement. */
function posterFor(still: string, custom: string | null) {
  return custom && still.startsWith('/media/') ? undefined : still
}

/**
 * The film band's picture: the film itself, muted, playing while on screen,
 * Tapping the picture opens the full film.
 */
export function FilmPreview(props: { onOpen: (trigger: HTMLElement) => void; suspended: boolean }) {
  const custom = useSiteVideo('home-film-preview-video')
  return <FilmPreviewPlayer {...props} custom={custom} key={custom ?? 'built-in'} />
}

function FilmPreviewPlayer({ onOpen, suspended, custom }: { onOpen: (trigger: HTMLElement) => void; suspended: boolean; custom: string | null }) {
  const video = useRef<HTMLVideoElement>(null)
  useMutedAutoplay(video, !suspended)
  const photo = useSitePhoto()
  return (
    <div className="sf-filmband__poster">
      <video ref={video} muted loop playsInline preload="none" poster={posterFor(photo('home-film-poster'), custom)} aria-hidden="true" tabIndex={-1}>
        <FilmSources custom={custom} />
      </video>
      <button type="button" className="sf-filmband__open" onClick={(event) => onOpen(event.currentTarget)} aria-label="Watch the ROGUEON campaign film" />
    </div>
  )
}

/**
 * The full film over a dark backdrop: muted, looping, no player controls.
 * Escape or ✕ closes it and focus returns to the button that opened it.
 */
export function FilmModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  // Mounted fresh on every open, so the player always starts from the beginning.
  return open ? <FilmPlayer onClose={onClose} /> : null
}

function FilmPlayer({ onClose }: { onClose: () => void }) {
  const video = useRef<HTMLVideoElement>(null)
  const photo = useSitePhoto()
  const custom = useSiteVideo('home-film-video')
  const closeButton = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    document.documentElement.classList.add('scroll-locked')
    closeButton.current?.focus()
    const element = video.current
    const start = () => { element?.play().catch(() => undefined) }
    if (element) {
      element.muted = true
      start()
    }
    // If the browser refused autoplay, a tap on the film starts it.
    element?.addEventListener('click', start)
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.documentElement.classList.remove('scroll-locked')
      element?.removeEventListener('click', start)
      element?.pause()
    }
  }, [onClose])

  return (
    <div className="sf-film" role="dialog" aria-modal="true" aria-label="ROGUEON campaign film">
      <button type="button" className="sf-film__backdrop" aria-label="Close film" tabIndex={-1} onClick={onClose} />
      <div className="sf-film__stage">
        <video
          ref={video}
          className="sf-film__video"
          src={custom ?? FILMS.full.mp4}
          poster={posterFor(photo('home-film-poster'), custom)}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
        />
      </div>
      <button ref={closeButton} type="button" className="sf-film__close" onClick={onClose} aria-label="Close film"><X /></button>
    </div>
  )
}

'use client'

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Pause, Play, RotateCcw, Volume2, VolumeX, X } from 'lucide-react'
import { Link } from '../lib/router'
import { FILMS, HERO_VOLUME } from '../lib/films'

const noSubscription = () => () => undefined

/**
 * Only data saving keeps the still frame. Reduced motion does not: Windows
 * turns it on whenever "Animation effects" is off (common on laptops), which
 * would hide the film from many visitors. The film is muted and slow, and the
 * pause button is always there, so anyone can stop it.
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
 * Mode, or a browser set to block all autoplay), `blocked` is true and the
 * caller shows a play button instead.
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
    if (element.paused) element.play().then(() => setBlocked(false)).catch(() => setBlocked(true))
  }, [video, allowed, active, inView])

  return { allowed, blocked }
}

/** Phones get the 540p file (about 2.4 MB); larger screens the 720p one. */
function FilmSources() {
  return (
    <>
      <source src={FILMS.hero.webm540} type="video/webm" media="(max-width: 760px)" />
      <source src={FILMS.hero.mp4540} type="video/mp4" media="(max-width: 760px)" />
      <source src={FILMS.hero.webm} type="video/webm" />
      <source src={FILMS.hero.mp4} type="video/mp4" />
    </>
  )
}

const SOUND_KEY = 'rogueon-hero-sound'

/**
 * The hero film: starts muted so browsers let it autoplay; "Sound on" brings
 * the soundtrack in at medium volume (sound that plays by itself must be
 * stoppable, so the mute and pause buttons are always there). It pauses off
 * screen and while the full film is open.
 */
export function HeroLoop({ suspended }: { suspended: boolean }) {
  const video = useRef<HTMLVideoElement>(null)
  const [paused, setPaused] = useState(false)
  const [muted, setMuted] = useState(true)
  const { allowed, blocked } = useMutedAutoplay(video, !suspended && !paused)

  // Coming back to the home page in the same visit: if they had turned sound on
  // and the browser counts them as active, keep the sound on.
  useEffect(() => {
    const element = video.current
    const active = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation?.hasBeenActive
    if (element && sessionStorage.getItem(SOUND_KEY) === 'on' && active) { element.volume = HERO_VOLUME; element.muted = false; setMuted(false) }
  }, [])

  function toggleSound() {
    const element = video.current
    if (!element) return
    const next = !element.muted
    element.volume = HERO_VOLUME
    element.muted = next
    sessionStorage.setItem(SOUND_KEY, next ? 'off' : 'on')
    setMuted(next)
    if (!next) { setPaused(false); element.play().catch(() => undefined) }
  }

  const stopped = paused || blocked
  return (
    <>
      <video ref={video} className="sf-hero__film" muted loop playsInline preload={allowed ? 'auto' : 'none'} poster={FILMS.hero.poster} aria-hidden="true">
        <FilmSources />
      </video>
      {allowed && (
        <div className="sf-hero__controls">
          <button type="button" className={`sf-hero__sound ${muted ? 'is-muted' : ''}`} onClick={toggleSound} aria-pressed={!muted} aria-label={muted ? 'Turn sound on' : 'Mute'}>
            {muted ? <><VolumeX aria-hidden="true" /><span>Sound on</span></> : <Volume2 aria-hidden="true" />}
          </button>
          <button type="button" className="sf-hero__pause" onClick={() => { if (blocked) { video.current?.play().catch(() => undefined) } setPaused(!stopped) }} aria-label={stopped ? 'Play video' : 'Pause video'}>
            {stopped ? <Play /> : <Pause />}
          </button>
        </div>
      )}
    </>
  )
}

/**
 * The film band's picture: the film itself, muted, playing while on screen.
 * Pressing it opens the full film with sound.
 */
export function FilmPreview({ onOpen, suspended }: { onOpen: (trigger: HTMLElement) => void; suspended: boolean }) {
  const video = useRef<HTMLVideoElement>(null)
  useMutedAutoplay(video, !suspended)
  return (
    <button type="button" className="sf-filmband__poster" onClick={(event) => onOpen(event.currentTarget)} aria-label={`Play the ROGUEON campaign film with sound, ${FILMS.full.length}`}>
      <video ref={video} muted loop playsInline preload="none" poster={FILMS.full.poster} aria-hidden="true" tabIndex={-1}>
        <FilmSources />
      </video>
      <span className="sf-filmband__play" aria-hidden="true"><Play /></span>
      <span className="sf-filmband__time" aria-hidden="true"><Volume2 /> Play with sound · {FILMS.full.length}</span>
    </button>
  )
}

/** The trigger: a round play mark, the label and the running time. */
export function WatchFilmButton({ onOpen, className = '' }: { onOpen: (trigger: HTMLElement) => void; className?: string }) {
  return (
    <button type="button" className={`sf-watch ${className}`} onClick={(event) => onOpen(event.currentTarget)}>
      <span className="sf-watch__mark" aria-hidden="true"><Play /></span>
      <span className="sf-watch__label">Watch the film</span>
      <span className="sf-watch__time">{FILMS.full.length}</span>
    </button>
  )
}

/**
 * The full film with sound, over a dark backdrop. Escape or ✕ closes it and
 * focus returns to the button that opened it. At the end it offers the shop.
 */
export function FilmModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  // Mounted fresh on every open, so the player always starts from the beginning.
  return open ? <FilmPlayer onClose={onClose} /> : null
}

function FilmPlayer({ onClose }: { onClose: () => void }) {
  const video = useRef<HTMLVideoElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(false)
  const [progress, setProgress] = useState(0)
  const [ended, setEnded] = useState(false)

  useEffect(() => {
    document.documentElement.classList.add('scroll-locked')
    closeButton.current?.focus()
    const element = video.current
    if (element) {
      element.muted = false
      // Pressing "Watch" is a user gesture, so sound is allowed; fall back to muted if the browser says no.
      element.play().catch(() => { element.muted = true; setMuted(true); element.play().catch(() => undefined) })
    }
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.documentElement.classList.remove('scroll-locked')
      element?.pause()
    }
  }, [onClose])

  function toggle() {
    const element = video.current
    if (!element) return
    if (ended) { element.currentTime = 0; setEnded(false) }
    if (element.paused) element.play().catch(() => undefined)
    else element.pause()
  }

  function seek(event: React.PointerEvent<HTMLDivElement>) {
    const element = video.current
    if (!element || !element.duration) return
    const box = event.currentTarget.getBoundingClientRect()
    element.currentTime = Math.min(Math.max((event.clientX - box.left) / box.width, 0), 1) * element.duration
    setEnded(false)
  }

  return (
    <div className="sf-film" role="dialog" aria-modal="true" aria-label="ROGUEON campaign film">
      <button type="button" className="sf-film__backdrop" aria-label="Close film" tabIndex={-1} onClick={onClose} />
      <div className="sf-film__stage">
        <video
          ref={video}
          className="sf-film__video"
          src={FILMS.full.mp4}
          poster={FILMS.full.poster}
          playsInline
          preload="auto"
          onClick={toggle}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => { setEnded(true); setPlaying(false) }}
          onTimeUpdate={(event) => { const element = event.currentTarget; if (element.duration) setProgress(element.currentTime / element.duration) }}
        />
        {!playing && !ended && <button type="button" className="sf-film__bigplay" onClick={toggle} aria-label="Play film"><Play /></button>}
        {ended && (
          <div className="sf-film__end">
            <p>Break ★ Rules ★ Repeat</p>
            <Link className="sf-button sf-button--light" to="/shop" onClick={onClose}>Shop the collection</Link>
            <button type="button" className="sf-film__again" onClick={toggle}><RotateCcw aria-hidden="true" /> Watch again</button>
          </div>
        )}
        <div className="sf-film__bar">
          <button type="button" onClick={toggle} aria-label={playing ? 'Pause film' : 'Play film'}>{playing ? <Pause /> : <Play />}</button>
          <div className="sf-film__progress" onPointerDown={seek} role="slider" aria-label="Film position" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)} tabIndex={0}
            onKeyDown={(event) => { const element = video.current; if (!element) return; if (event.key === 'ArrowRight') element.currentTime += 2; if (event.key === 'ArrowLeft') element.currentTime -= 2 }}>
            <i style={{ transform: `scaleX(${progress})` }} />
          </div>
          <button type="button" onClick={() => { const element = video.current; if (!element) return; element.muted = !element.muted; setMuted(element.muted) }} aria-label={muted ? 'Turn sound on' : 'Mute'}>{muted ? <VolumeX /> : <Volume2 />}</button>
        </div>
      </div>
      <button ref={closeButton} type="button" className="sf-film__close" onClick={onClose} aria-label="Close film"><X /></button>
    </div>
  )
}

'use client'

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Pause, Play, RotateCcw, Volume2, VolumeX, X } from 'lucide-react'
import { Link } from '../lib/router'
import { FILMS, HERO_VOLUME } from '../lib/films'

const noSubscription = () => () => undefined

/** Only a real refusal counts; a play() interrupted by pause() (AbortError) is not a block. */
const isBlocked = (error: unknown) => (error as DOMException)?.name === 'NotAllowedError'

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
    if (element.paused) element.play().then(() => setBlocked(false)).catch((error) => { if (isBlocked(error)) setBlocked(true) })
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
 * Mute and pause for an autoplaying film. Sound that plays by itself must be
 * stoppable, so both buttons are always there. `rememberKey` keeps a sound
 * choice for the rest of the visit.
 */
function useFilmControls(suspended: boolean, rememberKey?: string) {
  const video = useRef<HTMLVideoElement>(null)
  const [paused, setPaused] = useState(false)
  // Muted unless, earlier in this visit, they turned sound on and the browser counts them as active.
  const [muted, setMuted] = useState(() => {
    if (typeof window === 'undefined' || !rememberKey) return true
    const active = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation?.hasBeenActive
    return !(sessionStorage.getItem(rememberKey) === 'on' && active)
  })
  const { allowed, blocked } = useMutedAutoplay(video, !suspended && !paused)

  // The video follows the mute state.
  useEffect(() => {
    const element = video.current
    if (!element) return
    element.volume = HERO_VOLUME
    element.muted = muted
  }, [muted])

  function toggleSound() {
    const next = !muted
    if (rememberKey) sessionStorage.setItem(rememberKey, next ? 'off' : 'on')
    setMuted(next)
    if (!next) {
      setPaused(false)
      // Unmute inside the click itself, so the browser allows the sound.
      const element = video.current
      if (element) { element.volume = HERO_VOLUME; element.muted = false; element.play().catch(() => undefined) }
    }
  }

  const stopped = paused || blocked
  function togglePause() {
    if (blocked) video.current?.play().catch(() => undefined)
    setPaused(!stopped)
  }
  return [video, { allowed, muted, stopped, toggleSound, togglePause }] as const
}

/** How long the controls stay after the last movement while the film plays with sound. */
const CONTROLS_IDLE_MS = 2600

/**
 * The two round controls, the same on the hero and the film band. While the
 * film plays with sound they fade out after a moment of stillness, and come
 * back when the pointer moves over the film, on a tap, or on keyboard focus.
 * While muted or paused they stay, since they are the way in.
 */
function FilmControls({ className, controls }: { className: string; controls: ReturnType<typeof useFilmControls>[1] }) {
  const box = useRef<HTMLDivElement>(null)
  const [idle, setIdle] = useState(false)
  const autoHide = controls.allowed && !controls.muted && !controls.stopped

  useEffect(() => {
    const area = box.current?.parentElement
    if (!autoHide || !area) return
    let timer = window.setTimeout(() => setIdle(true), CONTROLS_IDLE_MS)
    const wake = () => {
      setIdle(false)
      window.clearTimeout(timer)
      timer = window.setTimeout(() => setIdle(true), CONTROLS_IDLE_MS)
    }
    // Only a mouse leaving hides them at once; a finger 'leaves' after every tap.
    const sleep = (event: PointerEvent) => { if (event.pointerType !== 'mouse') return; window.clearTimeout(timer); setIdle(true) }
    area.addEventListener('pointermove', wake)
    area.addEventListener('pointerdown', wake)
    area.addEventListener('pointerleave', sleep)
    return () => {
      window.clearTimeout(timer)
      area.removeEventListener('pointermove', wake)
      area.removeEventListener('pointerdown', wake)
      area.removeEventListener('pointerleave', sleep)
      setIdle(false)
    }
  }, [autoHide])

  if (!controls.allowed) return null
  const { muted, stopped, toggleSound, togglePause } = controls
  return (
    <div ref={box} className={`${className} ${autoHide && idle ? 'is-idle' : ''}`}>
      <button type="button" className={`sf-hero__sound ${muted ? 'is-muted' : ''}`} onClick={toggleSound} aria-pressed={!muted} aria-label={muted ? 'Turn sound on' : 'Mute'}>
        {muted ? <><VolumeX aria-hidden="true" /><span>Unmute</span></> : <><Volume2 aria-hidden="true" /><span>Mute</span></>}
      </button>
      <button type="button" className="sf-hero__pause" onClick={togglePause} aria-label={stopped ? 'Play video' : 'Pause video'}>
        {stopped ? <Play /> : <Pause />}
      </button>
    </div>
  )
}

/**
 * The hero film: starts muted so browsers let it autoplay; "Unmute" brings
 * the soundtrack in at medium volume. It pauses off screen and while the full
 * film is open.
 */
export function HeroLoop({ suspended }: { suspended: boolean }) {
  const [video, controls] = useFilmControls(suspended, SOUND_KEY)
  return (
    <>
      {/* The film layer sits under the gradient and the text. On desktop the vertical film stands right, blending into a blurred backdrop made from the same footage. */}
      <div className="sf-hero__media">
        <img className="sf-hero__ambient" src={FILMS.hero.ambient} alt="" aria-hidden="true" />
        <div className="sf-hero__frame">
          <video ref={video} className="sf-hero__film" muted loop playsInline preload={controls.allowed ? 'auto' : 'none'} poster={FILMS.hero.poster} aria-hidden="true">
            <FilmSources />
          </video>
        </div>
      </div>
      {/* The buttons live outside that layer, above the gradient, so they can be clicked. */}
      <FilmControls className="sf-hero__controls" controls={controls} />
    </>
  )
}

/**
 * The film band's picture: the film itself, muted, playing while on screen,
 * with the same mute and pause buttons. The rest of the picture opens the
 * full film with sound.
 */
export function FilmPreview({ onOpen, suspended }: { onOpen: (trigger: HTMLElement) => void; suspended: boolean }) {
  const [video, controls] = useFilmControls(suspended)
  return (
    <div className="sf-filmband__poster">
      <video ref={video} muted loop playsInline preload="none" poster={FILMS.full.poster} aria-hidden="true" tabIndex={-1}>
        <FilmSources />
      </video>
      <button type="button" className="sf-filmband__open" onClick={(event) => onOpen(event.currentTarget)} aria-label={`Watch the ROGUEON campaign film with sound, ${FILMS.full.length}`} />
      <FilmControls className="sf-filmband__controls" controls={controls} />
    </div>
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
      element.play().catch((error) => { if (!isBlocked(error)) return; element.muted = true; setMuted(true); element.play().catch(() => undefined) })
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

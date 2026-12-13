'use client'

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Pause, Play, RotateCcw, Volume2, VolumeX, X } from 'lucide-react'
import { Link } from '../lib/router'
import { FILMS } from '../lib/films'

const noSubscription = () => () => undefined

function prefersStill() {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true
  return reduced || saveData
}

/**
 * The silent hero loop. It starts only when motion and data allow, stops while
 * the full film is open, and has a pause button (moving content longer than
 * five seconds must be stoppable).
 */
export function HeroLoop({ suspended }: { suspended: boolean }) {
  const video = useRef<HTMLVideoElement>(null)
  // False on the server and for reduced motion or data saving; then the still frame stays.
  const allowed = useSyncExternalStore(noSubscription, () => !prefersStill(), () => false)
  const [paused, setPaused] = useState(false)
  useEffect(() => {
    const element = video.current
    if (!element || !allowed) return
    if (suspended || paused) element.pause()
    else element.play().catch(() => setPaused(true))
  }, [allowed, suspended, paused])

  return (
    <>
      <video ref={video} className="sf-hero__film" muted loop playsInline preload={allowed ? 'auto' : 'none'} poster={FILMS.loop.poster} aria-hidden="true">
        {allowed && <><source src={FILMS.loop.webm} type="video/webm" /><source src={FILMS.loop.mp4} type="video/mp4" /></>}
      </video>
      {allowed && (
        <button type="button" className="sf-hero__pause" onClick={() => setPaused((value) => !value)} aria-label={paused ? 'Play background video' : 'Pause background video'}>
          {paused ? <Play /> : <Pause />}
        </button>
      )}
    </>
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

import type { ThemeName } from '../../lib/themes'

// Everything that falls, drifts or bursts is drawn on one canvas. Each scene
// keeps its own particles and is asked to draw a frame.
export type Scene = { resize(width: number, height: number): void; frame(context: CanvasRenderingContext2D, dt: number, time: number): void }

const random = (min: number, max: number) => min + Math.random() * (max - min)
const pick = <T,>(items: readonly T[]) => items[Math.floor(Math.random() * items.length)]

function snow(amount: number): Scene {
  type Flake = { x: number; y: number; r: number; depth: number; phase: number }
  let width = 0, height = 0, flakes: Flake[] = []
  const sprite = document.createElement('canvas')
  sprite.width = sprite.height = 64
  const paint = sprite.getContext('2d')!
  // A white centre with a cool edge, so a flake shows on dark film and on the light shop pages.
  const glow = paint.createRadialGradient(32, 32, 0, 32, 32, 32)
  glow.addColorStop(0, 'rgba(255,255,255,1)')
  glow.addColorStop(.42, 'rgba(236,244,255,.95)')
  glow.addColorStop(.68, 'rgba(150,184,224,.5)')
  glow.addColorStop(1, 'rgba(150,184,224,0)')
  paint.fillStyle = glow
  paint.fillRect(0, 0, 64, 64)
  const make = (y: number): Flake => { const depth = pick([.45, .7, 1] as const); return { x: random(0, width), y, r: random(2.6, 6) * depth, depth, phase: random(0, Math.PI * 2) } }
  return {
    resize(w, h) { width = w; height = h; flakes = Array.from({ length: Math.round(Math.min(130, w / 10) * amount) }, () => make(random(0, h))) },
    frame(context, dt, time) {
      const wind = Math.sin(time / 6000) * 26
      for (const flake of flakes) {
        flake.y += (34 + 62 * flake.depth) * dt
        flake.x += (wind * flake.depth + Math.sin(time / 900 + flake.phase) * 18 * flake.depth) * dt
        if (flake.y > height + 10) Object.assign(flake, make(-10))
        if (flake.x > width + 10) flake.x = -10
        if (flake.x < -10) flake.x = width + 10
        context.globalAlpha = .45 + .5 * flake.depth
        context.drawImage(sprite, flake.x - flake.r, flake.y - flake.r, flake.r * 2, flake.r * 2)
      }
      context.globalAlpha = 1
    },
  }
}

/**
 * Christmas: quiet, photographic snow. Small sharp flakes far away, a few large
 * out-of-focus flakes close to the lens, and a handful of champagne glints that
 * fade in and out. Pure white, never blue, so it sits well on black and on cream.
 */
function christmasSnow(): Scene {
  type Flake = { x: number; y: number; r: number; speed: number; sway: number; alpha: number; phase: number; soft: boolean }
  type Glint = { x: number; y: number; size: number; born: number; life: number }
  let width = 0, height = 0, flakes: Flake[] = [], glints: Glint[] = []
  const sprite = (blur: number) => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 64
    const paint = canvas.getContext('2d')!
    const glow = paint.createRadialGradient(32, 32, 0, 32, 32, 32)
    glow.addColorStop(0, 'rgba(255,255,255,1)')
    glow.addColorStop(blur, 'rgba(255,255,255,.85)')
    glow.addColorStop(1, 'rgba(255,255,255,0)')
    paint.fillStyle = glow
    paint.fillRect(0, 0, 64, 64)
    return canvas
  }
  const sharp = sprite(.35), soft = sprite(.08)
  const make = (y: number): Flake => {
    const layer = Math.random()
    if (layer < .06) return { x: random(0, width), y, r: random(9, 16), speed: random(26, 38), sway: 22, alpha: random(.1, .2), phase: random(0, 6.3), soft: true }
    if (layer < .4) return { x: random(0, width), y, r: random(2.2, 3.4), speed: random(30, 44), sway: 14, alpha: random(.55, .8), phase: random(0, 6.3), soft: false }
    return { x: random(0, width), y, r: random(1, 1.9), speed: random(14, 24), sway: 8, alpha: random(.35, .6), phase: random(0, 6.3), soft: false }
  }
  const glint = (time: number): Glint => ({ x: random(.04, .96) * width, y: random(.08, .7) * height, size: random(4, 8), born: time + random(0, 6000), life: random(2600, 4200) })
  return {
    resize(w, h) {
      width = w; height = h
      flakes = Array.from({ length: Math.round(Math.min(110, w / 13)) }, () => make(random(0, h)))
      glints = Array.from({ length: w < 760 ? 3 : 7 }, () => glint(performance.now()))
    },
    frame(context, dt, time) {
      const wind = Math.sin(time / 9000) * 10
      for (const flake of flakes) {
        flake.y += flake.speed * dt
        flake.x += (wind + Math.sin(time / 1400 + flake.phase) * flake.sway) * dt
        if (flake.y > height + 20) Object.assign(flake, make(-20))
        if (flake.x > width + 20) flake.x = -20
        if (flake.x < -20) flake.x = width + 20
        context.globalAlpha = flake.alpha
        context.drawImage(flake.soft ? soft : sharp, flake.x - flake.r, flake.y - flake.r, flake.r * 2, flake.r * 2)
      }
      // A four-point glint that swells and fades, then appears somewhere else.
      context.fillStyle = '#f3dfae'
      for (const item of glints) {
        const t = (time - item.born) / item.life
        if (t >= 1) { Object.assign(item, glint(time)); continue }
        if (t <= 0) continue
        const s = Math.sin(t * Math.PI)
        const size = item.size * s
        context.globalAlpha = .75 * s
        context.beginPath()
        context.moveTo(item.x, item.y - size)
        context.quadraticCurveTo(item.x, item.y, item.x + size * .9, item.y)
        context.quadraticCurveTo(item.x, item.y, item.x, item.y + size)
        context.quadraticCurveTo(item.x, item.y, item.x - size * .9, item.y)
        context.quadraticCurveTo(item.x, item.y, item.x, item.y - size)
        context.fill()
      }
      context.globalAlpha = 1
    },
  }
}

function petals(colors: readonly string[], amount: number): Scene {
  type Petal = { x: number; y: number; size: number; speed: number; phase: number; spin: number; color: string }
  let width = 0, height = 0, items: Petal[] = []
  const make = (y: number): Petal => ({ x: random(0, width), y, size: random(5, 10), speed: random(30, 62), phase: random(0, Math.PI * 2), spin: random(1, 2.6), color: pick(colors) })
  return {
    resize(w, h) { width = w; height = h; items = Array.from({ length: Math.round(Math.min(42, w / 30) * amount) }, () => make(random(0, h))) },
    frame(context, dt, time) {
      for (const p of items) {
        p.y += p.speed * dt
        p.x += Math.sin(time / 1100 + p.phase) * 42 * dt
        if (p.y > height + 14) Object.assign(p, make(-14))
        context.save()
        context.translate(p.x, p.y)
        context.rotate(time / 1600 * p.spin + p.phase)
        context.scale(1, .35 + .65 * Math.abs(Math.sin(time / 700 * p.spin + p.phase)))
        context.globalAlpha = .88
        context.fillStyle = p.color
        context.beginPath()
        context.moveTo(0, -p.size)
        context.bezierCurveTo(p.size, -p.size * .5, p.size * .75, p.size * .8, 0, p.size)
        context.bezierCurveTo(-p.size * .75, p.size * .8, -p.size, -p.size * .5, 0, -p.size)
        context.fill()
        context.restore()
      }
    },
  }
}

function powder(): Scene {
  const colors = ['236,64,122', '255,183,3', '0,187,212', '126,87,194', '76,175,80']
  type Puff = { x: number; y: number; vx: number; vy: number; r: number; age: number; life: number; color: string }
  let width = 0, height = 0, wait = 0, items: Puff[] = []
  return {
    resize(w, h) { width = w; height = h },
    frame(context, dt) {
      wait -= dt
      if (wait <= 0) {
        wait = random(.9, 1.9)
        const left = Math.random() < .5, color = pick(colors), y = random(height * .15, height * .9)
        for (let i = 0; i < (width < 700 ? 14 : 24); i++) items.push({ x: left ? -10 : width + 10, y, vx: (left ? 1 : -1) * random(40, width < 700 ? 190 : 340), vy: random(-130, 70), r: random(10, 34), age: 0, life: random(1.6, 3.2), color })
      }
      items = items.filter((p) => (p.age += dt) < p.life)
      for (const p of items) {
        p.vx *= 1 - 1.3 * dt
        p.vy = p.vy * (1 - 1.3 * dt) + 38 * dt
        p.x += p.vx * dt
        p.y += p.vy * dt
        const t = p.age / p.life, r = p.r * (.6 + 1.5 * t)
        const g = context.createRadialGradient(p.x, p.y, 0, p.x, p.y, r)
        g.addColorStop(0, `rgba(${p.color},${.42 * (1 - t)})`)
        g.addColorStop(1, `rgba(${p.color},0)`)
        context.fillStyle = g
        context.fillRect(p.x - r, p.y - r, r * 2, r * 2)
      }
    },
  }
}

function fireworks(): Scene {
  const colors = ['#ffcf4d', '#ff5c8a', '#59c3ff', '#8dff9f', '#c58bff', '#ff8a3d']
  type Spark = { x: number; y: number; vx: number; vy: number; age: number; life: number; color: string }
  type Rocket = { x: number; y: number; vy: number; top: number; color: string }
  let width = 0, height = 0, wait = .2, sparks: Spark[] = [], rockets: Rocket[] = []
  const confetti = petals(colors, .5)
  return {
    resize(w, h) { width = w; height = h; confetti.resize(w, h) },
    frame(context, dt, time) {
      confetti.frame(context, dt, time)
      wait -= dt
      if (wait <= 0) { wait = random(1.1, 2.4); rockets.push({ x: random(width * .12, width * .88), y: height, vy: -height * random(.85, 1.05), top: random(height * .12, height * .42), color: pick(colors) }) }
      rockets = rockets.filter((r) => {
        r.y += r.vy * dt
        context.fillStyle = r.color
        context.fillRect(r.x - 1.5, r.y, 3, 16)
        if (r.y > r.top) return true
        const count = width < 700 ? 38 : 64
        for (let i = 0; i < count; i++) { const a = i / count * Math.PI * 2, v = random(70, 250); sparks.push({ x: r.x, y: r.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0, life: random(.9, 1.7), color: Math.random() < .25 ? pick(colors) : r.color }) }
        return false
      })
      sparks = sparks.filter((s) => (s.age += dt) < s.life)
      context.lineWidth = 2.2
      context.lineCap = 'round'
      for (const s of sparks) {
        s.vx *= 1 - 1.7 * dt
        s.vy = s.vy * (1 - 1.7 * dt) + 110 * dt
        s.x += s.vx * dt
        s.y += s.vy * dt
        context.globalAlpha = 1 - s.age / s.life
        context.strokeStyle = s.color
        context.beginPath()
        context.moveTo(s.x, s.y)
        context.lineTo(s.x - s.vx * .045, s.y - s.vy * .045)
        context.stroke()
      }
      context.globalAlpha = 1
    },
  }
}

export function sceneFor(theme: ThemeName): Scene {
  switch (theme) {
    case 'winter': return snow(1)
    case 'christmas': return christmasSnow()
    case 'dashain': return petals(['#ff9f1c', '#ffbf1f', '#f77f00', '#e4572e'], .85)
    case 'tihar': return petals(['#ff9f1c', '#ffbf1f', '#f77f00'], .5)
    case 'holi': return powder()
    case 'new-year': return fireworks()
  }
}

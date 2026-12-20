// The drawn parts of each theme: plain SVG, animated with CSS (seasonal.css).
import { Santa, Snowman } from './characters'

// Christmas: warm-white fairy lights draped in swags under the header, and a few
// glass baubles on gold threads at the edges of the page. Kept quiet on purpose.
const SWAGS = 8
const SAG = 14
const LIGHT_POINTS = [.2, .5, .8]

function FairyLights() {
  const wire = Array.from({ length: SWAGS }, (_, index) => {
    const x = index * 100
    return `M${x} 2 Q${x + 50} ${2 + SAG * 2} ${x + 100} 2`
  }).join(' ')
  return (
    <div className="ss-fairy">
      <svg viewBox={`0 0 ${SWAGS * 100} 40`} preserveAspectRatio="none">
        <path d={wire} fill="none" stroke="currentColor" strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
      </svg>
      {Array.from({ length: SWAGS }, (_, swag) => LIGHT_POINTS.map((t, point) => {
        const index = swag * LIGHT_POINTS.length + point
        return (
          <i
            key={index}
            style={{
              left: `${((swag + t) / SWAGS) * 100}%`,
              // In % of the strip's height, so a shallower strip on phones keeps bulbs on the wire.
              top: `${((2 + 4 * SAG * t * (1 - t)) / 40) * 100}%`,
              animationDelay: `${((index * 7) % 11) * -.43}s`,
              animationDuration: `${2.6 + (index % 4) * .7}s`,
            }}
          />
        )
      }))}
    </div>
  )
}

type Tone = 'gold' | 'red' | 'green'
const TONES: Record<Tone, [string, string, string]> = {
  gold: ['#fbf0cf', '#c9a24a', '#6e5016'],
  red: ['#e0606f', '#8e1426', '#3f0410'],
  green: ['#5c9a80', '#164a37', '#05201a'],
}
const BAUBLES: Array<{ side: 'left' | 'right'; at: string; thread: number; size: number; tone: Tone; delay: number }> = [
  { side: 'left', at: '3.5vw', thread: 70, size: 60, tone: 'gold', delay: 0 },
  { side: 'left', at: '9.5vw', thread: 140, size: 40, tone: 'red', delay: -1.6 },
  { side: 'right', at: '4vw', thread: 112, size: 70, tone: 'green', delay: -.7 },
  { side: 'right', at: '11vw', thread: 52, size: 46, tone: 'gold', delay: -2.3 },
  { side: 'right', at: '16.5vw', thread: 170, size: 34, tone: 'red', delay: -1.1 },
]

function Bauble({ tone, size, id }: { tone: Tone; size: number; id: string }) {
  const [light, base, edge] = TONES[tone]
  return (
    <svg viewBox="0 0 60 72" width={size} height={size * 1.2}>
      <defs>
        <radialGradient id={id} cx="36%" cy="38%" r="70%">
          <stop offset="0" stopColor={light} />
          <stop offset=".45" stopColor={base} />
          <stop offset="1" stopColor={edge} />
        </radialGradient>
      </defs>
      <path d="M25 4 H35 V11 H25 Z" fill="#c9a24a" />
      <path d="M25 8 H35" stroke="#8a6a24" strokeWidth="1" />
      <circle cx="30" cy="42" r="28" fill={`url(#${id})`} />
      <ellipse cx="20" cy="31" rx="7" ry="11" transform="rotate(32 20 31)" fill="#fff" opacity=".42" />
      <circle cx="40" cy="58" r="3" fill="#fff" opacity=".12" />
    </svg>
  )
}

function Baubles() {
  return (
    <div className="ss-baubles">
      {BAUBLES.map((item, index) => (
        <div
          key={index}
          className={`ss-bauble ss-bauble--${item.side}`}
          style={{ [item.side]: item.at, animationDelay: `${item.delay}s`, animationDuration: `${5.5 + index * .6}s` }}
        >
          <span style={{ height: item.thread }} />
          <Bauble tone={item.tone} size={item.size} id={`ss-bauble-${index}`} />
        </div>
      ))}
    </div>
  )
}

const BULBS = ['#ff4d4d', '#ffcf33', '#3ddc84', '#4aa8ff', '#ff7ad9']

function Lights({ colors = BULBS }: { colors?: string[] }) {
  return (
    <div className="ss-lights">
      {Array.from({ length: 48 }, (_, index) => {
        const color = colors[index % colors.length]
        return <i key={index} style={{ color, animationDelay: `${(index % 5) * -.55}s` }} />
      })}
    </div>
  )
}

function Garland() {
  return (
    <div className="ss-garland">
      {Array.from({ length: 16 }, (_, index) => (
        <span key={index} style={{ animationDelay: `${(index % 4) * -.9}s` }}>
          {Array.from({ length: index % 2 ? 3 : 5 }, (_, bloom) => <i key={bloom} />)}
          <b />
        </span>
      ))}
    </div>
  )
}

function Diyas() {
  return (
    <div className="ss-diyas">
      {Array.from({ length: 9 }, (_, index) => (
        <svg viewBox="0 0 64 70" key={index}>
          <circle className="ss-halo" cx="32" cy="26" r="26" fill="#ffb300" style={{ animationDelay: `${index * -.37}s` }} />
          <g className="ss-flame" style={{ animationDelay: `${index * -.23}s` }}>
            <path d="M32 2 C46 20 46 40 32 42 C18 40 18 20 32 2 Z" fill="#ff9800" />
            <path d="M32 16 C40 28 39 38 32 39 C25 38 24 28 32 16 Z" fill="#fff3a0" />
          </g>
          <path d="M2 40 C8 70 56 70 62 40 C42 50 22 50 2 40 Z" fill="#b4532a" />
          <path d="M2 40 C22 50 42 50 62 40 C42 34 22 34 2 40 Z" fill="#7c3118" />
        </svg>
      ))}
    </div>
  )
}

function Kite({ className, left, right }: { className: string; left: string; right: string }) {
  return (
    <div className={`ss-kite ${className}`}>
      <svg viewBox="0 0 100 230">
        <path d="M50 2 L96 58 L50 58 Z" fill={right} /><path d="M50 2 L4 58 L50 58 Z" fill={left} />
        <path d="M50 118 L96 58 L50 58 Z" fill={left} /><path d="M50 118 L4 58 L50 58 Z" fill={right} />
        <path d="M50 2 L50 118 M4 58 Q50 30 96 58" fill="none" stroke="#3b2a1a" strokeWidth="2" />
        <g className="ss-tail">
          <path d="M50 118 C24 146 76 164 50 190 C36 204 48 218 58 228" fill="none" stroke="#8a8a8a" strokeWidth="1.6" />
          <path d="M38 142 l-13 -8 v16 z M38 142 l13 -8 v16 z" fill={right} />
          <path d="M60 174 l-13 -8 v16 z M60 174 l13 -8 v16 z" fill={left} />
          <path d="M47 206 l-13 -8 v16 z M47 206 l13 -8 v16 z" fill={right} />
        </g>
      </svg>
    </div>
  )
}

/** `home`: the home page hero, the one place with room for hanging baubles. */
export function Decorations({ theme, home = false }: { theme: string; home?: boolean }) {
  switch (theme) {
    case 'christmas': return <><FairyLights />{home && <><Baubles /><div className="ss-characters"><Snowman /><Santa /></div></>}</>
    case 'tihar': return <><Garland /><Diyas /></>
    case 'dashain': return <><Kite className="ss-kite--a" left="#e63946" right="#ffbe0b" /><Kite className="ss-kite--b" left="#3a86ff" right="#ff006e" /><Kite className="ss-kite--c" left="#2a9d8f" right="#fb5607" /></>
    case 'new-year': return <Lights colors={['#ffcf4d', '#fff1b8']} />
    default: return null
  }
}

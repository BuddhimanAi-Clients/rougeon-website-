// The drawn parts of each theme: plain SVG, animated with CSS (seasonal.css).

function Reindeer({ x, lead = false }: { x: number; lead?: boolean }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <g className="ss-deer" style={{ animationDelay: `${-x / 400}s` }}>
        <g stroke="#6b4226" strokeWidth="4" strokeLinecap="round">
          <path className="ss-leg" d="M16 66 L6 88" /><path className="ss-leg ss-leg--b" d="M26 68 L22 91" />
          <path className="ss-leg ss-leg--b" d="M52 68 L60 90" /><path className="ss-leg" d="M60 65 L76 82" />
        </g>
        <ellipse cx="38" cy="58" rx="31" ry="16" fill="#9b6a43" />
        <path d="M58 52 L70 26 L84 32 L70 62 Z" fill="#9b6a43" />
        <ellipse cx="84" cy="27" rx="19" ry="13" fill="#a9764d" />
        <path d="M70 16 C66 2 58 0 54 -6 M66 6 L56 6 M79 14 C80 0 88 -4 92 -10 M82 2 L93 3" fill="none" stroke="#5a3a22" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="84" cy="23" r="3" fill="#1d1209" /><circle cx="85" cy="22" r="1" fill="#fff" />
        {lead && <circle className="ss-nose" cx="102" cy="29" r="11" fill="#ff3b30" opacity=".3" />}
        <circle cx="102" cy="29" r={lead ? 6 : 4.5} fill={lead ? '#ff3b30' : '#2b1a0e'} />
        <path d="M62 44 C66 52 72 52 76 46" fill="none" stroke="#c8102e" strokeWidth="5" strokeLinecap="round" />
        <circle cx="69" cy="52" r="4.5" fill="#f5c542" />
      </g>
    </g>
  )
}

function Santa() {
  return (
    <div className="ss-santa">
      <svg viewBox="0 -20 560 150" aria-hidden="true">
        <path d="M150 66 Q250 92 470 50" fill="none" stroke="#f5c542" strokeWidth="2.5" />
        <Reindeer x={205} /><Reindeer x={325} /><Reindeer x={445} lead />
        <g className="ss-sleigh">
          <path d="M28 40 C0 20 6 -8 34 -6 C58 -6 66 18 58 42 Z" fill="#8a5a2b" />
          <rect x="66" y="10" width="44" height="6" rx="3" fill="#f5c542" />
          <path d="M70 44 C62 8 126 8 122 46 Z" fill="#d71920" />
          <circle cx="98" cy="4" r="22" fill="#f4c7a1" />
          <path d="M76 8 C74 44 124 46 120 8 C110 22 88 22 76 8 Z" fill="#fff" />
          <path d="M76 -6 C78 -34 124 -38 134 -2 C114 -12 96 -14 76 -6 Z" fill="#d71920" />
          <rect x="72" y="-13" width="52" height="11" rx="5.5" fill="#fff" />
          <circle cx="136" cy="0" r="9" fill="#fff" />
          <circle cx="90" cy="3" r="2.8" fill="#1d1209" /><circle cx="108" cy="3" r="2.8" fill="#1d1209" />
          <circle cx="99" cy="12" r="5" fill="#ef8f86" />
          <g className="ss-wave"><path d="M118 34 L148 8" stroke="#d71920" strokeWidth="14" strokeLinecap="round" /><circle cx="154" cy="2" r="12" fill="#1f7a3a" /></g>
          <path d="M6 34 L160 34 C176 34 182 52 168 70 C156 88 140 92 112 92 L48 92 C16 92 0 72 6 34 Z" fill="#b3121d" />
          <path d="M16 48 L160 48" stroke="#f5c542" strokeWidth="5" strokeLinecap="round" />
          <path d="M40 92 L40 108 M126 92 L126 108 M14 110 L154 110 C186 110 192 80 172 74" fill="none" stroke="#f5c542" strokeWidth="6" strokeLinecap="round" />
        </g>
      </svg>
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

export function Decorations({ theme }: { theme: string }) {
  switch (theme) {
    case 'christmas': return <><Lights /><Santa /></>
    case 'tihar': return <><Garland /><Diyas /></>
    case 'dashain': return <><Kite className="ss-kite--a" left="#e63946" right="#ffbe0b" /><Kite className="ss-kite--b" left="#3a86ff" right="#ff006e" /><Kite className="ss-kite--c" left="#2a9d8f" right="#fb5607" /></>
    case 'new-year': return <Lights colors={['#ffcf4d', '#fff1b8']} />
    default: return null
  }
}

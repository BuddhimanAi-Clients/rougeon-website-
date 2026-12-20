// Christmas characters for the home page hero, in a soft 3D "clay" style:
// every shape is shaded with gradients so they read as objects, not flat clip art.

export function Snowman() {
  return (
    <div className="ss-snowman">
      <svg viewBox="0 0 220 300" aria-hidden="true">
        <defs>
          <radialGradient id="ss-snow" cx="38%" cy="32%" r="72%">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset=".55" stopColor="#eef3f9" />
            <stop offset="1" stopColor="#b9c8da" />
          </radialGradient>
          <radialGradient id="ss-knit" cx="35%" cy="30%" r="80%">
            <stop offset="0" stopColor="#ef4a5c" />
            <stop offset=".6" stopColor="#c8102e" />
            <stop offset="1" stopColor="#7c0716" />
          </radialGradient>
          <radialGradient id="ss-fluff" cx="40%" cy="35%" r="70%">
            <stop offset="0" stopColor="#fff" />
            <stop offset="1" stopColor="#dfe5ec" />
          </radialGradient>
          <linearGradient id="ss-carrot" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#ff9a3c" />
            <stop offset="1" stopColor="#e0601a" />
          </linearGradient>
          <radialGradient id="ss-coal" cx="35%" cy="30%" r="70%">
            <stop offset="0" stopColor="#4a4a52" />
            <stop offset="1" stopColor="#111114" />
          </radialGradient>
        </defs>
        {/* snow it stands in */}
        <ellipse cx="110" cy="290" rx="98" ry="14" fill="#cfd9e6" />
        <path d="M14 292 C30 262 70 258 110 264 C150 258 192 262 206 292 Z" fill="url(#ss-snow)" />
        {/* twig arms */}
        <g stroke="#5b3a21" strokeWidth="5" strokeLinecap="round" fill="none">
          <path d="M62 150 L18 128 M30 134 L20 116 M34 136 L14 140" />
          <g className="ss-snowman__wave"><path d="M158 150 L196 112 M184 124 L200 128 M188 120 L190 102" /></g>
        </g>
        {/* body */}
        <circle cx="110" cy="214" r="66" fill="url(#ss-snow)" />
        <circle cx="110" cy="140" r="48" fill="url(#ss-snow)" />
        {[118, 140, 162].map((y) => <circle key={y} cx="110" cy={y} r="5" fill="url(#ss-coal)" />)}
        {/* head */}
        <circle cx="110" cy="76" r="38" fill="url(#ss-snow)" />
        {/* scarf */}
        <path d="M70 104 C90 116 130 116 150 104 L152 118 C130 130 90 130 68 118 Z" fill="url(#ss-knit)" />
        <g className="ss-snowman__scarf">
          <path d="M124 116 L148 170 L130 176 L110 122 Z" fill="url(#ss-knit)" />
          <path d="M131 162 L148 170 M127 152 L144 160 M123 142 L140 150" stroke="#fff" strokeOpacity=".7" strokeWidth="2.5" />
          <path d="M132 176 l-2 9 M138 174 l0 10 M144 172 l2 9" stroke="#c8102e" strokeWidth="3" strokeLinecap="round" />
        </g>
        <path d="M74 110 C94 120 126 120 146 110" stroke="#fff" strokeOpacity=".55" strokeWidth="2.5" fill="none" strokeDasharray="5 5" />
        {/* face */}
        <g className="ss-blink">
          <ellipse cx="97" cy="70" rx="5" ry="6" fill="url(#ss-coal)" />
          <ellipse cx="123" cy="70" rx="5" ry="6" fill="url(#ss-coal)" />
          <circle cx="99" cy="68" r="1.7" fill="#fff" /><circle cx="125" cy="68" r="1.7" fill="#fff" />
        </g>
        <circle cx="86" cy="84" r="7" fill="#ff8fa0" opacity=".45" />
        <circle cx="134" cy="84" r="7" fill="#ff8fa0" opacity=".45" />
        <path d="M110 78 L140 86 L110 88 Z" fill="url(#ss-carrot)" />
        {[96, 103, 110, 117, 124].map((x, index) => <circle key={x} cx={x} cy={96 + [0, 3, 4, 3, 0][index]!} r="2.4" fill="url(#ss-coal)" />)}
        {/* knitted beanie */}
        <path d="M72 62 C72 20 148 20 148 62 Z" fill="url(#ss-knit)" />
        <path d="M86 32 L88 58 M100 26 L100 58 M114 25 L114 58 M128 28 L128 58" stroke="#7c0716" strokeOpacity=".35" strokeWidth="2" />
        <rect x="66" y="52" width="88" height="16" rx="8" fill="url(#ss-fluff)" />
        <circle className="ss-pom" cx="110" cy="18" r="13" fill="url(#ss-fluff)" />
      </svg>
    </div>
  )
}

export function Santa() {
  return (
    <div className="ss-santa-peek">
      <svg viewBox="0 0 240 220" aria-hidden="true">
        <defs>
          <radialGradient id="ss-coat" cx="40%" cy="25%" r="85%">
            <stop offset="0" stopColor="#ef3b4f" />
            <stop offset=".6" stopColor="#c8102e" />
            <stop offset="1" stopColor="#6f0614" />
          </radialGradient>
          <radialGradient id="ss-skin" cx="40%" cy="35%" r="70%">
            <stop offset="0" stopColor="#ffe0c8" />
            <stop offset="1" stopColor="#efb08c" />
          </radialGradient>
          <radialGradient id="ss-beard" cx="40%" cy="30%" r="75%">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset=".7" stopColor="#f1f3f6" />
            <stop offset="1" stopColor="#cdd4de" />
          </radialGradient>
        </defs>
        <g className="ss-santa-peek__body">
          {/* waving arm */}
          <g className="ss-santa-peek__wave">
            <path d="M176 200 C182 160 194 128 204 104" stroke="url(#ss-coat)" strokeWidth="30" strokeLinecap="round" fill="none" />
            <ellipse cx="205" cy="104" rx="20" ry="10" fill="url(#ss-beard)" transform="rotate(-20 205 104)" />
            <path d="M190 84 C186 64 200 56 210 62 C226 58 232 74 224 86 C220 98 196 100 190 84 Z" fill="url(#ss-beard)" />
            <path d="M214 64 C222 54 232 58 228 68" fill="url(#ss-beard)" />
          </g>
          {/* shoulders */}
          <path d="M30 220 C34 172 70 150 120 150 C170 150 206 172 210 220 Z" fill="url(#ss-coat)" />
          {/* face */}
          <circle cx="120" cy="102" r="42" fill="url(#ss-skin)" />
          <circle cx="96" cy="114" r="9" fill="#ff7f8f" opacity=".45" />
          <circle cx="144" cy="114" r="9" fill="#ff7f8f" opacity=".45" />
          <g className="ss-blink">
            <ellipse cx="106" cy="98" rx="4.5" ry="5.5" fill="#2a1a14" />
            <ellipse cx="134" cy="98" rx="4.5" ry="5.5" fill="#2a1a14" />
            <circle cx="108" cy="96" r="1.5" fill="#fff" /><circle cx="136" cy="96" r="1.5" fill="#fff" />
          </g>
          <path d="M98 86 C102 80 110 80 114 84 M126 84 C130 80 138 80 142 86" stroke="#fff" strokeWidth="5" strokeLinecap="round" fill="none" />
          {/* beard */}
          <path d="M76 110 C70 150 92 188 120 192 C148 188 170 150 164 110 C156 132 140 128 120 130 C100 128 84 132 76 110 Z" fill="url(#ss-beard)" />
          <circle cx="120" cy="113" r="8" fill="#f39a86" />
          <path d="M120 122 C108 112 92 118 90 128 C102 124 110 130 120 124 C130 130 138 124 150 128 C148 118 132 112 120 122 Z" fill="url(#ss-beard)" />
          {/* hat */}
          <g className="ss-santa-peek__hat">
            <path d="M80 78 C82 30 120 12 160 26 C186 36 196 60 202 84 L184 88 C176 62 166 50 150 48 C158 60 160 70 160 78 Z" fill="url(#ss-coat)" />
            <circle className="ss-pom" cx="200" cy="90" r="13" fill="url(#ss-beard)" />
          </g>
          <rect x="72" y="70" width="96" height="20" rx="10" fill="url(#ss-beard)" />
          {/* fur trim on the coat */}
          <path d="M44 214 C60 196 90 190 120 190 C150 190 180 196 196 214" stroke="url(#ss-beard)" strokeWidth="14" strokeLinecap="round" fill="none" />
        </g>
      </svg>
    </div>
  )
}

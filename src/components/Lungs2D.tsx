import { useState } from 'react'
import { haptic } from '../lib/feedback'
import './Lungs2D.css'

export type Mood = 'idle' | 'cheer' | 'calm'

interface Props {
  /** 0 = just quit (smoky), 1 = fully recovered (healthy pink) */
  recovery: number
  mood?: Mood
  width?: number
  height?: number
}

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
const mix = (a: string, b: string, t: number) => {
  const A = hex(a)
  const B = hex(b)
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`
}

// Left lobe (viewer's left); the right lobe is its mirror.
const LOBE = 'M124 74 C 104 56 72 60 60 90 C 46 122 48 162 62 182 C 76 198 104 198 118 186 C 128 176 128 158 127 138 C 126 116 130 92 124 74 Z'
const STAR = 'M0 -7 L1.8 -1.8 L7 0 L1.8 1.8 L0 7 L-1.8 1.8 L-7 0 L-1.8 -1.8 Z'

export function Lungs2D({ recovery, mood = 'idle', width = 260, height = 220 }: Props) {
  const r = Math.min(1, Math.max(0, recovery))
  const fill = mix('#b8b0c2', '#ff9cab', r)
  const edge = mix('#8a8197', '#e8667e', r)
  const airway = mix('#ddd8e2', '#ffd6dc', r)
  const airwayEdge = mix('#a59eae', '#ee8a9c', r)
  const [poke, setPoke] = useState(0)

  const smoke = Math.max(0, 1 - r * 1.6)
  const sparkle = Math.max(0, (r - 0.35) * 1.6)

  return (
    <svg
      className={`lungs2d mood-${mood}`}
      width={width}
      height={height}
      viewBox="0 0 260 220"
      role="img"
      aria-label="Bé Phổi"
      onPointerDown={() => {
        setPoke((n) => n + 1)
        haptic(12)
      }}
    >
      {/* smoke puffs drift away as the lungs recover */}
      <g className="l-smoke" style={{ opacity: smoke }}>
        {[
          [40, 150, 9, 0],
          [214, 130, 12, 1.2],
          [30, 90, 7, 2.1],
          [226, 186, 8, 0.6],
          [200, 70, 6, 2.8],
          [56, 196, 10, 1.7],
        ].map(([x, y, rr, d], i) => (
          <circle key={i} cx={x} cy={y} r={rr} style={{ animationDelay: `${d}s` }} />
        ))}
      </g>

      {/* sparkles appear as they heal */}
      <g className="l-sparkle" style={{ opacity: sparkle }}>
        {[
          [36, 104, 0],
          [222, 92, 0.8],
          [214, 168, 1.6],
          [46, 172, 2.2],
          [196, 40, 1.1],
        ].map(([x, y, d], i) => (
          <path key={i} d={STAR} transform={`translate(${x} ${y})`} style={{ animationDelay: `${d}s` }} />
        ))}
      </g>

      <ellipse cx="130" cy="208" rx="66" ry="6" className="l-shadow" />

      <g className="l-bob">
        <g className="l-breathe" key={poke}>
          <g className={poke ? 'l-squish' : undefined}>
            {/* feet */}
            <ellipse cx="102" cy="197" rx="13" ry="7" fill={edge} />
            <ellipse cx="158" cy="197" rx="13" ry="7" fill={edge} />

            {/* arms */}
            <g className="l-arm left">
              <rect x="-7" y="0" width="14" height="34" rx="7" fill={fill} stroke={edge} strokeWidth="3" />
            </g>
            <g className="l-arm right">
              <rect x="-7" y="0" width="14" height="34" rx="7" fill={fill} stroke={edge} strokeWidth="3" />
            </g>

            {/* airways */}
            <path d="M130 58 Q 130 66 110 80 M130 58 Q 130 66 150 80" fill="none" stroke={airwayEdge} strokeWidth="15" strokeLinecap="round" />
            <path d="M130 58 Q 130 66 110 80 M130 58 Q 130 66 150 80" fill="none" stroke={airway} strokeWidth="9" strokeLinecap="round" />
            <rect x="121" y="14" width="18" height="50" rx="9" fill={airway} stroke={airwayEdge} strokeWidth="3" />
            {[28, 38, 48].map((y) => (
              <path key={y} d={`M124 ${y} H136`} stroke={airwayEdge} strokeWidth="2.5" strokeLinecap="round" />
            ))}

            {/* lobes */}
            <path d={LOBE} fill={fill} stroke={edge} strokeWidth="3.5" strokeLinejoin="round" />
            <path d={LOBE} fill={fill} stroke={edge} strokeWidth="3.5" strokeLinejoin="round" transform="translate(260 0) scale(-1 1)" />
            {/* soft flat shading + shine */}
            <path d="M62 150 C 58 172 70 190 92 192 C 76 182 66 168 62 150 Z" fill={edge} opacity="0.22" />
            <path d="M198 150 C 202 172 190 190 168 192 C 184 182 194 168 198 150 Z" fill={edge} opacity="0.22" />
            <ellipse cx="80" cy="98" rx="8" ry="15" transform="rotate(28 80 98)" fill="#fff" opacity="0.55" />
            <ellipse cx="180" cy="98" rx="8" ry="15" transform="rotate(-28 180 98)" fill="#fff" opacity="0.55" />
            <circle cx="92" cy="82" r="3.5" fill="#fff" opacity="0.6" />

            {/* face */}
            <g className="l-eyes">
              <ellipse cx="100" cy="128" rx="8" ry="10" fill="#2b2230" />
              <ellipse cx="160" cy="128" rx="8" ry="10" fill="#2b2230" />
              <circle cx="103" cy="124" r="3" fill="#fff" />
              <circle cx="163" cy="124" r="3" fill="#fff" />
              <circle cx="97.5" cy="132" r="1.4" fill="#fff" />
              <circle cx="157.5" cy="132" r="1.4" fill="#fff" />
            </g>
            <ellipse cx="86" cy="147" rx="10" ry="5.5" fill="#ff6f8a" opacity="0.4" />
            <ellipse cx="174" cy="147" rx="10" ry="5.5" fill="#ff6f8a" opacity="0.4" />
            {mood === 'cheer' ? (
              <g>
                <path d="M120 140 Q 130 158 140 140 Z" fill="#7a2436" stroke="#2b2230" strokeWidth="2.5" strokeLinejoin="round" />
                <ellipse cx="130" cy="149" rx="5" ry="3" fill="#ff8095" />
              </g>
            ) : mood === 'calm' ? (
              <path d="M123 144 Q 130 147 137 144" fill="none" stroke="#2b2230" strokeWidth="3" strokeLinecap="round" />
            ) : (
              <path d="M122 141 Q 130 150 138 141" fill="none" stroke="#2b2230" strokeWidth="3" strokeLinecap="round" />
            )}
          </g>
        </g>
      </g>
    </svg>
  )
}

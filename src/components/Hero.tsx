import { Mascot, STAGE_NAMES, recoveryFor, stageFor } from './Mascot'
import './Hero.css'

const DAY = 86_400_000
const CX = 160
const CY = 196
const R = 138
const A0 = 205
const A1 = 335

const pt = (deg: number, r = R) => {
  const a = (deg * Math.PI) / 180
  return [CX + r * Math.cos(a), CY + r * Math.sin(a)] as const
}
const arc = (from: number, to: number, r = R) => {
  const [x0, y0] = pt(from, r)
  const [x1, y1] = pt(to, r)
  return `M ${x0} ${y0} A ${r} ${r} 0 0 1 ${x1} ${y1}`
}

interface Props {
  elapsed: number
  onSlip: () => void
}

export function Hero({ elapsed, onSlip }: Props) {
  const dayIdx = Math.floor(elapsed / DAY)
  const week = Math.floor(dayIdx / 7) + 1
  const inWeek = (elapsed % (7 * DAY)) / (7 * DAY) // 0..1 through the current week
  const stage = stageFor(elapsed / DAY)
  const head = A0 + (A1 - A0) * inWeek

  return (
    <section className="hero">
      <span className="cloud c1" />
      <span className="cloud c2" />
      <span className="cloud c3" />

      <div className="hero-top">
        <span className="wordmark">ZERO</span>
        <button className="slip-pill" onClick={onSlip}>
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden>
            <path d="M8 1.5 C8 1.5 3 7 3 10 a5 5 0 0 0 10 0 C13 7 8 1.5 8 1.5Z" fill="currentColor" />
          </svg>
          Tôi vừa lỡ hút 1 điếu
        </button>
      </div>

      <div className="hero-arc">
        <svg viewBox="0 0 320 200" aria-hidden>
          <defs>
            <linearGradient id="arc-grad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="var(--lavender)" stopOpacity="0.55" />
              <stop offset="1" stopColor="var(--lavender)" />
            </linearGradient>
            <path id="arc-text" d={arc(A0 + 18, A1 - 18, R + 26)} />
          </defs>
          <text className="arc-label">
            <textPath href="#arc-text" startOffset="50%" textAnchor="middle">
              {`TUẦN ${week} · TIẾN ĐỘ`}
            </textPath>
          </text>
          {Array.from({ length: 8 }, (_, i) => {
            const [x, y] = pt(A0 + ((A1 - A0) * i) / 7)
            return <circle key={i} cx={x} cy={y} r="3" className="arc-dot" />
          })}
          {inWeek > 0.004 && <path d={arc(A0, head)} className="arc-fill" stroke="url(#arc-grad)" />}
        </svg>
        <span className="arc-pill num">
          NGÀY {Math.min(dayIdx + 1, 999)} / 30
        </span>
      </div>

      <div className="hero-mascot">
        <Mascot recovery={recoveryFor(elapsed / DAY)} size={290} />
        <span className="stage-chip">
          <i aria-hidden /> Bé Phổi · {STAGE_NAMES[stage]}
        </span>
      </div>
    </section>
  )
}

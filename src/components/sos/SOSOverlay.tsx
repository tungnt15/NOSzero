import { useEffect, useRef, useState } from 'react'
import { type AppData, type CravingSource, SOURCE_LABELS } from '../../lib/store'
import { useSample } from '../../lib/ai'
import { Chat } from '../Chat'
import { chime, click, haptic } from '../../lib/feedback'
import { Breathing } from './Breathing'
import { Zippo } from './Zippo'
import { RealityCheck } from './RealityCheck'
import './SOS.css'

const DURATION = 180_000
const BASE_MODES = ['Nhịp thở', 'Bật lửa', 'Tỉnh táo']

interface Props {
  data: AppData
  onClose: () => void
  onComplete: (source?: CravingSource) => void
}

export function SOSOverlay({ data, onClose, onComplete }: Props) {
  const { sample, markDenied } = useSample()
  const MODES = sample ? [...BASE_MODES, 'Trò chuyện'] : BASE_MODES
  const [start] = useState(() => Date.now())
  const [left, setLeft] = useState(DURATION)
  const [mode, setMode] = useState(0)
  const [done, setDone] = useState(false)
  const pager = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (done) return
    const id = setInterval(() => {
      const l = Math.max(0, DURATION - (Date.now() - start))
      setLeft(l)
      if (l === 0) finish()
    }, 250)
    return () => clearInterval(id)
  }, [done, start])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const finish = () => {
    setDone(true)
    chime()
    haptic([30, 80, 30, 80, 60])
  }

  const goto = (i: number) => {
    pager.current?.scrollTo({ left: i * pager.current.clientWidth, behavior: 'smooth' })
  }

  const onScroll = () => {
    const el = pager.current
    if (!el) return
    const i = Math.round(el.scrollLeft / el.clientWidth)
    if (i !== mode) {
      setMode(i)
      click(0.2)
      haptic(5)
    }
  }

  const secs = Math.ceil(left / 1000)
  const mm = String(Math.floor(secs / 60)).padStart(2, '0')
  const ss = String(secs % 60).padStart(2, '0')
  const progress = 1 - left / DURATION

  if (done) {
    return (
      <div className="sos-overlay" role="dialog" aria-label="Hoàn thành">
        <div className="sos-done">
          <svg className="sos-check" width="88" height="88" viewBox="0 0 88 88" aria-hidden>
            <circle cx="44" cy="44" r="40" />
            <path d="M28 45 l11 11 l22 -24" />
          </svg>
          <h2>Bạn đã vượt qua.</h2>
          <p>+1 cơn thèm đã chinh phục. Cơn thèm đến từ đâu?</p>
          <div className="sos-sources">
            {(Object.keys(SOURCE_LABELS) as CravingSource[]).map((s) => (
              <button
                key={s}
                onClick={() => {
                  haptic(10)
                  onComplete(s)
                }}
              >
                {SOURCE_LABELS[s]}
              </button>
            ))}
          </div>
          <button className="sos-skip" onClick={() => onComplete()}>
            Bỏ qua
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="sos-overlay" role="dialog" aria-label="Chế độ cắt cơn">
      <header className="sos-head">
        <button className="sos-x" aria-label="Đóng" onClick={onClose}>
          <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden>
            <path d="M3 3 L15 15 M15 3 L3 15" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>
        <div className="sos-timer num">
          {mm}:{ss}
        </div>
        <button className="sos-early" onClick={finish}>
          Đã ổn
        </button>
      </header>
      <div className="sos-progress">
        <i style={{ width: `${progress * 100}%` }} />
      </div>

      <nav className="sos-tabs">
        {MODES.map((m, i) => (
          <button key={m} aria-current={mode === i} onClick={() => goto(i)}>
            {m}
          </button>
        ))}
      </nav>

      <div className="sos-pager" ref={pager} onScroll={onScroll}>
        <section>
          <Breathing active={mode === 0} />
        </section>
        <section>
          <Zippo active={mode === 1} />
        </section>
        <section>
          <RealityCheck data={data} sample={sample ?? null} onUnavailable={markDenied} />
        </section>
        {sample && (
          <section className="sos-chat">
            <Chat data={data} sample={sample} inSOS onUnavailable={markDenied} />
          </section>
        )}
      </div>

      <div className="sos-dots" aria-hidden>
        {MODES.map((m, i) => (
          <i key={m} className={mode === i ? 'on' : ''} />
        ))}
      </div>
    </div>
  )
}

import { useEffect, useRef, useState } from 'react'
import { breathWind, haptic } from '../../lib/feedback'

const INHALE = 4000
const HOLD = 4000
const EXHALE = 6000
const CYCLE = INHALE + HOLD + EXHALE
const MIN = 0.42

type Phase = 'idle' | 'in' | 'hold' | 'out'
const LABEL: Record<Phase, string> = {
  idle: 'Chạm và giữ',
  in: 'Hít vào',
  hold: 'Giữ',
  out: 'Thở ra',
}

const easeInOut = (x: number) => 0.5 - Math.cos(Math.PI * x) / 2

export function Breathing({ active }: { active: boolean }) {
  const circle = useRef<HTMLDivElement>(null)
  const holding = useRef(false)
  const holdStart = useRef(0)
  const scale = useRef(MIN)
  const raf = useRef(0)
  const lastSecond = useRef(-1)
  const lastPhase = useRef<Phase>('idle')
  const wind = useRef<ReturnType<typeof breathWind> | null>(null)
  const [phase, setPhase] = useState<Phase>('idle')
  const [count, setCount] = useState(0)
  const [cycles, setCycles] = useState(0)

  useEffect(() => {
    const step = (t: number) => {
      let target = MIN
      let ph: Phase = 'idle'
      let secLeft = 0
      if (holding.current) {
        const e = t - holdStart.current
        const c = e % CYCLE
        const n = Math.floor(e / CYCLE)
        if (c < INHALE) {
          ph = 'in'
          target = MIN + (1 - MIN) * easeInOut(c / INHALE)
          secLeft = Math.ceil((INHALE - c) / 1000)
        } else if (c < INHALE + HOLD) {
          ph = 'hold'
          target = 1 + Math.sin(((c - INHALE) / 1000) * Math.PI * 2) * 0.008
          secLeft = Math.ceil((INHALE + HOLD - c) / 1000)
          const s = Math.floor((c - INHALE) / 1000)
          if (s !== lastSecond.current) {
            lastSecond.current = s
            haptic(12) // gentle pulse each second of the hold
          }
        } else {
          ph = 'out'
          target = 1 - (1 - MIN) * easeInOut((c - INHALE - HOLD) / EXHALE)
          secLeft = Math.ceil((CYCLE - c) / 1000)
        }
        if (n !== cycles) setCycles(n)
        scale.current = target
      } else {
        scale.current += (MIN - scale.current) * 0.06
      }
      if (ph !== lastPhase.current) {
        lastPhase.current = ph
        lastSecond.current = -1
        setPhase(ph)
        if (ph === 'in') haptic(25)
        if (ph === 'out') haptic([10, 60, 10])
      }
      setCount(secLeft)
      wind.current?.set(ph === 'in' ? 0.4 + scale.current * 0.6 : ph === 'out' ? scale.current * 0.8 : ph === 'hold' ? 0.05 : 0)
      if (circle.current) circle.current.style.transform = `scale(${scale.current})`
      raf.current = requestAnimationFrame(step)
    }
    raf.current = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf.current)
  }, [cycles])

  useEffect(() => {
    if (!active) release()
  }, [active])

  useEffect(() => () => wind.current?.stop(), [])

  const press = (e: React.PointerEvent) => {
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    holding.current = true
    // Resume inhale from current size so release-and-retouch feels continuous.
    const startOffset = Math.acos(1 - 2 * Math.min(1, Math.max(0, (scale.current - MIN) / (1 - MIN)))) / Math.PI
    holdStart.current = performance.now() - startOffset * INHALE
    if (!wind.current) wind.current = breathWind()
  }
  const release = () => {
    holding.current = false
    setCycles(0)
  }

  return (
    <div className="breath" onPointerDown={press} onPointerUp={release} onPointerCancel={release}>
      <div className="breath-label" aria-live="polite">
        <span className={`phase-${phase}`}>{LABEL[phase]}</span>
        <b className="num">{phase !== 'idle' ? `${count} giây` : '4 · 4 · 6'}</b>
      </div>
      <div className="breath-stage">
        <div className="breath-ring" />
        <div className="breath-circle" ref={circle} />
      </div>
      <p className="breath-hint">
        {phase === 'idle' ? 'Giữ ngón tay trên màn hình. Thả ra để nghỉ.' : cycles ? `Đã xong ${cycles} nhịp thở` : 'Hít 4 giây · Giữ 4 giây · Thở ra 6 giây'}
      </p>
    </div>
  )
}

import { useEffect, useRef, useState } from 'react'
import { click, haptic, tick } from '../lib/feedback'

export function MechSwitch() {
  const [on, setOn] = useState(false)
  const start = useRef<number | null>(null)

  const flip = (v: boolean) => {
    if (v === on) return
    setOn(v)
    click(0.6)
    haptic(v ? 14 : 10)
  }

  return (
    <button
      className={'mech' + (on ? ' on' : '')}
      aria-label="Công tắc"
      aria-pressed={on}
      onPointerDown={(e) => {
        start.current = e.clientX
        ;(e.target as HTMLElement).setPointerCapture?.(e.pointerId)
      }}
      onPointerMove={(e) => {
        if (start.current === null) return
        const dx = e.clientX - start.current
        if (dx > 14) flip(true)
        else if (dx < -14) flip(false)
      }}
      onPointerUp={(e) => {
        if (start.current !== null && Math.abs(e.clientX - start.current) < 6) flip(!on)
        start.current = null
      }}
      onPointerCancel={() => (start.current = null)}
    >
      <span className="mech-knob" />
    </button>
  )
}

const DETENT = 30 // degrees between ticks
const FRICTION = 0.985 // per frame @60fps

export function InertiaSpinner() {
  const el = useRef<HTMLDivElement>(null)
  const angle = useRef(0)
  const vel = useRef(0) // deg per ms
  const last = useRef<{ a: number; t: number } | null>(null)
  const lastDetent = useRef(0)
  const raf = useRef(0)
  const [, force] = useState(0)

  const center = () => {
    const r = el.current!.getBoundingClientRect()
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
  }
  const pointerAngle = (e: React.PointerEvent) => {
    const c = center()
    return (Math.atan2(e.clientY - c.y, e.clientX - c.x) * 180) / Math.PI
  }

  const render = () => {
    if (el.current) el.current.style.setProperty('--rot', `${angle.current}deg`)
    const d = Math.floor(angle.current / DETENT)
    if (d !== lastDetent.current) {
      lastDetent.current = d
      const speed = Math.abs(vel.current)
      tick()
      // Haptic pulse strength fades with speed: feel the friction.
      if (speed < 1.2) haptic(Math.max(4, Math.round(12 * Math.min(1, speed + 0.3))))
    }
  }

  const loop = (t0: number) => {
    let prev = t0
    const step = (t: number) => {
      const dt = Math.min(48, t - prev)
      prev = t
      angle.current += vel.current * dt
      vel.current *= Math.pow(FRICTION, dt / 16.67)
      render()
      if (Math.abs(vel.current) > 0.005) raf.current = requestAnimationFrame(step)
      else force((n) => n + 1)
    }
    raf.current = requestAnimationFrame(step)
  }

  useEffect(() => () => cancelAnimationFrame(raf.current), [])

  return (
    <div
      ref={el}
      className="spinner"
      role="img"
      aria-label="Vòng xoay quán tính"
      onPointerDown={(e) => {
        cancelAnimationFrame(raf.current)
        vel.current = 0
        last.current = { a: pointerAngle(e), t: e.timeStamp }
        el.current!.setPointerCapture(e.pointerId)
      }}
      onPointerMove={(e) => {
        if (!last.current) return
        const a = pointerAngle(e)
        let da = a - last.current.a
        if (da > 180) da -= 360
        if (da < -180) da += 360
        const dt = Math.max(1, e.timeStamp - last.current.t)
        angle.current += da
        vel.current = vel.current * 0.6 + (da / dt) * 0.4
        last.current = { a, t: e.timeStamp }
        render()
      }}
      onPointerUp={(e) => {
        if (last.current && e.timeStamp - last.current.t > 80) vel.current = 0
        last.current = null
        vel.current = Math.max(-3, Math.min(3, vel.current))
        loop(performance.now())
      }}
      onPointerCancel={() => (last.current = null)}
    >
      <div className="spinner-disc">
        {Array.from({ length: 12 }, (_, i) => (
          <i key={i} style={{ transform: `rotate(${i * 30}deg)` }} />
        ))}
        <span className="spinner-hub" />
      </div>
    </div>
  )
}

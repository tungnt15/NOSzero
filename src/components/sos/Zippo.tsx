import { useEffect, useRef, useState } from 'react'
import { clink, flameHiss, flint, haptic } from '../../lib/feedback'

type OrientationPermission = { requestPermission?: () => Promise<'granted' | 'denied'> }

export function Zippo({ active }: { active: boolean }) {
  const [open, setOpen] = useState(false)
  const [lit, setLit] = useState(false)
  const [sparks, setSparks] = useState(0)
  const [tilt, setTilt] = useState(0)
  const [mic, setMic] = useState<'off' | 'on' | 'denied'>('off')
  const [blow, setBlow] = useState(0)
  const hiss = useRef<ReturnType<typeof flameHiss> | null>(null)
  const swipe = useRef<{ x: number; y: number; onWheel: boolean; done: boolean } | null>(null)
  const askedOrientation = useRef(false)
  const micStop = useRef<(() => void) | null>(null)

  const extinguish = () => {
    setLit(false)
    hiss.current?.stop()
    hiss.current = null
  }

  // Off-screen or closed: put the flame out.
  useEffect(() => {
    if (!active) {
      extinguish()
      micStop.current?.()
    }
  }, [active])
  useEffect(
    () => () => {
      hiss.current?.stop()
      micStop.current?.()
    },
    [],
  )

  // Gyro tilt: the flame stays upright as the phone tilts, so it leans relative to the screen.
  useEffect(() => {
    const onOri = (e: DeviceOrientationEvent) => {
      if (e.gamma == null) return
      setTilt(Math.max(-45, Math.min(45, -e.gamma)))
    }
    window.addEventListener('deviceorientation', onOri)
    return () => window.removeEventListener('deviceorientation', onOri)
  }, [])

  const askOrientation = () => {
    if (askedOrientation.current) return
    askedOrientation.current = true
    const D = window.DeviceOrientationEvent as unknown as OrientationPermission | undefined
    D?.requestPermission?.().catch(() => {})
  }

  const toggleLid = (v: boolean) => {
    if (v === open) return
    setOpen(v)
    clink()
    haptic(v ? [8, 30, 18] : 25)
    if (!v) extinguish()
  }

  const strike = () => {
    askOrientation()
    flint()
    haptic([6, 20, 30])
    setSparks((s) => s + 1)
    if (!lit && Math.random() < 0.75) {
      setLit(true)
      hiss.current = flameHiss()
    }
  }

  const startMic = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const C = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      const c = new C()
      const src = c.createMediaStreamSource(stream)
      const an = c.createAnalyser()
      an.fftSize = 1024
      src.connect(an)
      const buf = new Float32Array(an.fftSize)
      let loud = 0
      let raf = 0
      const loop = () => {
        an.getFloatTimeDomainData(buf)
        let sum = 0
        for (const v of buf) sum += v * v
        const rms = Math.sqrt(sum / buf.length)
        setBlow(Math.min(1, rms * 5))
        loud = rms > 0.18 ? loud + 1 : Math.max(0, loud - 2)
        if (loud > 8) {
          loud = 0
          setLit((l) => {
            if (l) {
              hiss.current?.stop()
              hiss.current = null
              haptic(15)
            }
            return false
          })
        }
        raf = requestAnimationFrame(loop)
      }
      loop()
      micStop.current = () => {
        cancelAnimationFrame(raf)
        stream.getTracks().forEach((t) => t.stop())
        void c.close()
        micStop.current = null
        setMic('off')
        setBlow(0)
      }
      setMic('on')
    } catch {
      setMic('denied')
    }
  }

  const onDown = (e: React.PointerEvent) => {
    const onWheel = !!(e.target as Element).closest?.('.z-wheel')
    swipe.current = { x: e.clientX, y: e.clientY, onWheel, done: false }
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  }
  const onMove = (e: React.PointerEvent) => {
    const s = swipe.current
    if (!s || s.done) return
    const dx = e.clientX - s.x
    const dy = e.clientY - s.y
    if (s.onWheel && open && dy > 18 && Math.abs(dy) > Math.abs(dx)) {
      s.done = true
      strike()
    } else if (Math.abs(dx) > 30 && Math.abs(dx) > Math.abs(dy)) {
      s.done = true
      toggleLid(dx > 0)
    }
  }
  const onUp = () => {
    const s = swipe.current
    // A simple tap on the closed lighter flips it open too.
    if (s && !s.done && !s.onWheel) toggleLid(!open)
    swipe.current = null
  }

  const hint = !open
    ? 'Vuốt ngang để bật nắp'
    : !lit
      ? 'Vuốt xuống bánh xe để đánh lửa'
      : mic === 'on'
        ? 'Thổi vào mic để tắt lửa'
        : 'Nghiêng máy để lửa nghiêng theo'

  return (
    <div className="zippo">
      <div className="zippo-stage" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
        <svg viewBox="-24 18 326 320" className="zippo-svg" aria-label="Bật lửa ảo">
          {/* flame */}
          <g className={'z-flame' + (lit ? ' lit' : '')} style={{ transform: `rotate(${tilt}deg)` }}>
            <path
              className="z-flame-outer"
              d="M120 112 C 96 98 98 66 120 24 C 142 66 144 98 120 112 Z"
              style={{ transform: `scaleY(${1 - blow * 0.35}) skewX(${blow * 12}deg)` }}
            />
            <path className="z-flame-inner" d="M120 110 C 110 102 110 84 120 66 C 130 84 130 102 120 110 Z" />
          </g>
          {/* sparks */}
          <g key={sparks} className={sparks ? 'z-sparks go' : 'z-sparks'}>
            {[0, 1, 2, 3, 4].map((i) => (
              <circle key={i} cx={158} cy={112} r={1.6} style={{ ['--i' as string]: i }} />
            ))}
          </g>
          {/* chimney / insert */}
          <g className={'z-insert' + (open ? ' open' : '')}>
            <rect x="82" y="110" width="88" height="54" rx="4" />
            {[0, 1, 2].map((r) =>
              [0, 1, 2, 3].map((c) => <circle key={`${r}${c}`} cx={96 + c * 14} cy={124 + r * 13} r={3.2} className="z-hole" />),
            )}
            <rect x="114" y="104" width="12" height="8" rx="2" className="z-wick" />
          </g>
          {/* wheel */}
          <g className={'z-wheel' + (open ? ' open' : '')} style={{ ['--spin' as string]: `${sparks * 140}deg` }}>
            <rect x="140" y="96" width="44" height="44" fill="transparent" />
            <circle cx="162" cy="118" r="13" />
            {Array.from({ length: 10 }, (_, i) => (
              <line key={i} x1="162" y1="106" x2="162" y2="109" style={{ transform: `rotate(${i * 36}deg)`, transformOrigin: '162px 118px' }} />
            ))}
          </g>
          {/* body */}
          <rect x="70" y="164" width="112" height="170" rx="14" className="z-body" />
          <line x1="70" y1="176" x2="182" y2="176" className="z-seam" />
          {/* lid, hinged at (182,164) */}
          <g className={'z-lid' + (open ? ' open' : '')}>
            <rect x="70" y="84" width="112" height="80" rx="12" />
            <line x1="70" y1="152" x2="182" y2="152" className="z-seam" />
          </g>
        </svg>
      </div>
      <p className="zippo-hint">{hint}</p>
      {lit && mic !== 'on' && (
        <button className="zippo-mic" onClick={startMic}>
          {mic === 'denied' ? 'Không truy cập được mic' : 'Bật mic để thổi tắt'}
        </button>
      )}
    </div>
  )
}

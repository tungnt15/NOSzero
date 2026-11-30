// Haptics (where supported) + tiny synthesized ASMR sounds via Web Audio.
// No audio files: everything is generated, so it works offline.

let ctx: AudioContext | null = null
let noiseBuf: AudioBuffer | null = null

function ac(): AudioContext | null {
  try {
    if (!ctx) {
      const C = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      ctx = new C()
    }
    if (ctx.state === 'suspended') void ctx.resume()
    return ctx
  } catch {
    return null
  }
}

function noise(c: AudioContext) {
  if (!noiseBuf) {
    noiseBuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate)
    const d = noiseBuf.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  }
  const s = c.createBufferSource()
  s.buffer = noiseBuf
  return s
}

export function haptic(pattern: number | number[]) {
  try {
    navigator.vibrate?.(pattern)
  } catch {
    /* unsupported */
  }
}

function env(c: AudioContext, peak: number, attack: number, decay: number, at = c.currentTime) {
  const g = c.createGain()
  g.gain.setValueAtTime(0.0001, at)
  g.gain.exponentialRampToValueAtTime(peak, at + attack)
  g.gain.exponentialRampToValueAtTime(0.0001, at + attack + decay)
  return g
}

/** Crisp mechanical click. */
export function click(vol = 0.5) {
  const c = ac()
  if (!c) return
  const t = c.currentTime
  const n = noise(c)
  const hp = c.createBiquadFilter()
  hp.type = 'highpass'
  hp.frequency.value = 2500
  const g = env(c, vol, 0.001, 0.025, t)
  n.connect(hp).connect(g).connect(c.destination)
  n.start(t, Math.random())
  n.stop(t + 0.04)
  const o = c.createOscillator()
  o.frequency.setValueAtTime(1800, t)
  o.frequency.exponentialRampToValueAtTime(600, t + 0.02)
  const g2 = env(c, vol * 0.4, 0.001, 0.02, t)
  o.connect(g2).connect(c.destination)
  o.start(t)
  o.stop(t + 0.04)
}

/** Soft tick for spinner detents. */
export function tick() {
  click(0.18)
}

/** Metallic lid "keng". */
export function clink() {
  const c = ac()
  if (!c) return
  const t = c.currentTime
  ;[2793, 4186, 5920].forEach((f, i) => {
    const o = c.createOscillator()
    o.type = 'sine'
    o.frequency.value = f
    const g = env(c, 0.18 / (i + 1), 0.002, 0.45 - i * 0.1, t)
    o.connect(g).connect(c.destination)
    o.start(t)
    o.stop(t + 0.6)
  })
  click(0.35)
}

/** Flint strike "xẹt". */
export function flint() {
  const c = ac()
  if (!c) return
  const t = c.currentTime
  for (let i = 0; i < 3; i++) {
    const at = t + i * 0.025
    const n = noise(c)
    const bp = c.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.value = 3500 + Math.random() * 2000
    bp.Q.value = 1.5
    const g = env(c, 0.5, 0.002, 0.05, at)
    n.connect(bp).connect(g).connect(c.destination)
    n.start(at, Math.random())
    n.stop(at + 0.08)
  }
}

/** Water drop "tõm". */
export function drop() {
  const c = ac()
  if (!c) return
  const t = c.currentTime
  const o = c.createOscillator()
  o.type = 'sine'
  o.frequency.setValueAtTime(1400, t)
  o.frequency.exponentialRampToValueAtTime(380, t + 0.12)
  const g = env(c, 0.35, 0.003, 0.25, t)
  o.connect(g).connect(c.destination)
  o.start(t)
  o.stop(t + 0.35)
}

/** Continuous breath "wind". Returns a controller. */
export function breathWind() {
  const c = ac()
  if (!c) return { set: () => {}, stop: () => {} }
  const n = noise(c)
  n.loop = true
  const lp = c.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.value = 500
  const g = c.createGain()
  g.gain.value = 0
  n.connect(lp).connect(g).connect(c.destination)
  n.start()
  return {
    /** level 0..1, ramps smoothly */
    set(level: number) {
      const t = c.currentTime
      g.gain.setTargetAtTime(level * 0.12, t, 0.15)
      lp.frequency.setTargetAtTime(300 + level * 900, t, 0.2)
    },
    stop() {
      g.gain.setTargetAtTime(0, c.currentTime, 0.1)
      setTimeout(() => n.stop(), 500)
    },
  }
}

/** Soft flame hiss while the lighter burns. */
export function flameHiss() {
  const c = ac()
  if (!c) return { stop: () => {} }
  const n = noise(c)
  n.loop = true
  const bp = c.createBiquadFilter()
  bp.type = 'bandpass'
  bp.frequency.value = 900
  bp.Q.value = 0.6
  const g = c.createGain()
  g.gain.setValueAtTime(0, c.currentTime)
  g.gain.setTargetAtTime(0.035, c.currentTime, 0.1)
  n.connect(bp).connect(g).connect(c.destination)
  n.start()
  return {
    stop() {
      g.gain.setTargetAtTime(0, c.currentTime, 0.05)
      setTimeout(() => n.stop(), 300)
    },
  }
}

/** Gentle success chime. */
export function chime() {
  const c = ac()
  if (!c) return
  const t = c.currentTime
  ;[523.25, 659.25, 783.99].forEach((f, i) => {
    const o = c.createOscillator()
    o.frequency.value = f
    const g = env(c, 0.12, 0.01, 0.9, t + i * 0.12)
    o.connect(g).connect(c.destination)
    o.start(t + i * 0.12)
    o.stop(t + i * 0.12 + 1)
  })
}

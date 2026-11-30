import { useCallback, useEffect, useState } from 'react'

export type Trigger = 'coffee' | 'meal' | 'stress' | 'drinking'
export type CravingSource = 'coffee' | 'stress' | 'meal' | 'other'

export const TRIGGER_LABELS: Record<Trigger, string> = {
  coffee: 'Sáng cà phê',
  meal: 'Sau bữa ăn',
  stress: 'Lúc căng thẳng',
  drinking: 'Khi đi nhậu',
}

export const SOURCE_LABELS: Record<CravingSource, string> = {
  coffee: 'Cà phê',
  stress: 'Stress',
  meal: 'Sau ăn',
  other: 'Khác',
}

export interface Profile {
  cigsPerDay: number
  triggers: Trigger[]
  quitAt: number
  reasons: string[]
}

export interface Slip {
  at: number
  reason?: CravingSource
}

export interface Craving {
  at: number
  source?: CravingSource
}

export interface AppData {
  version: 1
  profile: Profile | null
  slips: Slip[]
  cravings: Craving[]
  /** ids of achievements already earned (kept even after a reset) */
  achievements: string[]
  /** longest smoke-free streak in ms, updated when a slip resets the clock */
  bestStreak?: number
}

const KEY = 'zero.v1'
const EMPTY: AppData = { version: 1, profile: null, slips: [], cravings: [], achievements: [] }

function load(): AppData {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return EMPTY
    const parsed = JSON.parse(raw) as AppData
    if (parsed.version !== 1) return EMPTY
    return { ...EMPTY, ...parsed }
  } catch {
    return EMPTY
  }
}

function save(data: AppData) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data))
  } catch {
    /* storage unavailable: keep in memory */
  }
}

export function useAppData() {
  const [data, setData] = useState<AppData>(load)
  useEffect(() => save(data), [data])

  const update = useCallback((fn: (d: AppData) => AppData) => setData(fn), [])
  const reset = useCallback(() => setData(EMPTY), [])
  return { data, update, reset }
}

/** Ticks every `ms` and returns Date.now(). */
export function useNow(ms = 1000) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms)
    return () => clearInterval(id)
  }, [ms])
  return now
}

export function splitDuration(ms: number) {
  const totalMin = Math.floor(Math.max(0, ms) / 60_000)
  return {
    days: Math.floor(totalMin / 1440),
    hours: Math.floor((totalMin % 1440) / 60),
    minutes: totalMin % 60,
    seconds: Math.floor((Math.max(0, ms) % 60_000) / 1000),
  }
}

export const dayKey = (t: number) => {
  const d = new Date(t)
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
}

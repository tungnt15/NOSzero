import { useMemo, useState } from 'react'
import type { AppData } from '../../lib/store'
import { type AICard, type SampleError, type SampleFn, HIDE_CODES, buildCardPrompt, errorCopy } from '../../lib/ai'
import { click, haptic } from '../../lib/feedback'

const FACTS = [
  'Hút điếu này xong vị giác sẽ đắng nghét, và cơn thèm tiếp theo sẽ đến nhanh hơn. Chờ thêm 90 giây nữa thôi.',
  'Cơn thèm nicotine thường chỉ kéo dài 3–5 phút. Nó sẽ qua, dù bạn có hút hay không.',
  'Mỗi lần bạn vượt qua một cơn thèm, cơn tiếp theo sẽ yếu hơn một chút.',
  'Điếu thuốc không làm bạn bớt stress. Nó chỉ dập tắt cơn thiếu nicotine do chính nó tạo ra.',
  'Uống một cốc nước lạnh thật chậm. Tay và miệng bạn chỉ cần một việc để làm.',
  'Bạn đã đi được đến đây. Đừng đổi tất cả lấy 5 phút.',
]

type Card = { t: string; kind: 'mine' | 'fact' | 'ai'; source?: string }

function shuffle<T>(a: T[]) {
  const r = [...a]
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[r[i], r[j]] = [r[j], r[i]]
  }
  return r
}

const LABEL = { mine: 'Bạn đã viết', fact: 'Sự thật', ai: 'Dành riêng cho bạn' }

interface Props {
  data: AppData
  sample: SampleFn | null
  onUnavailable: () => void
}

export function RealityCheck({ data, sample, onUnavailable }: Props) {
  const reasons = data.profile!.reasons
  // Your own words come first: they hit harder than generic facts.
  const base = useMemo<Card[]>(
    () => [...shuffle(reasons).map((t) => ({ t, kind: 'mine' as const })), ...shuffle(FACTS).map((t) => ({ t, kind: 'fact' as const }))],
    [reasons],
  )
  const [aiCards, setAiCards] = useState<Card[]>([])
  const [i, setI] = useState(0)
  const [showAi, setShowAi] = useState<number | null>(null)
  const [loading, setLoading] = useState(false)
  const [note, setNote] = useState('')

  const card = showAi !== null ? aiCards[showAi] : base[i % base.length]

  const askAI = async () => {
    if (!sample || loading) return
    setLoading(true)
    setNote('')
    haptic(8)
    try {
      const res = await sample.json<AICard>(buildCardPrompt(data, Date.now(), aiCards.map((c) => c.t).slice(-4)), {
        modelTier: 'quick',
        cache: false,
      })
      const text = typeof res?.text === 'string' ? res.text.trim() : ''
      if (!text) throw { code: 'invalid_json', message: 'empty' }
      const source = typeof res.source === 'string' && res.source.trim() ? res.source.trim() : undefined
      setAiCards((cs) => [...cs, { t: text, kind: 'ai', source }])
      setShowAi(aiCards.length)
      click(0.25)
    } catch (err) {
      const e = err as SampleError
      if (HIDE_CODES.has(e.code)) return onUnavailable()
      setNote(e.code === 'invalid_json' ? 'Chưa tạo được thẻ. Bạn thử lại nhé.' : errorCopy(e.code))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="reality">
      <button
        key={showAi !== null ? `ai${showAi}` : i}
        className="reality-card"
        onClick={() => {
          click(0.25)
          haptic(8)
          if (showAi !== null) setShowAi(null)
          else setI(i + 1)
        }}
      >
        <span className="eyebrow">{LABEL[card.kind]}</span>
        <p>{card.kind === 'mine' ? `“${card.t}”` : card.t}</p>
        {card.source && <span className="reality-source">Nguồn: {card.source}</span>}
      </button>
      <p className="reality-hint">{loading ? 'Đang viết thẻ cho bạn…' : note || 'Chạm để xem thẻ tiếp theo'}</p>
      {sample && (
        <button className="reality-ai" onClick={askAI} disabled={loading}>
          <i aria-hidden /> {loading ? 'Đang viết…' : 'Viết thẻ riêng cho mình'}
        </button>
      )}
    </div>
  )
}

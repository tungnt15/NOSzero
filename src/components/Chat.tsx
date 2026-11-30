import { useEffect, useRef, useState } from 'react'
import type { AppData } from '../lib/store'
import { type ChatTurn, type SampleError, type SampleFn, HIDE_CODES, buildChatInput, errorCopy } from '../lib/ai'
import { click, haptic } from '../lib/feedback'
import './Chat.css'

const KEY = 'zero.chat.v1'
const MAX_KEEP = 40

function loadHistory(): ChatTurn[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '[]')
    return Array.isArray(v) ? v.filter((t) => t && (t.role === 'user' || t.role === 'assistant') && t.content) : []
  } catch {
    return []
  }
}
function saveHistory(h: ChatTurn[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(h.slice(-MAX_KEEP)))
  } catch {
    /* ignore */
  }
}

const CHIPS_CALM = ['Vì sao cơn thèm lại đến?', 'Kể mình một sự thật về cơ thể mình lúc này', 'Mình vừa lỡ hút 1 điếu', 'Làm sao vượt qua lúc uống cà phê?']
const CHIPS_SOS = ['Mình đang thèm lắm', 'Nói chuyện với mình chút đi', 'Cho mình 1 lý do để dừng lại', 'Mình đang stress']

interface Props {
  data: AppData
  sample: SampleFn
  inSOS?: boolean
  onUnavailable: () => void
}

export function Chat({ data, sample, inSOS, onUnavailable }: Props) {
  const [history, setHistory] = useState<ChatTurn[]>(loadHistory)
  const [draft, setDraft] = useState('')
  const [streaming, setStreaming] = useState<string | null>(null) // null = idle, '' = thinking
  const [note, setNote] = useState('')
  const ctl = useRef<AbortController | null>(null)
  const list = useRef<HTMLDivElement>(null)

  useEffect(() => saveHistory(history), [history])
  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight, behavior: 'smooth' })
  }, [history, streaming])
  useEffect(() => () => ctl.current?.abort(), [])

  const send = async (text: string) => {
    const msg = text.trim()
    if (!msg || streaming !== null) return
    click(0.2)
    haptic(6)
    setNote('')
    setDraft('')
    const next: ChatTurn[] = [...history, { role: 'user', content: msg }]
    setHistory(next)
    setStreaming('')
    ctl.current = new AbortController()
    try {
      const { text: answer } = await sample(buildChatInput(data, Date.now(), next, !!inSOS), {
        modelTier: 'quick',
        cache: false,
        signal: ctl.current.signal,
        onText: ({ text }) => setStreaming(text),
      })
      setHistory((h) => [...h, { role: 'assistant', content: answer.trim() }])
      haptic(8)
    } catch (err) {
      const e = err as SampleError
      if (e.text && e.code !== 'refused') setHistory((h) => [...h, { role: 'assistant', content: e.text!.trim() }])
      if (HIDE_CODES.has(e.code)) return onUnavailable()
      setNote(errorCopy(e.code))
    } finally {
      setStreaming(null)
      ctl.current = null
    }
  }

  const chips = inSOS ? CHIPS_SOS : CHIPS_CALM
  const empty = history.length === 0

  return (
    <div className={'chat' + (inSOS ? ' night' : '')}>
      <div className="chat-list" ref={list} aria-live="polite">
        {empty && (
          <div className="chat-hello">
            <span className="chat-avatar" aria-hidden />
            <p>
              {inSOS
                ? 'Mình ở đây. Cơn thèm đang mạnh cỡ nào? Kể mình nghe, mình cùng bạn đi qua mấy phút này.'
                : 'Chào bạn. Mình là bạn đồng hành của bạn trên hành trình này. Hỏi mình bất cứ điều gì về cơ thể, cơn thèm, hay chỉ cần tâm sự thôi cũng được.'}
            </p>
          </div>
        )}
        {history.map((t, i) => (
          <div key={i} className={'bubble ' + t.role}>
            {t.content}
          </div>
        ))}
        {streaming !== null && (
          <div className={'bubble assistant' + (streaming ? '' : ' thinking')}>
            {streaming || (
              <span className="dots" aria-label="Đang suy nghĩ">
                <i />
                <i />
                <i />
              </span>
            )}
          </div>
        )}
        {note && <p className="chat-note">{note}</p>}
      </div>

      {(empty || inSOS) && streaming === null && (
        <div className="chat-chips">
          {chips.map((c) => (
            <button key={c} className="chat-chip" onClick={() => send(c)}>
              {c}
            </button>
          ))}
        </div>
      )}

      <form
        className="chat-bar"
        onSubmit={(e) => {
          e.preventDefault()
          void send(draft)
        }}
      >
        <input
          id={inSOS ? 'chat-input-sos' : 'chat-input'}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Nhắn cho bạn đồng hành…"
          autoComplete="off"
          enterKeyHint="send"
        />
        {streaming !== null ? (
          <button type="button" className="chat-send stop" aria-label="Dừng" onClick={() => ctl.current?.abort()}>
            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="2" fill="currentColor" />
            </svg>
          </button>
        ) : (
          <button type="submit" className="chat-send" aria-label="Gửi" disabled={!draft.trim()}>
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden>
              <path d="M9 15V3M3.5 8.5L9 3l5.5 5.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        )}
      </form>
      <p className="chat-disclaimer">
        AI có thể sai. Không thay thế tư vấn y khoa. Tổng đài cai thuốc lá miễn phí: <span className="num">1800 6606</span>
      </p>
      {!empty && !inSOS && streaming === null && (
        <button className="chat-clear" onClick={() => setHistory([])}>
          Xóa cuộc trò chuyện
        </button>
      )}
    </div>
  )
}

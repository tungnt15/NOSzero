import { useState } from 'react'
import { type Profile, type Trigger, TRIGGER_LABELS } from '../lib/store'
import { click, haptic } from '../lib/feedback'
import { Mascot } from './Mascot'
import './Onboarding.css'

function toLocalInput(t: number) {
  const d = new Date(t - new Date(t).getTimezoneOffset() * 60000)
  return d.toISOString().slice(0, 16)
}

export function Onboarding({ onDone }: { onDone: (p: Profile) => void }) {
  const [step, setStep] = useState(0)
  const [cigsPerDay, setCigs] = useState(15)
  const [triggers, setTriggers] = useState<Trigger[]>([])
  const [quitMode, setQuitMode] = useState<'now' | 'past'>('now')
  const [quitAt, setQuitAt] = useState(() => Date.now())
  const [reasons, setReasons] = useState('')

  const steps = 4
  const next = () => {
    click(0.3)
    haptic(8)
    if (step < steps - 1) return setStep(step + 1)
    onDone({
      cigsPerDay,
      triggers,
      quitAt: quitMode === 'now' ? Date.now() : Math.min(quitAt, Date.now()),
      reasons: reasons
        .split('\n')
        .map((r) => r.trim())
        .filter(Boolean),
    })
  }

  const toggleTrigger = (t: Trigger) => {
    haptic(6)
    setTriggers((ts) => (ts.includes(t) ? ts.filter((x) => x !== t) : [...ts, t]))
  }

  return (
    <div className="app onb">
      <div className="onb-progress">
        {Array.from({ length: steps }, (_, i) => (
          <i key={i} className={i <= step ? 'on' : ''} />
        ))}
      </div>

      <div className="onb-mascot" aria-hidden>
        <Mascot stage={Math.min(step, 3)} mood={step === steps - 1 ? 'cheer' : 'idle'} size={150} />
      </div>

      <div className="onb-body" key={step}>
        {step === 0 && (
          <>
            <p className="eyebrow">01 · Thói quen</p>
            <h1>Bạn hút bao nhiêu điếu mỗi ngày?</h1>
            <div className="onb-big num">{cigsPerDay}</div>
            <input
              type="range"
              min={1}
              max={40}
              value={cigsPerDay}
              aria-label="Số điếu mỗi ngày"
              onChange={(e) => {
                setCigs(+e.target.value)
                haptic(3)
              }}
            />
            <div className="onb-scale">
              <span>1</span>
              <span>40</span>
            </div>
          </>
        )}

        {step === 1 && (
          <>
            <p className="eyebrow">02 · Thời điểm</p>
            <h1>Bạn hay hút nhất vào lúc nào?</h1>
            <p className="onb-hint">Chọn một hoặc nhiều.</p>
            <div className="chips">
              {(Object.keys(TRIGGER_LABELS) as Trigger[]).map((t) => (
                <button key={t} className="chip" aria-pressed={triggers.includes(t)} onClick={() => toggleTrigger(t)}>
                  {TRIGGER_LABELS[t]}
                </button>
              ))}
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <p className="eyebrow">03 · Khởi điểm</p>
            <h1>Bạn bắt đầu không hút từ khi nào?</h1>
            <div className="chips">
              <button className="chip" aria-pressed={quitMode === 'now'} onClick={() => setQuitMode('now')}>
                Ngay bây giờ
              </button>
              <button className="chip" aria-pressed={quitMode === 'past'} onClick={() => setQuitMode('past')}>
                Đã cai từ trước
              </button>
            </div>
            {quitMode === 'past' && (
              <input
                className="onb-date"
                type="datetime-local"
                max={toLocalInput(Date.now())}
                value={toLocalInput(quitAt)}
                onChange={(e) => e.target.value && setQuitAt(new Date(e.target.value).getTime())}
              />
            )}
          </>
        )}

        {step === 3 && (
          <>
            <p className="eyebrow">04 · Lý do</p>
            <h1>Viết cho chính bạn lúc đang thèm.</h1>
            <p className="onb-hint">Mỗi dòng một lý do. Chúng sẽ hiện ra khi bạn cần nhất.</p>
            <textarea
              className="onb-area"
              rows={5}
              value={reasons}
              placeholder={'Con mình không phải ngửi mùi khói nữa\nLeo cầu thang không hụt hơi'}
              onChange={(e) => setReasons(e.target.value)}
            />
          </>
        )}
      </div>

      <div className="onb-foot">
        {step > 0 && (
          <button className="btn-ghost" onClick={() => setStep(step - 1)}>
            Quay lại
          </button>
        )}
        <button className="btn-primary" onClick={next}>
          {step === steps - 1 ? (reasons.trim() ? 'Bắt đầu' : 'Bỏ qua & bắt đầu') : 'Tiếp tục'}
        </button>
      </div>
    </div>
  )
}

import { useEffect, useState } from 'react'
import { type AppData, type CravingSource, SOURCE_LABELS, dayKey, splitDuration, useNow } from '../lib/store'
import { type Achievement, evaluate } from '../lib/achievements'
import { MILESTONES, currentMilestone } from '../lib/health'
import { chime, click, drop, haptic } from '../lib/feedback'
import { useSample } from '../lib/ai'
import { AchievementsList, AchievementsSheet, Celebration } from './Achievements'
import { AchievementCard, FidgetCard, GridCard, InsightCard, WeekStrip } from './Cards'
import { Chat } from './Chat'
import { Hero } from './Hero'
import { stageFor } from './Mascot'
import './Dashboard.css'

interface Props {
  data: AppData
  onSOS: () => void
  onSlip: (reason?: CravingSource) => void
  onReset: () => void
  onSeenAchievements: (ids: string[]) => void
}

type Tab = 'today' | 'health' | 'chat'
const pad = (n: number) => String(n).padStart(2, '0')

export function Dashboard({ data, onSOS, onSlip, onReset, onSeenAchievements }: Props) {
  const p = data.profile!
  const now = useNow(1000)
  const elapsed = Math.max(0, now - p.quitAt)
  const t = splitDuration(elapsed)
  const health = currentMilestone(elapsed)
  const [tab, setTab] = useState<Tab>('today')
  const [sheet, setSheet] = useState<null | 'slip' | 'ach'>(null)
  const { sample, markDenied } = useSample()
  const [celebrate, setCelebrate] = useState<{ a: Achievement; more: number } | null>(null)

  const ach = evaluate(data, now)
  const freshKey = ach.unlocked
    .filter((a) => !data.achievements.includes(a.id))
    .map((a) => a.id)
    .join()

  // Celebrate newly unlocked achievements (the highest one, if several unlock at once).
  useEffect(() => {
    if (!freshKey) return
    const fresh = ach.unlocked.filter((a) => !data.achievements.includes(a.id))
    setCelebrate({ a: fresh[fresh.length - 1], more: fresh.length - 1 })
    onSeenAchievements(ach.unlocked.map((a) => a.id))
    chime()
    haptic([30, 60, 30, 60, 80])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [freshKey])

  useEffect(() => {
    if (tab === 'chat' && !sample) setTab('today')
  }, [tab, sample])

  const go = (next: Tab) => {
    if (next === tab) return
    click(0.2)
    haptic(5)
    setTab(next)
    window.scrollTo({ top: 0 })
  }

  return (
    <div className={`app dash tab-${tab}`}>
      {tab === 'today' && (
        <>
          <Hero elapsed={elapsed} onSlip={() => setSheet('slip')} />
          <header className="greeting">
            <h1>
              <span className="num">{t.days}</span> ngày tự do
            </h1>
            <p className="num">
              {pad(t.hours)} giờ {pad(t.minutes)} phút · đã không hút {ach.cigsAvoided} điếu
              {(data.bestStreak ?? 0) > elapsed && ` · kỷ lục ${Math.floor((data.bestStreak ?? 0) / 86_400_000)} ngày`}
            </p>
          </header>
          <WeekStrip data={data} now={now} />
          <div className="cards">
            <InsightCard elapsed={elapsed} health={health} onOpen={() => go('health')} />
            <GridCard data={data} now={now} />
            <AchievementCard ach={ach} onOpen={() => setSheet('ach')} />
            <FidgetCard />
          </div>
        </>
      )}

      {tab === 'health' && (
        <div className="page">
          <header className="page-head">
            <h1>Sức khỏe</h1>
            <p>Cơ thể bạn đang hồi phục từng giờ.</p>
          </header>
          <section className="panel">
            <h2 className="panel-title">Các mốc hồi phục</h2>
            <ol className="milestones">
              {MILESTONES.map((m, i) => {
                const state = elapsed >= m.at ? 'done' : i === health.index ? 'now' : 'next'
                return (
                  <li key={m.title} className={state}>
                    <span className="dot" />
                    <div>
                      <strong>{m.title}</strong>
                      <p>{m.detail}</p>
                      {state === 'now' && (
                        <div className="hairline">
                          <i style={{ width: `${health.progress * 100}%` }} />
                        </div>
                      )}
                    </div>
                  </li>
                )
              })}
            </ol>
            <p className="disclaimer">Thông tin tham khảo theo WHO / Hiệp hội Ung thư Hoa Kỳ, không thay thế tư vấn y khoa.</p>
          </section>
          <section className="panel">
            <History data={data} now={now} />
          </section>
          <section className="panel">
            <h2 className="panel-title">
              Thành tựu <span className="num panel-count">{ach.unlocked.length}/{ach.list.length}</span>
            </h2>
            <AchievementsList list={ach.list} />
          </section>
          <section className="panel">
            <h2 className="panel-title">Dữ liệu của bạn</h2>
            <p className="sheet-text">Mọi thứ chỉ được lưu trên thiết bị này. Không có tài khoản, không gửi đi đâu cả.</p>
            <ResetButton onReset={onReset} />
          </section>
        </div>
      )}

      {tab === 'chat' && sample && (
        <div className="page chat-page">
          <header className="page-head">
            <h1>Bạn đồng hành</h1>
            <p>Hỏi về cơ thể, cơn thèm, hay chỉ cần tâm sự.</p>
          </header>
          <div className="chat-wrap">
            <Chat data={data} sample={sample} onUnavailable={markDenied} />
          </div>
        </div>
      )}

      <nav className="dock" aria-label="Điều hướng">
        <div className="tabs">
          <TabBtn on={tab === 'today'} label="Hôm nay" onClick={() => go('today')} icon="dots" />
          <TabBtn on={tab === 'health'} label="Sức khỏe" onClick={() => go('health')} icon="heart" />
          {sample && <TabBtn on={tab === 'chat'} label="Trò chuyện" onClick={() => go('chat')} icon="smile" />}
        </div>
        <button
          className="sos-fab"
          onClick={() => {
            haptic([20, 40, 20])
            onSOS()
          }}
        >
          <span>ĐANG</span>
          <span>THÈM</span>
        </button>
      </nav>

      {sheet && <div className="scrim" onClick={() => setSheet(null)} />}

      {sheet === 'ach' && <AchievementsSheet list={ach.list} />}

      {celebrate && (
        <Celebration a={celebrate.a} more={celebrate.more} stage={stageFor(elapsed / 86_400_000)} onClose={() => setCelebrate(null)} />
      )}

      {sheet === 'slip' && (
        <SlipSheet
          days={t.days}
          best={Math.floor(Math.max(data.bestStreak ?? 0, elapsed) / 86_400_000)}
          onCancel={() => setSheet(null)}
          onConfirm={(r) => {
            onSlip(r)
            setSheet(null)
          }}
        />
      )}
    </div>
  )
}

function TabBtn({ on, label, onClick, icon }: { on: boolean; label: string; onClick: () => void; icon: 'dots' | 'heart' | 'smile' }) {
  return (
    <button className={'tab' + (on ? ' on' : '')} aria-current={on ? 'page' : undefined} onClick={onClick}>
      <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden>
        {icon === 'dots' && (
          <g fill="currentColor">
            <circle cx="13" cy="5" r="2.6" />
            <circle cx="6" cy="11" r="2.6" />
            <circle cx="20" cy="11" r="2.6" />
            <circle cx="9" cy="19" r="2.6" />
            <circle cx="17" cy="19" r="2.6" />
          </g>
        )}
        {icon === 'heart' && <path d="M13 22 C 4 16 2 11 4.5 7 C 7 3.5 11 4.5 13 8 C 15 4.5 19 3.5 21.5 7 C 24 11 22 16 13 22 Z" fill="currentColor" />}
        {icon === 'smile' && (
          <g fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
            <circle cx="8.5" cy="9" r="1.2" fill="currentColor" />
            <circle cx="17.5" cy="9" r="1.2" fill="currentColor" />
            <path d="M6.5 15 Q13 21 19.5 15" />
          </g>
        )}
      </svg>
      <span>{label}</span>
    </button>
  )
}

function History({ data, now }: { data: AppData; now: number }) {
  const days = 14
  const slipDays = new Set(data.slips.map((s) => dayKey(s.at)))
  const cravingDays = new Map<string, number>()
  data.cravings.forEach((c) => cravingDays.set(dayKey(c.at), (cravingDays.get(dayKey(c.at)) ?? 0) + 1))
  const quitDay = new Date(data.profile!.quitAt).setHours(0, 0, 0, 0)
  return (
    <div className="history">
      <h2 className="panel-title">14 ngày qua</h2>
      <div className="history-row">
        {Array.from({ length: days }, (_, i) => {
          const t = now - (days - 1 - i) * 86_400_000
          const k = dayKey(t)
          const before = new Date(t).setHours(0, 0, 0, 0) < quitDay
          const cls = before ? 'pre' : slipDays.has(k) ? 'slip' : 'clean'
          return (
            <span key={i} className={'h-day ' + cls} title={new Date(t).toLocaleDateString('vi-VN')}>
              {cravingDays.get(k) ? <em>{cravingDays.get(k)}</em> : null}
            </span>
          )
        })}
      </div>
      <div className="history-legend">
        <span>
          <i className="clean" /> Không hút
        </span>
        <span>
          <i className="slip" /> Trượt chân
        </span>
        <span>Số trên chấm: cơn thèm đã vượt qua</span>
      </div>
    </div>
  )
}

function SlipSheet({
  days,
  best,
  onCancel,
  onConfirm,
}: {
  days: number
  best: number
  onCancel: () => void
  onConfirm: (r?: CravingSource) => void
}) {
  const [stage, setStage] = useState<'ask' | 'calm'>('ask')
  const [reason, setReason] = useState<CravingSource | undefined>()

  if (stage === 'calm') {
    return (
      <div className="sheet slip-calm" role="dialog">
        <div className="grab" />
        <div className="drop-icon" aria-hidden>
          <svg width="40" height="52" viewBox="0 0 40 52">
            <path d="M20 2 C20 2 4 22 4 33 a16 16 0 0 0 32 0 C36 22 20 2 20 2Z" fill="var(--accent-soft)" stroke="var(--accent)" strokeWidth="2" />
          </svg>
        </div>
        <p className="calm-text">
          Không sao cả. Đồng hồ bắt đầu lại từ 0, nhưng {days > 0 ? `${days} ngày` : 'những giờ'} vừa qua là thật và bạn đã làm được.
          {best > 0 ? ` Kỷ lục của bạn: ${best} ngày.` : ''} Uống một ngụm nước rồi mình bắt đầu lại nhé.
        </p>
        <button className="btn-primary" onClick={() => onConfirm(reason)}>
          Bắt đầu lại
        </button>
      </div>
    )
  }

  return (
    <div className="sheet" role="dialog">
      <div className="grab" />
      <h2 className="sheet-title">Chuyện gì đã xảy ra?</h2>
      <p className="sheet-text">Đồng hồ sẽ bắt đầu lại từ 0. Thành tựu bạn đã đạt vẫn được giữ nguyên và kỷ lục của bạn được lưu lại.</p>
      <div className="chips">
        {(Object.keys(SOURCE_LABELS) as CravingSource[]).map((s) => (
          <button key={s} className="chip" aria-pressed={reason === s} onClick={() => setReason(s)}>
            {SOURCE_LABELS[s]}
          </button>
        ))}
      </div>
      <div className="sheet-actions">
        <button className="btn-ghost" onClick={onCancel}>
          Hủy
        </button>
        <button
          className="btn-primary"
          onClick={() => {
            drop()
            haptic(20)
            setStage('calm')
          }}
        >
          Ghi nhận
        </button>
      </div>
    </div>
  )
}

function ResetButton({ onReset }: { onReset: () => void }) {
  const [armed, setArmed] = useState(false)
  if (!armed)
    return (
      <button className="btn-ghost danger" onClick={() => setArmed(true)}>
        Xóa dữ liệu & thiết lập lại
      </button>
    )
  return (
    <div className="sheet-actions">
      <button className="btn-ghost" onClick={() => setArmed(false)}>
        Giữ lại
      </button>
      <button className="btn-primary" onClick={onReset}>
        Xóa toàn bộ
      </button>
    </div>
  )
}

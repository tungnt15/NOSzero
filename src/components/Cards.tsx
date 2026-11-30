import type { ReactNode } from 'react'
import { type AppData, dayKey } from '../lib/store'
import { currentInsight } from '../lib/insights'
import type { evaluate } from '../lib/achievements'
import { Medal } from './Achievements'
import { InertiaSpinner, MechSwitch } from './Fidget'
import './Cards.css'

const DAY = 86_400_000

/* ---------- Shared card shell ---------- */

const ICONS = {
  leaf: (
    <path d="M4 18 C 4 9 10 4 20 4 C 20 14 15 20 6 20 M4 20 L 13 11" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  ),
  dots: (
    <g fill="currentColor">
      {[4, 10, 16].flatMap((y) => [4, 10, 16].map((x) => <circle key={`${x}${y}`} cx={x + 2} cy={y + 2} r="1.8" />))}
    </g>
  ),
  star: <path d="M12 3 L14.6 9 L21 9.6 L16.2 13.8 L17.6 20 L12 16.7 L6.4 20 L7.8 13.8 L3 9.6 L9.4 9 Z" fill="currentColor" />,
  hand: (
    <path d="M7 12 V6.5 a1.5 1.5 0 0 1 3 0 V11 V4.5 a1.5 1.5 0 0 1 3 0 V11 V6 a1.5 1.5 0 0 1 3 0 V14 c0 4 -2.5 7 -6 7 c-3 0 -4.5 -1.5 -6 -4 l-1.5 -2.5 a1.5 1.5 0 0 1 2.5 -1.6 Z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
  ),
}

interface CardProps {
  icon: keyof typeof ICONS
  tone: 'teal' | 'indigo' | 'accent' | 'sos'
  title: string
  children?: ReactNode
  tags?: string[]
  pill?: string
  ring?: { progress: number; label: string; onClick: () => void; glyph?: 'plus' | 'arrow' }
}

export function Card({ icon, tone, title, children, tags, pill, ring }: CardProps) {
  return (
    <article className={'card' + (ring ? ' has-ring' : '')}>
      <div className="card-main">
        <h3 className={`card-title tone-${tone}`}>
          <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden>
            {ICONS[icon]}
          </svg>
          {title}
        </h3>
        {children}
      </div>
      {ring && <RingButton {...ring} />}
      {(tags?.length || pill) && (
        <footer className="card-foot">
          <span className="card-tags">
            {tags?.map((t) => (
              <span key={t} className="tag">
                {t}
              </span>
            ))}
          </span>
          {pill && <span className="pill-out num">{pill}</span>}
        </footer>
      )}
    </article>
  )
}

function RingButton({ progress, label, onClick, glyph = 'arrow' }: NonNullable<CardProps['ring']>) {
  const C = 2 * Math.PI * 30
  return (
    <button className="ring-btn" aria-label={label} onClick={onClick}>
      <svg width="72" height="72" viewBox="0 0 72 72" aria-hidden>
        <circle cx="36" cy="36" r="30" className="ring-track" />
        <circle
          cx="36"
          cy="36"
          r="30"
          className="ring-fill"
          strokeDasharray={`${C * Math.min(1, Math.max(0.02, progress))} ${C}`}
          transform="rotate(-90 36 36)"
        />
      </svg>
      <span className="ring-core">
        {glyph === 'plus' ? (
          <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden>
            <path d="M10 3 V17 M3 10 H17" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        ) : (
          <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden>
            <path d="M7 4 L13 10 L7 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </span>
    </button>
  )
}

/* ---------- Week strip ---------- */

const WD = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']

export function WeekStrip({ data, now }: { data: AppData; now: number }) {
  const today = new Date(now)
  const monday = new Date(today)
  monday.setHours(0, 0, 0, 0)
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7))
  const quitDay = new Date(data.profile!.quitAt).setHours(0, 0, 0, 0)
  const slip = new Set(data.slips.map((s) => dayKey(s.at)))
  const sos = new Set(data.cravings.map((c) => dayKey(c.at)))
  const todayKey = dayKey(now)

  return (
    <div className="week" role="list" aria-label="Tuần này">
      {WD.map((w, i) => {
        const d = new Date(monday)
        d.setDate(monday.getDate() + i)
        const k = dayKey(d.getTime())
        const isToday = k === todayKey
        const future = d.getTime() > now && !isToday
        const pre = d.getTime() < quitDay
        const cls = ['wd', isToday && 'today', future && 'future', !future && !pre && !isToday && 'clean', sos.has(k) && 'sos', slip.has(k) && 'slip']
          .filter(Boolean)
          .join(' ')
        return (
          <div key={w} className={cls} role="listitem">
            <span className="wd-num num">{d.getDate()}</span>
            <span className="wd-label">{isToday ? 'HÔM NAY' : w}</span>
          </div>
        )
      })}
    </div>
  )
}

/* ---------- Cards ---------- */

function tagsFor(text: string) {
  const map: [RegExp, string][] = [
    [/nicotine|thụ thể/i, 'Nicotine'],
    [/não/i, 'Não bộ'],
    [/tim|huyết áp|mạch vành/i, 'Tim mạch'],
    [/máu|tuần hoàn/i, 'Tuần hoàn'],
    [/CO\b|oxy/i, 'Oxy'],
    [/vị giác|khứu giác/i, 'Vị giác'],
    [/phổi|lông mao|ho\b/i, 'Phổi'],
    [/thói quen|tâm lý/i, 'Tâm lý'],
    [/cơn thèm/i, 'Cơn thèm'],
  ]
  return map.filter(([re]) => re.test(text)).map(([, t]) => t).slice(0, 2)
}

export function InsightCard({ elapsed, health, onOpen }: { elapsed: number; health: { progress: number }; onOpen: () => void }) {
  const insight = currentInsight(elapsed)
  return (
    <Card
      icon="leaf"
      tone="teal"
      title="Cơ thể bạn lúc này"
      tags={tagsFor(insight.text)}
      ring={{ progress: health.progress, label: 'Xem các mốc hồi phục', onClick: onOpen }}
    >
      <p className="card-text" key={insight.at}>
        {insight.text}
      </p>
    </Card>
  )
}

export function GridCard({ data, now }: { data: AppData; now: number }) {
  const p = data.profile!
  const elapsed = Math.max(0, now - p.quitAt)
  const dayIdx = Math.floor(elapsed / DAY)
  const idxOf = (t: number) => Math.floor((t - p.quitAt) / DAY)
  const sosDays = new Set(data.cravings.map((c) => idxOf(c.at)))
  const slipDays = new Set(data.slips.map((s) => idxOf(s.at)))
  const complete = dayIdx >= 30
  return (
    <Card
      icon="dots"
      tone="indigo"
      title="Lưới Kỷ Luật"
      tags={['30 ngày đầu', sosDays.size ? `${sosDays.size} ngày SOS` : 'Thói quen']}
      pill={complete ? 'Hoàn thành' : `${Math.min(30, dayIdx + 1)} / 30 ngày`}
    >
      <p className="card-text">Mỗi ngày trôi qua, một chấm sáng lên. Ngày bạn thắng cơn thèm bằng SOS sẽ có viền phát sáng.</p>
      <div className="grid30" role="img" aria-label={`Đã qua ${Math.min(dayIdx, 30)} trên 30 ngày`}>
        {Array.from({ length: 30 }, (_, i) => {
          const state = i < dayIdx ? 'lit' : i === dayIdx ? 'today' : 'dim'
          const cls = ['g', state, i <= dayIdx && sosDays.has(i) && 'glow', i <= dayIdx && slipDays.has(i) && 'slip'].filter(Boolean).join(' ')
          return (
            <span
              key={i}
              className={cls}
              style={state === 'today' ? { ['--fill' as string]: (elapsed % DAY) / DAY } : undefined}
              title={`Ngày ${i + 1}`}
            />
          )
        })}
      </div>
    </Card>
  )
}

export function AchievementCard({ ach, onOpen }: { ach: ReturnType<typeof evaluate>; onOpen: () => void }) {
  const next = ach.next
  const latest = ach.unlocked[ach.unlocked.length - 1]
  return (
    <Card
      icon="star"
      tone="accent"
      title={next ? next.title : 'Đã mở khóa tất cả'}
      tags={latest ? ['Mới nhất', latest.title] : ['Chưa có thành tựu']}
      pill={`${ach.unlocked.length} / ${ach.list.length}`}
      ring={next ? { progress: next.progress, label: 'Xem tất cả thành tựu', onClick: onOpen, glyph: 'plus' } : undefined}
    >
      <div className="ach-row">
        {next && <Medal a={next} locked size={40} />}
        <p className="card-text">{next ? `${next.desc} Đã đi được ${Math.floor(next.progress * 100)}%.` : 'Bạn đã đi trọn hành trình.'}</p>
      </div>
    </Card>
  )
}

export function FidgetCard() {
  return (
    <Card icon="hand" tone="sos" title="Nghịch tay">
      <p className="card-text">Gạt công tắc, xoay vòng tròn mỗi khi tay bồn chồn.</p>
      <div className="fidget-row">
        <MechSwitch />
        <InertiaSpinner />
      </div>
    </Card>
  )
}

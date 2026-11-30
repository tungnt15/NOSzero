import type { Achievement } from '../lib/achievements'
import { Mascot } from './Mascot'
import './Achievements.css'

export function Medal({ a, locked, size = 56 }: { a: Achievement; locked?: boolean; size?: number }) {
  return (
    <svg className={'medal' + (locked ? ' locked' : '')} width={size} height={size} viewBox="0 0 56 56" aria-hidden>
      <circle cx="28" cy="28" r="26" className="medal-outer" />
      <circle cx="28" cy="28" r="20" className="medal-inner" />
      <text x="28" y="28" dominantBaseline="central" textAnchor="middle" className="medal-text">
        {a.badge}
      </text>
    </svg>
  )
}

type Evaluated = Achievement & { progress: number; unlocked: boolean }

export function AchievementsList({ list }: { list: Evaluated[] }) {
  return (
    <ul className="ach-list">
      {list.map((a) => (
        <li key={a.id} className={a.unlocked ? 'on' : ''}>
          <Medal a={a} locked={!a.unlocked} size={48} />
          <div>
            <strong>{a.title}</strong>
            <p>{a.desc}</p>
            {!a.unlocked && (
              <div className="ach-progress">
                <div className="hairline">
                  <i style={{ width: `${a.progress * 100}%` }} />
                </div>
                <span className="num">{Math.floor(a.progress * 100)}%</span>
              </div>
            )}
          </div>
        </li>
      ))}
    </ul>
  )
}

export function AchievementsSheet({ list }: { list: Evaluated[] }) {
  const done = list.filter((a) => a.unlocked).length
  return (
    <div className="sheet" role="dialog" aria-label="Thành tựu">
      <div className="grab" />
      <h2 className="sheet-title">Thành tựu</h2>
      <p className="sheet-text num">
        Đã mở khóa {done}/{list.length}
      </p>
      <AchievementsList list={list} />
    </div>
  )
}

export function Celebration({ a, more, stage, onClose }: { a: Achievement; more: number; stage: number; onClose: () => void }) {
  return (
    <div className="celebrate" role="dialog" aria-label="Thành tựu mới" onClick={onClose}>
      <div className="celebrate-card" onClick={(e) => e.stopPropagation()}>
        <div className="celebrate-medal">
          <span className="celebrate-rays" aria-hidden />
          <Mascot stage={stage} mood="cheer" size={170} />
          <span className="celebrate-badge">
            <Medal a={a} size={52} />
          </span>
        </div>
        <span className="eyebrow">Thành tựu mới</span>
        <h2>{a.title}</h2>
        <p>{a.desc}</p>
        {more > 0 && <p className="celebrate-more">+{more} thành tựu khác đã mở khóa</p>}
        <button className="btn-primary" onClick={onClose}>
          Tiếp tục
        </button>
      </div>
    </div>
  )
}

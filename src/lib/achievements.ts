import type { AppData } from './store'

const H = 3_600_000
const D = 24 * H

type Metric = 'time' | 'cravings' | 'cigs'

export interface Achievement {
  id: string
  badge: string // short glyph inside the medal
  title: string
  desc: string
  metric: Metric
  target: number
}

// Ordered roughly by when most people reach them.
export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first-win', badge: '1×', title: 'Lần đầu chiến thắng', desc: 'Vượt qua cơn thèm đầu tiên bằng nút SOS.', metric: 'cravings', target: 1 },
  { id: 'day-1', badge: '24h', title: 'Ngày đầu tiên', desc: 'Trọn 24 giờ không khói thuốc.', metric: 'time', target: 1 * D },
  { id: 'nicotine-free', badge: '72h', title: 'Sạch nicotine', desc: 'Nicotine đã rời khỏi cơ thể. Từ đây chỉ còn là thói quen.', metric: 'time', target: 3 * D },
  { id: 'week-1', badge: '7', title: 'Một tuần', desc: 'Bảy ngày tự chủ. Giai đoạn khó nhất đã ở phía sau.', metric: 'time', target: 7 * D },
  { id: 'cigs-100', badge: '100', title: '100 điếu từ chối', desc: '100 điếu thuốc bạn đã không châm.', metric: 'cigs', target: 100 },
  { id: 'cravings-10', badge: '10×', title: 'Bậc thầy cơn thèm', desc: 'Vượt qua 10 cơn thèm bằng nút SOS.', metric: 'cravings', target: 10 },
  { id: 'week-2', badge: '14', title: 'Hai tuần', desc: 'Tuần hoàn máu đã cải thiện rõ rệt.', metric: 'time', target: 14 * D },
  { id: 'day-21', badge: '21', title: 'Thói quen mới', desc: 'Não bộ đã quen với nhịp sống không nicotine.', metric: 'time', target: 21 * D },
  { id: 'day-30', badge: '30', title: 'Tự Chủ', desc: 'Hoàn thành 30 ngày quyết định. Lưới Kỷ Luật đã sáng trọn.', metric: 'time', target: 30 * D },
  { id: 'cravings-30', badge: '30×', title: 'Không lay chuyển', desc: 'Vượt qua 30 cơn thèm bằng nút SOS.', metric: 'cravings', target: 30 },
  { id: 'cigs-500', badge: '500', title: '500 điếu từ chối', desc: 'Nửa nghìn điếu thuốc chưa từng được châm.', metric: 'cigs', target: 500 },
  { id: 'day-90', badge: '90', title: 'Phổi khỏe hơn', desc: '3 tháng. Chức năng phổi đã tăng lên đáng kể.', metric: 'time', target: 90 * D },
  { id: 'day-365', badge: '1Y', title: 'Một năm tự do', desc: 'Nguy cơ bệnh mạch vành đã giảm một nửa.', metric: 'time', target: 365 * D },
]

export function metrics(data: AppData, now: number): Record<Metric, number> {
  const p = data.profile!
  const elapsed = Math.max(0, now - p.quitAt)
  return {
    time: elapsed,
    cravings: data.cravings.length,
    cigs: Math.max(0, Math.floor((elapsed / D) * p.cigsPerDay) - data.slips.filter((x) => x.at > p.quitAt).length),
  }
}

export function evaluate(data: AppData, now: number) {
  const m = metrics(data, now)
  const list = ACHIEVEMENTS.map((a) => {
    const earned = data.achievements.includes(a.id)
    const progress = earned ? 1 : Math.min(1, m[a.metric] / a.target)
    return { ...a, progress, unlocked: earned || progress >= 1 }
  })
  const unlocked = list.filter((a) => a.unlocked)
  const next = list.filter((a) => !a.unlocked).sort((a, b) => b.progress - a.progress)[0]
  return { list, unlocked, next, cigsAvoided: m.cigs }
}

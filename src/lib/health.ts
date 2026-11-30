// Common quit-smoking recovery timeline (WHO / American Cancer Society summaries).
// Informational only, not medical advice.
export interface Milestone {
  at: number // ms after quitting
  title: string
  detail: string
}

const MIN = 60_000
const H = 60 * MIN
const D = 24 * H

export const MILESTONES: Milestone[] = [
  { at: 20 * MIN, title: 'Nhịp tim ổn định lại', detail: 'Nhịp tim và huyết áp bắt đầu giảm về mức bình thường.' },
  { at: 12 * H, title: 'Máu sạch CO', detail: 'Lượng khí CO trong máu trở về mức bình thường, oxy được vận chuyển tốt hơn.' },
  { at: 2 * D, title: 'Vị giác hồi phục', detail: 'Đầu dây thần kinh vị giác và khứu giác bắt đầu tái tạo.' },
  { at: 3 * D, title: 'Thở dễ hơn', detail: 'Phế quản giãn ra, hơi thở nhẹ hơn. Nicotine đã rời khỏi cơ thể.' },
  { at: 14 * D, title: 'Tuần hoàn máu cải thiện', detail: 'Tuần hoàn tốt hơn, đi bộ và vận động nhẹ nhàng hơn.' },
  { at: 90 * D, title: 'Phổi khỏe hơn', detail: 'Chức năng phổi tăng lên rõ rệt.' },
  { at: 270 * D, title: 'Ít ho hơn', detail: 'Lông mao phổi hồi phục, ho và khó thở giảm đáng kể.' },
  { at: 365 * D, title: 'Tim khỏe một nửa', detail: 'Nguy cơ bệnh mạch vành giảm còn một nửa so với người hút thuốc.' },
]

export function currentMilestone(elapsed: number) {
  const idx = MILESTONES.findIndex((m) => elapsed < m.at)
  if (idx === -1) return { milestone: MILESTONES[MILESTONES.length - 1], progress: 1, index: MILESTONES.length - 1, done: true }
  const prev = idx === 0 ? 0 : MILESTONES[idx - 1].at
  const m = MILESTONES[idx]
  return { milestone: m, progress: (elapsed - prev) / (m.at - prev), index: idx, done: false }
}

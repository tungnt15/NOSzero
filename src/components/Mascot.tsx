import { Lungs2D, type Mood } from './Lungs2D'

/** Recovery stage from days smoke-free. */
export function stageFor(days: number) {
  if (days < 1) return 0
  if (days < 3) return 1
  if (days < 7) return 2
  if (days < 14) return 3
  if (days < 30) return 4
  return 5
}

export const STAGE_NAMES = ['Còn vương khói', 'Đang thở sạch', 'Hồng hào dần', 'Khỏe khoắn hơn', 'Tràn sức sống', 'Phổi khỏe mạnh']

/** 0..1 recovery for the 3D lungs: smooth over the first 30 days. */
export const recoveryFor = (days: number) => Math.min(1, Math.max(0, days / 30))

interface Props {
  stage?: number
  recovery?: number
  mood?: Mood
  size?: number
}

export function Mascot({ stage = 0, recovery, mood = 'idle', size = 260 }: Props) {
  return <Lungs2D recovery={recovery ?? stage / 5} mood={mood} width={size} height={Math.round(size * 0.85)} />
}

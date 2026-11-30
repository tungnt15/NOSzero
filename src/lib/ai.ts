import { useEffect, useState } from 'react'
import { type AppData, SOURCE_LABELS, TRIGGER_LABELS, splitDuration } from './store'
import { currentInsight } from './insights'
import { evaluate } from './achievements'

// ---- Minimal typing for the artifact runtime's `sample` capability ----
export interface ChatTurn {
  role: 'user' | 'assistant'
  content: string
}
interface SampleOptions {
  onText?: (u: { text: string; delta: string }) => void
  signal?: AbortSignal
  modelTier?: 'quick' | 'default' | 'complex'
  cache?: boolean
}
export interface SampleFn {
  (input: string | ChatTurn[], opts?: SampleOptions): Promise<{ text: string; truncated: boolean }>
  json<T = unknown>(input: string | ChatTurn[], opts?: SampleOptions): Promise<T>
}
export interface SampleError {
  code: string
  message: string
  text?: string
}

let samplePromise: Promise<SampleFn | null> | null = null
let deniedForView = false

export function getSample(): Promise<SampleFn | null> {
  if (!samplePromise) {
    const c = (window as unknown as { claude?: { use(n: string): Promise<unknown> } }).claude
    samplePromise = c?.use ? (c.use('sample') as Promise<SampleFn | null>).catch(() => null) : Promise.resolve(null)
  }
  return samplePromise
}

/** `undefined` while resolving, `null` when AI is not available in this view. */
export function useSample() {
  const [s, setS] = useState<SampleFn | null | undefined>(undefined)
  const [denied, setDenied] = useState(deniedForView)
  useEffect(() => {
    let live = true
    getSample().then((fn) => live && setS(() => fn))
    return () => {
      live = false
    }
  }, [])
  // A viewer who declines consent: hide AI for the rest of the view.
  return {
    sample: denied ? null : s,
    markDenied: () => {
      deniedForView = true
      setDenied(true)
    },
  }
}

/** Codes after which the AI feature should hide for this view. */
export const HIDE_CODES = new Set([
  'not_granted',
  'sampling_disabled',
  'not_declared',
  'capability_disabled',
  'capability_removed',
])

export function errorCopy(code: string) {
  switch (code) {
    case 'rate_limited':
      return 'Mình đang hơi quá tải. Thử lại sau ít phút nhé.'
    case 'session_expired':
      return 'Bạn cần đăng nhập lại Claude để tiếp tục trò chuyện.'
    case 'refused':
      return 'Mình không trả lời được câu này. Bạn thử hỏi cách khác nhé.'
    case 'cancelled':
      return ''
    default:
      return 'Kết nối bị gián đoạn. Bạn thử gửi lại nhé.'
  }
}

// ---- Prompting ----

export const COMPANION_RULES = `Bạn là "bạn đồng hành" trong ZERO, một app giúp người dùng cai thuốc lá. Xưng "mình", gọi người dùng là "bạn". Luôn trả lời bằng tiếng Việt.

Cách nói chuyện:
- Như một người bạn nhắn tin: ấm áp, thật, ngắn gọn (thường 1–4 câu). Không dùng markdown, tiêu đề hay danh sách dài.
- Tuyệt đối không phán xét, không làm người dùng thấy tội lỗi hay xấu hổ. Nếu họ lỡ hút, bình thường hóa chuyện đó và giúp họ bắt đầu lại ngay; bộ đếm về 0 nhưng những ngày đã qua và kỷ lục của họ vẫn là thật.
- Khi họ đang thèm: ưu tiên một việc cụ thể làm ngay trong 1–3 phút (thở 4-4-6, uống chậm một cốc nước lạnh, đứng dậy đi bộ, rửa mặt, nhai kẹo cao su không đường), nhắc rằng cơn thèm thường qua trong vài phút. Hỏi lại một câu ngắn để giữ họ trò chuyện.
- Dùng dữ liệu cá nhân bên dưới (số ngày, thành tựu, lý do họ tự viết, thời điểm hay thèm) để lời nói cụ thể với chính họ. Nhắc lại lý do của họ bằng đúng lời họ viết khi phù hợp.

Về sự thật và sức khỏe:
- Chỉ đưa thông tin có cơ sở khoa học (WHO, CDC, NHS, Hiệp hội Ung thư Hoa Kỳ...). Khi đưa con số, nêu ngắn gọn nguồn. Không bịa số liệu; không chắc thì nói là không chắc.
- Không chẩn đoán bệnh, không kê đơn. Với thuốc hỗ trợ cai (miếng dán/kẹo nicotine, varenicline, bupropion) chỉ giải thích chung và khuyên hỏi bác sĩ hoặc dược sĩ.
- Người dùng ở Việt Nam: tổng đài tư vấn cai thuốc lá miễn phí 1800 6606.
- Nếu người dùng nhắc đến ý định tự làm hại bản thân, khủng hoảng hoặc triệu chứng nguy hiểm (đau ngực, khó thở nặng), khuyên họ liên hệ ngay người thân hoặc gọi cấp cứu 115.`

export function userContext(data: AppData, now: number) {
  const p = data.profile!
  const elapsed = Math.max(0, now - p.quitAt)
  const t = splitDuration(elapsed)
  const ach = evaluate(data, now)
  const hour = new Date(now).getHours()
  const recent = data.cravings
    .slice(-8)
    .map((c) => {
      const d = new Date(c.at)
      return `${d.getDate()}/${d.getMonth() + 1} ${d.getHours()}h${c.source ? ` (${SOURCE_LABELS[c.source]})` : ''}`
    })
    .join(', ')
  return [
    `Bây giờ là ${hour} giờ.`,
    `Đã không hút: ${t.days} ngày ${t.hours} giờ ${t.minutes} phút.`,
    `Trước đây hút khoảng ${p.cigsPerDay} điếu/ngày; đã không hút khoảng ${ach.cigsAvoided} điếu.`,
    p.triggers.length ? `Hay muốn hút nhất: ${p.triggers.map((x) => TRIGGER_LABELS[x]).join(', ')}.` : '',
    `Đã vượt qua ${data.cravings.length} cơn thèm bằng nút SOS${recent ? ` (gần đây: ${recent})` : ''}.`,
    `Số lần lỡ hút: ${data.slips.length} (mỗi lần lỡ hút, đồng hồ bắt đầu lại từ 0; thành tựu đã đạt vẫn giữ).`,
    data.bestStreak ? `Kỷ lục chuỗi ngày không hút: ${Math.floor(data.bestStreak / 86_400_000)} ngày.` : '',
    `Thành tựu đã mở: ${ach.unlocked.map((a) => a.title).join(', ') || 'chưa có'}. Tiếp theo: ${ach.next?.title ?? 'đã mở hết'}.`,
    `Cơ thể lúc này: ${currentInsight(elapsed).text}`,
    p.reasons.length ? `Lý do bỏ thuốc do chính họ viết: ${p.reasons.map((r) => `"${r}"`).join('; ')}.` : 'Họ chưa viết lý do bỏ thuốc.',
  ]
    .filter(Boolean)
    .join('\n')
}

export function buildChatInput(data: AppData, now: number, history: ChatTurn[], inSOS: boolean): ChatTurn[] {
  const head = `${COMPANION_RULES}\n\nDữ liệu của người dùng:\n${userContext(data, now)}${
    inSOS ? '\n\nNgười dùng đang mở chế độ SOS vì đang thèm thuốc ngay lúc này.' : ''
  }`
  // Keep the instructions turn; drop the oldest messages as the chat grows.
  return [{ role: 'user', content: head }, ...history.slice(-16)]
}

export interface AICard {
  text: string
  source?: string
}

export function buildCardPrompt(data: AppData, now: number, avoid: string[]) {
  return `${COMPANION_RULES}

Dữ liệu của người dùng:
${userContext(data, now)}

Người dùng đang thèm thuốc và mở thẻ "Tỉnh táo". Viết MỘT thẻ ngắn (tối đa 45 từ) giúp họ vượt qua cơn thèm ngay lúc này. Chọn ngẫu nhiên một trong các hướng: một sự thật khoa học trực diện về cơ thể họ ở đúng mốc thời gian hiện tại; hoặc một lời nhắc gắn với lý do chính họ đã viết; hoặc một phép so sánh cụ thể về những gì họ đã đạt được. Giọng thẳng thắn, ấm áp, không phán xét.
${avoid.length ? `Đừng lặp lại ý của các thẻ này: ${avoid.map((a) => `"${a}"`).join('; ')}.` : ''}

Chỉ trả về JSON: {"text": "nội dung thẻ", "source": "nguồn ngắn gọn nếu có số liệu, ví dụ WHO; bỏ trống nếu không"}`
}

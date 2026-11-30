// Body status lines for the first 30 days, keyed by time since quitting.
// Based on common WHO / ACS / NHS recovery summaries. Informational only.
const MIN = 60_000
const H = 60 * MIN
const D = 24 * H

export const INSIGHTS: { at: number; text: string }[] = [
  { at: 0, text: 'Bạn vừa bắt đầu. Cơn thèm đầu tiên sẽ đến trong vài giờ tới, nút SOS luôn ở ngay bên dưới.' },
  { at: 20 * MIN, text: 'Nhịp tim và huyết áp đã bắt đầu hạ về mức bình thường.' },
  { at: 8 * H, text: 'Lượng khí CO trong máu đã giảm một nửa. Oxy trong máu đang tăng lên.' },
  { at: 12 * H, text: 'Khí CO trong máu đã về mức bình thường. Tim không còn phải gắng sức để bơm oxy.' },
  { at: 1 * D, text: 'Tròn 24 giờ. Nguy cơ đau tim đã bắt đầu giảm.' },
  { at: 2 * D, text: 'Đầu dây thần kinh vị giác và khứu giác đang tái tạo. Đồ ăn sẽ sớm ngon hơn.' },
  {
    at: 3 * D,
    text: 'Nicotine đã đào thải 100% khỏi cơ thể. Cơn thèm từ lúc này chỉ là thói quen tâm lý, không còn là nhu cầu vật lý.',
  },
  { at: 5 * D, text: 'Đỉnh khó chịu của giai đoạn cai đã qua. Các cơn thèm sẽ thưa và ngắn dần.' },
  { at: 7 * D, text: 'Một tuần. Số thụ thể nicotine dư thừa trong não đang giảm dần về mức bình thường.' },
  { at: 10 * D, text: 'Phần lớn người cai chỉ còn vài cơn thèm mỗi ngày, mỗi cơn ngắn hơn 3 phút.' },
  { at: 14 * D, text: 'Tuần hoàn máu đã cải thiện. Đi bộ và leo cầu thang nhẹ nhàng hơn.' },
  { at: 21 * D, text: 'Thụ thể nicotine trong não gần như đã trở lại bình thường. Não đang học cách sống không cần nó.' },
  { at: 28 * D, text: 'Lông mao trong phổi đang hồi phục, giúp làm sạch đờm và giảm ho.' },
  { at: 30 * D, text: '30 ngày. Giai đoạn quyết định đã qua. Bạn có khả năng bỏ hẳn cao gấp nhiều lần so với ngày đầu.' },
]

export function currentInsight(elapsed: number) {
  let cur = INSIGHTS[0]
  for (const i of INSIGHTS) if (elapsed >= i.at) cur = i
  return cur
}

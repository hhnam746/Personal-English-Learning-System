import type { TargetLanguage } from '@/lib/zustand/language.store'

export interface SamplePassage {
  id: string
  title: string
  level: string
  text: string
  translationVi: string
}

export const SAMPLE_PASSAGES: Record<TargetLanguage, SamplePassage[]> = {
  en: [
    {
      id: 'en-habits',
      title: 'The Quiet Power of Daily Momentum',
      level: 'B1 · Thói quen & Năng suất',
      text: 'Building fluency rarely comes from a single heroic weekend of cramming. Instead, it grows when you remain resilient during busy weeks and protect ten quiet minutes every morning. When you prioritize consistent reviews, small habits create unstoppable momentum. You begin to articulate complex thoughts with natural clarity, and words that once felt foreign become ubiquitous in your everyday thinking.',
      translationVi:
        'Sự thành thạo hiếm khi đến từ một cuối tuần nhồi nhét. Thay vào đó, nó lớn lên khi bạn giữ vững sự kiên cường giữa những tuần bận rộn và bảo vệ mười phút yên tĩnh mỗi sáng. Khi bạn ưu tiên ôn tập đều đặn, thói quen nhỏ tạo nên đà tiến triển không thể cản nổi.'
    },
    {
      id: 'en-cafe',
      title: 'Serendipity at the Corner Bookshop',
      level: 'B2 · Đời sống & Cảm hứng',
      text: 'Rain tapped gently against the window as Minh stepped inside the quiet bookshop. Finding an annotated notebook beside an old dictionary felt like pure serendipity. Instead of rushing home, he lingered for an hour, noting how native writers streamline long explanations into crisp phrases. Every meaningful milestone begins with moments of unhurried curiosity.',
      translationVi:
        'Mưa gõ nhẹ lên khung cửa sổ khi Minh bước vào hiệu sách yên tĩnh. Việc bắt gặp một cuốn sổ ghi chú bên cạnh cuốn từ điển cũ giống như một sự tình cờ đầy may mắn.'
    }
  ],
  ja: [
    {
      id: 'ja-morning',
      title: '朝の静かな習慣 (Thói quen buổi sáng)',
      level: 'JLPT N5-N4',
      text: '毎朝七時に起きて、冷たい水を飲みます。それから、白い猫と遊びながら日本語の単語を少し勉強します。電車で会社へ行くときも、友達と話した言葉を思い出します。毎日少しずつ続けることが大切です。',
      translationVi:
        'Mỗi sáng tôi thức dậy lúc 7 giờ và uống một cốc nước mát. Sau đó vừa chơi với chú mèo trắng vừa học một chút từ vựng tiếng Nhật. Khi đi tàu điện tới công ty, tôi cũng ôn lại những từ đã nói với bạn bè.'
    }
  ],
  es: [
    {
      id: 'es-plaza',
      title: 'Un Café por la Mañana',
      level: 'A2 · Giao tiếp Tây Ban Nha',
      text: 'Cada mañana camino por la plaza con mi amigo Mateo antes del trabajo. Siempre decimos hola a los vecinos y damos gracias por el buen tiempo. Un café caliente nos da energía para empezar el viaje del día con alegría.',
      translationVi:
        'Mỗi buổi sáng tôi đi bộ qua quảng trường cùng người bạn Mateo trước giờ làm. Chúng tôi luôn chào hàng xóm và cảm ơn thời tiết đẹp.'
    }
  ],
  it: [
    {
      id: 'it-roma',
      title: 'Passeggiata a Roma',
      level: 'A2 · Đời sống Ý',
      text: 'Ciao! Oggi studio la lingua italiana con molto amore e curiosità. Dopo pranzo incontro un amico al bar vicino al parco e diciamo grazie al barista per il caffè perfetto. Il tempo passa veloce quando impariamo parole nuove.',
      translationVi:
        'Xin chào! Hôm nay tôi học tiếng Ý với thật nhiều tình yêu và sự tò mò. Sau bữa trưa tôi gặp một người bạn ở quán bar gần công viên và nói lời cảm ơn nhân viên pha chế.'
    }
  ]
}

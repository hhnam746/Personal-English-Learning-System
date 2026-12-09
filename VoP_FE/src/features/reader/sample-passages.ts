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
      id: 'en-c1-science',
      title: 'Why Less Cramming Produces Tenacious Memory',
      level: 'B2–C1 · Khoa học trí nhớ',
      text: 'There is a false dichotomy between effortless curiosity and disciplined study. Empirical studies corroborate a seemingly paradoxical insight: waiting until recall requires mild effort helps mitigate forgetting and entrench nuanced collocations. Instead of passive rereading—whose ephemeral comfort exacerbates overconfidence—tenacious learners break down dense paragraphs, synthesize ideas lucidly, and remain cognizant of sustainable daily limits.',
      translationVi:
        'Có một sự phân đôi sai lầm giữa tò mò tự nhiên và học tập kỷ luật. Các nghiên cứu thực nghiệm xác thực một nghịch lý thú vị: chờ tới lúc việc nhớ lại đòi hỏi chút nỗ lực giúp giảm quên lãng và khắc sâu các cụm từ tinh tế.'
    }
  ],
  ja: [
    {
      id: 'ja-morning',
      title: '朝の静かな習慣 (Thói quen buổi sáng)',
      level: 'JLPT N5–N4',
      text: '毎朝七時に起きて、冷たい水を飲みます。それから、白い猫と遊びながら日本語の単語を少し勉強します。電車で会社へ行くときも、友達と話した言葉を思い出します。毎日少しずつ続けることが大切です。',
      translationVi:
        'Mỗi sáng tôi thức dậy lúc 7 giờ và uống một cốc nước mát. Sau đó vừa chơi với chú mèo trắng vừa học một chút từ vựng tiếng Nhật. Khi đi tàu điện tới công ty, tôi cũng ôn lại những từ đã nói với bạn bè.'
    },
    {
      id: 'ja-n2n1',
      title: '語彙定着の本質 (Bản chất việc khắc sâu từ vựng)',
      level: 'JLPT N2–N1 (B2–C1)',
      text: '語学学習の効率化を図るには、意味が曖昧な言葉を放置せず、文脈全体を把握することが不可欠である。音声と例文による柔軟な継続は記憶の定着を促進し、一ヶ月後には顕著な成長として現れる。日々の小さな蓄積こそが本質的な実力につながる。',
      translationVi:
        'Để tối ưu hóa việc học ngôn ngữ, không thể bỏ mặc những từ có nghĩa mơ hồ mà cần nắm bắt toàn bộ ngữ cảnh. Việc duy trì linh hoạt bằng âm thanh và câu ví dụ thúc đẩy sự khắc sâu trí nhớ, tạo nên sự tiến bộ rõ rệt sau một tháng.'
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
    },
    {
      id: 'es-b2c1',
      title: 'La Ciencia de la Retención Duradera',
      level: 'B2–C1 · Học thuật & Tư duy',
      text: 'La constancia es imprescindible para alcanzar verdadera fluidez en español. Aunque dominar cada matiz cultural representa un hermoso desafío, la evidencia demuestra que la inmersión diaria y el repaso espaciado ayudan a consolidar las palabras nuevas y enriquecer tu perspectiva con plena autonomía.',
      translationVi:
        'Sự kiên trì đều đặn là không thể thiếu để đạt sự lưu loát thực sự trong tiếng Tây Ban Nha. Dù làm chủ từng sắc thái văn hóa là thử thách thú vị, bằng chứng cho thấy việc đắm mình hằng ngày giúp củng cố từ mới và làm phong phú góc nhìn của bạn.'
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
    },
    {
      id: 'it-b2c1',
      title: 'Padronanza ed Eleganza Espressiva',
      level: 'B2–C1 · Văn hóa & Học thuật Ý',
      text: 'Per raggiungere una vera padronanza linguistica è indispensabile cogliere ogni sfumatura del contesto. Grazie alla perseveranza e alla resilienza quotidiana, il ripasso mirato consente di consolidare espressioni versatili, arricchire la coerenza del discorso e sviluppare piena autonomia con lungimirante fluidità.',
      translationVi:
        'Để đạt được sự làm chủ ngôn ngữ thực sự, việc nắm bắt mọi sắc thái ngữ cảnh là không thể thiếu. Nhờ sự kiên trì và bền bỉ hằng ngày, việc ôn tập đúng trọng tâm giúp củng cố các cách diễn đạt linh hoạt và sự trôi chảy tự chủ.'
    }
  ]
}

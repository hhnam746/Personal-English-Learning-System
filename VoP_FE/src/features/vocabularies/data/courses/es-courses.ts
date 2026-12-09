import type { VocabularyInput } from '../../types.ts'
import type { CourseDeck } from './en-courses.ts'

const es = (
  term: string,
  phoneticReading: string,
  ipa: string,
  meaningVi: string,
  partOfSpeech: string,
  sentenceEs: string,
  sentenceVi: string,
  opts?: {
    collocations?: string[]
    wordFamily?: string[]
    mnemonicNote?: string
    imageUrl?: string
  }
): VocabularyInput => {
  const safe = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const re = new RegExp(`(?<![\\p{L}])${safe}(?![\\p{L}])`, 'iu')
  const hasMatch = re.test(sentenceEs)
  const clozeSentenceEn = hasMatch ? sentenceEs.replace(re, '________') : null
  const matchedWord = hasMatch ? sentenceEs.match(re)?.[0] || term : null
  return {
    term,
    language: 'es',
    phoneticReading,
    scriptType: 'Latin',
    ipa,
    audioUrl: null,
    imageUrl: opts?.imageUrl ?? null,
    collocations: opts?.collocations,
    wordFamily: opts?.wordFamily,
    mnemonicNote: opts?.mnemonicNote,
    meanings: [
      {
        meaningVi,
        partOfSpeech,
        ipaOverride: null,
        examples: [
          {
            sentenceEn: sentenceEs,
            sentenceVi,
            clozeSentenceEn,
            clozeAnswer: matchedWord,
            clozeConfirmed: Boolean(clozeSentenceEn && matchedWord)
          }
        ]
      }
    ]
  }
}

export const ES_COURSES: CourseDeck[] = [
  {
    id: 'es-a1a2',
    cefr: 'A1-A2',
    title: 'A1–A2 (DELE) — Giao tiếp & Du lịch Cốt lõi',
    description: '15 từ vựng giao tiếp thiết yếu nhất khi bắt đầu học tiếng Tây Ban Nha.',
    items: [
      es('hola', 'o-la', '/ˈo.la/', 'Xin chào', 'phrase', '¡Hola! ¿Cómo estás hoy?', 'Xin chào! Hôm nay bạn thế nào?'),
      es('gracias', 'gra-thyas', '/ˈɡɾa.θjas/', 'Cảm ơn', 'phrase', 'Muchas gracias por tu ayuda.', 'Cảm ơn rất nhiều vì sự giúp đỡ của bạn.'),
      es('amigo', 'a-mi-go', '/aˈmi.ɣo/', 'Người bạn', 'noun', 'Mi mejor amigo vive en Madrid.', 'Người bạn thân nhất của tôi sống ở Madrid.', {
        imageUrl: 'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=400&auto=format&fit=crop&q=80'
      }),
      es('tiempo', 'tyem-po', '/ˈtjem.po/', 'Thời gian, thời tiết', 'noun', 'No tengo mucho tiempo libre hoy.', 'Hôm nay tôi không có nhiều thời gian rảnh.'),
      es('viaje', 'bya-khe', '/ˈbja.xe/', 'Chuyến đi, du lịch', 'noun', 'El viaje a Barcelona fue inolvidable.', 'Chuyến đi tới Barcelona thật khó quên.'),
      es('aprender', 'a-pren-der', '/a.pɾenˈdeɾ/', 'Học hỏi', 'verb', 'Quiero aprender diez palabras nuevas cada día.', 'Tôi muốn học mười từ mới mỗi ngày.'),
      es('escuchar', 'es-ku-char', '/es.kuˈtʃaɾ/', 'Lắng nghe', 'verb', 'Es útil escuchar podcasts en español por la mañana.', 'Nghe podcast tiếng Tây Ban Nha vào buổi sáng rất hữu ích.'),
      es('entender', 'en-ten-der', '/en.tenˈdeɾ/', 'Hiểu', 'verb', 'Ahora puedo entender la idea principal del texto.', 'Bây giờ tôi có thể hiểu ý chính của bài đọc.'),
      es('costumbre', 'kos-tum-bre', '/kosˈtum.bɾe/', 'Thói quen, phong tục', 'noun', 'Leer por la noche es una buena costumbre.', 'Đọc sách buổi tối là một thói quen tốt.'),
      es('importante', 'im-por-tan-te', '/im.poɾˈtan.te/', 'Quan trọng', 'adjective', 'La práctica constante es muy importante para mejorar.', 'Luyện tập đều đặn rất quan trọng để tiến bộ.'),
      es('difícil', 'di-fi-sil', '/diˈfi.θil/', 'Khó khăn', 'adjective', 'Al principio la pronunciación parece difícil.', 'Ban đầu phần phát âm có vẻ khó.'),
      es('rápido', 'ra-pi-do', '/ˈra.pi.ðo/', 'Nhanh chóng', 'adjective', 'Con este repaso veo progreso rápido.', 'Với cách ôn này tôi thấy tiến bộ nhanh.'),
      es('siempre', 'syem-pre', '/ˈsjem.pɾe/', 'Luôn luôn', 'adverb', 'Siempre repaso mis tarjetas antes de dormir.', 'Tôi luôn ôn lại thẻ trước khi đi ngủ.'),
      es('mañana', 'ma-nya-na', '/maˈɲa.na/', 'Buổi sáng, ngày mai', 'noun', 'Por la mañana tengo más energía mental.', 'Vào buổi sáng tôi có nhiều năng lượng trí óc hơn.'),
      es('palabra', 'pa-la-bra', '/paˈla.βɾa/', 'Từ vựng, lời nói', 'noun', 'Cada palabra nueva abre una puerta cultural.', 'Mỗi từ mới mở ra một cánh cửa văn hóa.')
    ]
  },
  {
    id: 'es-b1',
    cefr: 'B1',
    title: 'B1 — Đời sống, Cảm xúc & Công việc',
    description: '15 từ vựng trung cấp DELE B1 giúp bạn kể chuyện, bàn công việc và nêu ý kiến.',
    items: [
      es('desarrollar', 'de-sa-rro-yar', '/de.sa.roˈʝaɾ/', 'Phát triển, trau dồi', 'verb', 'Queremos desarrollar una rutina diaria sostenible.', 'Chúng tôi muốn phát triển một thói quen hằng ngày bền vững.'),
      es('mejorar', 'me-kho-rar', '/me.xoˈɾaɾ/', 'Cải thiện, nâng cao', 'verb', 'Leer artículos cortos ayuda a mejorar el vocabulario.', 'Đọc bài báo ngắn giúp cải thiện vốn từ vựng.'),
      es('lograr', 'lo-grar', '/loˈɣɾaɾ/', 'Đạt được, hoàn thành', 'verb', 'Con constancia vas a lograr tu meta semanal.', 'Với sự kiên trì bạn sẽ đạt mục tiêu tuần.'),
      es('esfuerzo', 'es-fwer-so', '/esˈfweɾ.θo/', 'Sự nỗ lực', 'noun', 'Todo pequeño esfuerzo diario suma resultados.', 'Mọi nỗ lực nhỏ mỗi ngày đều tích lũy thành kết quả.'),
      es('confianza', 'kon-fyan-sa', '/konˈfjan.θa/', 'Sự tự tin, tin tưởng', 'noun', 'Hablar en voz alta aumenta tu confianza.', 'Nói thành tiếng giúp tăng sự tự tin của bạn.'),
      es('consejo', 'kon-se-kho', '/konˈse.xo/', 'Lời khuyên', 'noun', 'Un buen consejo es estudiar en sesiones breves.', 'Một lời khuyên hay là học theo các phiên ngắn.'),
      es('ambiente', 'am-byen-te', '/amˈbjen.te/', 'Môi trường, không khí', 'noun', 'Un ambiente tranquilo facilita la concentración.', 'Một môi trường yên tĩnh giúp dễ tập trung.'),
      es('proyecto', 'pro-yek-to', '/pɾoˈʝek.to/', 'Dự án', 'noun', 'Este proyecto personal crece cada semana.', 'Dự án cá nhân này phát triển qua từng tuần.'),
      es('oportunidad', 'o-por-tu-ni-dad', '/o.poɾ.tu.niˈðað/', 'Cơ hội', 'noun', 'Cada conversación real es una gran oportunidad.', 'Mỗi cuộc trò chuyện thực tế đều là cơ hội tuyệt vời.'),
      es('experiencia', 'eks-pe-ryen-sya', '/eks.peˈɾjen.θja/', 'Kinh nghiệm, trải nghiệm', 'noun', 'Aprender idiomas transforma nuestra experiencia del mundo.', 'Học ngoại ngữ biến đổi trải nghiệm thế giới của chúng ta.'),
      es('disfrutar', 'dis-fru-tar', '/dis.fɾuˈtaɾ/', 'Tận hưởng, thích thú', 'verb', 'Intenta disfrutar el proceso sin demasiada presión.', 'Hãy cố gắng tận hưởng quá trình mà không quá áp lực.'),
      es('recordar', 're-kor-dar', '/re.koɾˈðaɾ/', 'Ghi nhớ, nhớ lại', 'verb', 'Las imágenes ayudan a recordar palabras abstractas.', 'Hình ảnh giúp ghi nhớ các từ trừu tượng.'),
      es('compartir', 'kom-par-tir', '/kom.paɾˈtiɾ/', 'Chia sẻ', 'verb', 'Nos encanta compartir trucos de memorización.', 'Chúng tôi rất thích chia sẻ mẹo ghi nhớ.'),
      es('eficaz', 'e-fi-kas', '/e.fiˈkaθ/', 'Hiệu quả', 'adjective', 'La repetición espaciada es un método muy eficaz.', 'Lặp lại ngắt quãng là phương pháp rất hiệu quả.'),
      es('seguro', 'se-gu-ro', '/seˈɣu.ɾo/', 'Chắc chắn, an toàn', 'adjective', 'Pronto te sentirás más seguro al hablar español.', 'Chẳng bao lâu bạn sẽ thấy tự tin hơn khi nói tiếng Tây Ban Nha.')
    ]
  },
  {
    id: 'es-b2c1',
    cefr: 'B2-C1',
    title: 'B2–C1 — Tranh luận, Văn hóa & Học thuật',
    description: '20 từ vựng cao cấp DELE B2–C1 cho bài luận, thuyết trình và đọc hiểu báo chí.',
    items: [
      es('imprescindible', 'im-pres-sin-di-ble', '/im.pɾes.θinˈdi.βle/', 'Không thể thiếu, tối quan trọng', 'adjective', 'El contexto real es imprescindible para dominar un idioma.', 'Ngữ cảnh thực tế là điều không thể thiếu để làm chủ một ngôn ngữ.', {
        collocations: ['ser imprescindible', 'recurso imprescindible']
      }),
      es('matiz', 'ma-tis', '/maˈtiθ/', 'Sắc thái tinh tế', 'noun', 'La lectura profunda revela cada matiz cultural.', 'Việc đọc sâu hé lộ từng sắc thái văn hóa.'),
      es('constancia', 'kons-tan-sya', '/konsˈtan.θja/', 'Sự bền bỉ đều đặn', 'noun', 'La constancia vale más que estudiar cinco horas seguidas.', 'Sự bền bỉ đáng giá hơn việc học dồn năm tiếng liên tục.'),
      es('resiliencia', 're-si-lyen-sya', '/re.siˈljen.θja/', 'Khả năng phục hồi kiên cường', 'noun', 'Su resiliencia ante los errores aceleró su aprendizaje.', 'Sự kiên cường trước sai sót đã đẩy nhanh quá trình học của cô ấy.'),
      es('consolidar', 'kon-so-li-dar', '/kon.so.liˈðaɾ/', 'Củng cố vững chắc', 'verb', 'Dormir bien ayuda a consolidar lo aprendido hoy.', 'Ngủ ngon giúp củng cố vững chắc những gì đã học hôm nay.'),
      es('desafío', 'de-sa-fi-o', '/de.saˈfi.o/', 'Thử thách', 'noun', 'Dominar el subjuntivo representa un hermoso desafío.', 'Làm chủ thức giả định là một thử thách thú vị.'),
      es('perspectiva', 'pers-pek-ti-va', '/peɾs.pekˈti.βa/', 'Góc nhìn, viễn cảnh', 'noun', 'Hablar otra lengua aporta una nueva perspectiva.', 'Nói một ngôn ngữ khác mang lại góc nhìn mới.'),
      es('aprovechar', 'a-pro-ve-char', '/a.pɾo.βeˈtʃaɾ/', 'Tận dụng triệt để', 'verb', 'Conviene aprovechar cada minuto libre con el modo podcast.', 'Nên tận dụng từng phút rảnh với chế độ podcast.'),
      es('coherencia', 'ko-e-ren-sya', '/ko.eˈɾen.θja/', 'Tính mạch lạc, nhất quán', 'noun', 'Los conectores dan coherencia a tu discurso.', 'Từ nối tạo tính mạch lạc cho bài nói của bạn.'),
      es('sintetizar', 'sin-te-ti-sar', '/sin.te.tiˈθaɾ/', 'Tổng hợp ngắn gọn', 'verb', 'Intenta sintetizar el artículo en tres frases claras.', 'Hãy thử tổng hợp bài báo thành ba câu rõ ràng.'),
      es('sobresalir', 'so-bre-sa-lir', '/so.βɾe.saˈliɾ/', 'Nổi bật, vượt trội', 'verb', 'Sus colocaciones naturales la hacen sobresalir al hablar.', 'Cách dùng cụm từ tự nhiên giúp cô ấy nổi bật khi nói.'),
      es('retención', 're-ten-syon', '/re.tenˈθjon/', 'Khả năng lưu giữ trí nhớ', 'noun', 'El algoritmo mide la retención real de cada palabra.', 'Thuật toán đo lường khả năng ghi nhớ thực tế của từng từ.'),
      es('profundizar', 'pro-fun-di-sar', '/pɾo.fun.diˈθaɾ/', 'Đào sâu tìm hiểu', 'verb', 'Hoy vamos a profundizar en expresiones idiomáticas.', 'Hôm nay chúng ta sẽ đào sâu vào các thành ngữ.'),
      es('evidencia', 'e-vi-den-sya', '/e.βiˈðen.θja/', 'Bằng chứng thực tế', 'noun', 'Existe clara evidencia científica sobre el repaso activo.', 'Có bằng chứng khoa học rõ ràng về việc ôn tập chủ động.'),
      es('fluidez', 'flwi-des', '/flwiˈðeθ/', 'Sự trôi chảy, lưu loát', 'noun', 'La fluidez llega cuando dejas de traducir palabra por palabra.', 'Sự lưu loát đến khi bạn ngừng dịch từng từ một.'),
      es('autonomía', 'au-to-no-mi-a', '/au.to.noˈmi.a/', 'Tính tự chủ', 'noun', 'Esta plataforma fomenta la autonomía del estudiante.', 'Nền tảng này nuôi dưỡng tính tự chủ của người học.'),
      es('enriquecer', 'en-ri-ke-ser', '/en.ri.keˈθeɾ/', 'Làm phong phú thêm', 'verb', 'Leer literatura permite enriquecer tu expresión escrita.', 'Đọc văn học giúp làm phong phú khả năng diễn đạt viết.'),
      es('inmersión', 'in-mer-syon', '/im.meɾˈsjon/', 'Sự đắm mình (ngôn ngữ)', 'noun', 'La inmersión diaria acelera la comprensión auditiva.', 'Sự đắm mình mỗi ngày đẩy nhanh khả năng nghe hiểu.'),
      es('versátil', 'ver-sa-til', '/beɾˈsa.til/', 'Đa năng, linh hoạt', 'adjective', 'Es una expresión sumamente versátil en cualquier registro.', 'Đây là cách diễn đạt cực kỳ linh hoạt ở mọi ngữ cảnh.'),
      es('trascendente', 'tras-sen-den-te', '/tɾas.θenˈden.te/', 'Có tầm ảnh hưởng sâu rộng', 'adjective', 'Dominar varias lenguas es una habilidad trascendente.', 'Thành thạo nhiều ngôn ngữ là kỹ năng có tầm ảnh hưởng lớn.')
    ]
  }
]

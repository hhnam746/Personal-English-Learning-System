import type { VocabularyInput } from '../../types.ts'
import type { CourseDeck } from './en-courses.ts'

const it = (
  term: string,
  phoneticReading: string,
  ipa: string,
  meaningVi: string,
  partOfSpeech: string,
  sentenceIt: string,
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
  const hasMatch = re.test(sentenceIt)
  const clozeSentenceEn = hasMatch ? sentenceIt.replace(re, '________') : null
  const matchedWord = hasMatch ? sentenceIt.match(re)?.[0] || term : null
  return {
    term,
    language: 'it',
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
            sentenceEn: sentenceIt,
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

export const IT_COURSES: CourseDeck[] = [
  {
    id: 'it-a1a2',
    cefr: 'A1-A2',
    title: 'A1–A2 (CILS) — Giao tiếp, Ẩm thực & Văn hóa Ý',
    description: '15 từ vựng Ý cơ bản kèm âm tiết & ngữ cảnh đời sống hàng ngày.',
    items: [
      it('ciao', 'cha-o', '/ˈtʃa.o/', 'Xin chào / Tạm biệt', 'phrase', 'Ciao Marco, come stai stamattina?', 'Chào Marco, sáng nay bạn thế nào?'),
      it('grazie', 'grat-zye', '/ˈɡrat.tsje/', 'Cảm ơn', 'phrase', 'Grazie mille per il tuo aiuto!', 'Cảm ơn rất nhiều vì sự giúp đỡ của bạn!'),
      it('caffè', 'kaf-fe', '/kafˈfɛ/', 'Cà phê', 'noun', 'Prendo un caffè espresso al bar.', 'Tôi gọi một ly espresso tại quán.', {
        imageUrl: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=400&auto=format&fit=crop&q=80'
      }),
      it('studiare', 'stu-dya-re', '/stuˈdja.re/', 'Học tập, nghiên cứu', 'verb', 'Mi piace studiare la lingua italiana.', 'Tôi thích học tiếng Ý.'),
      it('amore', 'a-mo-re', '/aˈmo.re/', 'Tình yêu', 'noun', "L'amore vince sempre.", 'Tình yêu luôn chiến thắng.'),
      it('tempo', 'tem-po', '/ˈtɛm.po/', 'Thời gian, thời tiết', 'noun', 'Il tempo passa veloce quando ci divertiamo.', 'Thời gian trôi nhanh khi chúng ta thấy vui.'),
      it('amico', 'a-mi-ko', '/aˈmi.ko/', 'Người bạn', 'noun', 'Incontro un amico vicino al parco.', 'Tôi gặp một người bạn gần công viên.'),
      it('parlare', 'par-la-re', '/parˈla.re/', 'Nói chuyện', 'verb', 'Voglio parlare italiano con più naturalezza.', 'Tôi muốn nói tiếng Ý tự nhiên hơn.'),
      it('ascoltare', 'as-kol-ta-re', '/as.kolˈta.re/', 'Lắng nghe', 'verb', 'È utile ascoltare la pronuncia ogni giorno.', 'Nghe phát âm mỗi ngày rất có ích.'),
      it('capire', 'ka-pi-re', '/kaˈpi.re/', 'Hiểu', 'verb', 'Adesso riesco a capire quasi tutto il dialogo.', 'Bây giờ tôi có thể hiểu gần hết đoạn hội thoại.'),
      it('abitudine', 'a-bi-tu-di-ne', '/a.biˈtu.di.ne/', 'Thói quen', 'noun', 'Ripassare dieci carte è una splendida abitudine.', 'Ôn mười thẻ mỗi ngày là một thói quen tuyệt vời.'),
      it('importante', 'im-por-tan-te', '/im.porˈtan.te/', 'Quan trọng', 'adjective', 'La costanza è la chiave più importante.', 'Sự kiên trì là chìa khóa quan trọng nhất.'),
      it('semplice', 'sem-pli-che', '/ˈsem.pli.tʃe/', 'Đơn giản', 'adjective', 'Questa tecnica rende tutto molto semplice.', 'Kỹ thuật này làm mọi thứ trở nên rất đơn giản.'),
      it('sempre', 'sem-pre', '/ˈsɛm.pre/', 'Luôn luôn', 'adverb', 'Porto sempre con me le mie schede di studio.', 'Tôi luôn mang theo bộ thẻ học của mình.'),
      it('parola', 'pa-ro-la', '/paˈrɔ.la/', 'Từ vựng, lời nói', 'noun', 'Ogni parola nuova arricchisce il nostro pensiero.', 'Mỗi từ mới làm phong phú thêm suy nghĩ của chúng ta.')
    ]
  },
  {
    id: 'it-b1',
    cefr: 'B1',
    title: 'B1 — Đời sống & Xã hội Ý',
    description: '15 từ vựng trung cấp CILS B1 dùng trong giao tiếp sâu, công việc và kể chuyện.',
    items: [
      it('migliorare', 'mi-lyo-ra-re', '/miʎ.ʎoˈra.re/', 'Cải thiện, nâng cao', 'verb', 'Puoi migliorare rapidamente leggendo brevi racconti.', 'Bạn có thể tiến bộ nhanh nhờ đọc truyện ngắn.'),
      it('raggiungere', 'rad-jun-je-re', '/radˈdʒun.dʒe.re/', 'Đạt được (mục tiêu)', 'verb', 'Con impegno costante puoi raggiungere il livello B2.', 'Với nỗ lực đều đặn bạn có thể đạt trình độ B2.'),
      it('concentrazione', 'kon-chen-tra-tsyo-ne', '/kon.tʃen.tratˈtsjo.ne/', 'Sự tập trung', 'noun', 'La modalità focus protegge la tua concentrazione.', 'Chế độ tập trung bảo vệ sự chú tâm của bạn.'),
      it('memoria', 'me-mo-rya', '/meˈmɔ.rja/', 'Trí nhớ', 'noun', 'Il ripasso spaziato rafforza la memoria a lungo termine.', 'Ôn tập ngắt quãng củng cố trí nhớ dài hạn.'),
      it('impegno', 'im-pe-nyo', '/imˈpeɲ.ɲo/', 'Sự cam kết, nỗ lực', 'noun', 'Basta un piccolo impegno quotidiano per vedere risultati.', 'Chỉ cần một cam kết nhỏ hằng ngày là thấy kết quả.'),
      it('fiducia', 'fi-du-cha', '/fiˈdu.tʃa/', 'Sự tự tin, tin cậy', 'noun', 'Praticare ad alta voce costruisce vera fiducia.', 'Luyện nói thành tiếng xây dựng sự tự tin thực sự.'),
      it('consiglio', 'kon-si-lyo', '/konˈsiʎ.ʎo/', 'Lời khuyên', 'noun', 'Accetto volentieri un consiglio sulla pronuncia.', 'Tôi rất sẵn lòng nhận lời khuyên về phát âm.'),
      it('progetto', 'pro-jet-to', '/proˈdʒɛt.to/', 'Dự án', 'noun', 'Questo progetto rende lo studio molto più fluido.', 'Dự án này khiến việc học mượt mà hơn hẳn.'),
      it('occasione', 'ok-ka-zyo-ne', '/ok.kaˈzjo.ne/', 'Cơ hội, dịp', 'noun', 'Ogni viaggio offre una splendida occasione per praticare.', 'Mỗi chuyến đi đều mang lại dịp tuyệt vời để thực hành.'),
      it('esperienza', 'es-pe-ryen-tsa', '/es.peˈrjɛn.tsa/', 'Kinh nghiệm, trải nghiệm', 'noun', 'Imparare una nuova lingua cambia la nostra esperienza.', 'Học ngôn ngữ mới thay đổi trải nghiệm sống của ta.'),
      it('ricordare', 'ri-kor-da-re', '/ri.korˈda.re/', 'Nhớ lại, ghi nhớ', 'verb', 'Le immagini mentali aiutano a ricordare meglio.', 'Hình ảnh liên tưởng giúp ghi nhớ tốt hơn.'),
      it('condividere', 'kon-di-vi-de-re', '/kon.diˈvi.de.re/', 'Chia sẻ', 'verb', 'È bello condividere storie e frasi autentiche.', 'Thật tuyệt khi chia sẻ câu chuyện và câu mẫu chuẩn bản xứ.'),
      it('efficace', 'ef-fi-ka-che', '/ef.fiˈka.tʃe/', 'Hiệu quả', 'adjective', 'Questa strategia si dimostra davvero efficace.', 'Chiến lược này chứng tỏ cực kỳ hiệu quả.'),
      it('sicuro', 'si-ku-ro', '/siˈku.ro/', 'Chắc chắn, tự tin', 'adjective', 'Dopo un mese ti sentirai molto più sicuro.', 'Sau một tháng bạn sẽ cảm thấy tự tin hơn nhiều.'),
      it('curiosità', 'ku-ryo-zi-ta', '/ku.rjo.ziˈta/', 'Sự tò mò, ham khám phá', 'noun', 'La curiosità mantiene vivo il piacere di imparare.', 'Sự tò mò giữ cho niềm vui học tập luôn sống động.')
    ]
  },
  {
    id: 'it-b2c1',
    cefr: 'B2-C1',
    title: 'B2–C1 — Nghề nghiệp, Nghệ thuật & Tư duy Sâu',
    description: '20 từ vựng cao cấp CILS B2–C1 giúp diễn đạt tinh tế như người bản xứ.',
    items: [
      it('indispensabile', 'in-dis-pen-sa-bi-le', '/in.dis.penˈsa.bi.le/', 'Không thể thiếu', 'adjective', 'Il contesto reale è indispensabile per parlare bene.', 'Ngữ cảnh thực tế là yếu tố không thể thiếu để nói hay.', {
        collocations: ['essere indispensabile', 'strumento indispensabile']
      }),
      it('sfumatura', 'sfu-ma-tu-ra', '/sfu.maˈtu.ra/', 'Sắc thái tinh tế', 'noun', 'Leggere romanzi svela ogni sfumatura espressiva.', 'Đọc tiểu thuyết hé lộ từng sắc thái biểu cảm.'),
      it('resilienza', 're-zi-lyen-tsa', '/re.ziˈljɛn.tsa/', 'Sự kiên cường phục hồi', 'noun', 'La resilienza trasforma gli errori in punti di forza.', 'Sự kiên cường biến sai lầm thành điểm mạnh.'),
      it('consolidare', 'kon-so-li-da-re', '/kon.so.liˈda.re/', 'Củng cố bền vững', 'verb', 'Ripetere al momento giusto serve a consolidare i ricordi.', 'Ôn vào đúng thời điểm giúp củng cố ký ức.'),
      it('sfida', 'sfi-da', '/ˈsfi.da/', 'Thử thách', 'noun', 'Esprimersi con eleganza è una stimolante sfida.', 'Diễn đạt thanh lịch là một thử thách đầy cảm hứng.'),
      it('prospettiva', 'pros-pet-ti-va', '/pros.petˈti.va/', 'Góc nhìn, viễn cảnh', 'noun', 'Conoscere più lingue apre una prospettiva globale.', 'Biết nhiều ngôn ngữ mở ra góc nhìn toàn cầu.'),
      it('coerenza', 'ko-e-ren-tsa', '/ko.eˈrɛn.tsa/', 'Sự mạch lạc, nhất quán', 'noun', 'La coerenza logica rende convincente ogni discorso.', 'Tính mạch lạc logic khiến mọi bài nói đều thuyết phục.'),
      it('sintetizzare', 'sin-te-tid-dza-re', '/sin.te.tidˈdza.re/', 'Tổng hợp, tóm lược', 'verb', 'È utile sintetizzare il brano con parole proprie.', 'Việc tóm lược đoạn văn bằng từ của chính mình rất hữu ích.'),
      it('eccellere', 'et-chel-le-re', '/etˈtʃɛl.le.re/', 'Xuất sắc vượt trội', 'verb', 'La cura dei dettagli permette di eccellere nella scrittura.', 'Sự tỉ mỉ giúp đạt trình độ xuất sắc khi viết.'),
      it('approfondire', 'ap-pro-fon-di-re', '/ap.pro.fonˈdi.re/', 'Đào sâu nghiên cứu', 'verb', 'Oggi desidero approfondire le espressioni idiomatiche.', 'Hôm nay tôi muốn đào sâu tìm hiểu các thành ngữ.'),
      it('padronanza', 'pa-dro-nan-tsa', '/pa.droˈnan.tsa/', 'Sự làm chủ thành thạo', 'noun', 'La padronanza lessicale nasce dalla lettura quotidiana.', 'Sự làm chủ từ vựng sinh ra từ việc đọc mỗi ngày.'),
      it('fluidità', 'flu-i-di-ta', '/flu.i.diˈta/', 'Sự lưu loát trôi chảy', 'noun', 'La fluidità migliora rapidamente con lo shadowing.', 'Độ trôi chảy cải thiện nhanh với phương pháp shadowing.'),
      it('autonomia', 'au-to-no-mi-a', '/au.to.noˈmi.a/', 'Sự tự chủ', 'noun', 'Un buon metodo sviluppa piena autonomia nello studio.', 'Phương pháp tốt phát triển sự tự chủ hoàn toàn khi học.'),
      it('arricchire', 'ar-rik-ki-re', '/ar.rikˈki.re/', 'Làm giàu thêm, làm phong phú', 'verb', 'Le metafore sanno arricchire qualsiasi conversazione.', 'Ẩn dụ biết cách làm phong phú mọi cuộc trò chuyện.'),
      it('immersione', 'im-mer-syo-ne', '/im.merˈsjo.ne/', 'Sự đắm mình hoàn toàn', 'noun', "L'immersione quotidiana educa subito l'orecchio.", 'Sự đắm mình mỗi ngày rèn luyện đôi tai tức thì.'),
      it('versatile', 'ver-sa-ti-le', '/verˈsa.ti.le/', 'Linh hoạt đa năng', 'adjective', 'Questo vocabolo è molto versatile sia al lavoro che fuori.', 'Từ này rất linh hoạt cả trong công việc lẫn đời sống.'),
      it('lungimirante', 'lun-ji-mi-ran-te', '/lun.dʒi.miˈran.te/', 'Có tầm nhìn xa', 'adjective', 'Investire dieci minuti al giorno è una scelta lungimirante.', 'Đầu tư mười phút mỗi ngày là lựa chọn có tầm nhìn xa.'),
      it('perseveranza', 'per-se-ve-ran-tsa', '/per.se.veˈran.tsa/', 'Sự kiên trì nhẫn nại', 'noun', 'La perseveranza premia chi non molla mai.', 'Sự kiên trì đền đáp xứng đáng cho người không bỏ cuộc.'),
      it('lucido', 'lu-chi-do', '/ˈlu.tʃi.do/', 'Minh mẫn, sáng suốt rõ ràng', 'adjective', 'Ha offerto un commento lucido e ben argomentato.', 'Cô ấy đưa ra nhận xét sáng suốt và lập luận chặt chẽ.'),
      it('trasversale', 'tras-ver-sa-le', '/tras.verˈsa.le/', 'Liên ngành, ứng dụng rộng rãi', 'adjective', 'La comunicazione chiara è una competenza trasversale.', 'Giao tiếp rõ ràng là kỹ năng nền tảng ứng dụng mọi lĩnh vực.')
    ]
  }
]

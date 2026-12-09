import type { VocabularyInput } from '../../types.ts'
import type { CourseDeck } from './en-courses.ts'

const ja = (
  term: string,
  phoneticReading: string,
  scriptType: string,
  ipa: string,
  meaningVi: string,
  partOfSpeech: string,
  sentenceJa: string,
  sentenceVi: string,
  opts?: {
    clozeAnswer?: string
    collocations?: string[]
    wordFamily?: string[]
    mnemonicNote?: string
    imageUrl?: string
  }
): VocabularyInput => {
  const answer = opts?.clozeAnswer || term
  const hasMatch = sentenceJa.includes(answer)
  const clozeSentenceEn = hasMatch ? sentenceJa.replace(answer, '________') : null
  return {
    term,
    language: 'ja',
    phoneticReading,
    scriptType,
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
            sentenceEn: sentenceJa,
            sentenceVi,
            clozeSentenceEn,
            clozeAnswer: hasMatch ? answer : null,
            clozeConfirmed: hasMatch
          }
        ]
      }
    ]
  }
}

export const JA_COURSES: CourseDeck[] = [
  {
    id: 'ja-n5',
    cefr: 'A1-A2',
    title: 'A1 (JLPT N5) — Nền tảng Kanji & Đời sống',
    description: '15 từ vựng N5 thiết yếu kèm Kanji, Furigana & câu ví dụ giao tiếp.',
    items: [
      ja('猫', 'ねこ (neko)', 'Kanji', '/ne̞ko̞/', 'Con mèo', 'noun', 'あそこに白い猫がいます。', 'Ở đằng kia có một con mèo màu trắng.', {
        imageUrl: 'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=400&auto=format&fit=crop&q=80'
      }),
      ja('水', 'みず (mizu)', 'Kanji', '/mi.zɯᵝ/', 'Nước (uống)', 'noun', '水を一杯ください。', 'Làm ơn cho tôi một cốc nước.', {
        imageUrl: 'https://images.unsplash.com/photo-1548839140-29a749e1bc4e?w=400&auto=format&fit=crop&q=80'
      }),
      ja('食べる', 'たべる (taberu)', 'Kanji', '/ta.be̞.ɾɯᵝ/', 'Ăn', 'verb', '朝ご飯を食べます。', 'Tôi ăn bữa sáng.', { clozeAnswer: '食べ' }),
      ja('友達', 'ともだち (tomodachi)', 'Kanji', '/to̞.mo̞.da.t͡ɕi/', 'Bạn bè', 'noun', '友達と映画を見ました。', 'Tôi đã xem phim cùng bạn bè.'),
      ja('日本語', 'にほんご (nihongo)', 'Kanji', '/ɲi.ho̞ŋ.ɡo̞/', 'Tiếng Nhật', 'noun', '毎日日本語を勉強します。', 'Mỗi ngày tôi đều học tiếng Nhật.'),
      ja('ありがとう', 'arigatou', 'Hiragana', '/a.ɾi.ɡa.toː/', 'Cảm ơn', 'phrase', '毎日手伝ってくれてありがとう。', 'Cảm ơn bạn vì đã giúp đỡ mỗi ngày.'),
      ja('電車', 'でんしゃ (densha)', 'Kanji', '/deɴ.ɕa/', 'Tàu điện', 'noun', '電車で会社に行きます。', 'Tôi đi làm bằng tàu điện.', {
        imageUrl: 'https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=400&auto=format&fit=crop&q=80'
      }),
      ja('時間', 'じかん (jikan)', 'Kanji', '/d͡ʑi.kaɴ/', 'Thời gian, tiếng đồng hồ', 'noun', '今、時間が少しありますか。', 'Bây giờ bạn có chút thời gian không?'),
      ja('読む', 'よむ (yomu)', 'Kanji', '/jo̞.mɯᵝ/', 'Đọc', 'verb', '図書館で本を読みます。', 'Tôi đọc sách ở thư viện.', { clozeAnswer: '読み' }),
      ja('書く', 'かく (kaku)', 'Kanji', '/ka.kɯᵝ/', 'Viết', 'verb', 'ノートに新しい言葉を書きます。', 'Tôi viết từ mới vào sổ tay.', { clozeAnswer: '書き' }),
      ja('聞く', 'きく (kiku)', 'Kanji', '/ki.kɯᵝ/', 'Nghe, hỏi', 'verb', '毎朝ラジオを聞きます。', 'Mỗi sáng tôi đều nghe radio.', { clozeAnswer: '聞き' }),
      ja('先生', 'せんせい (sensei)', 'Kanji', '/seɴ.seː/', 'Giáo viên, thầy cô', 'noun', '田中先生はとても親切です。', 'Thầy Tanaka rất tốt bụng.'),
      ja('仕事', 'しごと (shigoto)', 'Kanji', '/ɕi.ɡo̞.to̞/', 'Công việc', 'noun', '今日の仕事はもう終わりました。', 'Công việc hôm nay đã xong rồi.'),
      ja('元気', 'げんき (genki)', 'Kanji', '/ɡeɴ.ki/', 'Khỏe mạnh, tràn đầy năng lượng', 'adjective', 'お元気ですか。はい、元気です。', 'Bạn có khỏe không? Vâng, tôi khỏe.'),
      ja('好き', 'すき (suki)', 'Kanji', '/sɯᵝ.ki/', 'Thích', 'adjective', '私は日本料理が好きです。', 'Tôi thích ẩm thực Nhật Bản.')
    ]
  },
  {
    id: 'ja-n4',
    cefr: 'A1-A2',
    title: 'A2 (JLPT N4) — Giao tiếp & Công việc Cơ bản',
    description: '15 từ N4 giúp bạn diễn đạt kế hoạch, thói quen, lý do và giao tiếp nơi công sở.',
    items: [
      ja('約束', 'やくそく (yakusoku)', 'Kanji', '/ja.kɯᵝ.so̞.kɯᵝ/', 'Lời hứa, cuộc hẹn', 'noun', '友達との約束を忘れません。', 'Tôi không quên cuộc hẹn với bạn.', {
        collocations: ['約束を守る (giữ lời hứa)']
      }),
      ja('準備', 'じゅんび (junbi)', 'Kanji', '/d͡ʑɯɴ.bi/', 'Chuẩn bị', 'noun', '会議の準備がもうできました。', 'Việc chuẩn bị cho cuộc họp đã xong.'),
      ja('習慣', 'しゅうかん (shuukan)', 'Kanji', '/ɕɯː.kaɴ/', 'Thói quen', 'noun', '朝十分復習するのがいい習慣です。', 'Ôn tập mười phút buổi sáng là thói quen tốt.'),
      ja('説明', 'せつめい (setsumei)', 'Kanji', '/se̞.tsɯᵝ.meː/', 'Giải thích', 'noun', 'もう一度ゆっくり説明してください。', 'Xin hãy giải thích chậm lại một lần nữa.'),
      ja('意味', 'いみ (imi)', 'Kanji', '/i.mi/', 'Ý nghĩa', 'noun', 'この漢字の意味を調べました。', 'Tôi đã tra nghĩa của chữ Kanji này.'),
      ja('経験', 'けいけん (keiken)', 'Kanji', '/keː.keɴ/', 'Kinh nghiệm, trải nghiệm', 'noun', '日本での生活はとてもいい経験でした。', 'Cuộc sống ở Nhật là trải nghiệm rất tuyệt.'),
      ja('続ける', 'つづける (tsuzukeru)', 'Kanji', '/tsɯᵝ.zɯᵝ.ke̞.ɾɯᵝ/', 'Tiếp tục, duy trì', 'verb', '毎日少しずつ続けることが大切です。', 'Duy trì từng chút mỗi ngày rất quan trọng.', { clozeAnswer: '続け' }),
      ja('覚える', 'おぼえる (oboeru)', 'Kanji', '/o̞.bo̞.e̞.ɾɯᵝ/', 'Ghi nhớ, thuộc lòng', 'verb', '例文と一緒に言葉を覚えます。', 'Tôi ghi nhớ từ vựng cùng với câu ví dụ.', { clozeAnswer: '覚え' }),
      ja('忘れる', 'わすれる (wasureru)', 'Kanji', '/wa.sɯᵝ.ɾe̞.ɾɯᵝ/', 'Quên', 'verb', '復習しないとすぐ忘れてしまいます。', 'Nếu không ôn lại thì sẽ quên mất ngay.', { clozeAnswer: '忘れ' }),
      ja('選ぶ', 'えらぶ (erabu)', 'Kanji', '/e̞.ɾa.bɯᵝ/', 'Lựa chọn', 'verb', '自分のレベルに合うコースを選びます。', 'Tôi chọn khóa học phù hợp với trình độ mình.', { clozeAnswer: '選び' }),
      ja('調べる', 'しらべる (shiraberu)', 'Kanji', '/ɕi.ɾa.be̞.ɾɯᵝ/', 'Tra cứu, tìm hiểu', 'verb', 'わからない言葉を辞書で調べます。', 'Tôi tra từ chưa biết bằng từ điển.', { clozeAnswer: '調べ' }),
      ja('簡単', 'かんたん (kantan)', 'Kanji', '/kaɴ.taɴ/', 'Đơn giản, dễ dàng', 'adjective', 'このアプリの使い方はとても簡単です。', 'Cách dùng ứng dụng này rất đơn giản.'),
      ja('大切', 'たいせつ (taisetsu)', 'Kanji', '/ta.i.se̞.tsɯᵝ/', 'Quan trọng, quý giá', 'adjective', '毎日の復習時間を大切にしています。', 'Tôi trân trọng thời gian ôn tập mỗi ngày.'),
      ja('必要', 'ひつよう (hitsuyou)', 'Kanji', '/çi.tsɯᵝ.joː/', 'Cần thiết', 'adjective', '会話には語彙力が必要です。', 'Để hội thoại cần có vốn từ vựng.'),
      ja('気持ち', 'きもち (kimochi)', 'Kanji', '/ki.mo̞.t͡ɕi/', 'Tâm trạng, cảm giác', 'noun', '目標を達成してとてもいい気持ちです。', 'Đạt mục tiêu xong tâm trạng thật tuyệt.')
    ]
  },
  {
    id: 'ja-n3',
    cefr: 'B1',
    title: 'B1 (JLPT N3) — Trung cấp & Xã hội Nhật Bản',
    description: '15 từ vựng N3 thường gặp trong đọc hiểu, hội thoại tự nhiên và môi trường làm việc.',
    items: [
      ja('復習', 'ふくしゅう (fukushuu)', 'Kanji', '/ɸɯᵝ.kɯᵝ.ɕɯː/', 'Ôn tập lại', 'noun', 'ゴールデンタイムに復習すると記憶に残ります。', 'Ôn vào thời điểm vàng sẽ khắc sâu vào trí nhớ.', {
        collocations: ['予習と復習 (chuẩn bị trước & ôn lại)']
      }),
      ja('記憶', 'きおく (kioku)', 'Kanji', '/ki.o̞.kɯᵝ/', 'Trí nhớ, ký ức', 'noun', '長期記憶に残すために声に出して読みます。', 'Tôi đọc thành tiếng để đưa vào trí nhớ dài hạn.'),
      ja('表現', 'ひょうげん (hyougen)', 'Kanji', '/çoː.ɡeɴ/', 'Cách diễn đạt, biểu hiện', 'noun', '自然な日本語の表現を身につけたいです。', 'Tôi muốn nắm vững cách diễn đạt tiếng Nhật tự nhiên.'),
      ja('確認', 'かくにん (kakunin)', 'Kanji', '/ka.kɯᵝ.ɲiɴ/', 'Xác nhận, kiểm tra lại', 'noun', 'メールを送る前に内容を確認してください。', 'Hãy kiểm tra lại nội dung trước khi gửi email.'),
      ja('集中', 'しゅうちゅう (shuuchuu)', 'Kanji', '/ɕɯː.t͡ɕɯː/', 'Tập trung', 'noun', '静かな環境で集中して勉強しましょう。', 'Hãy tập trung học trong môi trường yên tĩnh.'),
      ja('努力', 'どりょく (doryoku)', 'Kanji', '/do̞.ɾjo̞.kɯᵝ/', 'Nỗ lực, cố gắng', 'noun', '毎日の小さな努力が大きな結果につながります。', 'Nỗ lực nhỏ mỗi ngày dẫn tới kết quả lớn.'),
      ja('成長', 'せいちょう (seichou)', 'Kanji', '/seː.t͡ɕoː/', 'Trưởng thành, phát triển', 'noun', '一ヶ月前の自分より確実に成長しています。', 'Bạn chắc chắn đã tiến bộ hơn chính mình một tháng trước.'),
      ja('影響', 'えいきょう (eikyou)', 'Kanji', '/eː.kjoː/', 'Ảnh hưởng, tác động', 'noun', '睡眠不足は記憶力に悪い影響を与えます。', 'Thiếu ngủ gây ảnh hưởng xấu tới trí nhớ.'),
      ja('改善', 'かいぜん (kaizen)', 'Kanji', '/ka.i.zeɴ/', 'Cải thiện, cải tiến', 'noun', '発音を改善するために録音して聞き直します。', 'Để cải thiện phát âm, tôi ghi âm và nghe lại.'),
      ja('解決', 'かいけつ (kaiketsu)', 'Kanji', '/ka.i.ke̞.tsɯᵝ/', 'Giải quyết', 'noun', '苦手な単語の問題を少しずつ解決しましょう。', 'Hãy giải quyết dần vấn đề với các từ khó nhớ.'),
      ja('理解', 'りかい (rikai)', 'Kanji', '/ɾi.ka.i/', 'Thấu hiểu, nắm bắt', 'noun', '文脈の中で意味を理解するのが一番です。', 'Hiểu nghĩa trong ngữ cảnh là tốt nhất.'),
      ja('比較', 'ひかく (hikaku)', 'Kanji', '/çi.ka.kɯᵝ/', 'So sánh', 'noun', '二つの表現の違いを比較してみましょう。', 'Hãy thử so sánh sự khác nhau giữa hai cách diễn đạt.'),
      ja('達成', 'たっせい (tassei)', 'Kanji', '/ta.s.seː/', 'Đạt được (mục tiêu)', 'noun', '今日の学習目標を無事に達成しました。', 'Tôi đã hoàn thành mục tiêu học hôm nay.'),
      ja('工夫', 'くふう (kufuu)', 'Kanji', '/kɯᵝ.ɸɯː/', 'Sáng kiến, tìm tòi cách hay', 'noun', '覚えやすいように自分なりの工夫をしています。', 'Tôi tự nghĩ cách riêng để ghi nhớ dễ dàng hơn.'),
      ja('自信', 'じしん (jishin)', 'Kanji', '/d͡ʑi.ɕiɴ/', 'Sự tự tin', 'noun', '毎日練習すれば話す自信がついてきます。', 'Luyện tập mỗi ngày sẽ giúp bạn có thêm tự tin khi nói.')
    ]
  },
  {
    id: 'ja-n2n1',
    cefr: 'B2-C1',
    title: 'B2–C1 (JLPT N2–N1) — Cao cấp, Báo chí & Kinh doanh',
    description: '15 từ vựng học thuật & kinh doanh N2–N1 dùng trong báo chí, hội thảo và viết luận.',
    items: [
      ja('効率化', 'こうりつか (kouritsuka)', 'Kanji', '/koː.ɾi.tsɯᵝ.ka/', 'Tối ưu hóa hiệu suất', 'noun', '間隔反復により語彙学習の効率化が進みます。', 'Lặp lại ngắt quãng giúp tối ưu hóa việc học từ vựng.', {
        collocations: ['業務の効率化 (tối ưu hóa nghiệp vụ)']
      }),
      ja('定着', 'ていちゃく (teichaku)', 'Kanji', '/teː.t͡ɕa.kɯᵝ/', 'Bén rễ, khắc sâu ổn định', 'noun', '音声と例文を組み合わせると語彙が定着しやすい。', 'Kết hợp âm thanh và câu ví dụ giúp từ vựng dễ khắc sâu.'),
      ja('把握', 'はあく (haaku)', 'Kanji', '/ha.a.kɯᵝ/', 'Nắm bắt chính xác toàn diện', 'noun', 'まず全体の文脈を把握してから細部を読みます。', 'Trước tiên nắm bắt ngữ cảnh tổng thể rồi mới đọc chi tiết.'),
      ja('本質', 'ほんしつ (honshitsu)', 'Kanji', '/hoɴ.ɕi.tsɯᵝ/', 'Bản chất cốt lõi', 'noun', '暗記ではなく言葉の本質的なニュアンスを学びます。', 'Không học vẹt mà học sắc thái bản chất của ngôn từ.'),
      ja('曖昧', 'あいまい (aimai)', 'Kanji', '/a.i.ma.i/', 'Mơ hồ, không rõ ràng', 'adjective', '意味が曖昧な単語はすぐフラッシュカードで確認します。', 'Từ nào nghĩa còn mơ hồ thì kiểm tra ngay bằng flashcard.'),
      ja('継続', 'けいぞく (keizoku)', 'Kanji', '/keː.zo̞.kɯᵝ/', 'Duy trì liên tục', 'noun', '語学学習において最も重要なのは日々の継続だ。', 'Trong học ngoại ngữ, điều quan trọng nhất là duy trì mỗi ngày.', {
        collocations: ['継続は力なり (kiên trì là sức mạnh)']
      }),
      ja('柔軟', 'じゅうなん (juunan)', 'Kanji', '/d͡ʑɯː.naɴ/', 'Linh hoạt, mềm dẻo', 'adjective', 'スケジュールに合わせて柔軟に学習量を調整する。', 'Điều chỉnh lượng học linh hoạt theo lịch trình.'),
      ja('貢献', 'こうけん (kouken)', 'Kanji', '/koː.keɴ/', 'Đóng góp, cống hiến', 'noun', '多言語の習得は国際的なチームへの貢献につながる。', 'Thành thạo đa ngôn ngữ giúp đóng góp cho đội ngũ quốc tế.'),
      ja('顕著', 'けんちょ (kencho)', 'Kanji', '/keɴ.t͡ɕo̞/', 'Rõ rệt, nổi bật đáng kể', 'adjective', '一ヶ月続けるとリスニング力の向上が顕著に現れる。', 'Duy trì một tháng sẽ thấy kỹ năng nghe tiến bộ rõ rệt.'),
      ja('促進', 'そくしん (sokushin)', 'Kanji', '/so̞.kɯᵝ.ɕiɴ/', 'Thúc đẩy, xúc tiến', 'noun', '声に出す練習は記憶の定着を促進する効果がある。', 'Luyện nói thành tiếng có tác dụng thúc đẩy sự ghi nhớ.'),
      ja('克服', 'こくふく (kokufuku)', 'Kanji', '/ko̞.kɯᵝ.ɸɯᵝ.kɯᵝ/', 'Khắc phục, vượt qua', 'noun', '集中練習によって苦手な漢字を完全に克服した。', 'Nhờ luyện tập tập trung mà tôi đã khắc phục hoàn toàn chữ Kanji yếu.'),
      ja('不可欠', 'ふかけつ (fukaketsu)', 'Kanji', '/ɸɯᵝ.ka.ke̞.tsɯᵝ/', 'Không thể thiếu', 'adjective', '自然な会話力を身につけるには実践が不可欠だ。', 'Để có khả năng giao tiếp tự nhiên, thực hành là không thể thiếu.'),
      ja('蓄積', 'ちくせき (chikuseki)', 'Kanji', '/t͡ɕi.kɯᵝ.se̞.ki/', 'Tích lũy', 'noun', '毎日の小さな知識の蓄積が確かな実力になる。', 'Sự tích lũy kiến thức nhỏ mỗi ngày sẽ trở thành thực lực vững vàng.'),
      ja('洞察', 'どうさつ (dousatsu)', 'Kanji', '/doː.sa.tsɯᵝ/', 'Sự thấu hiểu sâu sắc, nhìn thấu', 'noun', '読書を通じて文化に対する深い洞察を得た。', 'Thông qua việc đọc sách tôi có được hiểu biết sâu sắc về văn hóa.'),
      ja('網羅', 'もうら (moura)', 'Kanji', '/moː.ɾa/', 'Bao quát đầy đủ toàn diện', 'noun', 'この教材は初級から上級までの重要語彙を網羅している。', 'Giáo trình này bao quát đầy đủ từ vựng trọng tâm từ sơ cấp tới cao cấp.')
    ]
  }
]

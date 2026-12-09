import type { VocabularyInput } from '../../types.ts'

export type CefrLevelTag = 'A1-A2' | 'B1' | 'B2' | 'C1' | 'B2-C1'

export interface CourseDeck {
  id: string
  cefr: CefrLevelTag
  title: string
  description: string
  items: VocabularyInput[]
}

const w = (
  term: string,
  ipa: string,
  meaningVi: string,
  partOfSpeech: string,
  sentenceEn: string,
  sentenceVi: string,
  opts?: {
    collocations?: string[]
    wordFamily?: string[]
    mnemonicNote?: string
    imageUrl?: string
  }
): VocabularyInput => {
  const safe = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const re = new RegExp(`\\b${safe}\\b`, 'i')
  const hasMatch = re.test(sentenceEn)
  const clozeSentenceEn = hasMatch ? sentenceEn.replace(re, '________') : null
  const matchedWord = hasMatch ? sentenceEn.match(re)?.[0] || term : null
  return {
    term,
    language: 'en',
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
            sentenceEn,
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

export const EN_COURSES: CourseDeck[] = [
  {
    id: 'en-a2',
    cefr: 'A1-A2',
    title: 'A2 — Giao tiếp Hằng ngày Cốt lõi',
    description: '15 từ vựng thiết yếu cho hội thoại sinh hoạt, di chuyển và cảm xúc.',
    items: [
      w('resilient', '/rɪˈzɪl.i.ənt/', 'Kiên cường, phục hồi nhanh', 'adjective', 'She remained resilient in the face of adversity.', 'Cô ấy vẫn kiên cường khi đối mặt nghịch cảnh.', {
        collocations: ['remain resilient', 'resilient mindset'],
        wordFamily: ['resilience (n)', 'resiliently (adv)'],
        mnemonicNote: 're- (bật lại) + silire (nhảy) -> ngã rồi bật dậy ngay.',
        imageUrl: 'https://images.unsplash.com/photo-1448375240586-882707db888b?w=400&auto=format&fit=crop&q=80'
      }),
      w('schedule', '/ˈskedʒ.uːl/', 'Lịch trình, kế hoạch thời gian', 'noun', 'I always review twenty cards on my morning schedule.', 'Tôi luôn ôn hai mươi thẻ theo lịch trình buổi sáng.', {
        collocations: ['tight schedule', 'ahead of schedule'],
        wordFamily: ['scheduled (adj)', 'reschedule (v)']
      }),
      w('habit', '/ˈhæb.ɪt/', 'Thói quen', 'noun', 'Studying ten words a day is a rewarding habit.', 'Học mười từ mỗi ngày là một thói quen đáng giá.', {
        collocations: ['daily habit', 'break a habit', 'form a habit'],
        wordFamily: ['habitual (adj)']
      }),
      w('recommend', '/ˌrek.əˈmend/', 'Gợi ý, khuyên dùng', 'verb', 'Can you recommend a peaceful café for reading?', 'Bạn có thể gợi ý một quán cà phê yên tĩnh để đọc sách không?', {
        collocations: ['highly recommend', 'recommend doing sth'],
        wordFamily: ['recommendation (n)']
      }),
      w('affordable', '/əˈfɔːr.də.bəl/', 'Giá cả phải chăng', 'adjective', 'This neighborhood offers affordable apartments near the station.', 'Khu này có nhiều căn hộ giá phải chăng gần ga.', {
        collocations: ['affordable price', 'affordable housing'],
        wordFamily: ['afford (v)', 'affordability (n)']
      }),
      w('convenient', '/kənˈviː.ni.ənt/', 'Tiện lợi, thuận tiện', 'adjective', 'Reviewing flashcards on the train is super convenient.', 'Ôn flashcard trên tàu điện vô cùng tiện lợi.', {
        collocations: ['at your convenience', 'convenient location'],
        wordFamily: ['convenience (n)', 'inconvenient (adj)']
      }),
      w('patient', '/ˈpeɪ.ʃənt/', 'Kiên nhẫn', 'adjective', 'Be patient with yourself when learning difficult idioms.', 'Hãy kiên nhẫn với bản thân khi học thành ngữ khó.', {
        collocations: ['be patient with', 'patient listener'],
        wordFamily: ['patience (n)', 'patiently (adv)']
      }),
      w('curious', '/ˈkjʊr.i.əs/', 'Tò mò, ham học hỏi', 'adjective', 'Curious learners notice natural phrases everywhere.', 'Người học tò mò nhận ra cụm từ tự nhiên ở khắp nơi.', {
        collocations: ['curious about', 'insatiably curious'],
        wordFamily: ['curiosity (n)', 'curiously (adv)']
      }),
      w('reliable', '/rɪˈlaɪ.ə.bəl/', 'Đáng tin cậy', 'adjective', 'She is a reliable teammate who never misses deadlines.', 'Cô ấy là đồng đội đáng tin cậy không bao giờ trễ hạn.', {
        collocations: ['reliable source', 'highly reliable'],
        wordFamily: ['rely (v)', 'reliability (n)']
      }),
      w('achieve', '/əˈtʃiːv/', 'Đạt được, hoàn thành', 'verb', 'Consistent practice helps you achieve fluency steadily.', 'Luyện tập đều đặn giúp bạn đạt được sự lưu loát vững chắc.', {
        collocations: ['achieve a goal', 'achieve mastery'],
        wordFamily: ['achievement (n)', 'achievable (adj)']
      }),
      w('concentrate', '/ˈkɒn.sən.treɪt/', 'Tập trung cao độ', 'verb', 'Turn off notifications so you can concentrate deeply.', 'Hãy tắt thông báo để bạn có thể tập trung sâu.', {
        collocations: ['concentrate on', 'deep concentration'],
        wordFamily: ['concentration (n)', 'concentrated (adj)']
      }),
      w('familiar', '/fəˈmɪl.i.ər/', 'Quen thuộc', 'adjective', 'That melody sounds strangely familiar to me.', 'Giai điệu đó nghe quen thuộc đến lạ với tôi.', {
        collocations: ['familiar with', 'look familiar'],
        wordFamily: ['familiarity (n)', 'unfamiliar (adj)']
      }),
      w('grateful', '/ˈɡreɪt.fəl/', 'Biết ơn, cảm kích', 'adjective', 'I am deeply grateful for your honest feedback.', 'Tôi vô cùng biết ơn những góp ý thẳng thắn của bạn.', {
        collocations: ['deeply grateful', 'grateful for'],
        wordFamily: ['gratitude (n)', 'gratefully (adv)']
      }),
      w('hesitate', '/ˈhez.ɪ.teɪt/', 'Do dự, ngập ngừng', 'verb', 'Do not hesitate to speak aloud during shadowing practice.', 'Đừng ngần ngại nói to trong lúc luyện shadowing.', {
        collocations: ['hesitate to ask', 'without hesitation'],
        wordFamily: ['hesitation (n)', 'hesitant (adj)']
      }),
      w('improve', '/ɪmˈpruːv/', 'Cải thiện, nâng cao', 'verb', 'Listening daily will quickly improve your pronunciation.', 'Nghe mỗi ngày sẽ nhanh chóng cải thiện phát âm của bạn.', {
        collocations: ['steadily improve', 'room for improvement'],
        wordFamily: ['improvement (n)']
      })
    ]
  },
  {
    id: 'en-b1',
    cefr: 'B1',
    title: 'B1 — Công sở & TOEIC Thực chiến',
    description: '15 từ khóa năng suất, giao tiếp nhóm và xử lý công việc chuyên nghiệp.',
    items: [
      w('prioritize', '/praɪˈɒr.ɪ.taɪz/', 'Ưu tiên hàng đầu', 'verb', 'Always prioritize due words during your morning review.', 'Luôn ưu tiên các từ đến hạn trong lượt ôn buổi sáng.', {
        collocations: ['prioritize tasks', 'top priority'],
        wordFamily: ['priority (n)', 'prioritization (n)']
      }),
      w('streamline', '/ˈstriːm.laɪn/', 'Tinh gọn, hợp lý hóa', 'verb', 'We streamlined the workflow to save two hours daily.', 'Chúng tôi đã tinh gọn quy trình để tiết kiệm hai giờ mỗi ngày.', {
        collocations: ['streamline operations', 'streamlined design']
      }),
      w('milestone', '/ˈmaɪl.stəʊn/', 'Cột mốc quan trọng', 'noun', 'Reaching a 30-day streak is a proud milestone.', 'Đạt chuỗi 30 ngày là một cột mốc đáng tự hào.', {
        collocations: ['major milestone', 'reach a milestone'],
        imageUrl: 'https://images.unsplash.com/photo-1519834785169-98be25ec3f84?w=400&auto=format&fit=crop&q=80'
      }),
      w('collaborate', '/kəˈlæb.ə.reɪt/', 'Hợp tác, cộng tác', 'verb', 'Designers collaborate closely with engineers on every launch.', 'Nhà thiết kế hợp tác chặt chẽ với kỹ sư trong mọi đợt ra mắt.', {
        collocations: ['collaborate with', 'close collaboration'],
        wordFamily: ['collaboration (n)', 'collaborative (adj)']
      }),
      w('delegate', '/ˈdel.ɪ.ɡeɪt/', 'Ủy quyền, giao việc', 'verb', 'Effective leaders delegate routine tasks to focus on strategy.', 'Lãnh đạo hiệu quả giao việc thường nhật để tập trung chiến lược.', {
        collocations: ['delegate authority', 'delegate tasks'],
        wordFamily: ['delegation (n)']
      }),
      w('implement', '/ˈɪm.plɪ.ment/', 'Triển khai, thực thi', 'verb', 'The team will implement the new spacing rules tomorrow.', 'Nhóm sẽ triển khai quy tắc giãn cách mới vào ngày mai.', {
        collocations: ['implement a strategy', 'fully implemented'],
        wordFamily: ['implementation (n)']
      }),
      w('negotiate', '/nɪˈɡəʊ.ʃi.eɪt/', 'Đàm phán, thương lượng', 'verb', 'They learned to negotiate fair contracts with global clients.', 'Họ học cách đàm phán hợp đồng công bằng với khách hàng toàn cầu.', {
        collocations: ['negotiate terms', 'win-win negotiation'],
        wordFamily: ['negotiation (n)', 'negotiable (adj)']
      }),
      w('deadline', '/ˈded.laɪn/', 'Hạn chót', 'noun', 'Breaking big goals into steps helps us meet every deadline.', 'Chia nhỏ mục tiêu giúp chúng tôi hoàn thành mọi hạn chót.', {
        collocations: ['meet a deadline', 'tight deadline']
      }),
      w('allocate', '/ˈæl.ə.keɪt/', 'Phân bổ (thời gian, ngân sách)', 'verb', 'Allocate fifteen minutes every evening to active recall.', 'Hãy phân bổ mười lăm phút mỗi tối cho việc gợi nhớ chủ động.', {
        collocations: ['allocate resources', 'allocate time'],
        wordFamily: ['allocation (n)']
      }),
      w('feasible', '/ˈfiː.zə.bəl/', 'Khả thi', 'adjective', 'With modular design, launching within two weeks is feasible.', 'Với thiết kế mô-đun, ra mắt trong hai tuần là khả thi.', {
        collocations: ['economically feasible', 'feasible plan'],
        wordFamily: ['feasibility (n)']
      }),
      w('evaluate', '/ɪˈvæl.ju.eɪt/', 'Đánh giá', 'verb', 'Weekly quizzes evaluate long-term retention accurately.', 'Bài kiểm tra tuần đánh giá chính xác khả năng nhớ dài hạn.', {
        collocations: ['evaluate performance', 'carefully evaluate'],
        wordFamily: ['evaluation (n)']
      }),
      w('momentum', '/məʊˈmen.təm/', 'Đà tiến triển, động lực', 'noun', 'Daily small wins build unstoppable learning momentum.', 'Chiến thắng nhỏ mỗi ngày tạo nên đà học tập không thể ngăn cản.', {
        collocations: ['gain momentum', 'maintain momentum'],
        imageUrl: 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=400&auto=format&fit=crop&q=80'
      }),
      w('productive', '/prəˈdʌk.tɪv/', 'Năng suất, hiệu quả', 'adjective', 'Short morning sessions are often the most productive.', 'Các phiên học ngắn buổi sáng thường đạt năng suất cao nhất.', {
        collocations: ['highly productive', 'productive meeting'],
        wordFamily: ['productivity (n)', 'produce (v)']
      }),
      w('consensus', '/kənˈsen.səs/', 'Sự đồng thuận', 'noun', 'After an hour of debate, the board reached a clear consensus.', 'Sau một giờ thảo luận, hội đồng đạt được sự đồng thuận rõ ràng.', {
        collocations: ['reach a consensus', 'broad consensus']
      }),
      w('transparent', '/trænˈspær.ənt/', 'Minh bạch, rõ ràng', 'adjective', 'Clear metrics make user progress completely transparent.', 'Chỉ số rõ ràng giúp tiến độ người học hoàn toàn minh bạch.', {
        collocations: ['transparent process', 'radically transparent'],
        wordFamily: ['transparency (n)']
      })
    ]
  },
  {
    id: 'en-b2',
    cefr: 'B2',
    title: 'B2 — IELTS & Tư duy Phản biện',
    description: '18 từ vựng học thuật tần suất cao giúp viết & nói IELTS Band 7.0+.',
    items: [
      w('ubiquitous', '/juːˈbɪk.wɪ.təs/', 'Phổ biến khắp mọi nơi', 'adjective', 'Mobile apps have become ubiquitous in modern education.', 'Ứng dụng di động đã trở nên phổ biến khắp mọi nơi trong giáo dục hiện đại.', {
        collocations: ['become ubiquitous', 'ubiquitous presence'],
        wordFamily: ['ubiquity (n)'],
        mnemonicNote: 'ubique (tiếng Latin: ở mọi nơi) -> có mặt khắp nơi.'
      }),
      w('articulate', '/ɑːˈtɪk.jə.lət/', 'Diễn đạt rõ ràng, mạch lạc', 'verb', 'Reading broadly helps you articulate nuanced opinions.', 'Đọc rộng giúp bạn diễn đạt các quan điểm tinh tế một cách mạch lạc.', {
        collocations: ['articulate clearly', 'well-articulated'],
        wordFamily: ['articulation (n)', 'inarticulate (adj)']
      }),
      w('mitigate', '/ˈmɪt.ɪ.ɡeɪt/', 'Giảm thiểu, làm dịu bớt', 'verb', 'Spaced repetition helps mitigate the natural forgetting curve.', 'Lặp lại ngắt quãng giúp giảm thiểu đường cong quên lãng tự nhiên.', {
        collocations: ['mitigate risks', 'mitigate the impact'],
        wordFamily: ['mitigation (n)']
      }),
      w('exacerbate', '/ɪɡˈzæs.ə.beɪt/', 'Làm trầm trọng thêm', 'verb', 'Cramming before exams can exacerbate mental fatigue.', 'Nhồi nhét trước kỳ thi có thể làm trầm trọng thêm sự mệt mỏi tinh thần.', {
        collocations: ['exacerbate the problem', 'further exacerbated'],
        mnemonicNote: 'acer (cay đắng/gắt) -> khiến tình hình gắt hơn.'
      }),
      w('incentive', '/ɪnˈsen.tɪv/', 'Động lực, sự khích lệ', 'noun', 'Visual streaks provide a gentle incentive to return daily.', 'Chuỗi ngày trực quan tạo động lực nhẹ nhàng để quay lại mỗi ngày.', {
        collocations: ['financial incentive', 'strong incentive'],
        wordFamily: ['incentivize (v)']
      }),
      w('detrimental', '/ˌdet.rɪˈmen.təl/', 'Có hại, bất lợi', 'adjective', 'Skipping sleep is detrimental to memory consolidation.', 'Thiếu ngủ rất có hại cho quá trình củng cố trí nhớ.', {
        collocations: ['detrimental effect', 'detrimental to health'],
        wordFamily: ['detriment (n)']
      }),
      w('pragmatic', '/præɡˈmæt.ɪk/', 'Thực tế, thực dụng', 'adjective', 'Taking ten minutes daily is a pragmatic route to fluency.', 'Dành mười phút mỗi ngày là lộ trình thực tế để đạt sự lưu loát.', {
        collocations: ['pragmatic approach', 'pragmatic solution'],
        wordFamily: ['pragmatism (n)']
      }),
      w('inevitable', '/ɪnˈev.ɪ.tə.bəl/', 'Không thể tránh khỏi', 'adjective', 'Making mistakes is an inevitable part of speaking a new tongue.', 'Mắc lỗi là một phần tất yếu khi tập nói ngôn ngữ mới.', {
        collocations: ['virtually inevitable', 'inevitable consequence'],
        wordFamily: ['inevitably (adv)', 'inevitability (n)']
      }),
      w('ambiguous', '/æmˈbɪɡ.ju.əs/', 'Mơ hồ, đa nghĩa', 'adjective', 'Avoid ambiguous wording when writing academic essays.', 'Hãy tránh cách diễn đạt mơ hồ khi viết bài luận học thuật.', {
        collocations: ['ambiguous statement', 'deliberately ambiguous'],
        wordFamily: ['ambiguity (n)']
      }),
      w('profound', '/prəˈfaʊnd/', 'Sâu sắc, sâu rộng', 'adjective', 'Consistent reading creates a profound shift in vocabulary depth.', 'Đọc đều đặn tạo ra thay đổi sâu sắc về chiều sâu vốn từ.', {
        collocations: ['profound impact', 'profoundly grateful'],
        wordFamily: ['profoundly (adv)', 'profundity (n)']
      }),
      w('empirical', '/ɪmˈpɪr.ɪ.kəl/', 'Dựa trên thực nghiệm, bằng chứng', 'adjective', 'FSRS scheduling rests on strong empirical memory research.', 'Lập lịch FSRS dựa trên nghiên cứu trí nhớ thực nghiệm vững chắc.', {
        collocations: ['empirical evidence', 'empirical study']
      }),
      w('sustainable', '/səˈsteɪ.nə.bəl/', 'Bền vững, duy trì được lâu dài', 'adjective', 'Fifteen cards a day is a sustainable pace for busy workers.', 'Mười lăm thẻ mỗi ngày là nhịp độ bền vững cho người bận rộn.', {
        collocations: ['sustainable growth', 'sustainable habit'],
        wordFamily: ['sustain (v)', 'sustainability (n)']
      }),
      w('discrepancy', '/dɪˈskrep.ən.si/', 'Sự khác biệt, sai lệch', 'noun', 'Notice the discrepancy between passive reading and active speech.', 'Hãy chú ý khoảng cách giữa đọc thụ động và nói chủ động.', {
        collocations: ['wide discrepancy', 'explain the discrepancy']
      }),
      w('versatile', '/ˈvɜː.sə.taɪl/', 'Đa năng, linh hoạt', 'adjective', 'Get is one of the most versatile verbs in everyday English.', 'Get là một trong những động từ đa năng nhất trong tiếng Anh giao tiếp.', {
        collocations: ['versatile tool', 'remarkably versatile'],
        wordFamily: ['versatility (n)']
      }),
      w('plausible', '/ˈplɔː.zə.bəl/', 'Hợp lý, có vẻ đáng tin', 'adjective', 'Her explanation for the sudden drop sounded completely plausible.', 'Lời giải thích của cô ấy cho sự sụt giảm nghe hoàn toàn hợp lý.', {
        collocations: ['plausible explanation', 'economically plausible'],
        wordFamily: ['plausibility (n)']
      }),
      w('coherent', '/kəʊˈhɪə.rənt/', 'Mạch lạc, chặt chẽ', 'adjective', 'Transition phrases link your arguments into a coherent story.', 'Từ nối gắn kết các luận điểm thành một câu chuyện mạch lạc.', {
        collocations: ['coherent argument', 'clear and coherent'],
        wordFamily: ['coherence (n)']
      }),
      w('scrutinize', '/ˈskruː.tɪ.naɪz/', 'Xem xét kỹ lưỡng, soi xét', 'verb', 'Reviewers scrutinize data before publishing findings.', 'Các nhà thẩm định xem xét kỹ dữ liệu trước khi công bố kết quả.', {
        collocations: ['closely scrutinize', 'under scrutiny'],
        wordFamily: ['scrutiny (n)']
      }),
      w('compelling', '/kəmˈpel.ɪŋ/', 'Thuyết phục, hấp dẫn mạnh mẽ', 'adjective', 'She presented compelling evidence for spaced practice.', 'Cô ấy đưa ra bằng chứng đầy thuyết phục cho việc luyện tập ngắt quãng.', {
        collocations: ['compelling evidence', 'compelling story']
      })
    ]
  },
  {
    id: 'en-c1',
    cefr: 'C1',
    title: 'C1 — Học thuật, Điều hành & Diễn đạt Tinh tế',
    description: '18 từ vựng cấp độ C1 giúp diễn đạt sắc bén trong viết luận, thuyết trình & báo chí.',
    items: [
      w('serendipity', '/ˌser.ənˈdɪp.ə.ti/', 'Sự tình cờ may mắn bất ngờ', 'noun', 'Finding an insightful mentor was pure serendipity.', 'Gặp được người hướng dẫn sâu sắc quả là sự tình cờ may mắn.', {
        collocations: ['pure serendipity', 'happy serendipity'],
        wordFamily: ['serendipitous (adj)']
      }),
      w('ephemeral', '/ɪˈfem.ər.əl/', 'Phù du, ngắn ngủi thoáng qua', 'adjective', 'Without review, newly heard words remain ephemeral.', 'Nếu không ôn lại, những từ mới nghe sẽ chỉ thoáng qua nhanh chóng.', {
        collocations: ['ephemeral nature', 'ephemeral trend']
      }),
      w('nuance', '/ˈnjuː.ɑːns/', 'Sắc thái tinh tế', 'noun', 'Context reading reveals every subtle nuance of a word.', 'Đọc theo ngữ cảnh hé lộ từng sắc thái tinh tế của một từ.', {
        collocations: ['subtle nuance', 'grasp the nuances'],
        wordFamily: ['nuanced (adj)']
      }),
      w('juxtapose', '/ˌdʒʌk.stəˈpəʊz/', 'Đặt cạnh nhau để đối chiếu', 'verb', 'The essay juxtaposed traditional cramming with adaptive recall.', 'Bài luận đặt cách học nhồi truyền thống cạnh phương pháp gợi nhớ thích ứng.', {
        collocations: ['juxtapose ideas', 'striking juxtaposition'],
        wordFamily: ['juxtaposition (n)']
      }),
      w('corroborate', '/kəˈrɒb.ə.reɪt/', 'Củng cố, xác thực thêm (bằng chứng)', 'verb', 'Recent brain scans corroborate earlier theories of consolidation.', 'Các ảnh quét não gần đây xác thực thêm các giả thuyết củng cố trí nhớ trước đó.', {
        collocations: ['corroborate evidence', 'corroborate a claim'],
        wordFamily: ['corroboration (n)']
      }),
      w('dichotomy', '/daɪˈkɒt.ə.mi/', 'Sự phân đôi đối lập', 'noun', 'There is a false dichotomy between fun apps and serious study.', 'Có một sự phân đôi sai lầm giữa ứng dụng thú vị và học nghiêm túc.', {
        collocations: ['false dichotomy', 'sharp dichotomy']
      }),
      w('eloquent', '/ˈel.ə.kwənt/', 'Hùng hồn, truyền cảm, khéo nói', 'adjective', 'His eloquent speech inspired hundreds of young engineers.', 'Bài phát biểu hùng hồn của anh ấy truyền cảm hứng cho hàng trăm kỹ sư trẻ.', {
        collocations: ['eloquent speaker', 'eloquently put'],
        wordFamily: ['eloquence (n)', 'eloquently (adv)']
      }),
      w('unprecedented', '/ʌnˈpres.ɪ.den.tɪd/', 'Chưa từng có tiền lệ', 'adjective', 'AI tools create unprecedented access to personalized tutoring.', 'Công cụ AI mở ra cơ hội tiếp cận gia sư cá nhân chưa từng có.', {
        collocations: ['unprecedented scale', 'unprecedented speed']
      }),
      w('paradoxical', '/ˌpær.əˈdɒk.sɪ.kəl/', 'Nghịch lý nhưng có thật', 'adjective', 'It seems paradoxical that reviewing less often strengthens recall.', 'Nghe có vẻ nghịch lý khi ôn ít lần hơn lại giúp trí nhớ vững hơn.', {
        collocations: ['paradoxical effect', 'seemingly paradoxical'],
        wordFamily: ['paradox (n)', 'paradoxically (adv)']
      }),
      w('cognizant', '/ˈkɒɡ.nɪ.zənt/', 'Nhận thức rõ, ý thức được', 'adjective', 'Smart planners remain cognizant of daily cognitive limits.', 'Người lập kế hoạch thông minh luôn ý thức rõ giới hạn nhận thức hằng ngày.', {
        collocations: ['fully cognizant of'],
        mnemonicNote: 'cognition (nhận thức) -> cognizant = nhận biết rõ.'
      }),
      w('ameliorate', '/əˈmiː.li.ə.reɪt/', 'Cải thiện (tình huống xấu)', 'verb', 'Targeted drills help ameliorate stubborn pronunciation errors.', 'Bài tập nhắm trúng điểm yếu giúp cải thiện lỗi phát âm dai dẳng.', {
        collocations: ['ameliorate conditions', 'ameliorate the effects']
      }),
      w('catalyst', '/ˈkæt.əl.ɪst/', 'Chất xúc tác, nhân tố thúc đẩy', 'noun', 'Daily five-minute wins act as a catalyst for lifelong fluency.', 'Chiến thắng năm phút mỗi ngày đóng vai trò xúc tác cho sự lưu loát trọn đời.', {
        collocations: ['catalyst for change', 'act as a catalyst'],
        wordFamily: ['catalyze (v)']
      }),
      w('conducive', '/kənˈdjuː.sɪv/', 'Có lợi, tạo điều kiện thuận lợi', 'adjective', 'A distraction-free screen is highly conducive to deep focus.', 'Màn hình không xao nhãng rất thuận lợi cho sự tập trung sâu.', {
        collocations: ['conducive to learning', 'conducive environment']
      }),
      w('entrench', '/ɪnˈtrentʃ/', 'Khắc sâu, ăn sâu bền vững', 'verb', 'Spaced retrieval helps entrench idioms in procedural memory.', 'Gợi nhớ ngắt quãng giúp khắc sâu thành ngữ vào trí nhớ phản xạ.', {
        collocations: ['deeply entrenched', 'entrench habits'],
        wordFamily: ['entrenchment (n)']
      }),
      w('lucid', '/ˈluː.sɪd/', 'Minh bạch, sáng sủa dễ hiểu', 'adjective', 'She gave a lucid explanation of how spaced intervals work.', 'Cô ấy giải thích cực kỳ sáng rõ cách hoạt động của khoảng nghỉ ôn tập.', {
        collocations: ['lucid explanation', 'lucid writing'],
        wordFamily: ['lucidity (n)']
      }),
      w('pervasive', '/pəˈveɪ.sɪv/', 'Lan tỏa khắp nơi, sâu rộng', 'adjective', 'Digital distractions are pervasive unless managed intentionally.', 'Sự xao nhãng số hiện diện khắp nơi nếu không được kiểm soát có chủ đích.', {
        collocations: ['pervasive influence', 'become pervasive'],
        wordFamily: ['pervade (v)']
      }),
      w('synthesize', '/ˈsɪn.θə.saɪz/', 'Tổng hợp, kết hợp thành thể thống nhất', 'verb', 'Good readers synthesize ideas across multiple sources.', 'Người đọc giỏi tổng hợp ý tưởng từ nhiều nguồn khác nhau.', {
        collocations: ['synthesize information', 'synthesize findings'],
        wordFamily: ['synthesis (n)']
      }),
      w('tenacious', '/təˈneɪ.ʃəs/', 'Bền bỉ, ngoan cường không bỏ cuộc', 'adjective', 'Tenacious learners turn difficult words into effortless strengths.', 'Người học bền bỉ biến những từ khó nhằn thành điểm mạnh nhẹ nhàng.', {
        collocations: ['tenacious effort', 'tenaciously pursue'],
        wordFamily: ['tenacity (n)']
      })
    ]
  },
  {
    id: 'en-phrasal-b2c1',
    cefr: 'B2-C1',
    title: 'B2–C1 — Cụm động từ & Diễn đạt Bản xứ',
    description: '14 cụm động từ & idioms xuất hiện liên tục trong hội thoại bản xứ và IELTS Speaking.',
    items: [
      w('brush up on', '/brʌʃ ʌp ɒn/', 'Ôn lại, trau dồi lại kiến thức cũ', 'phrase', 'I need to brush up on my Spanish before flying to Madrid.', 'Tôi cần ôn lại tiếng Tây Ban Nha trước khi bay tới Madrid.', {
        collocations: ['brush up on skills', 'brush up on vocabulary']
      }),
      w('break down', '/breɪk daʊn/', 'Chia nhỏ, phân tích chi tiết', 'phrase', 'Break down complex sentences into memorable chunks.', 'Hãy chia nhỏ các câu phức tạp thành những cụm từ dễ nhớ.', {
        collocations: ['break down into steps', 'break down barriers']
      }),
      w('follow through', '/ˈfɒl.əʊ θruː/', 'Làm đến nơi đến chốn', 'phrase', 'Setting goals is easy, yet few people follow through consistently.', 'Đặt mục tiêu thì dễ, nhưng ít người kiên trì thực hiện đến cùng.', {
        collocations: ['follow through on promises', 'follow through with plans']
      }),
      w('zero in on', '/ˈzɪə.rəʊ ɪn ɒn/', 'Tập trung xoáy sâu vào trọng tâm', 'phrase', 'Leech filters let you zero in on words you frequently forget.', 'Bộ lọc từ hay quên giúp bạn tập trung xử lý đúng các từ hay sót.', {
        collocations: ['zero in on the root cause']
      }),
      w('pick up', '/pɪk ʌp/', 'Học lỏm, tiếp thu tự nhiên', 'phrase', 'You can pick up natural rhythm simply by shadowing podcasts.', 'Bạn có thể tiếp thu nhịp điệu tự nhiên chỉ qua việc nhại theo podcast.', {
        collocations: ['pick up a language', 'pick up the pace']
      }),
      w('iron out', '/ˈaɪ.ən aʊt/', 'Giải quyết êm xuôi các vướng mắc nhỏ', 'phrase', 'A few pronunciation drills helped iron out her consonant slips.', 'Vài lượt luyện phát âm đã giúp cô ấy sửa dứt điểm lỗi phụ âm.', {
        collocations: ['iron out differences', 'iron out bugs']
      }),
      w('keep up with', '/kiːp ʌp wɪð/', 'Theo kịp tiến độ', 'phrase', 'Five minutes at lunch helps me keep up with daily reviews.', 'Năm phút giờ nghỉ trưa giúp tôi theo kịp lịch ôn hằng ngày.', {
        collocations: ['keep up with trends', 'keep up with reviews']
      }),
      w('sink in', '/sɪŋk ɪn/', 'Thấm dần vào đầu, hiểu thấu', 'phrase', 'Give new phrases a night of sleep to truly sink in.', 'Hãy cho các cụm từ mới một giấc ngủ đêm để thực sự ngấm sâu.', {
        collocations: ['let the lesson sink in']
      }),
      w('step back', '/step bæk/', 'Lùi lại một bước để nhìn toàn cảnh', 'phrase', 'Step back every Sunday to inspect your memory heatmap.', 'Hãy lùi lại mỗi Chủ nhật để xem toàn cảnh bản đồ nhiệt trí nhớ.', {
        collocations: ['step back and reflect']
      }),
      w('carry on', '/ˈkær.i ɒn/', 'Tiếp tục kiên trì bước tới', 'phrase', 'Even when a streak breaks, carry on with calm determination.', 'Ngay cả khi chuỗi bị gián đoạn, hãy tiếp tục với sự điềm tĩnh.', {
        collocations: ['carry on regardless', 'carry on studying']
      }),
      w('figure out', '/ˈfɪɡ.ər aʊt/', 'Tìm ra lời giải, ngộ ra', 'phrase', 'Use context clues to figure out unfamiliar words while reading.', 'Hãy dùng manh mối ngữ cảnh để đoán từ lạ trong lúc đọc.', {
        collocations: ['figure out how', 'figure out the meaning']
      }),
      w('draw on', '/drɔː ɒn/', 'Vận dụng, khai thác vốn sẵn có', 'phrase', 'Fluent speakers draw on rich collocations automatically.', 'Người nói lưu loát tự động vận dụng kho cụm từ phong phú.', {
        collocations: ['draw on experience', 'draw on research']
      }),
      w('narrow down', '/ˈnær.əʊ daʊn/', 'Thu hẹp phạm vi lựa chọn', 'phrase', 'Narrow down your deck to the twenty highest-value idioms.', 'Thu hẹp bộ thẻ của bạn lại còn hai mươi thành ngữ đắt giá nhất.', {
        collocations: ['narrow down the list', 'narrow down options']
      }),
      w('pay off', '/peɪ ɒf/', 'Đem lại trái ngọt, xứng đáng công sức', 'phrase', 'Ten quiet minutes every day will pay off dramatically in six months.', 'Mười phút tĩnh lặng mỗi ngày sẽ đền đáp xứng đáng sau sáu tháng.', {
        collocations: ['hard work pays off', 'pay off in the long run']
      })
    ]
  }
]

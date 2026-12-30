export type PracticalInstructionStep = {
  id: string
  title: string
  instruction: string
  tip?: string
  diagram?: string
  imageLayout?: 'wide'
}

export type PracticalActivity = {
  versionId: string
  lessonKey: string
  activityKey: 'basic_build' | 'creative_build'
  kind: 'basic_build' | 'creative_build'
  version: number
  title: string
  eyebrow: string
  summary: string
  objective?: string
  outcome: string
  estimatedMinutes: number
  materials: string[]
  safetyNotes: string[]
  steps: PracticalInstructionStep[]
  checklist: Array<{ id: string; label: string }>
  submissionPrompt: string
}

type ActivityDraft = Omit<PracticalActivity, 'steps'> & {
  assetFolder: string
  steps: PracticalInstructionStep[]
}

function defineActivity(draft: ActivityDraft): PracticalActivity {
  const prefix = draft.kind === 'basic_build' ? 'basic' : 'creative'
  return {
    ...draft,
    steps: draft.steps.map((step, index) => ({
      ...step,
      diagram: step.diagram ?? `/practical/${draft.assetFolder}/ai-guides/${prefix}-${String(index + 1).padStart(2, '0')}-${step.id}.webp`,
    })),
  }
}

const COMMON_SAFETY = [
  'Đo và cắt trên mặt bàn phẳng, đủ sáng; thu gọn mảnh bìa sau khi làm.',
  'Ưu tiên dùng kéo đầu tròn; dao rọc giấy, súng keo hoặc dụng cụ sắc chỉ dùng khi có người lớn hỗ trợ.',
]

const COMMON_CAPTURE_STEP = {
  id: 'photograph',
  title: 'Ghi lại sản phẩm',
  instruction: 'Chụp 2-4 ảnh trong ánh sáng rõ: toàn cảnh, góc nghiêng và chi tiết hình học; hoặc quay video ngang tối đa 60 giây. Không để lộ họ tên đầy đủ, địa chỉ hay thông tin riêng tư.',
  tip: 'Đặt sản phẩm trước nền đơn giản để giáo viên nhìn rõ hình dạng và các đường cạnh.',
}

const RECTANGULAR_PRISM_ACTIVITIES: readonly PracticalActivity[] = [
  defineActivity({
    assetFolder: 'rectangular-prism',
    versionId: 'rectangular-prism-basic-build-v1',
    lessonKey: 'rectangular_prism',
    activityKey: 'basic_build',
    kind: 'basic_build',
    version: 1,
    title: 'Tạo hình hộp chữ nhật cơ bản',
    eyebrow: 'Phần 5 · Thực hành tạo hình khối cơ bản',
    summary: 'Chọn từng bước để xem hướng dẫn, sau đó đo, cắt, gấp và ghép một hình hộp chữ nhật đúng kích thước.',
    outcome: 'Một mô hình hộp chữ nhật có ghi đủ chiều dài, chiều rộng và chiều cao.',
    estimatedMinutes: 35,
    materials: ['Bìa carton mỏng hoặc giấy bìa A4', 'Thước thẳng và bút chì', 'Kéo', 'Băng dính giấy để cố định mép'],
    safetyNotes: COMMON_SAFETY,
    steps: [
      { id: 'prepare-materials', title: 'Chuẩn bị vật liệu', instruction: 'Chọn bìa phẳng, không quá dày để kéo cắt được. Đặt bìa, thước, bút chì, kéo và băng dính giấy trên bàn rộng, khô và đủ sáng.', tip: 'Bìa hộp bánh hoặc giấy bìa 250-350 gsm dễ gấp hơn carton nhiều lớp.', diagram: '/practical/rectangular-prism/ai-guides/basic-01-prepare-materials-no-glue-v2.webp' },
      { id: 'choose-dimensions', title: 'Chọn kích thước', instruction: 'Dùng mẫu chiều dài a = 12 cm, chiều rộng b = 8 cm và chiều cao c = 5 cm. Ghi ba kích thước ra nháp trước khi vẽ.', diagram: '/practical/rectangular-prism/dimensions.svg' },
      { id: 'draw-six-faces', title: 'Vẽ bản triển khai', instruction: 'Vẽ 4 mặt bên lần lượt 12 x 5, 8 x 5, 12 x 5 và 8 x 5 cm; gắn 2 mặt đáy 12 x 8 cm theo đúng mẫu. Bản vẽ chỉ gồm đúng sáu mặt chữ nhật.', tip: 'Hai mặt kề nhau phải có cạnh chung bằng nhau.', diagram: '/practical/rectangular-prism/ai-guides/basic-03-draw-six-faces.webp' },
      { id: 'cut-outline', title: 'Cắt và gấp', instruction: 'Cắt theo đường bao ngoài, giữ lại các đường phân chia làm đường gấp. Miết nhẹ từng đường rồi gấp các mặt 90°.', tip: 'Chỉ cắt đường bao ngoài; giữ nguyên toàn bộ đường gấp giữa sáu mặt.', diagram: '/practical/rectangular-prism/ai-guides/basic-04-cut-outline-no-tabs-v2.webp' },
      { id: 'assemble-with-tape', title: 'Ghép khối', instruction: 'Dựng dải 4 mặt bên và cố định các mép bằng một đoạn băng dính giấy nhỏ ở phía trong. Khép hai mặt đáy theo đúng thứ tự trong hình mẫu.', tip: 'Băng dính chỉ giữ mép trong, không làm thay đổi kích thước mặt.', diagram: '/practical/rectangular-prism/ai-guides/basic-05-assemble-with-tape-v2.webp' },
      { id: 'measure-verify', title: 'Kiểm tra', instruction: 'Đếm đủ 6 mặt, kiểm tra khối đứng vững và đo lại a, b, c. Đối chiếu V = abc.', diagram: '/practical/rectangular-prism/ai-guides/basic-08-measure-verify.webp' },
    ],
    checklist: [
      { id: 'six-faces', label: 'Khối có đủ 6 mặt và các mặt ghép kín.' },
      { id: 'dimensions', label: 'Em đã ghi đủ chiều dài, chiều rộng, chiều cao.' },
      { id: 'stable', label: 'Khối đứng vững, các mép được cố định gọn.' },
      { id: 'formula', label: 'Em đã kiểm tra kích thước bằng công thức V = abc.' },
    ],
    submissionPrompt: 'Chụp khối từ ít nhất hai góc để giáo viên nhìn rõ hình dạng và số đo.',
  }),
  defineActivity({
    assetFolder: 'rectangular-prism',
    versionId: 'rectangular-prism-creative-build-v1',
    lessonKey: 'rectangular_prism',
    activityKey: 'creative_build',
    kind: 'creative_build',
    version: 1,
    title: 'Thực hành xếp hộp đựng quà',
    eyebrow: '',
    summary: 'Hướng dẫn thực hiện',
    outcome: 'Một chiếc hộp đựng quà hình hộp chữ nhật có nơ trang trí.',
    estimatedMinutes: 50,
    materials: ['Vật liệu: Bìa carton mỏng có nơ trang trí.', 'Dụng cụ: Bút, thước thẳng, kéo, keo dán.', 'Địa điểm thực hiện: Ở lớp hoặc ở nhà.'],
    safetyNotes: COMMON_SAFETY,
    steps: [
      { id: 'draw-cut-net', title: 'Vẽ và cắt hình khai triển', instruction: 'Vẽ và cắt hình khai triển của chiếc hộp.', diagram: '/practical/rectangular-prism/textbook/gift-box-with-bow-step-1.webp', imageLayout: 'wide' },
      { id: 'fold-dashed-lines', title: 'Gấp theo đường nét đứt', instruction: 'Gấp theo các đường nét đứt.', diagram: '/practical/rectangular-prism/textbook/gift-box-with-bow-step-2.webp', imageLayout: 'wide' },
      { id: 'glue-edges', title: 'Dán các mép', instruction: 'Dán các mép của hộp.', diagram: '/practical/rectangular-prism/textbook/gift-box-with-bow-step-3.webp' },
      { id: 'finish-with-bow', title: 'Hoàn thiện hộp với nơ', instruction: 'Hoàn thiện chiếc hộp với nơ trang trí.', diagram: '/practical/rectangular-prism/textbook/gift-box-with-bow-step-4.webp', imageLayout: 'wide' },
    ],
    checklist: [
      { id: 'rectangular-box', label: 'Hộp quà có dạng hình hộp chữ nhật.' },
      { id: 'fold-lines', label: 'Các đường nét đứt được gấp thành nếp.' },
      { id: 'glued-edges', label: 'Các mép hộp được dán gọn.' },
      { id: 'bow', label: 'Hộp đã hoàn thiện với nơ trang trí.' },
    ],
    submissionPrompt: 'Chụp toàn bộ hộp quà và một góc nhìn rõ các mép dán, nơ trang trí.',
  }),
] as const

const CUBE_ACTIVITIES: readonly PracticalActivity[] = [
  defineActivity({
    assetFolder: 'cube',
    versionId: 'cube-basic-build-v1',
    lessonKey: 'cube',
    activityKey: 'basic_build',
    kind: 'basic_build',
    version: 1,
    title: 'Tạo hình lập phương cơ bản',
    eyebrow: 'Phần 5 · Thực hành tạo hình khối cơ bản',
    summary: 'Đo một cạnh, vẽ sáu hình vuông bằng nhau rồi cắt, gấp và ghép thành hình lập phương.',
    outcome: 'Một hình lập phương cạnh 6 cm, các mặt vuông khép kín và các cạnh thẳng hàng.',
    estimatedMinutes: 30,
    materials: ['Giấy bìa hoặc carton mỏng', 'Thước thẳng, ê-ke và bút chì', 'Kéo', 'Băng dính giấy'],
    safetyNotes: COMMON_SAFETY,
    steps: [
      { id: 'prepare-materials', title: 'Chuẩn bị vật liệu', instruction: 'Chọn một tấm bìa phẳng, dễ gấp. Đặt thước, ê-ke, bút chì, kéo và băng dính giấy ngay ngắn trên bàn.' },
      { id: 'choose-edge', title: 'Chọn độ dài cạnh', instruction: 'Chọn cạnh a = 6 cm. Dùng ê-ke kiểm tra các góc vuông và thử bố trí sáu hình vuông trên bìa trước khi kẻ đậm.' },
      { id: 'draw-net', title: 'Vẽ hình khai triển', instruction: 'Vẽ bốn hình vuông 6 x 6 cm thành một hàng; gắn thêm một hình vuông phía trên và một hình vuông phía dưới hình thứ hai. Đây là bản triển khai gồm đúng 6 mặt, không cần tai dán.', diagram: '/question-bank/visual/cube/cube-net.svg' },
      { id: 'add-tabs-cut', title: 'Cắt bản triển khai', instruction: 'Cắt theo đường bao ngoài, giữ nguyên các đường nối giữa sáu hình vuông làm đường gấp. Không cắt thêm tai dán.', tip: 'Nếu mép cần giữ, dùng băng dính giấy ở phía trong sau khi gấp.', diagram: '/question-bank/visual/cube/cube-net.svg' },
      { id: 'score-fold', title: 'Miết và gấp nếp', instruction: 'Miết nhẹ toàn bộ đường nối bằng đầu bút hết mực, sau đó gấp thử từng mặt 90°. Sáu mặt phải khép được mà không chồng lên nhau.' },
      { id: 'glue-cube', title: 'Ghép bằng băng dính giấy', instruction: 'Dựng bốn mặt xung quanh rồi dùng những đoạn băng dính giấy nhỏ ở phía trong để cố định các mép. Khép hai mặt còn lại và chỉnh các cạnh thẳng hàng.' },
      { id: 'verify-cube', title: 'Kiểm tra hình lập phương', instruction: 'Đếm đủ 6 mặt, 8 đỉnh và 12 cạnh. Đo lại vài cạnh để kiểm tra chúng gần bằng 6 cm, đặt khối trên bàn xem có đứng vững rồi đối chiếu V = a³.' },
    ],
    checklist: [
      { id: 'equal-faces', label: 'Sáu mặt là các hình vuông gần bằng nhau.' },
      { id: 'closed', label: 'Các mép khép kín, khối không bị méo.' },
      { id: 'topology', label: 'Em chỉ đúng 6 mặt, 8 đỉnh và 12 cạnh.' },
      { id: 'formula', label: 'Em đo cạnh a và kiểm tra được V = a³.' },
    ],
    submissionPrompt: 'Chụp hình lập phương cùng thước đo một cạnh và thêm một ảnh nhìn từ góc nghiêng.',
  }),
  defineActivity({
    assetFolder: 'cube',
    versionId: 'cube-creative-build-v1',
    lessonKey: 'cube',
    activityKey: 'creative_build',
    kind: 'creative_build',
    version: 1,
    title: 'Chiếc hộp đựng quà',
    eyebrow: '',
    summary: 'Hướng dẫn thực hiện',
    outcome: 'Một chiếc hộp đựng quà hình lập phương được gấp, dán và trang trí.',
    estimatedMinutes: 45,
    materials: [
      'Vật liệu: Một mảnh bìa carton hoặc một tờ bìa màu cứng.',
      'Dụng cụ: Bút, thước thẳng, kéo, keo dán hoặc băng dính.',
      'Địa điểm thực hiện: Ở lớp học hoặc ở nhà.',
    ],
    safetyNotes: COMMON_SAFETY,
    steps: [
      { id: 'draw-cut-net', title: 'Vẽ và cắt hình khai triển', instruction: 'Vẽ rồi cắt hình khai triển của hình lập phương kèm theo mép của hộp.', diagram: '/practical/cube/textbook/gift-box-step-1.webp', imageLayout: 'wide' },
      { id: 'fold-dashed-lines', title: 'Gấp theo đường nét đứt', instruction: 'Gấp theo các đường nét đứt.', diagram: '/practical/cube/textbook/gift-box-step-2.webp', imageLayout: 'wide' },
      { id: 'glue-edges', title: 'Dán các mép', instruction: 'Dán các mép của từng mặt vào với nhau (trừ nắp của hộp).', diagram: '/practical/cube/textbook/gift-box-step-3.webp' },
      { id: 'finish-gift-box', title: 'Hoàn thiện hộp đựng quà', instruction: 'Gấp nắp dưới và nắp trên của hộp. Trang trí theo ý thích để được hộp đựng quà đẹp hơn.', diagram: '/practical/cube/textbook/gift-box-step-4.webp' },
    ],
    checklist: [
      { id: 'cube-box', label: 'Hộp quà có dạng hình lập phương.' },
      { id: 'fold-lines', label: 'Các đường nét đứt được gấp thành nếp.' },
      { id: 'glued-edges', label: 'Các mép hộp được dán gọn, nắp vẫn mở được.' },
      { id: 'decoration', label: 'Hộp đã hoàn thiện và được trang trí.' },
    ],
    submissionPrompt: 'Chụp toàn bộ hộp quà và một góc nhìn rõ các mép dán, nắp hộp.',
  }),
] as const

const TRIANGULAR_PRISM_ACTIVITIES: readonly PracticalActivity[] = [
  defineActivity({
    assetFolder: 'triangular-prism',
    versionId: 'triangular-prism-basic-build-v1',
    lessonKey: 'triangular_prism',
    activityKey: 'basic_build',
    kind: 'basic_build',
    version: 1,
    title: 'Tạo lăng trụ đứng tam giác cơ bản',
    eyebrow: 'Phần 5 · Thực hành tạo hình khối cơ bản',
    summary: 'Tạo hai đáy tam giác bằng nhau và ba mặt bên hình chữ nhật để ghép thành lăng trụ đứng.',
    outcome: 'Một lăng trụ đứng có đáy tam giác vuông 6-8-10 cm và chiều cao 12 cm.',
    estimatedMinutes: 35,
    materials: ['Giấy bìa hoặc carton mỏng', 'Thước, ê-ke và bút chì', 'Kéo', 'Băng dính giấy'],
    safetyNotes: COMMON_SAFETY,
    steps: [
      { id: 'prepare-materials', title: 'Chuẩn bị vật liệu', instruction: 'Trải tấm bìa phẳng trên bàn và chuẩn bị thước, ê-ke, bút chì, kéo, băng dính giấy. Chọn bìa đủ dài để đặt dải ba mặt bên.' },
      { id: 'choose-dimensions', title: 'Chọn kích thước', instruction: 'Dùng đáy là tam giác vuông có ba cạnh 6 cm, 8 cm, 10 cm và chiều cao lăng trụ h = 12 cm. Vẽ thử tam giác bằng ê-ke để kiểm tra góc vuông.' },
      { id: 'draw-net', title: 'Vẽ năm mặt', instruction: 'Vẽ ba hình chữ nhật nối thành dải, lần lượt 6 x 12, 8 x 12 và 10 x 12 cm. Gắn cạnh 10 cm của hai tam giác vuông 6-8-10 vào hai cạnh đối diện dài 10 cm của hình chữ nhật 10 x 12 cm.', diagram: '/practical/triangular-prism/basic-net.svg' },
      { id: 'add-tabs-cut', title: 'Cắt bản triển khai', instruction: 'Cắt theo đường bao của năm mặt, giữ nguyên các đường nối làm đường gấp. Không thêm tai dán; mép ghép sẽ được cố định bằng băng dính giấy ở mặt trong.', diagram: '/practical/triangular-prism/basic-net.svg' },
      { id: 'score-fold', title: 'Miết và gấp thử', instruction: 'Miết các đường gấp bằng đầu bút hết mực. Gấp dải ba hình chữ nhật thành ống tam giác và thử khép hai đáy trước khi cố định bằng băng dính giấy.', diagram: '/practical/triangular-prism/basic-net.svg' },
      { id: 'glue-prism', title: 'Ghép thành lăng trụ', instruction: 'Dựng dải ba mặt bên, dùng băng dính giấy ở phía trong để giữ mép dọc, sau đó khép từng đáy tam giác. Căn hai đáy song song để khối không bị vặn.' },
      { id: 'verify-prism', title: 'Đo và kiểm tra', instruction: 'Kiểm tra hai đáy tam giác bằng nhau, song song; ba cạnh bên song song và gần bằng 12 cm. Đặt khối nằm vững rồi đối chiếu V = Sđáy x h.' },
    ],
    checklist: [
      { id: 'five-faces', label: 'Khối có đủ 2 mặt tam giác và 3 mặt chữ nhật.' },
      { id: 'matching-bases', label: 'Hai đáy bằng nhau và các mép khép kín.' },
      { id: 'right-prism', label: 'Các cạnh bên song song, khối không bị xoắn.' },
      { id: 'formula', label: 'Em xác định được Sđáy và chiều cao h.' },
    ],
    submissionPrompt: 'Chụp rõ một đáy tam giác, một mặt bên và thước đo chiều cao lăng trụ.',
  }),
  defineActivity({
    assetFolder: 'triangular-prism',
    versionId: 'triangular-prism-creative-build-v1',
    lessonKey: 'triangular_prism',
    activityKey: 'creative_build',
    kind: 'creative_build',
    version: 1,
    title: 'Thực hành làm lịch bàn tam giác',
    eyebrow: '',
    summary: 'Hướng dẫn thực hiện',
    outcome: 'Một chiếc lịch bàn hình lăng trụ đứng tam giác đặt vững trên bàn.',
    estimatedMinutes: 50,
    materials: [
      'Vật liệu: Tờ giấy bìa cứng khổ A4 (màu trắng và màu cam) và mẫu lịch đã in.',
      'Dụng cụ: Bút, thước thẳng, kéo (hoặc dao rọc giấy), keo dán (hoặc băng dính hai mặt).',
      'Địa điểm thực hiện: Lớp học hoặc tại nhà.',
    ],
    safetyNotes: COMMON_SAFETY,
    steps: [
      { id: 'draw-cut-net', title: 'Vẽ và cắt hình khai triển', instruction: 'Vẽ rồi cắt hình khai triển của lịch bàn theo mẫu hình lăng trụ.', diagram: '/practical/triangular-prism/textbook/desk-calendar-step-1.webp', imageLayout: 'wide' },
      { id: 'fold-dashed-lines', title: 'Gấp theo nét đứt', instruction: 'Gấp theo các đường nét đứt để tạo nếp.', diagram: '/practical/triangular-prism/textbook/desk-calendar-step-2.webp', imageLayout: 'wide' },
      { id: 'glue-base-flaps', title: 'Dán các nắp đáy', instruction: 'Bôi keo và dán các nắp đáy lại.', diagram: '/practical/triangular-prism/textbook/desk-calendar-step-3.webp', imageLayout: 'wide' },
      { id: 'finish-calendar', title: 'Hoàn thiện lịch bàn', instruction: 'Hoàn thiện. Đặt lịch lên bàn và trang trí theo ý thích.', diagram: '/practical/triangular-prism/textbook/desk-calendar-step-4.webp', imageLayout: 'wide' },
    ],
    checklist: [
      { id: 'triangular-prism', label: 'Lịch bàn có dạng lăng trụ đứng tam giác.' },
      { id: 'folds', label: 'Các đường nét đứt được gấp thành nếp rõ ràng.' },
      { id: 'glued-bases', label: 'Các nắp đáy được dán gọn.' },
      { id: 'stable', label: 'Lịch hoàn thiện đặt vững trên bàn.' },
    ],
    submissionPrompt: 'Chụp lịch bàn khi đặt trên bàn và một góc nhìn rõ đáy tam giác.',
  }),
] as const

const QUADRILATERAL_PRISM_ACTIVITIES: readonly PracticalActivity[] = [
  defineActivity({
    assetFolder: 'quadrilateral-prism',
    versionId: 'quadrilateral-prism-basic-build-v1',
    lessonKey: 'quadrilateral_prism',
    activityKey: 'basic_build',
    kind: 'basic_build',
    version: 1,
    title: 'Tạo lăng trụ đứng tứ giác cơ bản',
    eyebrow: 'Phần 5 · Thực hành tạo hình khối cơ bản',
    summary: 'Dùng hai đáy hình thang bằng nhau và bốn mặt bên chữ nhật để dựng một lăng trụ đứng tứ giác.',
    outcome: 'Một lăng trụ đứng đáy hình thang cân, chiều cao 12 cm, các cạnh bên song song.',
    estimatedMinutes: 40,
    materials: ['Giấy bìa hoặc carton mỏng', 'Thước, ê-ke và bút chì', 'Kéo', 'Băng dính giấy'],
    safetyNotes: COMMON_SAFETY,
    steps: [
      { id: 'prepare-materials', title: 'Chuẩn bị vật liệu', instruction: 'Chọn bìa phẳng, đủ dài để vẽ dải bốn mặt bên. Chuẩn bị thước, ê-ke, bút chì, kéo và băng dính giấy.' },
      { id: 'choose-trapezoid', title: 'Chọn đáy hình thang', instruction: 'Vẽ hình thang cân có hai đáy song song dài 8 cm và 5 cm, hai cạnh bên dài 5 cm. Chọn chiều cao lăng trụ h = 12 cm.', diagram: '/practical/quadrilateral-prism/trapezoidal-prism-net.svg' },
      { id: 'draw-net', title: 'Vẽ sáu mặt', instruction: 'Vẽ bốn hình chữ nhật nối thành dải, có chiều cao 12 cm và chiều rộng lần lượt 8, 5, 5, 5 cm theo đúng thứ tự các cạnh quanh đáy. Gắn hai hình thang bằng nhau vào hai cạnh đối diện của hình chữ nhật 8 x 12 cm như mẫu.', tip: 'Hai đáy hình thang phải cùng chiều; nếu một đáy bị lật ngược, khối sẽ xoắn khi ghép.', diagram: '/practical/quadrilateral-prism/trapezoidal-prism-net.svg' },
      { id: 'add-tabs-cut', title: 'Cắt bản triển khai', instruction: 'Cắt theo đường bao của sáu mặt, giữ nguyên các đường gấp giữa các mặt liền nhau. Không thêm tai dán; chuẩn bị băng dính giấy để cố định từ phía trong.', diagram: '/practical/quadrilateral-prism/trapezoidal-prism-net.svg' },
      { id: 'score-fold', title: 'Miết và gấp thử', instruction: 'Miết các đường nối, gấp dải bốn mặt bên thành ống rồi thử khép hai đáy. Các cạnh tiếp giáp phải có cùng độ dài.' },
      { id: 'glue-prism', title: 'Ghép thành khối', instruction: 'Dựng dải bốn mặt bên, cố định mép dọc bằng băng dính giấy ở phía trong rồi khép hai đáy hình thang. Căn bốn cạnh bên thẳng và song song.' },
      { id: 'verify-prism', title: 'Đo và kiểm tra', instruction: 'Đặt khối nằm ngang như hình minh họa. Kiểm tra đủ 6 mặt, hai đáy hình thang bằng nhau và song song; bốn mặt bên là hình chữ nhật. Đo h = 12 cm, tính chu vi đáy C rồi đối chiếu Sxq = C x h.', diagram: '/practical/quadrilateral-prism/trapezoidal-prism-net.svg' },
    ],
    checklist: [
      { id: 'six-faces', label: 'Khối có 2 đáy tứ giác và 4 mặt bên chữ nhật.' },
      { id: 'matching-bases', label: 'Hai đáy hình thang bằng nhau và song song.' },
      { id: 'straight-edges', label: 'Bốn cạnh bên thẳng, song song và gần bằng nhau.' },
      { id: 'formula', label: 'Em đo được C, h và kiểm tra Sxq = C x h.' },
    ],
    submissionPrompt: 'Chụp một ảnh nhìn rõ đáy hình thang và một ảnh cho thấy bốn cạnh bên của khối.',
  }),
  defineActivity({
    assetFolder: 'quadrilateral-prism',
    versionId: 'quadrilateral-prism-creative-build-v1',
    lessonKey: 'quadrilateral_prism',
    activityKey: 'creative_build',
    kind: 'creative_build',
    version: 1,
    title: 'Thực hành làm hộp bút',
    eyebrow: '',
    summary: 'Hướng dẫn thực hiện',
    outcome: 'Một hộp bút có đáy hình thang, các mép được dán gọn và đứng vững.',
    estimatedMinutes: 50,
    materials: ['Bìa carton dày (vàng/ochre)', 'Thước kẻ', 'Bút chì', 'Kéo thủ công hoặc dao rọc giấy', 'Keo dán', 'Bút cán nếp (bone folder)'],
    safetyNotes: COMMON_SAFETY,
    steps: [
      { id: 'draw-cut-net', title: 'Vẽ mẫu và cắt', instruction: 'Vẽ mẫu chuẩn 6 mặt (4 mặt bên hình chữ nhật, 2 đáy hình thang) cùng các mép dán. Cán nếp đều. Cắt gọn.', diagram: '/practical/quadrilateral-prism/textbook/pencil-holder-step-1-v2.webp' },
      { id: 'fold-score', title: 'Gấp và cán nếp', instruction: 'Cán nếp sắc nét theo các đường đã vẽ. Gấp khung hộp.', diagram: '/practical/quadrilateral-prism/textbook/pencil-holder-step-2.webp' },
      { id: 'assemble-decorate', title: 'Lắp ráp và trang trí', instruction: 'Bôi keo đều lên các mép dán. Dán các mép và nắp đáy. Hoàn thiện, kiểm tra hộp đứng vững.', diagram: '/practical/quadrilateral-prism/textbook/pencil-holder-step-3.webp', imageLayout: 'wide' },
    ],
    checklist: [
      { id: 'six-faces', label: 'Mẫu khai triển có 4 mặt bên hình chữ nhật và 2 đáy hình thang.' },
      { id: 'folds', label: 'Các đường gấp được cán nếp rõ ràng.' },
      { id: 'glued-edges', label: 'Các mép dán và nắp đáy được ghép gọn.' },
      { id: 'stable', label: 'Hộp bút hoàn thiện đứng vững.' },
    ],
    submissionPrompt: 'Chụp hộp bút hoàn thiện và một góc nhìn rõ đáy hình thang, các mép dán.',
  }),
] as const

const TRIANGULAR_PYRAMID_ACTIVITIES: readonly PracticalActivity[] = [
  defineActivity({
    assetFolder: 'triangular-pyramid',
    versionId: 'triangular-pyramid-basic-build-v1',
    lessonKey: 'triangular_pyramid',
    activityKey: 'basic_build',
    kind: 'basic_build',
    version: 1,
    title: 'Tạo hình chóp tam giác đều cơ bản',
    eyebrow: 'Phần 5 · Thực hành tạo hình khối cơ bản',
    summary: 'Dựng một đáy tam giác đều và ba mặt bên tam giác cân bằng nhau, sau đó cắt, gấp và ghép thành hình chóp tam giác đều.',
    outcome: 'Một hình chóp tam giác đều có đáy cạnh 8 cm, cạnh bên 10 cm và ba mặt bên cân đối.',
    estimatedMinutes: 30,
    materials: ['Giấy bìa hoặc carton mỏng', 'Thước và compa', 'Bút chì, kéo', 'Băng dính giấy'],
    safetyNotes: COMMON_SAFETY,
    steps: [
      { id: 'prepare-materials', title: 'Chuẩn bị vật liệu', instruction: 'Trải bìa phẳng và chuẩn bị thước, compa, bút chì, kéo, băng dính giấy. Kiểm tra đầu compa được đậy khi không sử dụng.' },
      { id: 'draw-triangles', title: 'Dựng đáy và mặt bên', instruction: 'Dùng thước và compa dựng tam giác đều cạnh 8 cm làm đáy. Trên mỗi cạnh đáy, vẽ một tam giác cân có đáy 8 cm và hai cạnh bên 10 cm bằng cách vẽ hai cung tròn bán kính 10 cm từ hai đầu cạnh.', diagram: '/practical/triangular-pyramid/regular-triangular-pyramid-net.svg' },
      { id: 'check-net', title: 'Kiểm tra bản triển khai', instruction: 'Bản triển khai phải có một tam giác đều ở giữa và ba tam giác cân bằng nhau bao quanh. Ba đỉnh ngoài sẽ cùng gặp nhau tại đỉnh S khi gấp; đo lại các cạnh 8 cm và 10 cm trước khi cắt.', tip: 'Nếu cả bốn mặt đều là tam giác đều thì em đang tạo tứ diện đều, chỉ là một trường hợp đặc biệt.', diagram: '/practical/triangular-pyramid/regular-triangular-pyramid-net.svg' },
      { id: 'add-tabs-cut', title: 'Cắt bản triển khai', instruction: 'Cắt theo đường bao của một tam giác đáy và ba tam giác bên, giữ nguyên ba cạnh nối làm đường gấp. Không thêm tai dán.', diagram: '/practical/triangular-pyramid/regular-triangular-pyramid-net.svg' },
      { id: 'score-fold', title: 'Miết và dựng các mặt', instruction: 'Miết ba cạnh quanh tam giác trung tâm rồi nâng ba mặt bên lên để các đỉnh gặp nhau. Thử dựng khối và chuẩn bị băng dính giấy để cố định mép từ phía trong.' },
      { id: 'glue-pyramid', title: 'Ghép thành hình chóp', instruction: 'Nâng ba mặt bên gặp nhau tại S và dùng các đoạn băng dính giấy nhỏ ở phía trong để giữ từng mép. Chỉnh đáy phẳng trước khi hoàn thiện.' },
      { id: 'verify-pyramid', title: 'Đo và kiểm tra', instruction: 'Đếm đủ 4 mặt, 4 đỉnh và 6 cạnh. Kiểm tra đáy là tam giác đều cạnh 8 cm, ba mặt bên là tam giác cân bằng nhau và ba cạnh bên gần bằng 10 cm. Đặt khối trên mặt đáy rồi xác định đỉnh S, tâm đáy O và đường cao SO.' },
    ],
    checklist: [
      { id: 'four-triangles', label: 'Khối có một đáy tam giác đều và ba mặt bên tam giác cân bằng nhau.' },
      { id: 'closed', label: 'Các cạnh bên khép kín và đỉnh không bị lệch nhiều.' },
      { id: 'topology', label: 'Em chỉ đúng 4 mặt, 4 đỉnh và 6 cạnh.' },
      { id: 'identify', label: 'Em xác định được mặt đáy và đỉnh chóp S.' },
    ],
    submissionPrompt: 'Chụp hình chóp khi đặt trên một mặt đáy và thêm ảnh nhìn thẳng vào đỉnh chóp.',
  }),
  defineActivity({
    assetFolder: 'triangular-pyramid',
    versionId: 'triangular-pyramid-creative-build-v1',
    lessonKey: 'triangular_pyramid',
    activityKey: 'creative_build',
    kind: 'creative_build',
    version: 1,
    title: 'Thực hành làm cây thông Noel',
    eyebrow: '',
    summary: 'Hướng dẫn thực hiện',
    outcome: 'Một cây thông Noel từ bốn hình chóp tam giác đều xếp từ lớn đến nhỏ.',
    estimatedMinutes: 60,
    materials: [
      'Vật liệu: Một mảnh bìa carton hoặc một tờ bìa màu cứng.',
      'Dụng cụ: Bút, thước thẳng, kéo, keo dán hoặc băng dính.',
      'Địa điểm thực hiện: Ở lớp học hoặc ở nhà.',
    ],
    safetyNotes: COMMON_SAFETY,
    steps: [
      { id: 'draw-cut-nets', title: 'Vẽ, cắt và miết nếp', instruction: 'Vẽ rồi cắt hình khai triển cho 4 kích thước: lớn, vừa, nhỏ, rất nhỏ. Miết nếp theo đường nét đứt trên cả 4 tấm bìa.', diagram: '/practical/triangular-pyramid/textbook/christmas-tree-step-1.webp', imageLayout: 'wide' },
      { id: 'glue-faces', title: 'Dán các mặt chụm đỉnh', instruction: 'Bôi keo và dán các mặt chụm đỉnh.', diagram: '/practical/triangular-pyramid/textbook/christmas-tree-step-2.webp' },
      { id: 'complete-pyramids', title: 'Tạo bốn khối chóp', instruction: 'Tạo thành 4 khối chóp hoàn chỉnh.', diagram: '/practical/triangular-pyramid/textbook/christmas-tree-step-3.webp', imageLayout: 'wide' },
      { id: 'stack-pyramids', title: 'Xếp chồng các khối chóp', instruction: 'Xếp chồng các khối chóp từ lớn đến nhỏ, dùng dây luồn qua đỉnh để cố định.', diagram: '/practical/triangular-pyramid/textbook/christmas-tree-step-4.webp' },
      { id: 'decorate-tree', title: 'Trang trí và hoàn thiện', instruction: 'Trang trí và hoàn thiện cây thông.', diagram: '/practical/triangular-pyramid/textbook/christmas-tree-step-5.webp' },
    ],
    checklist: [
      { id: 'four-pyramids', label: 'Cây dùng đủ bốn hình chóp tam giác đều.' },
      { id: 'ordered', label: 'Các khối được xếp từ lớn đến nhỏ.' },
      { id: 'fixed', label: 'Các khối được cố định bằng dây luồn qua đỉnh.' },
      { id: 'decorated', label: 'Cây thông đã được trang trí và hoàn thiện.' },
    ],
    submissionPrompt: 'Chụp cây thông toàn cảnh và một ảnh nghiêng để nhìn rõ bốn khối chóp được xếp chồng.',
  }),
] as const

const SQUARE_PYRAMID_ACTIVITIES: readonly PracticalActivity[] = [
  defineActivity({
    assetFolder: 'square-pyramid',
    versionId: 'square-pyramid-basic-build-v1',
    lessonKey: 'square_pyramid',
    activityKey: 'basic_build',
    kind: 'basic_build',
    version: 1,
    title: 'Tạo hình chóp tứ giác đều cơ bản',
    eyebrow: 'Phần 5 · Thực hành tạo hình khối cơ bản',
    summary: 'Vẽ một đáy vuông và bốn mặt bên tam giác cân bằng nhau để ghép thành hình chóp tứ giác đều.',
    outcome: 'Một hình chóp tứ giác đều có đáy vuông cạnh 8 cm và bốn mặt bên cân đối.',
    estimatedMinutes: 35,
    materials: ['Giấy bìa hoặc carton mỏng', 'Thước, ê-ke, compa và bút chì', 'Kéo', 'Băng dính giấy'],
    safetyNotes: COMMON_SAFETY,
    steps: [
      { id: 'prepare-materials', title: 'Chuẩn bị vật liệu', instruction: 'Chọn bìa phẳng, chuẩn bị thước, ê-ke, compa, bút chì, kéo và băng dính giấy. Chừa khoảng trống đủ rộng quanh bản triển khai.' },
      { id: 'choose-dimensions', title: 'Chọn kích thước', instruction: 'Chọn đáy vuông cạnh a = 8 cm và chiều cao mỗi tam giác bên khoảng 10 cm. Dựng đáy bằng ê-ke để bốn góc vuông chính xác.' },
      { id: 'draw-net', title: 'Vẽ năm mặt', instruction: 'Vẽ một hình vuông 8 x 8 cm ở giữa. Trên mỗi cạnh của hình vuông, dựng một tam giác cân có đáy 8 cm và cùng chiều cao 10 cm.', diagram: '/practical/square-pyramid/basic-net.svg' },
      { id: 'add-tabs-cut', title: 'Cắt bản triển khai', instruction: 'Cắt theo đường bao của hình vuông đáy và bốn tam giác bên, giữ các cạnh nối làm đường gấp. Không thêm tai dán.', diagram: '/practical/square-pyramid/basic-net.svg' },
      { id: 'score-fold', title: 'Miết và dựng mặt bên', instruction: 'Miết bốn cạnh của đáy vuông, sau đó nâng bốn tam giác lên để các đỉnh gặp nhau. Thử khép toàn bộ khối và chuẩn bị băng dính giấy để cố định mép từ phía trong.' },
      { id: 'glue-pyramid', title: 'Ghép thành hình chóp', instruction: 'Nâng bốn mặt bên gặp nhau tại S, dùng băng dính giấy nhỏ ở phía trong để giữ các mép. Căn đáy vuông phẳng và đỉnh nằm chính giữa.' },
      { id: 'verify-pyramid', title: 'Đo và kiểm tra', instruction: 'Kiểm tra đáy là hình vuông, bốn mặt bên là tam giác cân gần bằng nhau và chân đường cao nằm gần tâm đáy. Đo cạnh đáy, trung đoạn và chiều cao nếu có thể.' },
    ],
    checklist: [
      { id: 'square-base', label: 'Mặt đáy là hình vuông, bốn góc gần vuông.' },
      { id: 'four-sides', label: 'Bốn mặt bên tam giác cân khép kín.' },
      { id: 'centered-apex', label: 'Đỉnh S nằm tương đối thẳng trên tâm đáy.' },
      { id: 'identify', label: 'Em chỉ được đáy, đỉnh, đường cao và trung đoạn.' },
    ],
    submissionPrompt: 'Chụp một ảnh nhìn rõ đáy vuông và một ảnh nhìn từ bên để thấy đỉnh S.',
  }),
  defineActivity({
    assetFolder: 'square-pyramid',
    versionId: 'square-pyramid-creative-build-v1',
    lessonKey: 'square_pyramid',
    activityKey: 'creative_build',
    kind: 'creative_build',
    version: 1,
    title: 'Thực hành làm mô hình lều trại trẻ em',
    eyebrow: '',
    summary: 'Hướng dẫn thực hiện',
    outcome: 'Một mô hình lều trại dạng chóp tứ giác đều, có khung cọc và cửa trang trí.',
    estimatedMinutes: 60,
    materials: [
      'Vật liệu: Bìa màu cứng hoặc vải dày có hoa văn, giấy làm mẫu, bốn que tre hoặc que gỗ thẳng và dây buộc.',
      'Dụng cụ: Bút chì, thước thẳng, kéo, keo dán hoặc băng dính; súng keo chỉ dùng khi có người lớn hỗ trợ.',
      'Địa điểm thực hiện: Ở lớp học hoặc ở nhà.',
    ],
    safetyNotes: COMMON_SAFETY,
    steps: [
      { id: 'prepare-tent-materials', title: 'Chuẩn bị vật liệu', instruction: 'Chuẩn bị bìa hoặc vải màu, giấy làm mẫu, bốn que tre thẳng, dây buộc, bút, thước, kéo và keo dán. Chọn các que có chiều dài gần bằng nhau.', diagram: '/practical/square-pyramid/textbook/tent-step-1.webp', imageLayout: 'wide' },
      { id: 'draw-cut-tent-net', title: 'Vẽ và cắt hình khai triển lều', instruction: 'Vẽ một hình vuông ở giữa và bốn tam giác cân bằng nhau trên bốn cạnh của hình vuông; chừa mép để dán. Cắt mẫu rồi chuyển hình lên bìa hoặc vải màu và cắt theo đường bao.', diagram: '/practical/square-pyramid/textbook/tent-step-2.webp', imageLayout: 'wide' },
      { id: 'fold-tent-creases', title: 'Gấp tạo nếp', instruction: 'Gấp theo bốn cạnh của hình vuông và miết nhẹ các đường gấp. Dựng thử bốn mặt tam giác để kiểm tra chúng gặp nhau ở đỉnh lều.', diagram: '/practical/square-pyramid/textbook/tent-step-3.webp', imageLayout: 'wide' },
      { id: 'glue-tent-faces', title: 'Dán và ghép các mặt lều', instruction: 'Dán các mép của những mặt tam giác kề nhau, chừa một phần mặt trước làm cửa. Gắn bốn que tre dọc theo bốn cạnh bên để tạo khung đỡ lều.', diagram: '/practical/square-pyramid/textbook/tent-step-4.webp' },
      { id: 'tie-tent-poles', title: 'Cố định đỉnh cọc tre', instruction: 'Gom bốn đầu que tre tại đỉnh lều, quấn và buộc chặt bằng dây. Chỉnh các chân que ở bốn góc để khung đứng cân đối và không bị nghiêng.', diagram: '/practical/square-pyramid/textbook/tent-step-5.webp' },
      { id: 'decorate-tent', title: 'Hoàn thiện và trang trí lều', instruction: 'Mở cửa lều, trang trí rèm, cửa sổ và các chi tiết nhẹ theo ý thích. Đặt mô hình trên mặt phẳng để kiểm tra lều đứng vững.', diagram: '/practical/square-pyramid/textbook/tent-step-6.webp' },
    ],
    checklist: [
      { id: 'square-base', label: 'Lều có đáy vuông và bốn mặt mái tam giác cân.' },
      { id: 'joined-faces', label: 'Các mặt lều được ghép gọn, có phần cửa mở.' },
      { id: 'tied-poles', label: 'Bốn cọc tre được cố định chắc tại đỉnh.' },
      { id: 'stable', label: 'Lều được trang trí và đứng vững trên mặt phẳng.' },
    ],
    submissionPrompt: 'Chụp toàn cảnh lều và một góc nhìn rõ đỉnh buộc dây, các mặt tam giác và cửa lều.',
  }),
] as const

const CYLINDER_ACTIVITIES: readonly PracticalActivity[] = [
  defineActivity({
    assetFolder: 'cylinder',
    versionId: 'cylinder-basic-build-v1',
    lessonKey: 'cylinder',
    activityKey: 'basic_build',
    kind: 'basic_build',
    version: 1,
    title: 'Tạo hình trụ cơ bản',
    eyebrow: 'Phần 5 · Thực hành tạo hình khối cơ bản',
    summary: 'Dùng một hình chữ nhật và hai hình tròn bằng nhau để tạo mô hình hình trụ đúng kích thước.',
    outcome: 'Một hình trụ bán kính 4 cm, chiều cao 12 cm, hai đáy tròn khép kín.',
    estimatedMinutes: 35,
    materials: ['Giấy bìa mềm hoặc carton một lớp', 'Thước, compa và bút chì', 'Kéo', 'Băng dính giấy'],
    safetyNotes: COMMON_SAFETY,
    steps: [
      { id: 'prepare-materials', title: 'Chuẩn bị vật liệu', instruction: 'Chọn bìa có thể cuộn cong mà không gãy. Chuẩn bị thước, compa, bút chì, kéo và băng dính giấy trên bàn phẳng.' },
      { id: 'calculate-net', title: 'Tính kích thước bản trải', instruction: 'Chọn R = 4 cm và h = 12 cm. Tính chu vi đáy 2πR xấp xỉ 25,1 cm; hình chữ nhật mặt xung quanh sẽ dài 25,1 cm và rộng 12 cm.' },
      { id: 'draw-net', title: 'Vẽ bản triển khai', instruction: 'Vẽ một hình chữ nhật dài 2πR = 25,1 cm và rộng h = 12 cm, cùng hai hình tròn bán kính 4 cm. Không thêm tai dán; các mối ghép sẽ dùng băng dính giấy ở phía trong.', diagram: '/practical/cylinder/tabbed-net.svg' },
      { id: 'cut-precurve', title: 'Cắt và uốn cong trước', instruction: 'Cắt thân và hai hình tròn theo đường bao. Giữ nguyên hai mép ghép, không cắt thêm tai. Miết nhẹ mặt sau của hình chữ nhật qua mép bàn tròn để bìa cong đều, không tạo nếp gãy.' },
      { id: 'roll-body', title: 'Cuộn thân hình trụ', instruction: 'Cuộn hình chữ nhật sao cho hai cạnh chiều cao trùng nhau, cố định mép dọc bằng băng dính giấy để tạo ống trụ. Dùng hai hình tròn thử kiểm tra đường kính trước khi hoàn thiện.' },
      { id: 'attach-bases', title: 'Gắn hai đáy tròn', instruction: 'Đặt từng hình tròn vào hai đầu ống, căn đúng chu vi rồi cố định bằng các đoạn băng dính giấy nhỏ ở phía trong. Ép đều quanh mép để hai đáy không lệch.', diagram: '/practical/cylinder/tabbed-net.svg' },
      { id: 'verify-cylinder', title: 'Đo và kiểm tra', instruction: 'Đặt hình trụ đứng, kiểm tra hai đáy song song, cùng bán kính và thân tròn đều. Đo R, h rồi đối chiếu Sxq = 2πRh và V = πR²h.' },
    ],
    checklist: [
      { id: 'two-bases', label: 'Hai đáy tròn bằng nhau và gắn kín.' },
      { id: 'round-body', label: 'Mặt xung quanh cong đều, không gãy nếp lớn.' },
      { id: 'stable', label: 'Hình trụ đứng vững trên cả hai đáy.' },
      { id: 'formula', label: 'Em đo được R, h và nhận đúng công thức.' },
    ],
    submissionPrompt: 'Chụp hình trụ đứng cạnh thước đo chiều cao và một ảnh nhìn rõ một đáy tròn.',
  }),
  defineActivity({
    assetFolder: 'cylinder',
    versionId: 'cylinder-creative-build-v1',
    lessonKey: 'cylinder',
    activityKey: 'creative_build',
    kind: 'creative_build',
    version: 1,
    title: 'Thực hành làm hộp đựng bút hình trụ',
    eyebrow: '',
    summary: 'Hướng dẫn thực hiện',
    outcome: 'Một chiếc hộp đựng bút hình trụ được trang trí theo ý thích.',
    estimatedMinutes: 45,
    materials: [
      'Vật liệu: Bìa cứng hoặc bìa màu để cắt một mảnh hình chữ nhật làm thân và hai hình tròn làm nắp; có thể dùng bìa có sẵn họa tiết.',
      'Dụng cụ: Bút, thước thẳng, kéo, keo dán hoặc băng dính, compa để vẽ hình tròn.',
      'Địa điểm thực hiện: Ở lớp học hoặc ở nhà.',
    ],
    safetyNotes: COMMON_SAFETY,
    steps: [
      { id: 'draw-cut-pieces', title: 'Vẽ và cắt', instruction: 'Vẽ và cắt một mảnh hình chữ nhật làm thân hộp (có mép dán dọc) và hai hình tròn làm nắp trên, nắp dưới.', diagram: '/practical/cylinder/textbook/pencil-holder-step-1.webp' },
      { id: 'roll-body', title: 'Cuộn thân hộp', instruction: 'Bôi keo dọc mép dán của mảnh hình chữ nhật và cuộn thành thân hình trụ.', diagram: '/practical/cylinder/textbook/pencil-holder-step-2.webp' },
      { id: 'glue-bottom', title: 'Dán đáy hộp', instruction: 'Bôi keo vào mép dưới thân hộp và dán mảnh hình tròn làm nắp dưới vào.', diagram: '/practical/cylinder/textbook/pencil-holder-step-3.webp' },
      { id: 'finish-holder', title: 'Hoàn thiện', instruction: 'Dán mảnh hình tròn làm nắp trên, hoặc để mở làm ống cắm bút. Trang trí theo ý thích.', diagram: '/practical/cylinder/textbook/pencil-holder-step-4.webp' },
    ],
    checklist: [
      { id: 'cylinder-shape', label: 'Thân hộp có dạng hình trụ và mép dọc được dán gọn.' },
      { id: 'bottom', label: 'Nắp dưới được dán chắc vào thân hộp.' },
      { id: 'top', label: 'Hộp có nắp trên hoặc để mở làm ống cắm bút.' },
      { id: 'decorated', label: 'Hộp đã được trang trí theo ý thích.' },
    ],
    submissionPrompt: 'Chụp hộp đựng bút đã hoàn thiện và một ảnh nhìn rõ phần đáy, nắp hoặc miệng hộp.',
  }),
] as const

const CONE_ACTIVITIES: readonly PracticalActivity[] = [
  defineActivity({
    assetFolder: 'cone',
    versionId: 'cone-basic-build-v1',
    lessonKey: 'cone',
    activityKey: 'basic_build',
    kind: 'basic_build',
    version: 1,
    title: 'Tạo hình nón cơ bản',
    eyebrow: 'Phần 5 · Thực hành tạo hình khối cơ bản',
    summary: 'Tạo mặt xung quanh từ một hình quạt, sau đó gắn đáy tròn để hoàn thiện mô hình hình nón.',
    outcome: 'Một hình nón bán kính đáy 4 cm, đường sinh 10 cm và đáy tròn khép kín.',
    estimatedMinutes: 35,
    materials: ['Giấy bìa mềm', 'Thước, compa, thước đo góc và bút chì', 'Kéo', 'Băng dính giấy'],
    safetyNotes: COMMON_SAFETY,
    steps: [
      { id: 'prepare-materials', title: 'Chuẩn bị vật liệu', instruction: 'Chọn bìa mềm có thể cuộn cong. Chuẩn bị compa, thước đo góc, thước thẳng, bút chì, kéo và băng dính giấy.' },
      { id: 'calculate-sector', title: 'Tính hình quạt', instruction: 'Chọn bán kính đáy R = 4 cm và đường sinh l = 10 cm. Góc ở tâm của hình quạt là 360 x R/l = 144 độ.' },
      { id: 'draw-sector-base', title: 'Vẽ bản triển khai', instruction: 'Dùng compa vẽ hình quạt bán kính 10 cm, góc 144° và một hình tròn bán kính 4 cm làm đáy. Không thêm tai dán; chuẩn bị băng dính giấy để cố định mép từ phía trong.', diagram: '/practical/cone/tabbed-net.svg' },
      { id: 'cut-precurve', title: 'Cắt và uốn cong', instruction: 'Cắt hình quạt và hình tròn. Uốn nhẹ hình quạt theo chiều cong, tránh gấp thành nếp thẳng.' },
      { id: 'roll-cone', title: 'Cuộn thành mặt nón', instruction: 'Đưa hai cạnh thẳng của hình quạt lại gần nhau, căn để đỉnh S khép gọn rồi cố định mép từ đỉnh xuống đáy bằng băng dính giấy phía trong.' },
      { id: 'attach-base', title: 'Gắn đáy tròn', instruction: 'Đặt hình tròn vào miệng nón, căn trùng chu vi rồi dùng các đoạn băng dính giấy nhỏ ở phía trong để cố định từng đoạn. Không làm biến dạng đường tròn đáy.', diagram: '/practical/cone/tabbed-net.svg' },
      { id: 'verify-cone', title: 'Đo và kiểm tra', instruction: 'Kiểm tra đỉnh S, đáy tròn, bán kính R, đường sinh l và chiều cao h. Đặt nón trên đáy, đo lại rồi đối chiếu l² = R² + h².' },
    ],
    checklist: [
      { id: 'round-base', label: 'Đáy tròn gắn kín và nón đứng vững.' },
      { id: 'clean-apex', label: 'Đỉnh S khép gọn, mặt cong không bị gãy nếp lớn.' },
      { id: 'dimensions', label: 'Em chỉ đúng R, h và đường sinh l.' },
      { id: 'relationship', label: 'Em kiểm tra được gần đúng l² = R² + h².' },
    ],
    submissionPrompt: 'Chụp hình nón nhìn từ bên và một ảnh nhìn rõ đáy tròn cùng thước đo.',
  }),
  defineActivity({
    assetFolder: 'cone',
    versionId: 'cone-creative-build-v1',
    lessonKey: 'cone',
    activityKey: 'creative_build',
    kind: 'creative_build',
    version: 1,
    title: 'Thực hành làm mũ sinh nhật Baby Shark',
    eyebrow: '',
    summary: 'Hướng dẫn thực hiện',
    outcome: 'Một chiếc mũ hình nón trang trí Baby Shark, có dây chun.',
    estimatedMinutes: 45,
    materials: [
      'Vật liệu: Bìa carton hình chữ nhật, bìa màu để cắt nhân vật Baby Shark và vây, dây chun làm quai mũ.',
      'Dụng cụ: Thước kẻ, bút chì, kéo hoặc dao rọc giấy, keo dán.',
      'Địa điểm thực hiện: Ở lớp học hoặc ở nhà.',
    ],
    safetyNotes: [...COMMON_SAFETY, 'Không quấn dây quá chặt; nhờ người lớn hỗ trợ tạo lỗ và kiểm tra dây đeo.'],
    steps: [
      { id: 'draw-cut-semicircle', title: 'Vẽ và cắt', instruction: 'Vẽ rồi cắt nửa hình tròn màu xanh trên bìa, đường kính AB = 20 cm và tâm S ở trung điểm AB.', tip: 'Mẫu AB = 20 cm có đường sinh SA = 10 cm, chu vi đáy khoảng 31,4 cm. Nếu làm mũ để đội, hãy tăng kích thước theo vòng đầu.', diagram: '/practical/cone/textbook/baby-shark-hat-step-1.webp', imageLayout: 'wide' },
      { id: 'cut-shark-figures', title: 'Cắt nhân vật', instruction: 'Cắt các nhân vật Baby Shark màu vàng, hồng, xanh và những chiếc vây từ bìa màu.', diagram: '/practical/cone/textbook/baby-shark-hat-step-2.webp', imageLayout: 'wide' },
      { id: 'decorate-semicircle', title: 'Trang trí', instruction: 'Dán các nhân vật Baby Shark lên mặt trước của nửa hình tròn khi tấm bìa còn phẳng.', diagram: '/practical/cone/textbook/baby-shark-hat-step-3.webp', imageLayout: 'wide' },
      { id: 'roll-glue-hat', title: 'Cuộn và dán', instruction: 'Cuộn nửa hình tròn thành hình nón, bôi keo và dán hai cạnh thẳng lại với nhau.', diagram: '/practical/cone/textbook/baby-shark-hat-step-4.webp', imageLayout: 'wide' },
      { id: 'attach-fin', title: 'Gắn vây', instruction: 'Dán một chiếc vây nhỏ lên phía sau đỉnh nón để hoàn thiện hình Baby Shark.', diagram: '/practical/cone/textbook/baby-shark-hat-step-5.webp', imageLayout: 'wide' },
      { id: 'finish-hat', title: 'Hoàn thiện', instruction: 'Gắn dây chun vào hai bên mép mũ và kiểm tra các chi tiết đã dán chắc trước khi sử dụng.', diagram: '/practical/cone/textbook/baby-shark-hat-step-6.webp', imageLayout: 'wide' },
    ],
    checklist: [
      { id: 'cone-shape', label: 'Mũ có dạng hình nón và hai cạnh được dán gọn.' },
      { id: 'shark-decoration', label: 'Nhân vật Baby Shark và vây được gắn chắc.' },
      { id: 'strap', label: 'Dây chun được gắn chắc và không quá chặt.' },
      { id: 'geometry', label: 'Em nhận ra đường sinh và chu vi đáy của mũ.' },
    ],
    submissionPrompt: 'Chụp riêng chiếc mũ trên bàn từ hai góc; không bắt buộc chụp khuôn mặt học sinh.',
  }),
] as const

const SPHERE_ACTIVITIES: readonly PracticalActivity[] = [
  defineActivity({
    assetFolder: 'sphere',
    versionId: 'sphere-basic-build-v1',
    lessonKey: 'sphere',
    activityKey: 'basic_build',
    kind: 'basic_build',
    version: 1,
    title: 'Tạo mô hình hình cầu cơ bản',
    eyebrow: 'Phần 5 · Thực hành tạo hình khối cơ bản',
    summary: 'Vì mặt cầu không có hình khai triển phẳng chính xác, em sẽ ghép nhiều múi giấy giống nhau để tạo mô hình gần hình cầu.',
    outcome: 'Một mô hình giấy gần hình cầu từ tám múi cong, có đánh dấu tâm, bán kính và đường kính.',
    estimatedMinutes: 45,
    materials: ['Giấy bìa mềm hoặc giấy định lượng 180-220 gsm', 'Mẫu một múi cầu', 'Bút chì, kéo và băng dính giấy', 'Thước mềm hoặc sợi dây'],
    safetyNotes: COMMON_SAFETY,
    steps: [
      { id: 'understand-model', title: 'Hiểu giới hạn mô hình', instruction: 'Quan sát quả bóng và ghi nhớ: mặt cầu không thể trải phẳng chính xác như đa diện. Mô hình này dùng nhiều múi cong để xấp xỉ bề mặt cầu.' },
      { id: 'trace-gores', title: 'Vẽ một mẫu múi chuẩn', instruction: 'Vẽ trục dài 18 cm và đánh dấu mỗi 3 cm. Lấy các nửa bề rộng 0; 1,1; 2,0; 2,25; 2,0; 1,1; 0 cm ở hai phía rồi nối thành hai đường cong mềm. Không thêm tai dán.', tip: 'Giữ mẫu cong đối xứng để tám múi ghép thành mô hình gần hình cầu.', diagram: '/practical/sphere/eight-gore-template.svg' },
      { id: 'cut-gores', title: 'Can và cắt tám múi', instruction: 'Cắt mẫu đầu tiên thật chính xác, dùng nó can thêm bảy múi. Cắt đủ tám múi và xếp chồng kiểm tra các đường cong gần trùng nhau.', diagram: '/practical/sphere/eight-gore-template.svg' },
      { id: 'precurve-gores', title: 'Uốn cong từng múi', instruction: 'Kéo nhẹ từng múi qua mép bàn tròn hoặc thân chai sạch để tạo độ cong đều. Không gấp thành nếp thẳng.' },
      { id: 'join-halves', title: 'Ghép dần tám múi', instruction: 'Đặt múi thứ nhất xuống bàn, ghép cạnh của múi thứ hai vào cạnh múi thứ nhất bằng băng dính giấy ở phía trong, từ cực Bắc đến cực Nam. Tiếp tục thêm từng múi và căn các dấu giữa thành một vòng xích đạo.', diagram: '/practical/sphere/globe-assembly.svg' },
      { id: 'close-sphere', title: 'Khép đường nối cuối', instruction: 'Đưa cạnh tự do của múi thứ tám sát cạnh múi thứ nhất, cố định dần từ hai cực về giữa bằng băng dính giấy ở phía trong rồi chỉnh vòng xích đạo cho đều. Đây là đường nối đi qua hai cực, không phải đường cắt ngang xích đạo.', diagram: '/practical/sphere/globe-assembly.svg' },
      { id: 'verify-sphere', title: 'Đo và kiểm tra', instruction: 'Đánh dấu hai cực và đường xích đạo. Đo đường kính theo ba hướng đi qua vùng giữa; các số đo gần bằng nhau cho thấy mô hình khá tròn. Ước lượng tâm O ở giữa khối và suy ra R bằng nửa đường kính.', diagram: '/practical/sphere/sphere-check.svg' },
    ],
    checklist: [
      { id: 'eight-gores', label: 'Mô hình được ghép từ đủ tám múi gần bằng nhau.' },
      { id: 'rounded', label: 'Bề mặt cong tương đối đều, không bị bẹp một phía.' },
      { id: 'diameters', label: 'Các đường kính đo theo vài hướng gần bằng nhau.' },
      { id: 'concept', label: 'Em hiểu đây là mô hình xấp xỉ, không phải hình khai triển chính xác của mặt cầu.' },
    ],
    submissionPrompt: 'Chụp mô hình cạnh thước hoặc dây đo đường kính và một ảnh nhìn rõ các múi ghép.',
  }),
  defineActivity({
    assetFolder: 'sphere',
    versionId: 'sphere-creative-build-v1',
    lessonKey: 'sphere',
    activityKey: 'creative_build',
    kind: 'creative_build',
    version: 1,
    title: 'Thực hành làm quả địa cầu',
    eyebrow: '',
    summary: 'Hướng dẫn thực hiện',
    outcome: 'Một quả địa cầu từ khung bìa và đất sét giấy, được vẽ bản đồ và đặt trên chân đế.',
    estimatedMinutes: 65,
    materials: [
      'Vật liệu: Bìa carton hình chữ nhật, đất sét giấy (hoặc bột giấy trộn keo), trục đỡ, chân đế và màu nước.',
      'Dụng cụ: Compa, thước kẻ, bút chì, kéo hoặc dao rọc giấy, keo dán và cọ vẽ.',
      'Địa điểm thực hiện: Ở lớp học hoặc ở nhà.',
    ],
    safetyNotes: COMMON_SAFETY,
    steps: [
      { id: 'cut-slotted-discs', title: 'Cắt các hình tròn', instruction: 'Dùng compa vẽ rồi cắt bốn hình tròn bằng nhau từ bìa carton. Tạo rãnh trên từng hình tròn từ mép vào gần tâm để chuẩn bị lắp ghép.', diagram: '/practical/sphere/textbook/paper-clay-globe-step-1.webp', imageLayout: 'wide' },
      { id: 'assemble-sphere-frame', title: 'Lắp ghép khung cầu', instruction: 'Lồng bốn hình tròn qua các rãnh đã cắt để tạo khung xương cầu ba chiều cân đối và vững chắc.', diagram: '/practical/sphere/textbook/paper-clay-globe-step-2.webp', imageLayout: 'wide' },
      { id: 'cover-with-paper-clay', title: 'Phủ đất sét giấy', instruction: 'Phủ kín khung xương bằng đất sét giấy (bột giấy trộn keo), nắn bề mặt cho tròn đều; gắn trục đứng xuyên qua tâm và nối với đế.', diagram: '/practical/sphere/textbook/paper-clay-globe-step-3.webp', imageLayout: 'wide' },
      { id: 'paint-finish-globe', title: 'Vẽ và hoàn thiện', instruction: 'Dùng màu nước vẽ đại dương và lục địa lên bề mặt quả cầu. Trang trí rồi cố định quả địa cầu trên chân đế xoay.', diagram: '/practical/sphere/textbook/paper-clay-globe-step-4.webp', imageLayout: 'wide' },
    ],
    checklist: [
      { id: 'four-discs', label: 'Khung được ghép từ bốn hình tròn bằng nhau.' },
      { id: 'round-surface', label: 'Đất sét giấy phủ kín khung và tạo bề mặt tương đối tròn.' },
      { id: 'world-map', label: 'Đại dương và lục địa đã được vẽ lên quả địa cầu.' },
      { id: 'stand', label: 'Trục và chân đế giữ quả địa cầu vững chắc.' },
    ],
    submissionPrompt: 'Chụp quả địa cầu hoàn thiện trên chân đế từ hai góc, trong đó có một ảnh nhìn rõ bản đồ đã vẽ.',
  }),
] as const

const ALL_ACTIVITIES: readonly PracticalActivity[] = [
  ...RECTANGULAR_PRISM_ACTIVITIES,
  ...CUBE_ACTIVITIES,
  ...TRIANGULAR_PRISM_ACTIVITIES,
  ...QUADRILATERAL_PRISM_ACTIVITIES,
  ...TRIANGULAR_PYRAMID_ACTIVITIES,
  ...SQUARE_PYRAMID_ACTIVITIES,
  ...CYLINDER_ACTIVITIES,
  ...CONE_ACTIVITIES,
  ...SPHERE_ACTIVITIES,
] as const

export function getPracticalActivitiesForLesson(lessonKey: string): readonly PracticalActivity[] {
  return ALL_ACTIVITIES.filter((activity) => activity.lessonKey === lessonKey)
}

export function getPracticalActivity(versionId: string): PracticalActivity | null {
  return ALL_ACTIVITIES.find((activity) => activity.versionId === versionId) ?? null
}

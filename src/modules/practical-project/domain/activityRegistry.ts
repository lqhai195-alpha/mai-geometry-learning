export type PracticalInstructionStep = {
  id: string
  title: string
  instruction: string
  tip?: string
  diagram?: string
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
    title: 'Làm hộp quà hình hộp chữ nhật có nơ',
    eyebrow: 'Phần 6 · Hướng dẫn làm sản phẩm thực tế',
    summary: 'Vận dụng hình hộp chữ nhật để làm một hộp quà có nắp và nơ, đồng thời ghi lại kích thước và cách ghép các mặt.',
    outcome: 'Một hộp quà hình hộp chữ nhật có nắp vừa khít, các cạnh thẳng và nơ trang trí nhẹ.',
    estimatedMinutes: 50,
    materials: ['Bìa carton tái sử dụng', 'Thước, bút chì, kéo và băng dính giấy', 'Giấy màu hoặc bút màu để trang trí', 'Điện thoại để chụp ảnh hoặc quay video ngắn'],
    safetyNotes: COMMON_SAFETY,
    steps: [
      { id: 'choose-idea', title: 'Chọn kích thước hộp quà', instruction: 'Chọn chiều dài a = 14 cm, chiều rộng b = 10 cm và chiều cao c = 6 cm cho thân hộp. Chừa thêm 2-3 mm ở lòng nắp để đóng mở dễ dàng.', diagram: '/practical/rectangular-prism/ai-guides/creative-01-choose-idea.webp' },
      { id: 'sketch-two-views', title: 'Phác thảo thân và nắp', instruction: 'Vẽ mặt trước và mặt nhìn từ trên xuống, đánh dấu thân hộp, nắp rời và vị trí chiếc nơ. Kiểm tra các cạnh chung của sáu mặt trước khi cắt.', diagram: '/practical/rectangular-prism/ai-guides/creative-02-sketch-two-views.webp' },
      { id: 'plan-lid-clearance', title: 'Chốt kích thước từng phần', instruction: 'Ghi rõ a, b, c của thân hộp và kích thước nắp. Nắp vẫn là một hình hộp chữ nhật mỏng, có lòng lớn hơn thân hộp khoảng 2-3 mm mỗi chiều.', diagram: '/practical/rectangular-prism/ai-guides/creative-03-plan-lid-clearance.webp' },
      { id: 'build-base-and-lid', title: 'Dựng thân và nắp', instruction: 'Làm thân và nắp theo bản triển khai chỉ gồm các mặt của phần 5; cố định mép bằng băng dính giấy phía trong. Kiểm tra nắp vừa khít trước khi trang trí.', diagram: '/practical/rectangular-prism/ai-guides/creative-04-build-base-and-lid-no-tabs-v2.webp' },
      { id: 'decorate-finish', title: 'Trang trí và gắn nơ', instruction: 'Bọc giấy màu hoặc vẽ họa tiết phẳng lên hộp. Gấp dải giấy làm nơ, dán nhẹ lên nắp và không che các đường cạnh chính để vẫn nhận ra hình hộp chữ nhật.', diagram: '/practical/rectangular-prism/ai-guides/creative-05-decorate-finish.webp' },
      { id: 'measure-explain', title: 'Đo và giải thích', instruction: 'Đo lại a, b, c của thân hộp, tính V = a × b × c và giải thích vì sao nắp cần lớn hơn thân một khoảng nhỏ để đóng mở được.', diagram: '/practical/rectangular-prism/ai-guides/creative-06-measure-explain.webp' },
      { ...COMMON_CAPTURE_STEP, diagram: '/practical/rectangular-prism/ai-guides/creative-07-photograph-product.webp' },
    ],
    checklist: [
      { id: 'uses-prism', label: 'Sản phẩm có ít nhất một khối hộp chữ nhật.' },
      { id: 'stable-useful', label: 'Sản phẩm đứng vững hoặc có thể sử dụng.' },
      { id: 'dimensions', label: 'Em chỉ ra được chiều dài, chiều rộng, chiều cao.' },
      { id: 'explanation', label: 'Em có thể nói ngắn gọn ý tưởng và cách làm.' },
    ],
    submissionPrompt: 'Ảnh hoặc video nên cho thấy toàn bộ sản phẩm và một góc nhìn rõ phần khối hộp chữ nhật.',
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
    title: 'Tạo robot mini từ các khối lập phương',
    eyebrow: 'Phần 6 · Hướng dẫn làm sản phẩm thực tế',
    summary: 'Ghép nhiều hình lập phương bằng bìa thành một robot nhỏ, đứng vững và vẫn nhìn rõ cấu trúc từng khối.',
    outcome: 'Một robot mô hình dùng ít nhất ba khối lập phương có kích thước được ghi lại.',
    estimatedMinutes: 55,
    materials: ['Bìa carton mỏng tái sử dụng', 'Thước, ê-ke, bút chì, kéo và keo', 'Giấy màu hoặc bút màu', 'Điện thoại để ghi lại sản phẩm'],
    safetyNotes: COMMON_SAFETY,
    steps: [
      { id: 'choose-design', title: 'Chọn dáng robot', instruction: 'Chọn cấu trúc đơn giản gồm một khối làm đầu, một khối làm thân và một hoặc nhiều khối nhỏ làm chân, tay. Ưu tiên robot có đáy rộng để đứng vững.' },
      { id: 'sketch-modules', title: 'Phác thảo các khối', instruction: 'Vẽ robot nhìn từ trước và đánh dấu từng mô-đun lập phương. Chọn cạnh gợi ý: đầu 5 cm, thân 7 cm, chân hoặc tay 3-4 cm.' },
      { id: 'build-modules', title: 'Tạo từng khối', instruction: 'Vẽ bản triển khai, thêm tai dán, cắt, miết và ghép riêng từng hình lập phương. Chờ keo khô và kiểm tra từng khối trước khi lắp robot.' },
      { id: 'join-robot', title: 'Ghép robot đứng vững', instruction: 'Đặt thân trên đáy rộng, gắn đầu vào chính giữa mặt trên và gắn các chi tiết nhỏ cân đối hai bên. Giữ các cạnh chính song song để robot không bị nghiêng.' },
      { id: 'decorate-explain', title: 'Trang trí và giải thích', instruction: 'Trang trí bằng hình cắt giấy phẳng, không gắn vật nặng. Chọn một khối, đo cạnh a và tính thể tích a³; nói ngắn gọn robot được ghép từ bao nhiêu khối.' },
      COMMON_CAPTURE_STEP,
    ],
    checklist: [
      { id: 'three-cubes', label: 'Robot dùng ít nhất ba khối lập phương.' },
      { id: 'stable', label: 'Robot đứng vững và các mối ghép chắc.' },
      { id: 'visible-geometry', label: 'Các mặt và cạnh chính vẫn nhìn rõ.' },
      { id: 'explanation', label: 'Em nêu được kích thước và thể tích của một khối.' },
    ],
    submissionPrompt: 'Chụp robot từ phía trước và góc nghiêng để giáo viên thấy rõ các khối lập phương đã ghép.',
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
    title: 'Làm lịch bàn dạng lăng trụ tam giác',
    eyebrow: 'Phần 6 · Hướng dẫn làm sản phẩm thực tế',
    summary: 'Ứng dụng lăng trụ đứng tam giác để làm giá lịch bàn gọn, chắc và nhìn được từ hai phía.',
    outcome: 'Một lịch bàn dạng lăng trụ tam giác đứng vững, có mặt đặt tờ lịch và kích thước rõ ràng.',
    estimatedMinutes: 50,
    materials: ['Bìa cứng khổ A4 hoặc carton mỏng', 'Thước, ê-ke, bút chì, kéo và keo', 'Tờ lịch nhỏ hoặc giấy ghi chú', 'Giấy màu trang trí'],
    safetyNotes: COMMON_SAFETY,
    steps: [
      { id: 'plan-calendar', title: 'Chọn kích thước lịch', instruction: 'Đo tờ lịch hoặc giấy ghi chú. Chọn chiều dài lăng trụ lớn hơn chiều ngang tờ lịch khoảng 1 cm và chọn đáy tam giác đủ rộng để giá không đổ.' },
      { id: 'sketch-net', title: 'Phác bản triển khai', instruction: 'Vẽ ba hình chữ nhật nối thành dải và hai đáy tam giác bằng nhau. Đánh dấu vị trí mặt sẽ dán lịch và phần mép dán.' },
      { id: 'cut-score', title: 'Cắt và tạo nếp', instruction: 'Cắt đường bao, miết các đường gấp rồi gấp thử thành lăng trụ tam giác. Chỉnh các đáy cho khít trước khi dán.' },
      { id: 'assemble-calendar', title: 'Ghép giá lịch', instruction: 'Dán mép dọc và hai đáy để giá đứng vững. Dán tờ lịch hoặc kẹp giấy ghi chú lên một mặt chữ nhật, giữ phần đáy phẳng.' },
      { id: 'decorate-measure', title: 'Hoàn thiện và đo', instruction: 'Trang trí nhẹ, đo chu vi đáy C và chiều cao h của lăng trụ. Giải thích vì sao đáy tam giác giúp lịch đứng chắc trên bàn.', diagram: '/question-bank/visual/triangular_prism/desk-calendar.webp' },
      { ...COMMON_CAPTURE_STEP, diagram: '/question-bank/visual/triangular_prism/desk-calendar.webp' },
    ],
    checklist: [
      { id: 'triangular-prism', label: 'Sản phẩm có dạng lăng trụ đứng tam giác rõ ràng.' },
      { id: 'stable', label: 'Lịch đứng vững và tờ lịch gắn chắc.' },
      { id: 'dimensions', label: 'Em ghi được kích thước đáy và chiều cao lăng trụ.' },
      { id: 'useful', label: 'Sản phẩm có thể đặt và xem trên bàn.' },
    ],
    submissionPrompt: 'Chụp lịch bàn khi đang đứng trên mặt phẳng và một ảnh nhìn rõ đáy tam giác.',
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
    title: 'Làm hộp bút hình lăng trụ đứng tứ giác',
    eyebrow: 'Phần 6 · Hướng dẫn làm sản phẩm thực tế',
    summary: 'Vận dụng lăng trụ đứng tứ giác đáy hình thang để làm một hộp bút có miệng mở, đứng vững trên bàn và nhận ra rõ các mặt của khối.',
    outcome: 'Một hộp bút có thân lăng trụ đứng tứ giác, hai đầu hình thang bằng nhau và miệng mở để sử dụng.',
    estimatedMinutes: 50,
    materials: ['Bìa carton mỏng nhưng cứng', 'Thước, ê-ke, bút chì, kéo và keo', 'Giấy màu hoặc bút màu', 'Một vài cục tẩy hoặc kẹp giấy để thử tải'],
    safetyNotes: COMMON_SAFETY,
    steps: [
      { id: 'plan-holder', title: 'Chọn kích thước hộp bút', instruction: 'Dùng hai đầu hình thang cân có hai đáy song song dài 8 cm và 5 cm, hai cạnh bên dài 5 cm. Chọn chiều dài thân hộp 16 cm để đựng bút và thước ngắn.', diagram: '/practical/quadrilateral-prism/parts-tray-guide.svg' },
      { id: 'sketch-opening', title: 'Vẽ bản triển khai hộp bút', instruction: 'Vẽ bốn hình chữ nhật nối thành dải và hai hình thang bằng nhau ở hai đầu. Có thể để hở một mặt chữ nhật phía trên làm miệng hộp, nhưng giữ nguyên dấu vết để học sinh nhận ra đó là thân lăng trụ.', diagram: '/practical/quadrilateral-prism/parts-tray-guide.svg' },
      { id: 'cut-score', title: 'Cắt và tạo nếp', instruction: 'Thêm tai dán rộng 1 cm ở hai đầu các mặt chữ nhật, cắt đường bao rồi miết các đường gấp. Gấp thử để hai đầu hình thang khép vừa với ba mặt chữ nhật.', diagram: '/practical/quadrilateral-prism/parts-tray-guide.svg' },
      { id: 'assemble-holder', title: 'Dán thành hộp bút', instruction: 'Dán mép dọc trước, sau đó dán hai đầu hình thang và ép tai dán từ trong thân hộp. Để mặt trên mở vừa đủ, gia cố đáy bằng một lớp bìa 8 x 16 cm nếu cần.', diagram: '/practical/quadrilateral-prism/parts-tray-guide.svg' },
      { id: 'test-measure', title: 'Thử dùng và giải thích', instruction: 'Đặt vài chiếc bút vào hộp, kiểm tra hộp không nghiêng. Chỉ ra hai đáy hình thang, bốn mặt bên của lăng trụ và giải thích vì sao có thể mở một mặt để sử dụng làm hộp bút.', diagram: '/question-bank/visual/quadrilateral_prism/parts-tray.webp' },
      { ...COMMON_CAPTURE_STEP, diagram: '/question-bank/visual/quadrilateral_prism/parts-tray.webp' },
    ],
    checklist: [
      { id: 'prism-shape', label: 'Thân hộp giữ rõ dạng lăng trụ đứng tứ giác.' },
      { id: 'open-useful', label: 'Miệng khay mở phía trên và chứa được đồ dùng nhẹ.' },
      { id: 'stable', label: 'Khay nằm vững, hai đầu hình thang không bị bung.' },
      { id: 'explanation', label: 'Em chỉ được hai đáy hình thang và mặt đã bỏ để tạo miệng khay.' },
    ],
    submissionPrompt: 'Chụp khay khi có vài đồ dùng nhỏ bên trong và một góc nhìn rõ một đầu hình thang.',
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
    title: 'Tạo cây thông từ bốn chóp tam giác đều',
    eyebrow: 'Phần 6 · Hướng dẫn làm sản phẩm thực tế',
    summary: 'Làm bốn hình chóp tam giác đều có kích thước giảm dần rồi xếp thành cây thông trang trí để bàn.',
    outcome: 'Một cây thông cân đối từ bốn khối chóp tam giác, có thể đứng vững mà không dùng vật liệu nguy hiểm.',
    estimatedMinutes: 60,
    materials: ['Bìa màu xanh hoặc carton mỏng', 'Thước, compa, bút chì, kéo và keo', 'Ống hút giấy cứng, dải bìa làm vòng chặn và một đế bìa phẳng', 'Dây giấy hoặc hình cắt trang trí nhẹ'],
    safetyNotes: [...COMMON_SAFETY, 'Nhờ người lớn hỗ trợ tạo lỗ nhỏ tại tâm đáy và đỉnh; không tự dùng vật nhọn xuyên bìa.'],
    steps: [
      { id: 'plan-sizes', title: 'Chọn bốn kích thước', instruction: 'Chọn cạnh đáy bốn khối lần lượt khoảng 12 cm, 10 cm, 8 cm và 6 cm. Chuẩn bị một ống hút giấy cứng dài khoảng 28 cm làm trục đỡ và một đế bìa rộng.', diagram: '/practical/triangular-pyramid/supported-tree-guide.svg' },
      { id: 'draw-four-nets', title: 'Vẽ bốn bản triển khai', instruction: 'Vẽ bốn bản triển khai hình chóp tam giác đều theo cùng một tỉ lệ. Trước khi cắt, đánh dấu tâm đáy và đỉnh S; đây là hai vị trí trục giấy sẽ đi qua.', diagram: '/practical/triangular-pyramid/supported-tree-guide.svg' },
      { id: 'build-four-pyramids', title: 'Tạo bốn vỏ chóp', instruction: 'Nhờ người lớn tạo lỗ nhỏ tại tâm đáy và đỉnh S. Cắt, miết và dán từng khối nhưng để hở một mối ghép cuối để có thể luồn trục giấy, sau đó mới khép kín.', diagram: '/practical/triangular-pyramid/supported-tree-guide.svg' },
      { id: 'stack-tree', title: 'Lắp cây vào trục đỡ', instruction: 'Dán ống hút giấy thẳng đứng lên đế. Luồn khối lớn nhất trước, rồi gắn một vòng chặn bằng dải bìa cuộn trên trục; tiếp tục với ba khối nhỏ hơn. Mỗi vòng chặn phải đỡ đáy tầng phía trên, không dán đáy trực tiếp lên đỉnh nhọn.', diagram: '/practical/triangular-pyramid/supported-tree-guide.svg' },
      { id: 'decorate-explain', title: 'Trang trí và kiểm tra', instruction: 'Trang trí bằng hình cắt giấy nhẹ, xoay đế để kiểm tra cây không nghiêng. Chỉ ra bốn hình chóp, trục đỡ và giải thích vì sao tầng lớn ở dưới giúp sản phẩm ổn định.', diagram: '/practical/triangular-pyramid/supported-tree-guide.svg' },
      { ...COMMON_CAPTURE_STEP, diagram: '/practical/triangular-pyramid/supported-tree-guide.svg' },
    ],
    checklist: [
      { id: 'four-pyramids', label: 'Cây dùng đủ bốn hình chóp tam giác đều.' },
      { id: 'ordered', label: 'Các khối được xếp từ lớn đến nhỏ, tương đối thẳng tâm.' },
      { id: 'stable', label: 'Cây đứng vững trên đế bìa.' },
      { id: 'explanation', label: 'Em giải thích được cấu trúc và kích thước các tầng.' },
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
    title: 'Tạo cây thông từ bốn chóp tứ giác đều',
    eyebrow: 'Phần 6 · Hướng dẫn làm sản phẩm thực tế',
    summary: 'Tạo bốn hình chóp tứ giác đều giảm dần kích thước và xếp thành cây thông trang trí để bàn.',
    outcome: 'Một cây thông bốn tầng từ các chóp đáy vuông, cân đối và đứng vững trên đế.',
    estimatedMinutes: 60,
    materials: ['Bìa màu xanh hoặc carton mỏng', 'Thước, ê-ke, compa, kéo và keo', 'Ống hút giấy cứng, dải bìa làm vòng chặn và đế bìa vuông', 'Hình cắt giấy trang trí nhẹ'],
    safetyNotes: [...COMMON_SAFETY, 'Nhờ người lớn hỗ trợ tạo lỗ nhỏ tại tâm đáy và đỉnh; không tự dùng vật nhọn xuyên bìa.'],
    steps: [
      { id: 'plan-sizes', title: 'Chọn kích thước bốn tầng', instruction: 'Chọn cạnh đáy lần lượt khoảng 14 cm, 11 cm, 8 cm và 5 cm. Phác vị trí xếp chồng và kiểm tra tầng dưới đủ rộng để đỡ tầng trên.' },
      { id: 'draw-four-nets', title: 'Vẽ bốn bản triển khai', instruction: 'Vẽ bốn bản triển khai đáy vuông với bốn tam giác cân bao quanh. Giữ cùng tỉ lệ giữa cạnh đáy và chiều cao tam giác để các tầng có dáng thống nhất.' },
      { id: 'build-pyramids', title: 'Tạo bốn vỏ chóp', instruction: 'Đánh dấu tâm đáy và đỉnh S, nhờ người lớn tạo hai lỗ nhỏ rồi mới cắt, miết và gấp. Dán gần kín từng khối, luồn thử trục giấy qua hai lỗ rồi mới khép mối dán cuối.', diagram: '/practical/square-pyramid/supported-tree-guide.svg' },
      { id: 'stack-tree', title: 'Lắp các tầng có trục đỡ', instruction: 'Dán một ống hút giấy cứng thẳng đứng lên đế, luồn các tầng đã tạo lỗ từ lớn đến nhỏ và đặt một vòng chặn bằng bìa cuộn dưới mỗi tầng. Không dán đáy phẳng trực tiếp lên đỉnh nhọn.', diagram: '/practical/square-pyramid/supported-tree-guide.svg' },
      { id: 'decorate-explain', title: 'Trang trí và giải thích', instruction: 'Trang trí bằng dây giấy hoặc hình cắt nhẹ. Xoay đế để kiểm tra cây không nghiêng; đo cạnh đáy của hai tầng và giải thích vai trò của trục đỡ, vòng chặn và thứ tự kích thước.', diagram: '/practical/square-pyramid/supported-tree-guide.svg' },
      { ...COMMON_CAPTURE_STEP, diagram: '/practical/square-pyramid/supported-tree-guide.svg' },
    ],
    checklist: [
      { id: 'four-pyramids', label: 'Sản phẩm dùng đủ bốn chóp tứ giác đều.' },
      { id: 'aligned', label: 'Các tầng xếp từ lớn đến nhỏ và gần thẳng tâm.' },
      { id: 'stable', label: 'Cây đứng vững, không có vật trang trí nặng.' },
      { id: 'explanation', label: 'Em nêu được đáy vuông và kích thước các tầng.' },
    ],
    submissionPrompt: 'Chụp cây thông toàn cảnh và một ảnh từ trên hơi chếch để thấy các đáy vuông của từng tầng.',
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
    title: 'Làm hộp đựng bút hình trụ',
    eyebrow: 'Phần 6 · Hướng dẫn làm sản phẩm thực tế',
    summary: 'Biến mô hình hình trụ thành hộp bút có đáy chắc, miệng mở và trang trí theo ý thích.',
    outcome: 'Một hộp bút hình trụ dùng được, có bán kính và chiều cao phù hợp với bàn học.',
    estimatedMinutes: 45,
    materials: ['Bìa mềm hoặc giấy bìa có hoa văn', 'Compa, thước, bút chì, kéo và keo', 'Một miếng bìa cứng làm đáy', 'Giấy màu trang trí'],
    safetyNotes: COMMON_SAFETY,
    steps: [
      { id: 'plan-holder', title: 'Chọn kích thước hộp bút', instruction: 'Đo chiều dài bút thường dùng. Chọn chiều cao hộp thấp hơn bút khoảng 3-5 cm và bán kính đủ để chứa số bút mong muốn.' },
      { id: 'draw-body-base', title: 'Vẽ thân, tai dán và đáy', instruction: 'Tính chiều dài hình chữ nhật bằng 2πR, thêm mép dán dọc 1 cm. Dọc cạnh dưới, thêm dải tai rộng 1 cm và chia thành các tai nhỏ khoảng 1,5 cm. Vẽ hai hình tròn bán kính R để ghép thành đáy hai lớp.', diagram: '/practical/cylinder/pencil-holder-guide.svg' },
      { id: 'roll-glue', title: 'Cuộn và dán thân', instruction: 'Cắt các đường chia tai đến đường gấp, uốn cong bìa rồi cuộn thành ống trụ và dán mép dọc. Giữ ống tròn bằng cách đặt tạm quanh một chai sạch có kích thước gần phù hợp rồi rút chai ra.', diagram: '/practical/cylinder/pencil-holder-guide.svg' },
      { id: 'reinforce-base', title: 'Dán đáy chắc', instruction: 'Gập các tai đáy vào trong, bôi keo và đặt hình tròn thứ nhất lên vòng tai. Dán hình tròn thứ hai chồng bên ngoài để gia cố, ép đều quanh chu vi rồi đặt hộp lên bàn kiểm tra đáy phẳng.', diagram: '/practical/cylinder/pencil-holder-guide.svg' },
      { id: 'decorate-test', title: 'Trang trí và thử dùng', instruction: 'Trang trí bằng giấy màu phẳng, cho vài chiếc bút vào thử và kiểm tra hộp không nghiêng. Đo lại R, h và giải thích phần nào là mặt đáy, mặt xung quanh.' },
      COMMON_CAPTURE_STEP,
    ],
    checklist: [
      { id: 'cylinder-shape', label: 'Hộp giữ rõ dạng hình trụ và miệng tròn.' },
      { id: 'strong-base', label: 'Đáy kín, phẳng và chịu được vài chiếc bút.' },
      { id: 'stable', label: 'Hộp không nghiêng hoặc lăn khi đặt trên bàn.' },
      { id: 'explanation', label: 'Em chỉ được R, h, đáy và mặt xung quanh.' },
    ],
    submissionPrompt: 'Chụp hộp bút khi đang sử dụng và thêm một ảnh nhìn từ trên xuống để thấy miệng tròn.',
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
    title: 'Làm mũ sinh nhật Baby Shark hình nón',
    eyebrow: 'Phần 6 · Hướng dẫn làm sản phẩm thực tế',
    summary: 'Ứng dụng mặt nón để làm mũ sinh nhật Baby Shark bằng giấy, trang trí bằng các chi tiết cắt phẳng an toàn.',
    outcome: 'Một chiếc mũ sinh nhật Baby Shark hình nón nhẹ, vừa vòng đầu và có dây đeo an toàn.',
    estimatedMinutes: 45,
    materials: ['Giấy bìa màu khổ lớn', 'Thước dây, compa, bút chì, kéo và keo', 'Giấy màu làm họa tiết trang trí', 'Dây chun mềm; người lớn hỗ trợ tạo lỗ'],
    safetyNotes: [...COMMON_SAFETY, 'Không quấn dây quá chặt; nhờ người lớn hỗ trợ tạo lỗ và kiểm tra dây đeo.'],
    steps: [
      { id: 'measure-head', title: 'Đo và chọn kích thước', instruction: 'Đo vòng đầu C bằng thước dây, cộng thêm 1-2 cm để mũ không chật. Chọn đường sinh l khoảng 24-26 cm rồi tính góc hình quạt theo công thức α = 360 x C/(2πl).' },
      { id: 'draw-hat-sector', title: 'Vẽ hình quạt làm mũ', instruction: 'Vẽ hình quạt theo kích thước đã tính và thêm mép dán khoảng 1,5 cm. Thử quấn bản giấy nháp trước để kiểm tra độ vừa.' },
      { id: 'decorate-flat', title: 'Trang trí Baby Shark khi còn phẳng', instruction: 'Vẽ hoặc dán các chi tiết giấy phẳng theo chủ đề Baby Shark lên mặt trước của hình quạt. Dùng màu nhẹ, tránh chi tiết cứng, nhọn hay quá nặng.' },
      { id: 'roll-glue-hat', title: 'Cuộn và dán mũ', instruction: 'Cuộn hình quạt thành nón, căn hai cạnh thẳng rồi dán mép từ đỉnh xuống dưới. Giữ mối dán phẳng, chờ keo khô và kiểm tra họa tiết nằm đúng phía trước.', diagram: '/question-bank/visual/cone/birthday-hat.webp' },
      { id: 'attach-strap', title: 'Gắn dây và kiểm tra', instruction: 'Nhờ người lớn tạo hai lỗ nhỏ đối xứng gần mép dưới, luồn dây chun mềm và buộc nút chắc. Kiểm tra dây không quá chặt, mũ không che mắt và các họa tiết không bị bong.', diagram: '/question-bank/visual/cone/birthday-hat.webp' },
      { ...COMMON_CAPTURE_STEP, diagram: '/question-bank/visual/cone/birthday-hat.webp' },
    ],
    checklist: [
      { id: 'cone-shape', label: 'Mũ giữ rõ dạng hình nón và đỉnh khép gọn.' },
      { id: 'comfortable', label: 'Mũ vừa, nhẹ và dây không quá chặt.' },
      { id: 'safe-decoration', label: 'Chi tiết trang trí bằng giấy, không sắc hoặc nặng.' },
      { id: 'explanation', label: 'Em nêu được đường sinh và chu vi mép mũ.' },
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
    title: 'Làm quả địa cầu giấy có đế đỡ',
    eyebrow: 'Phần 6 · Hướng dẫn làm sản phẩm thực tế',
    summary: 'Dùng lại mẫu tám múi, ghép thành quả cầu rồi dán các mảng lục địa đơn giản và đặt lên một đế vòng bằng bìa.',
    outcome: 'Một quả địa cầu giấy tương đối tròn, nhận biết được xích đạo, hai cực và đứng vững trên đế đỡ.',
    estimatedMinutes: 65,
    materials: ['Tám múi giấy theo mẫu ở phần 6', 'Giấy màu xanh dương, xanh lá và bìa cứng làm đế', 'Compa, thước, bút chì, kéo và keo', 'Bút màu để kẻ xích đạo, đánh dấu hai cực'],
    safetyNotes: COMMON_SAFETY,
    steps: [
      { id: 'plan-globe', title: 'Chuẩn bị tám múi', instruction: 'Dùng đúng mẫu múi dài 18 cm ở phần 6, can đủ tám múi trên giấy xanh dương và đánh dấu đường ngang giữa mỗi múi để căn thành đường xích đạo.', diagram: '/practical/sphere/eight-gore-template.svg' },
      { id: 'color-gores', title: 'Chuẩn bị mảng lục địa', instruction: 'Cắt 5-7 mảng giấy xanh lá có hình đơn giản, kích thước nhỏ hơn bề rộng một hoặc hai múi. Chưa dán lên múi lúc còn phẳng để tránh các mảng bị lệch qua đường nối.', diagram: '/practical/sphere/globe-assembly.svg' },
      { id: 'assemble-globe', title: 'Ghép và trang trí quả cầu', instruction: 'Uốn cong, ghép tám múi giống quy trình phần 6 và căn tám dấu giữa thành một vòng xích đạo. Khi keo đã khô, dán các mảng lục địa nhẹ lên bề mặt, miết từ giữa ra mép.', diagram: '/practical/sphere/globe-assembly.svg' },
      { id: 'build-stand', title: 'Làm đế vòng', instruction: 'Dùng compa vẽ hai đường tròn đồng tâm trên bìa: đường kính ngoài 16 cm và đường kính trong 11 cm rồi cắt thành vòng. Cắt thêm dải bìa dài khoảng 51 cm, cao 4 cm; dùng 1 cm làm tai dán, cuộn dải quanh mép ngoài và dán thành chân đế cao 3 cm.', diagram: '/practical/sphere/globe-stand.svg' },
      { id: 'test-explain', title: 'Đặt lên đế và kiểm tra', instruction: 'Đặt quả địa cầu vào vòng đỡ, kiểm tra không lăn và không bị bẹp. Chỉ ra hai cực, xích đạo, tâm ước lượng O, bán kính R và đường kính 2R.', diagram: '/practical/sphere/globe-stand.svg' },
      { ...COMMON_CAPTURE_STEP, diagram: '/practical/sphere/globe-stand.svg' },
    ],
    checklist: [
      { id: 'globe-shape', label: 'Quả địa cầu tương đối tròn và các múi ghép chắc.' },
      { id: 'landmarks', label: 'Có xích đạo, hai cực và các mảng màu dễ nhận biết.' },
      { id: 'safe-stand', label: 'Đế vòng vững và giữ quả địa cầu không bị lăn.' },
      { id: 'explanation', label: 'Em chỉ được tâm, bán kính và đường kính.' },
    ],
    submissionPrompt: 'Chụp quả địa cầu trên đế đỡ từ hai góc, trong đó có một ảnh nhìn rõ đường xích đạo.',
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

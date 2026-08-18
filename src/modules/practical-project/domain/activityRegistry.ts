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
  steps: Array<Omit<PracticalInstructionStep, 'diagram'>>
}

function defineActivity(draft: ActivityDraft): PracticalActivity {
  const prefix = draft.kind === 'basic_build' ? 'basic' : 'creative'
  return {
    ...draft,
    steps: draft.steps.map((step, index) => ({
      ...step,
      diagram: `/practical/${draft.assetFolder}/ai-guides/${prefix}-${String(index + 1).padStart(2, '0')}-${step.id}.webp`,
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
    title: 'Xếp khối hộp chữ nhật bằng bìa',
    eyebrow: 'Phần 6 · Xếp khối cơ bản',
    summary: 'Chọn từng bước để xem hướng dẫn, sau đó đo, cắt, gấp và ghép một hình hộp chữ nhật đúng kích thước.',
    outcome: 'Một mô hình hộp chữ nhật có ghi đủ chiều dài, chiều rộng và chiều cao.',
    estimatedMinutes: 35,
    materials: ['Bìa carton mỏng hoặc giấy bìa A4', 'Thước thẳng và bút chì', 'Kéo', 'Keo dán hoặc băng dính giấy'],
    safetyNotes: COMMON_SAFETY,
    steps: [
      { id: 'prepare-materials', title: 'Chuẩn bị vật liệu', instruction: 'Chọn bìa phẳng, không quá dày để kéo cắt được. Đặt bìa, thước, bút chì, kéo và keo trên bàn rộng, khô và đủ sáng.', tip: 'Bìa hộp bánh hoặc giấy bìa 250-350 gsm dễ gấp hơn carton nhiều lớp.' },
      { id: 'choose-dimensions', title: 'Chọn kích thước', instruction: 'Dùng mẫu chiều dài a = 12 cm, chiều rộng b = 8 cm và chiều cao h = 5 cm. Ghi ba kích thước ra nháp trước khi vẽ để không nhầm cạnh.' },
      { id: 'draw-six-faces', title: 'Vẽ đúng 6 mặt', instruction: 'Vẽ một dải bốn mặt bên lần lượt 12 x 5, 8 x 5, 12 x 5 và 8 x 5 cm. Gắn hai mặt đáy 12 x 8 cm vào hai cạnh đối diện của một mặt 12 x 5 cm như mẫu.', tip: 'Đo lại từng cạnh chung: hai hình kề nhau phải có cạnh tiếp giáp dài bằng nhau.' },
      { id: 'add-glue-tabs', title: 'Thêm tai dán', instruction: 'Thêm tai dán rộng 1-1,5 cm ở mép nối dọc và các mép ngoài dùng để khép hai mặt đáy. Vát chéo hai đầu tai để khi gấp các lớp bìa không chồng cộm lên nhau.', tip: 'Không vẽ tai dán trên đường nối giữa hai mặt đã liền nhau.' },
      { id: 'cut-outline', title: 'Cắt đường bao', instruction: 'Cắt chậm theo đường viền ngoài và quanh các tai dán. Giữ nguyên toàn bộ đường phân chia giữa các mặt vì đó là đường gấp, không phải đường cắt.', tip: 'Xoay tấm bìa theo hướng kéo thay vì cố bẻ cổ tay ở góc hẹp.' },
      { id: 'score-and-fold', title: 'Miết và gấp nếp', instruction: 'Đặt thước đúng trên từng đường gấp, dùng đầu bút hết mực hoặc cạnh tù của kéo miết nhẹ rồi gấp thử từng mặt khoảng 90°. Không dùng lưỡi dao rạch xuyên bìa.', tip: 'Gấp thử toàn bộ khi chưa bôi keo để phát hiện mặt nào bị lệch.' },
      { id: 'glue-assemble', title: 'Dán và ghép khối', instruction: 'Dựng dải bốn mặt bên, dán mép nối dọc trước. Tiếp theo khép một mặt đáy, chờ keo bám rồi mới khép mặt còn lại. Ép từng tai dán 10-15 giây để mối nối phẳng và chắc.', tip: 'Chỉ bôi một lớp keo mỏng; quá nhiều keo làm bìa cong và lâu khô.' },
      { id: 'measure-verify', title: 'Đo và kiểm tra', instruction: 'Đếm đủ 6 mặt, kiểm tra các mép khép kín và đặt khối trên bàn xem có đứng vững không. Đo lại a, b, h; sai lệch khoảng 2-3 mm là chấp nhận được, rồi đối chiếu V = a x b x h.' },
    ],
    checklist: [
      { id: 'six-faces', label: 'Khối có đủ 6 mặt và các mặt ghép kín.' },
      { id: 'dimensions', label: 'Em đã ghi đủ chiều dài, chiều rộng, chiều cao.' },
      { id: 'stable', label: 'Khối đứng vững, không bị bung tai dán.' },
      { id: 'formula', label: 'Em đã kiểm tra kích thước bằng công thức thể tích.' },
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
    title: 'Sáng tạo đồ vật từ khối hộp chữ nhật',
    eyebrow: 'Phần 7 · Thử thách sáng tạo',
    summary: 'Tham khảo các bước để biến một hay nhiều khối hộp chữ nhật thành đồ vật nhỏ có ích hoặc mô hình do em tự nghĩ ra.',
    outcome: 'Một sản phẩm sáng tạo dùng ít nhất một khối hộp chữ nhật và có phần giải thích kích thước.',
    estimatedMinutes: 50,
    materials: ['Bìa carton tái sử dụng', 'Thước, bút chì, kéo và keo', 'Giấy màu hoặc bút màu để trang trí', 'Điện thoại để chụp ảnh hoặc quay video ngắn'],
    safetyNotes: COMMON_SAFETY,
    steps: [
      { id: 'choose-idea', title: 'Chọn ý tưởng phù hợp', instruction: 'Chọn sản phẩm có cấu trúc chính từ hình hộp chữ nhật, chẳng hạn hộp quà có nắp, hộp bút, khay để đồ hoặc ngôi nhà nhỏ. Ưu tiên ý tưởng vừa sức và dùng được.' },
      { id: 'sketch-two-views', title: 'Phác thảo hai góc nhìn', instruction: 'Vẽ nhanh sản phẩm nhìn từ phía trước và từ trên xuống. Khoanh từng phần có dạng hình hộp chữ nhật để biết cần làm bao nhiêu khối.' },
      { id: 'plan-lid-clearance', title: 'Chốt kích thước từng phần', instruction: 'Ghi chiều dài, chiều rộng, chiều cao của từng khối. Nếu làm hộp có nắp rời, để lòng nắp lớn hơn thân hộp khoảng 2-3 mm mỗi chiều để đóng mở dễ dàng.' },
      { id: 'build-base-and-lid', title: 'Tạo khối nền', instruction: 'Làm từng khối theo đúng quy trình ở phần 6: vẽ 6 mặt, thêm tai dán, cắt, miết nếp, gấp thử rồi mới dán. Kiểm tra từng khối đứng vững trước khi ghép chung.' },
      { id: 'decorate-finish', title: 'Ghép và hoàn thiện', instruction: 'Ghép các khối bằng mặt tiếp xúc rộng, giữ cho các cạnh thẳng hàng. Trang trí bằng giấy màu hoặc bút màu nhưng không che kín toàn bộ đường cạnh của khối chính.' },
      { id: 'measure-explain', title: 'Đo và giải thích', instruction: 'Chọn một khối chính, ghi lại a, b, h và tính V = a x b x h. Chuẩn bị 2-3 câu giải thích sản phẩm dùng để làm gì và em đã ghép các khối ra sao.' },
      COMMON_CAPTURE_STEP,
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
    title: 'Xếp hình lập phương bằng bìa',
    eyebrow: 'Phần 6 · Xếp khối cơ bản',
    summary: 'Đo một cạnh, vẽ sáu hình vuông bằng nhau rồi cắt, gấp và ghép thành hình lập phương.',
    outcome: 'Một hình lập phương cạnh 6 cm, các mặt vuông khép kín và các cạnh thẳng hàng.',
    estimatedMinutes: 30,
    materials: ['Giấy bìa hoặc carton mỏng', 'Thước thẳng, ê-ke và bút chì', 'Kéo', 'Keo dán hoặc băng dính giấy'],
    safetyNotes: COMMON_SAFETY,
    steps: [
      { id: 'prepare-materials', title: 'Chuẩn bị vật liệu', instruction: 'Chọn một tấm bìa phẳng, dễ gấp. Đặt thước, ê-ke, bút chì, kéo và keo ngay ngắn trên bàn.' },
      { id: 'choose-edge', title: 'Chọn độ dài cạnh', instruction: 'Chọn cạnh a = 6 cm. Dùng ê-ke kiểm tra các góc vuông và thử bố trí sáu hình vuông trên bìa trước khi kẻ đậm.' },
      { id: 'draw-net', title: 'Vẽ hình khai triển', instruction: 'Vẽ bốn hình vuông 6 x 6 cm thành một hàng. Gắn thêm một hình vuông phía trên và một hình vuông phía dưới hình thứ hai để tạo bản triển khai hình chữ thập.' },
      { id: 'add-tabs-cut', title: 'Thêm tai dán và cắt', instruction: 'Vẽ tai dán rộng khoảng 1 cm ở các mép ngoài cần khép. Cắt đúng đường bao, không cắt vào các đường nối giữa hai hình vuông.', tip: 'Vát nhẹ hai đầu tai dán để các góc không bị cộm.' },
      { id: 'score-fold', title: 'Miết và gấp nếp', instruction: 'Miết nhẹ toàn bộ đường nối bằng đầu bút hết mực, sau đó gấp thử từng mặt 90°. Sáu mặt phải khép được mà không chồng lên nhau.' },
      { id: 'glue-cube', title: 'Dán thành khối', instruction: 'Dán mép bên trước để dựng bốn mặt xung quanh, rồi khép hai mặt còn lại. Giữ từng tai dán 10-15 giây để keo bám chắc.' },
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
    eyebrow: 'Phần 7 · Thử thách sáng tạo',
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
    title: 'Xếp lăng trụ đứng tam giác bằng bìa',
    eyebrow: 'Phần 6 · Xếp khối cơ bản',
    summary: 'Tạo hai đáy tam giác bằng nhau và ba mặt bên hình chữ nhật để ghép thành lăng trụ đứng.',
    outcome: 'Một lăng trụ đứng có đáy tam giác vuông 6-8-10 cm và chiều cao 12 cm.',
    estimatedMinutes: 35,
    materials: ['Giấy bìa hoặc carton mỏng', 'Thước, ê-ke và bút chì', 'Kéo', 'Keo dán'],
    safetyNotes: COMMON_SAFETY,
    steps: [
      { id: 'prepare-materials', title: 'Chuẩn bị vật liệu', instruction: 'Trải tấm bìa phẳng trên bàn và chuẩn bị thước, ê-ke, bút chì, kéo, keo. Chọn bìa đủ dài để đặt dải ba mặt bên.' },
      { id: 'choose-dimensions', title: 'Chọn kích thước', instruction: 'Dùng đáy là tam giác vuông có ba cạnh 6 cm, 8 cm, 10 cm và chiều cao lăng trụ h = 12 cm. Vẽ thử tam giác bằng ê-ke để kiểm tra góc vuông.' },
      { id: 'draw-net', title: 'Vẽ năm mặt', instruction: 'Vẽ ba hình chữ nhật nối thành dải, lần lượt 6 x 12, 8 x 12 và 10 x 12 cm. Gắn hai tam giác vuông 6-8-10 bằng nhau vào hai cạnh đối diện của một hình chữ nhật phù hợp.' },
      { id: 'add-tabs-cut', title: 'Thêm tai dán và cắt', instruction: 'Thêm tai dán rộng 1-1,5 cm ở mép nối dọc và quanh các cạnh đáy cần khép. Cắt theo đường bao, giữ nguyên đường nối giữa các mặt.' },
      { id: 'score-fold', title: 'Miết và gấp thử', instruction: 'Miết các đường gấp bằng đầu bút hết mực. Gấp dải ba hình chữ nhật thành ống tam giác và thử khép hai đáy trước khi bôi keo.' },
      { id: 'glue-prism', title: 'Dán thành lăng trụ', instruction: 'Dán mép dọc của ba mặt bên trước, sau đó khép từng đáy tam giác. Ép tai dán từ trong ra ngoài để mép phẳng và khối không bị vặn.' },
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
    eyebrow: 'Phần 7 · Thử thách sáng tạo',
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
      { id: 'decorate-measure', title: 'Hoàn thiện và đo', instruction: 'Trang trí nhẹ, đo chu vi đáy C và chiều cao h của lăng trụ. Giải thích vì sao đáy tam giác giúp lịch đứng chắc trên bàn.' },
      COMMON_CAPTURE_STEP,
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
    title: 'Xếp lăng trụ đứng tứ giác bằng bìa',
    eyebrow: 'Phần 6 · Xếp khối cơ bản',
    summary: 'Dùng hai đáy hình thang bằng nhau và bốn mặt bên chữ nhật để dựng một lăng trụ đứng tứ giác.',
    outcome: 'Một lăng trụ đứng đáy hình thang cân, chiều cao 12 cm, các cạnh bên song song.',
    estimatedMinutes: 40,
    materials: ['Giấy bìa hoặc carton mỏng', 'Thước, ê-ke và bút chì', 'Kéo', 'Keo dán'],
    safetyNotes: COMMON_SAFETY,
    steps: [
      { id: 'prepare-materials', title: 'Chuẩn bị vật liệu', instruction: 'Chọn bìa phẳng, đủ dài để vẽ dải bốn mặt bên. Chuẩn bị thước, ê-ke, bút chì, kéo và keo.' },
      { id: 'choose-trapezoid', title: 'Chọn đáy hình thang', instruction: 'Vẽ hình thang cân có hai đáy song song dài 8 cm và 5 cm, hai cạnh bên dài 5 cm. Chọn chiều cao lăng trụ h = 12 cm.' },
      { id: 'draw-net', title: 'Vẽ sáu mặt', instruction: 'Vẽ bốn hình chữ nhật nối thành dải, có chiều cao 12 cm và chiều rộng lần lượt 8, 5, 5, 5 cm theo chu vi đáy. Gắn hai hình thang bằng nhau vào hai cạnh đối diện của một mặt phù hợp.' },
      { id: 'add-tabs-cut', title: 'Thêm tai dán và cắt', instruction: 'Thêm tai dán ở mép nối dọc và quanh hai đáy hình thang. Cắt chậm theo đường bao, không cắt các đường gấp giữa những mặt liền nhau.' },
      { id: 'score-fold', title: 'Miết và gấp thử', instruction: 'Miết các đường nối, gấp dải bốn mặt bên thành ống rồi thử khép hai đáy. Các cạnh tiếp giáp phải có cùng độ dài.' },
      { id: 'glue-prism', title: 'Dán thành khối', instruction: 'Dán mép dọc trước, sau đó dán từng đáy hình thang. Ép đều các tai dán để bốn cạnh bên thẳng, song song và khối không bị xoắn.' },
      { id: 'verify-prism', title: 'Đo và kiểm tra', instruction: 'Kiểm tra đủ 6 mặt, hai đáy hình thang bằng nhau và song song. Đo chiều cao h, tính chu vi đáy C rồi đối chiếu Sxq = C x h.' },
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
    title: 'Làm hộp bút lăng trụ tứ giác',
    eyebrow: 'Phần 7 · Thử thách sáng tạo',
    summary: 'Biến lăng trụ đứng đáy hình thang thành hộp bút để bàn có một mặt mở và đáy đủ rộng.',
    outcome: 'Một hộp bút dạng lăng trụ tứ giác, đứng vững và chứa được đồ dùng học tập nhẹ.',
    estimatedMinutes: 50,
    materials: ['Bìa carton mỏng nhưng cứng', 'Thước, ê-ke, bút chì, kéo và keo', 'Giấy màu hoặc bút màu', 'Một vài bút chì để thử tải'],
    safetyNotes: COMMON_SAFETY,
    steps: [
      { id: 'plan-holder', title: 'Chọn dáng hộp bút', instruction: 'Chọn mặt cắt hình thang có đáy rộng để hộp không đổ. Đặt chiều dài hộp khoảng 12-15 cm, đủ cho bút chì và thước ngắn.' },
      { id: 'sketch-opening', title: 'Phác thảo phần mở', instruction: 'Vẽ bản triển khai lăng trụ tứ giác và đánh dấu một mặt chữ nhật sẽ để mở. Thêm đáy hoặc mép chặn để bút không trượt ra.' },
      { id: 'cut-score', title: 'Cắt và tạo nếp', instruction: 'Cắt bản triển khai cùng các tai dán, miết nếp rồi gấp thử. Kiểm tra mặt mở hướng lên và đáy rộng nằm đúng phía dưới.' },
      { id: 'assemble-holder', title: 'Dán hộp bút', instruction: 'Dán các mặt kín trước, giữ lại phần miệng mở. Gia cố mặt đáy bằng một lớp bìa thứ hai nếu hộp còn mềm.' },
      { id: 'test-measure', title: 'Thử tải và giải thích', instruction: 'Đặt vài bút chì vào hộp, kiểm tra độ vững rồi đo chu vi đáy C và chiều cao h. Giải thích mặt đáy nào giúp sản phẩm không bị lật.' },
      COMMON_CAPTURE_STEP,
    ],
    checklist: [
      { id: 'prism-shape', label: 'Thân hộp giữ rõ dạng lăng trụ đứng tứ giác.' },
      { id: 'open-useful', label: 'Miệng hộp mở đúng hướng và chứa được bút.' },
      { id: 'stable', label: 'Hộp không đổ khi thử với vài đồ dùng nhẹ.' },
      { id: 'explanation', label: 'Em nêu được đáy tứ giác, C và h.' },
    ],
    submissionPrompt: 'Chụp hộp bút khi có vài chiếc bút bên trong và một góc nhìn rõ đáy tứ giác.',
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
    title: 'Xếp hình chóp tam giác đều bằng bìa',
    eyebrow: 'Phần 6 · Xếp khối cơ bản',
    summary: 'Vẽ bốn tam giác đều bằng nhau, thêm tai dán rồi ghép thành hình chóp tam giác đều.',
    outcome: 'Một hình chóp tam giác đều cạnh 8 cm, bốn mặt tam giác khép kín.',
    estimatedMinutes: 30,
    materials: ['Giấy bìa hoặc carton mỏng', 'Thước và compa', 'Bút chì, kéo', 'Keo dán'],
    safetyNotes: COMMON_SAFETY,
    steps: [
      { id: 'prepare-materials', title: 'Chuẩn bị vật liệu', instruction: 'Trải bìa phẳng và chuẩn bị thước, compa, bút chì, kéo, keo. Kiểm tra đầu compa được đậy khi không sử dụng.' },
      { id: 'draw-triangles', title: 'Dựng tam giác đều', instruction: 'Chọn cạnh a = 8 cm. Dùng thước và compa dựng một tam giác đều chính xác, sau đó dựng thêm ba tam giác đều cùng cạnh quanh ba cạnh của tam giác trung tâm.' },
      { id: 'check-net', title: 'Kiểm tra bản triển khai', instruction: 'Bản triển khai phải có đúng bốn tam giác đều: một tam giác ở giữa và ba tam giác bao quanh. Đo lại các cạnh chung trước khi thêm tai dán.' },
      { id: 'add-tabs-cut', title: 'Thêm tai dán và cắt', instruction: 'Thêm tai dán rộng khoảng 1 cm ở một số cạnh ngoài dùng để khép mặt. Cắt theo đường bao, giữ nguyên ba cạnh nối với tam giác trung tâm.' },
      { id: 'score-fold', title: 'Miết và dựng các mặt', instruction: 'Miết ba cạnh quanh tam giác trung tâm rồi nâng ba mặt bên lên để các đỉnh gặp nhau. Gấp thử tai dán vào phía trong.' },
      { id: 'glue-pyramid', title: 'Dán thành hình chóp', instruction: 'Bôi keo mỏng lên tai dán, ghép lần lượt các cạnh bên và giữ tại đỉnh S cho đến khi khối ổn định.' },
      { id: 'verify-pyramid', title: 'Đo và kiểm tra', instruction: 'Đếm đủ 4 mặt, 4 đỉnh và 6 cạnh. Kiểm tra các mặt là tam giác đều gần bằng nhau, xác định đáy và đỉnh S rồi đặt khối đứng trên từng mặt.' },
    ],
    checklist: [
      { id: 'four-triangles', label: 'Khối có đủ bốn mặt tam giác gần bằng nhau.' },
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
    eyebrow: 'Phần 7 · Thử thách sáng tạo',
    summary: 'Làm bốn hình chóp tam giác đều có kích thước giảm dần rồi xếp thành cây thông trang trí để bàn.',
    outcome: 'Một cây thông cân đối từ bốn khối chóp tam giác, có thể đứng vững mà không dùng vật liệu nguy hiểm.',
    estimatedMinutes: 60,
    materials: ['Bìa màu xanh hoặc carton mỏng', 'Thước, compa, bút chì, kéo và keo', 'Dây giấy hoặc hình cắt trang trí nhẹ', 'Một đế bìa phẳng'],
    safetyNotes: COMMON_SAFETY,
    steps: [
      { id: 'plan-sizes', title: 'Chọn bốn kích thước', instruction: 'Chọn cạnh bốn khối lần lượt khoảng 12 cm, 10 cm, 8 cm và 6 cm. Phác cây thông từ lớn đến nhỏ, kiểm tra tổng chiều cao phù hợp với bàn học.' },
      { id: 'draw-four-nets', title: 'Vẽ bốn bản triển khai', instruction: 'Vẽ bốn bản triển khai, mỗi bản gồm bốn tam giác đều cùng kích thước và có tai dán. Đánh dấu thứ tự lớn, vừa, nhỏ, rất nhỏ ở mặt sau bìa.' },
      { id: 'build-four-pyramids', title: 'Tạo bốn khối chóp', instruction: 'Cắt, miết nếp và dán riêng từng hình chóp. Chờ keo khô, đặt từng khối lên bàn để kiểm tra đáy phẳng và đỉnh cân.' },
      { id: 'stack-tree', title: 'Xếp thành cây thông', instruction: 'Đặt khối lớn nhất lên đế, rồi gắn lần lượt ba khối nhỏ hơn ở chính giữa phía trên. Dùng miếng đệm bìa nhỏ nếu cần để các tầng không trượt.' },
      { id: 'decorate-explain', title: 'Trang trí và giải thích', instruction: 'Trang trí bằng hình cắt giấy nhẹ. Chỉ ra bốn đỉnh chóp và giải thích vì sao phải xếp khối lớn ở dưới, khối nhỏ ở trên để cây đứng vững.' },
      COMMON_CAPTURE_STEP,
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
    title: 'Xếp hình chóp tứ giác đều bằng bìa',
    eyebrow: 'Phần 6 · Xếp khối cơ bản',
    summary: 'Vẽ một đáy vuông và bốn mặt bên tam giác cân bằng nhau để ghép thành hình chóp tứ giác đều.',
    outcome: 'Một hình chóp tứ giác đều có đáy vuông cạnh 8 cm và bốn mặt bên cân đối.',
    estimatedMinutes: 35,
    materials: ['Giấy bìa hoặc carton mỏng', 'Thước, ê-ke, compa và bút chì', 'Kéo', 'Keo dán'],
    safetyNotes: COMMON_SAFETY,
    steps: [
      { id: 'prepare-materials', title: 'Chuẩn bị vật liệu', instruction: 'Chọn bìa phẳng, chuẩn bị thước, ê-ke, compa, bút chì, kéo và keo. Chừa khoảng trống đủ rộng quanh bản triển khai.' },
      { id: 'choose-dimensions', title: 'Chọn kích thước', instruction: 'Chọn đáy vuông cạnh a = 8 cm và chiều cao mỗi tam giác bên khoảng 10 cm. Dựng đáy bằng ê-ke để bốn góc vuông chính xác.' },
      { id: 'draw-net', title: 'Vẽ năm mặt', instruction: 'Vẽ một hình vuông 8 x 8 cm ở giữa. Trên mỗi cạnh của hình vuông, dựng một tam giác cân có đáy 8 cm và cùng chiều cao 10 cm.' },
      { id: 'add-tabs-cut', title: 'Thêm tai dán và cắt', instruction: 'Thêm tai dán rộng khoảng 1 cm ở một cạnh bên của mỗi tam giác, tránh đặt hai tai chồng nhau. Cắt đúng đường bao ngoài.' },
      { id: 'score-fold', title: 'Miết và dựng mặt bên', instruction: 'Miết bốn cạnh của đáy vuông, sau đó nâng bốn tam giác lên để các đỉnh gặp nhau. Gấp tai dán vào trong và thử khép toàn bộ khối.' },
      { id: 'glue-pyramid', title: 'Dán thành hình chóp', instruction: 'Dán lần lượt từng cạnh bên, căn cho bốn đỉnh tam giác gặp tại S. Giữ nhẹ phần đỉnh và các mép đến khi keo bám.' },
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
    eyebrow: 'Phần 7 · Thử thách sáng tạo',
    summary: 'Tạo bốn hình chóp tứ giác đều giảm dần kích thước và xếp thành cây thông trang trí để bàn.',
    outcome: 'Một cây thông bốn tầng từ các chóp đáy vuông, cân đối và đứng vững trên đế.',
    estimatedMinutes: 60,
    materials: ['Bìa màu xanh hoặc carton mỏng', 'Thước, ê-ke, compa, kéo và keo', 'Hình cắt giấy trang trí nhẹ', 'Đế bìa vuông'],
    safetyNotes: COMMON_SAFETY,
    steps: [
      { id: 'plan-sizes', title: 'Chọn kích thước bốn tầng', instruction: 'Chọn cạnh đáy lần lượt khoảng 14 cm, 11 cm, 8 cm và 5 cm. Phác vị trí xếp chồng và kiểm tra tầng dưới đủ rộng để đỡ tầng trên.' },
      { id: 'draw-four-nets', title: 'Vẽ bốn bản triển khai', instruction: 'Vẽ bốn bản triển khai đáy vuông với bốn tam giác cân bao quanh. Giữ cùng tỉ lệ giữa cạnh đáy và chiều cao tam giác để các tầng có dáng thống nhất.' },
      { id: 'build-pyramids', title: 'Tạo bốn hình chóp', instruction: 'Cắt, miết, gấp và dán riêng từng khối. Kiểm tra đáy phẳng, đỉnh cân và để keo khô hoàn toàn.' },
      { id: 'stack-tree', title: 'Xếp chồng các tầng', instruction: 'Gắn khối lớn nhất vào đế vuông, đặt các khối còn lại từ lớn đến nhỏ sao cho tâm các đáy gần thẳng hàng. Dùng miếng bìa đệm phẳng giữa hai tầng.' },
      { id: 'decorate-explain', title: 'Trang trí và giải thích', instruction: 'Trang trí bằng dây giấy hoặc hình cắt nhẹ. Đo cạnh đáy của hai tầng và giải thích vì sao kích thước giảm dần giúp cây có dáng đẹp, ổn định.' },
      COMMON_CAPTURE_STEP,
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
    title: 'Xếp hình trụ bằng bìa',
    eyebrow: 'Phần 6 · Xếp khối cơ bản',
    summary: 'Dùng một hình chữ nhật và hai hình tròn bằng nhau để tạo mô hình hình trụ đúng kích thước.',
    outcome: 'Một hình trụ bán kính 4 cm, chiều cao 12 cm, hai đáy tròn khép kín.',
    estimatedMinutes: 35,
    materials: ['Giấy bìa mềm hoặc carton một lớp', 'Thước, compa và bút chì', 'Kéo', 'Keo dán hoặc băng dính giấy'],
    safetyNotes: COMMON_SAFETY,
    steps: [
      { id: 'prepare-materials', title: 'Chuẩn bị vật liệu', instruction: 'Chọn bìa có thể cuộn cong mà không gãy. Chuẩn bị thước, compa, bút chì, kéo và keo trên bàn phẳng.' },
      { id: 'calculate-net', title: 'Tính kích thước bản trải', instruction: 'Chọn R = 4 cm và h = 12 cm. Tính chu vi đáy 2πR xấp xỉ 25,1 cm; hình chữ nhật mặt xung quanh sẽ dài 25,1 cm và rộng 12 cm.' },
      { id: 'draw-net', title: 'Vẽ các mặt', instruction: 'Vẽ một hình chữ nhật 25,1 x 12 cm và hai hình tròn bán kính 4 cm. Chừa mép dán dọc khoảng 1 cm ở hình chữ nhật và các tai nhỏ quanh một cạnh dài nếu dùng để gắn đáy.' },
      { id: 'cut-precurve', title: 'Cắt và uốn cong trước', instruction: 'Cắt hình chữ nhật và hai hình tròn. Miết nhẹ mặt sau của hình chữ nhật qua mép bàn tròn để bìa cong đều, không tạo nếp gãy.' },
      { id: 'roll-body', title: 'Cuộn thân hình trụ', instruction: 'Cuộn hình chữ nhật sao cho hai cạnh chiều cao trùng nhau, dán mép dọc để tạo ống trụ. Dùng hai hình tròn thử kiểm tra đường kính trước khi keo khô.' },
      { id: 'attach-bases', title: 'Gắn hai đáy tròn', instruction: 'Dán lần lượt hai hình tròn vào hai đầu ống. Ép đều quanh chu vi để đáy không bị lệch và thân không bị bóp méo.' },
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
    eyebrow: 'Phần 7 · Thử thách sáng tạo',
    summary: 'Biến mô hình hình trụ thành hộp bút có đáy chắc, miệng mở và trang trí theo ý thích.',
    outcome: 'Một hộp bút hình trụ dùng được, có bán kính và chiều cao phù hợp với bàn học.',
    estimatedMinutes: 45,
    materials: ['Bìa mềm hoặc giấy bìa có hoa văn', 'Compa, thước, bút chì, kéo và keo', 'Một miếng bìa cứng làm đáy', 'Giấy màu trang trí'],
    safetyNotes: COMMON_SAFETY,
    steps: [
      { id: 'plan-holder', title: 'Chọn kích thước hộp bút', instruction: 'Đo chiều dài bút thường dùng. Chọn chiều cao hộp thấp hơn bút khoảng 3-5 cm và bán kính đủ để chứa số bút mong muốn.' },
      { id: 'draw-body-base', title: 'Vẽ thân và đáy', instruction: 'Tính chiều dài hình chữ nhật bằng 2πR, thêm mép dán 1 cm và vẽ một hình tròn làm đáy. Chuẩn bị thêm một hình tròn thứ hai để gia cố đáy.' },
      { id: 'roll-glue', title: 'Cuộn và dán thân', instruction: 'Uốn cong bìa, cuộn thành ống trụ và dán mép dọc. Giữ ống tròn bằng cách đặt tạm quanh một chai sạch có kích thước gần phù hợp rồi rút chai ra.' },
      { id: 'reinforce-base', title: 'Dán đáy chắc', instruction: 'Dán hai lớp hình tròn làm đáy, ép đều quanh chu vi. Đặt hộp lên bàn để kiểm tra đáy phẳng trước khi trang trí.' },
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
    title: 'Xếp hình nón bằng bìa',
    eyebrow: 'Phần 6 · Xếp khối cơ bản',
    summary: 'Tạo mặt xung quanh từ một hình quạt, sau đó gắn đáy tròn để hoàn thiện mô hình hình nón.',
    outcome: 'Một hình nón bán kính đáy 4 cm, đường sinh 10 cm và đáy tròn khép kín.',
    estimatedMinutes: 35,
    materials: ['Giấy bìa mềm', 'Thước, compa, thước đo góc và bút chì', 'Kéo', 'Keo dán'],
    safetyNotes: COMMON_SAFETY,
    steps: [
      { id: 'prepare-materials', title: 'Chuẩn bị vật liệu', instruction: 'Chọn bìa mềm có thể cuộn cong. Chuẩn bị compa, thước đo góc, thước thẳng, bút chì, kéo và keo.' },
      { id: 'calculate-sector', title: 'Tính hình quạt', instruction: 'Chọn bán kính đáy R = 4 cm và đường sinh l = 10 cm. Góc ở tâm của hình quạt là 360 x R/l = 144 độ.' },
      { id: 'draw-sector-base', title: 'Vẽ mặt xung quanh và đáy', instruction: 'Dùng compa vẽ hình quạt bán kính 10 cm, góc 144 độ; thêm mép dán khoảng 1 cm ở một cạnh thẳng. Vẽ thêm hình tròn bán kính 4 cm làm đáy.' },
      { id: 'cut-precurve', title: 'Cắt và uốn cong', instruction: 'Cắt hình quạt và hình tròn. Uốn nhẹ hình quạt theo chiều cong, tránh gấp thành nếp thẳng.' },
      { id: 'roll-cone', title: 'Cuộn thành mặt nón', instruction: 'Đưa hai cạnh thẳng của hình quạt lại gần nhau, chồng lên mép dán và căn để đỉnh S khép gọn. Dán cố định từ đỉnh xuống đáy.' },
      { id: 'attach-base', title: 'Gắn đáy tròn', instruction: 'Thử đặt hình tròn vào miệng nón, chỉnh cho vừa rồi dán quanh chu vi. Ép nhẹ từng đoạn để đáy không bị lệch.' },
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
    title: 'Làm mũ sinh nhật hình cá vui nhộn',
    eyebrow: 'Phần 7 · Thử thách sáng tạo',
    summary: 'Ứng dụng mặt nón để làm mũ sinh nhật bằng giấy, trang trí bằng các chi tiết cá cắt phẳng.',
    outcome: 'Một chiếc mũ hình nón nhẹ, vừa vòng đầu và có dây đeo an toàn.',
    estimatedMinutes: 45,
    materials: ['Giấy bìa màu khổ lớn', 'Thước dây, compa, bút chì, kéo và keo', 'Giấy màu làm mắt và vây', 'Dây chun mềm; người lớn hỗ trợ tạo lỗ'],
    safetyNotes: [...COMMON_SAFETY, 'Không quấn dây quá chặt; nhờ người lớn hỗ trợ tạo lỗ và kiểm tra dây đeo.'],
    steps: [
      { id: 'measure-head', title: 'Đo và chọn kích thước', instruction: 'Đo vòng đầu bằng thước dây, cộng thêm 1-2 cm để mũ không chật. Chọn đường sinh khoảng 24-26 cm và tính góc hình quạt theo độ dài cung cần có.' },
      { id: 'draw-hat-sector', title: 'Vẽ hình quạt làm mũ', instruction: 'Vẽ hình quạt theo kích thước đã tính và thêm mép dán khoảng 1,5 cm. Thử quấn bản giấy nháp trước để kiểm tra độ vừa.' },
      { id: 'decorate-flat', title: 'Trang trí khi còn phẳng', instruction: 'Cắt mắt, miệng và vây cá bằng giấy màu rồi dán lên mặt trước của hình quạt khi tấm bìa còn phẳng. Không dùng chi tiết cứng hoặc nhọn.' },
      { id: 'roll-glue-hat', title: 'Cuộn và dán mũ', instruction: 'Cuộn hình quạt thành nón, dán mép từ đỉnh xuống dưới. Giữ mối dán phẳng và thử đặt mũ nhẹ lên đầu sau khi keo khô.' },
      { id: 'attach-strap', title: 'Gắn dây và kiểm tra', instruction: 'Nhờ người lớn tạo hai lỗ nhỏ đối xứng gần mép dưới, luồn dây chun mềm và buộc nút chắc. Kiểm tra dây không quá chặt và mũ không che mắt.' },
      COMMON_CAPTURE_STEP,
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
    title: 'Ghép mô hình gần hình cầu từ các múi giấy',
    eyebrow: 'Phần 6 · Xếp khối cơ bản',
    summary: 'Vì mặt cầu không có hình khai triển phẳng chính xác, em sẽ ghép nhiều múi giấy giống nhau để tạo mô hình gần hình cầu.',
    outcome: 'Một mô hình giấy gần hình cầu từ tám múi cong, có đánh dấu tâm, bán kính và đường kính.',
    estimatedMinutes: 45,
    materials: ['Giấy bìa mềm hoặc giấy định lượng 180-220 gsm', 'Mẫu một múi cầu', 'Bút chì, kéo và keo', 'Thước mềm hoặc sợi dây'],
    safetyNotes: COMMON_SAFETY,
    steps: [
      { id: 'understand-model', title: 'Hiểu giới hạn mô hình', instruction: 'Quan sát quả bóng và ghi nhớ: mặt cầu không thể trải phẳng chính xác như đa diện. Mô hình này dùng nhiều múi cong để xấp xỉ bề mặt cầu.' },
      { id: 'trace-gores', title: 'Vẽ tám múi giống nhau', instruction: 'Dùng một mẫu múi dài khoảng 18 cm, rộng nhất khoảng 5,5 cm. Can tám lần trên bìa và thêm tai dán hẹp dọc theo một cạnh của mỗi múi.' },
      { id: 'cut-gores', title: 'Cắt các múi giấy', instruction: 'Cắt đủ tám múi theo cùng một đường mẫu. Xếp chồng để kiểm tra chúng gần bằng nhau, chỉnh những mép lệch lớn trước khi ghép.' },
      { id: 'precurve-gores', title: 'Uốn cong từng múi', instruction: 'Kéo nhẹ từng múi qua mép bàn tròn hoặc thân chai sạch để tạo độ cong đều. Không gấp thành nếp thẳng.' },
      { id: 'join-halves', title: 'Ghép thành hai nửa cầu', instruction: 'Dán bốn múi thành một nửa cầu và bốn múi còn lại thành nửa thứ hai. Căn hai đầu nhọn tại hai cực và giữ đường xích đạo tương đối đều.' },
      { id: 'close-sphere', title: 'Khép hai nửa', instruction: 'Dán hai nửa theo đường xích đạo, chỉnh từng đoạn để khe hở nhỏ nhất. Có thể đặt một viên giấy vo nhẹ bên trong để giữ dáng trong lúc keo khô.' },
      { id: 'verify-sphere', title: 'Đo và kiểm tra', instruction: 'Đánh dấu hai cực, đường xích đạo và ước lượng tâm O. Đo đường kính theo vài hướng; các số đo gần bằng nhau cho thấy mô hình khá tròn, rồi suy ra R bằng nửa đường kính.' },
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
    title: 'Làm quả địa cầu giấy có giá đỡ',
    eyebrow: 'Phần 7 · Thử thách sáng tạo',
    summary: 'Trang trí mô hình nhiều múi thành quả địa cầu và đặt lên một giá đỡ bằng bìa có trục quay đơn giản.',
    outcome: 'Một quả địa cầu giấy nhận biết được xích đạo, hai cực và có thể quay nhẹ trên giá đỡ.',
    estimatedMinutes: 65,
    materials: ['Mười hai múi giấy in hoặc tự tô màu', 'Bìa cứng làm đế và khung', 'Ống hút giấy hoặc que gỗ đầu tù', 'Kéo, keo và màu nước'],
    safetyNotes: [...COMMON_SAFETY, 'Que làm trục phải có đầu tù; nhờ người lớn hỗ trợ tạo lỗ ở hai cực.'],
    steps: [
      { id: 'plan-globe', title: 'Lập kế hoạch quả địa cầu', instruction: 'Chọn đường kính khoảng 12-15 cm. Phác vị trí xích đạo, hai cực và một vài mảng lục địa lớn trên mẫu mười hai múi trước khi cắt.' },
      { id: 'color-gores', title: 'Tô màu khi còn phẳng', instruction: 'Tô đại dương và lục địa trên từng múi, giữ các đường nối liên tục giữa hai múi kề nhau. Để màu khô hoàn toàn rồi mới cắt.' },
      { id: 'assemble-globe', title: 'Ghép quả cầu', instruction: 'Uốn cong và dán lần lượt các múi quanh trục tưởng tượng từ cực Bắc đến cực Nam. Căn đường xích đạo thành một vòng tương đối thẳng.' },
      { id: 'build-stand', title: 'Làm giá đỡ', instruction: 'Cắt đế bìa rộng và một khung cong hai bên. Nhờ người lớn tạo hai lỗ nhỏ tại hai cực, luồn ống hút giấy hoặc que đầu tù làm trục quay.' },
      { id: 'test-explain', title: 'Lắp và kiểm tra', instruction: 'Đặt quả địa cầu lên khung, quay nhẹ để kiểm tra không cọ sát quá nhiều. Chỉ ra tâm O, bán kính R, đường kính và giải thích vì sao mọi điểm trên mặt cầu cách tâm gần bằng nhau.' },
      COMMON_CAPTURE_STEP,
    ],
    checklist: [
      { id: 'globe-shape', label: 'Quả địa cầu tương đối tròn và các múi ghép chắc.' },
      { id: 'landmarks', label: 'Có xích đạo, hai cực và các mảng màu dễ nhận biết.' },
      { id: 'safe-stand', label: 'Giá đỡ vững, trục đầu tù và quay được nhẹ.' },
      { id: 'explanation', label: 'Em chỉ được tâm, bán kính và đường kính.' },
    ],
    submissionPrompt: 'Chụp quả địa cầu trên giá đỡ và một video ngắn quay nhẹ để giáo viên thấy cơ chế hoạt động.',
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

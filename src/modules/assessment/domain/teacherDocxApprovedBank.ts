import source from '../../../../data/teacher-docx-bank-2026-10-28.json'
import type { CanonicalQuestion } from './canonicalQuestionBank'

function formatSourceMath(value: string) {
  return value.replace(/\b(cm|dm|m)2\b/g, '$1²')
    .replace(/\b(cm|dm|m)3\b/g, '$1³')
    .replace(/\ba2\b/g, 'a²')
    .replace(/\ba3\b/g, 'a³')
    .replace(/\b([246])\.\s*a²/g, '$1a²')
}

const approvals = [
  {
    id: 'teacher-20261028-cube-001',
    sourceSha256: '323ea155d2c2427affea24f02f9a8bdbcafed9164473f2e8b42c28c4419f26a7',
    answerLetter: 'B',
    gradeLevel: 7 as const,
    sourceMediaSha256: null,
    asset: null,
    practiceTopicCode: 'fundamentals',
    explanation: 'Bốn cạnh bên nối các đỉnh tương ứng của hai đáy là AA’, BB’, CC’ và DD’.'
  },
  {
    id: 'teacher-20261028-cube-003',
    sourceSha256: '323ea155d2c2427affea24f02f9a8bdbcafed9164473f2e8b42c28c4419f26a7',
    answerLetter: 'C',
    gradeLevel: 7 as const,
    sourceMediaSha256: null,
    asset: null,
    practiceTopicCode: 'fundamentals',
    explanation: 'Bốn cạnh bên của hình lập phương đều có cùng độ dài, nên khẳng định C là sai.',
  },
  {
    id: 'teacher-20261028-cube-017',
    sourceSha256: '323ea155d2c2427affea24f02f9a8bdbcafed9164473f2e8b42c28c4419f26a7',
    answerLetter: 'D', gradeLevel: 7 as const, sourceMediaSha256: null, asset: null,
    practiceTopicCode: 'direct_calculation',
    explanation: 'Diện tích xung quanh bằng diện tích bốn mặt bên: 4 × 5² = 100 m².',
  },
  {
    id: 'teacher-20261028-cube-018',
    sourceSha256: '323ea155d2c2427affea24f02f9a8bdbcafed9164473f2e8b42c28c4419f26a7',
    answerLetter: 'D', gradeLevel: 7 as const, sourceMediaSha256: null, asset: null,
    practiceTopicCode: 'formula',
    explanation: 'Bốn mặt bên là bốn hình vuông cạnh a, mỗi mặt có diện tích a²; do đó Sxq = 4a².',
  },
  {
    id: 'teacher-20261028-cube-019',
    sourceSha256: '323ea155d2c2427affea24f02f9a8bdbcafed9164473f2e8b42c28c4419f26a7',
    answerLetter: 'C', gradeLevel: 7 as const, sourceMediaSha256: null, asset: null,
    practiceTopicCode: 'formula',
    explanation: 'Diện tích xung quanh là tổng diện tích bốn mặt bên bằng nhau, tức diện tích một mặt nhân 4.',
  },
  {
    id: 'teacher-20261028-cube-020',
    sourceSha256: '323ea155d2c2427affea24f02f9a8bdbcafed9164473f2e8b42c28c4419f26a7',
    answerLetter: 'D', gradeLevel: 7 as const, sourceMediaSha256: null, asset: null,
    practiceTopicCode: 'real_world',
    explanation: 'Dán tất cả sáu mặt nên diện tích giấy là 6 × 15² = 1 350 cm².',
  },
  {
    id: 'teacher-20261028-cube-021',
    sourceSha256: '323ea155d2c2427affea24f02f9a8bdbcafed9164473f2e8b42c28c4419f26a7',
    answerLetter: 'A', gradeLevel: 7 as const, sourceMediaSha256: null, asset: null,
    practiceTopicCode: 'direct_calculation',
    explanation: 'Bốn mặt xung quanh, mỗi mặt rộng 30² = 900 dm²; tổng là 4 × 900 = 3 600 dm².',
  },
  {
    id: 'teacher-20261028-cube-023',
    sourceSha256: '323ea155d2c2427affea24f02f9a8bdbcafed9164473f2e8b42c28c4419f26a7',
    answerLetter: 'B', gradeLevel: 7 as const, sourceMediaSha256: null, asset: null,
    practiceTopicCode: 'real_world',
    explanation: 'Bốn bức tường là bốn mặt bên hình vuông cạnh 7 m: 4 × 7² = 196 m².',
  },
  {
    id: 'teacher-20261028-cube-027',
    sourceSha256: '323ea155d2c2427affea24f02f9a8bdbcafed9164473f2e8b42c28c4419f26a7',
    answerLetter: 'A', gradeLevel: 7 as const, sourceMediaSha256: null, asset: null,
    practiceTopicCode: 'inverse_calculation',
    explanation: 'Gọi cạnh là a. Từ 4a² = 16 suy ra a² = 4, nên a = 2 m.',
  },
  {
    id: 'teacher-20261028-cube-034',
    sourceSha256: '323ea155d2c2427affea24f02f9a8bdbcafed9164473f2e8b42c28c4419f26a7',
    answerLetter: 'C', gradeLevel: 7 as const, sourceMediaSha256: null, asset: null,
    practiceTopicCode: 'direct_calculation',
    explanation: 'Phòng hình lập phương có cạnh 4 m, nên thể tích là 4³ = 64 m³.',
  },
  {
    id: 'teacher-20261028-cube-045',
    sourceSha256: '323ea155d2c2427affea24f02f9a8bdbcafed9164473f2e8b42c28c4419f26a7',
    answerLetter: 'A', gradeLevel: 7 as const, sourceMediaSha256: null, asset: null,
    practiceTopicCode: 'inverse_calculation',
    explanation: 'V = a³ = 729 cm³; vì 9³ = 729 nên cạnh a = 9 cm.',
  },
  {
    id: 'teacher-20261028-cube-052',
    sourceSha256: '323ea155d2c2427affea24f02f9a8bdbcafed9164473f2e8b42c28c4419f26a7',
    answerLetter: 'C', gradeLevel: 7 as const, sourceMediaSha256: null, asset: null,
    practiceTopicCode: 'inverse_calculation',
    explanation: 'Từ 4a² = 144 suy ra a² = 36 và a = 6 m. Vậy thể tích là 6³ = 216 m³.',
  },
  {
    id: 'teacher-20261028-sphere-001',
    sourceSha256: '8195c4432970d3322e57517c8ef58172bae3ead198d56a944b6f0931fcf0c50b',
    answerLetter: 'A',
    gradeLevel: 9 as const,
    sourceMediaSha256: 'ac01d8ed735c8d9587c4c38ab5e583316c7280a641b7a5e0fce685657501f079',
    practiceTopicCode: 'fundamentals',
    explanation: 'O là tâm của hình cầu; đoạn OA là bán kính.',
    asset: {
      kind: 'question-image',
      src: '/images/question-bank/teacher-docx/sphere-001-3513497f.png',
      alt: 'Hình cầu có tâm O, bán kính OA và nhãn R; nửa sau đường xích đạo vẽ nét đứt',
      visualType: 'photo',
      generatedBy: 'gpt-image-2',
      sha256: '3513497ffefb0792509d7ddd33b01636061e1043e0977b3c9717659ae5d38eab',
    },
  },
  {
    id: 'teacher-20261028-cone-001',
    sourceSha256: '0310d8e4a5ee3989e737e504d81b146b1bf463d29d53e6d642c7686cce29de40',
    answerLetter: 'B',
    gradeLevel: 9 as const,
    sourceMediaSha256: '397ecc4ab2138ef865f55b28445b3a7cbdb215183e04910b184e339112fe7dad',
    practiceTopicCode: 'fundamentals',
    explanation: 'Hình nón có đúng một đỉnh là điểm S.',
    asset: {
      kind: 'question-image',
      src: '/images/question-bank/teacher-docx/cone-001-d5620db6.png',
      alt: 'Hình nón có đỉnh S, tâm đáy O, điểm A trên vành đáy, đường cao h, đường sinh l và bán kính R',
      visualType: 'photo',
      generatedBy: 'gpt-image-2',
      sha256: 'd5620db691049195edc61f40d636a112a3de70568d0919a084a52220c36b9e9a',
    },
  },
  {
    id: 'teacher-20261028-cylinder-001',
    sourceSha256: '0c1f1ee71d28f3c0f67bba76bce76c811e916c8d91b2370960dc78bf4211c03b',
    answerLetter: 'B',
    gradeLevel: 9 as const,
    sourceMediaSha256: '177039fbae5c7182a82ac7c06bd477ee0ed2042d9e66504bc516607869042d37',
    practiceTopicCode: 'fundamentals',
    explanation: 'Hình trụ có hai mặt đáy là hai hình tròn bằng nhau và song song.',
    asset: {
      kind: 'question-image',
      src: '/images/question-bank/teacher-docx/cylinder-001-1c4af176.png',
      alt: 'Hình trụ đứng với hai đáy tròn có tâm O và O′, trục giữa vẽ nét đứt',
      visualType: 'photo',
      generatedBy: 'gpt-image-2',
      sha256: '1c4af176e29e6c216bce34b2a3d77f133e084adf0295ee03e6a76c1e34e9428e',
    },
  },
  {
    id: 'teacher-20261028-rectangular_prism-006',
    sourceSha256: '7271f1b8bf7522d6851aeb2ccbf64346d1b6965b4c3b37b5a09f099d311d5d5d',
    answerLetter: 'B',
    gradeLevel: 7 as const,
    sourceMediaSha256: '48c5aafb692f5bd06d53f212fd1ef5bd89367ff110d9f0d3d2e808d419107d1e',
    practiceTopicCode: 'fundamentals',
    explanation: 'Viên gạch có dạng hình hộp chữ nhật: sáu mặt hình chữ nhật, tám đỉnh và mười hai cạnh.',
    asset: {
      kind: 'question-image',
      src: '/images/question-bank/teacher-docx/rectangular-prism-006-brick.png',
      alt: 'Viên gạch đất nung dài dạng hình hộp chữ nhật, đầu gạch có bốn lỗ hình chữ nhật',
      visualType: 'photo',
      generatedBy: 'gpt-image-2',
      sha256: '6fcf770f257ab241933a5bb65e6ad8c1e784acbf0da2cd8fbe51dac6bb6d1283',
    },
  },
  {
    id: 'teacher-20261028-square_pyramid-001',
    sourceSha256: '2f6769dd16d5d4582da22608212f7bb9f2cfdd951224977552f20bd776508e32',
    answerLetter: 'A', gradeLevel: 8 as const,
    sourceMediaSha256: 'dfd803e6c6ec51e32a67071309e2ba4fa28297ffeef228ef0c5fe12b095d53b6',
    practiceTopicCode: 'fundamentals',
    explanation: 'S là đỉnh của hình chóp tứ giác đều S.ABCD.',
    asset: {
      kind: 'question-image',
      src: '/images/question-bank/teacher-docx/square-pyramid-001-2686cb55.png',
      alt: 'Hình chóp tứ giác đều với mặt đáy màu xanh, mặt bên màu hồng, đường cao, trung đoạn và tâm O',
      visualType: 'photo',
      generatedBy: 'gpt-image-2',
      sha256: '2686cb55df6a557944167421d8aa597d71b3b0f1734e84b1400ce18290538902',
    },
  },
  {
    id: 'teacher-20261028-triangular_prism-006',
    sourceSha256: '124cdd4a8413aa8ebdb2b8e5361f7fc978ef9c057057e34216743c0d6c67df6f',
    answerLetter: 'D', gradeLevel: 7 as const,
    sourceMediaSha256: '92d584433918fce854887ace34c72976894b2521ed74adbcc47f743b80bc0a7d',
    practiceTopicCode: 'fundamentals',
    explanation: 'Ba mặt bên của lăng trụ đứng tam giác là các hình chữ nhật AA’B’B, AA’C’C và BB’C’C.',
    asset: {
      kind: 'question-image',
      src: '/images/question-bank/teacher-docx/triangular-prism-006.png',
      alt: 'Lăng trụ đứng tam giác ABC.A’B’C’ với cạnh đáy BC khuất vẽ nét đứt',
      visualType: 'photo', generatedBy: 'gpt-image-2',
      sha256: '369b6874fb4d99cf360e8d26d4501ffa2c761bcd6290fbc0845ec21a578b000f',
    },
  },
  {
    id: 'teacher-20261028-quadrilateral_prism-006',
    sourceSha256: '54de772499eb7373306e8187aca3796818a7df217f54879aaf80b6aa2e740e1a',
    answerLetter: 'D', gradeLevel: 7 as const,
    sourceMediaSha256: 'a81238ba06364b3edf51ba854c887641975a9c5fba4536614c1b651b16937415',
    practiceTopicCode: 'fundamentals',
    explanation: 'Bốn mặt bên là các hình chữ nhật AA’B’B, BB’C’C, CC’D’D và DD’A’A.',
    asset: {
      kind: 'question-image',
      src: '/images/question-bank/teacher-docx/quadrilateral-prism-006.png',
      alt: 'Lăng trụ đứng tứ giác ABCD.A’B’C’D’ với cạnh đáy BC khuất vẽ nét đứt',
      visualType: 'photo', generatedBy: 'gpt-image-2',
      sha256: 'aab430e4002761221cf5d9f49ac9d2f339b784c93e632dec509d35a366fcd776',
    },
  },
  {
    id: 'teacher-20261028-triangular_pyramid-002',
    sourceSha256: '5e817d6ed8867d058fb6cb88d19d334e2feb82c401865a34f61fd38a0abfabc4',
    answerLetter: 'B', gradeLevel: 8 as const,
    sourceMediaSha256: 'c749468b051895c4c8ff74c28df985377848f06799bb772f17cb8581f9b3f1e9',
    practiceTopicCode: 'fundamentals',
    explanation: 'SO nối đỉnh S với tâm O của đáy và vuông góc với mặt đáy nên là đường cao.',
    asset: {
      kind: 'question-image',
      src: '/images/question-bank/teacher-docx/triangular-pyramid-001.png',
      alt: 'Chóp tam giác đều S.ABC, tâm đáy O, trung điểm H, đường cao SO và trung đoạn SH',
      visualType: 'photo', generatedBy: 'gpt-image-2',
      sha256: 'c07aca64c387ee2678ad7672136078a9fc2745f695aea6aab1585129bd1f20c4',
    },
  },
] as const

// These text-only items were checked against their four choices and answer.
// The remaining Word items still need their drawings or equations restored.
const reviewedTextOrdinals = {
  cube: [8, 29, 30, 32, 35, 36, 39, 40, 42, 44, 46, 47, 48, 49, 50, 51],
  rectangular_prism: [8, 18, 22, 28, 29, 31, 33, 34, 35, 43, 46],
  triangular_prism: [1, 2, 3, 4, 16, 18, 23, 26, 27, 28, 29, 31, 32, 38, 39, 41, 43, 44, 45, 47, 48, 50, 51],
  quadrilateral_prism: [1, 2, 4, 16, 17, 18, 20, 22, 23, 24, 27, 28, 29, 30, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52],
  triangular_pyramid: [13, 14, 16, 17, 18, 19, 20, 21, 22, 23, ...Array.from({ length: 20 }, (_, index) => index + 25)],
  square_pyramid: [...Array.from({ length: 19 }, (_, index) => index + 16), ...Array.from({ length: 19 }, (_, index) => index + 36)],
  cylinder: [31, ...Array.from({ length: 9 }, (_, index) => index + 37)],
} as const

const reviewedSourceHashes: Record<keyof typeof reviewedTextOrdinals, string> = {
  cube: '323ea155d2c2427affea24f02f9a8bdbcafed9164473f2e8b42c28c4419f26a7',
  rectangular_prism: '7271f1b8bf7522d6851aeb2ccbf64346d1b6965b4c3b37b5a09f099d311d5d5d',
  triangular_prism: '124cdd4a8413aa8ebdb2b8e5361f7fc978ef9c057057e34216743c0d6c67df6f',
  quadrilateral_prism: '54de772499eb7373306e8187aca3796818a7df217f54879aaf80b6aa2e740e1a',
  triangular_pyramid: '5e817d6ed8867d058fb6cb88d19d334e2feb82c401865a34f61fd38a0abfabc4',
  square_pyramid: '2f6769dd16d5d4582da22608212f7bb9f2cfdd951224977552f20bd776508e32',
  cylinder: '0c1f1ee71d28f3c0f67bba76bce76c811e916c8d91b2370960dc78bf4211c03b',
}

const reviewedTextApprovals = Object.entries(reviewedTextOrdinals).flatMap(([shape, ordinals]) =>
  ordinals.map((ordinal) => {
    const id = `teacher-20261028-${shape}-${String(ordinal).padStart(3, '0')}`
    const item = source.questions.find((question) => question.id === id)
    if (!item || item.sourceSha256 !== reviewedSourceHashes[shape as keyof typeof reviewedTextOrdinals]
      || item.sourceMedia.length || item.reviewIssues.length || !item.answerLetter) {
      throw new Error(`Reviewed Word text no longer matches source: ${id}`)
    }
    const gradeLevel = shape === 'cylinder' ? 9 as const
      : shape === 'triangular_pyramid' || shape === 'square_pyramid' ? 8 as const : 7 as const
    const practiceTopicCode = item.categoryCode === 'elements' ? 'fundamentals' as const
      : /công thức/i.test(item.prompt) ? 'formula' as const : 'direct_calculation' as const
    const formula = item.categoryCode === 'surface_area'
      ? shape === 'triangular_pyramid' || shape === 'square_pyramid' ? 'Diện tích xung quanh bằng nửa chu vi đáy nhân trung đoạn.'
        : 'Diện tích xung quanh bằng chu vi đáy nhân chiều cao.'
      : item.categoryCode === 'volume'
        ? shape === 'triangular_pyramid' || shape === 'square_pyramid' ? 'Thể tích hình chóp bằng diện tích đáy nhân chiều cao rồi chia 3.'
          : shape === 'cylinder' ? 'Thể tích hình trụ bằng π nhân bình phương bán kính đáy nhân chiều cao.'
            : 'Thể tích lăng trụ bằng diện tích đáy nhân chiều cao.'
        : ''
    const sourceExplanation = (item.explanationRaw.split(/\bDẠNG\s+\d+\s*[.]|\bBÀI TẬP VẬN DỤNG\b/i)[0] ?? '').trim()
    const explanation = id === 'teacher-20261028-rectangular_prism-043'
      ? 'Thể tích bể là 2 × 1,2 × 1,5 = 3,6 m³ = 3 600 lít. Lấy ra 15 × 17 = 255 lít, còn 3 345 lít.'
      : id === 'teacher-20261028-rectangular_prism-046'
        ? 'Thể tích bể là 3 × 1,2 × 1,4 = 5,04 m³ = 5 040 lít. Lấy ra 10 × 15 = 150 lít, còn 4 890 lít.'
        : id === 'teacher-20261028-cylinder-045'
          ? 'Từ 98π = πR² × 2 suy ra R² = 49, nên bán kính đáy là 7 cm.'
      : `${formula} ${sourceExplanation}`.trim()
    return {
      id, sourceSha256: item.sourceSha256, answerLetter: item.answerLetter,
      gradeLevel, sourceMediaSha256: null, asset: null, practiceTopicCode,
      explanation,
    }
  }),
)

const sharedVisualGroups = [
  { shape: 'sphere', reference: 'teacher-20261028-sphere-001', ordinals: [2, 8, 11, 12] },
  { shape: 'cone', reference: 'teacher-20261028-cone-001', ordinals: [2, 3, 4, 5, 6, 7, 14, 24, 25] },
  { shape: 'cylinder', reference: 'teacher-20261028-cylinder-001', ordinals: [2] },
  { shape: 'square_pyramid', reference: 'teacher-20261028-square_pyramid-001', ordinals: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] },
  { shape: 'triangular_prism', reference: 'teacher-20261028-triangular_prism-006', ordinals: [7, 8, 9, 11] },
  { shape: 'quadrilateral_prism', reference: 'teacher-20261028-quadrilateral_prism-006', ordinals: [7, 8, 9] },
  { shape: 'triangular_pyramid', reference: 'teacher-20261028-triangular_pyramid-002', ordinals: [3, 5, 7, 11] },
] as const

const sharedVisualApprovals = sharedVisualGroups.flatMap(({ shape, reference, ordinals }) => {
  const original = approvals.find((approval) => approval.id === reference)
  if (!original?.asset) throw new Error(`Missing reviewed illustration: ${reference}`)
  return ordinals.map((ordinal) => {
    const id = `teacher-20261028-${shape}-${String(ordinal).padStart(3, '0')}`
    const item = source.questions.find((question) => question.id === id)
    if (!item || item.sourceMedia.length !== 1 || item.sourceMedia[0]?.sha256 !== original.sourceMediaSha256
      || item.reviewIssues.length !== 1 || !item.answerLetter) {
      throw new Error(`Shared Word illustration no longer matches source: ${id}`)
    }
    const practiceTopicCode = item.categoryCode === 'elements' ? 'fundamentals' as const
      : /công thức/i.test(item.prompt) ? 'formula' as const : 'direct_calculation' as const
    return {
      id, sourceSha256: item.sourceSha256, answerLetter: item.answerLetter,
      gradeLevel: shape === 'square_pyramid' || shape === 'triangular_pyramid' ? 8 as const
        : shape === 'triangular_prism' || shape === 'quadrilateral_prism' ? 7 as const : 9 as const,
      sourceMediaSha256: original.sourceMediaSha256,
      asset: original.asset, practiceTopicCode,
      explanation: item.explanationRaw.replace(/^Hướng dẫn giải:\s*[•]?\s*/i, '').trim(),
    }
  })
})

export const TEACHER_DOCX_APPROVED_QUESTIONS: CanonicalQuestion[] = [...approvals, ...reviewedTextApprovals, ...sharedVisualApprovals].map((approval) => {
  const item = source.questions.find((question) => question.id === approval.id)
  if (!item || item.sourceSha256 !== approval.sourceSha256 || item.answerLetter !== approval.answerLetter
    || !item.level || item.categoryCode === 'unclassified'
    || (item.sourceMedia[0]?.sha256 ?? null) !== approval.sourceMediaSha256) {
    throw new Error(`Teacher DOCX approval no longer matches its source: ${approval.id}`)
  }
  const options = ['A', 'B', 'C', 'D'].map((letter) => item.options[letter as keyof typeof item.options])
  if (options.some((option) => !option) || new Set(options).size !== 4) {
    throw new Error(`Teacher DOCX approval has incomplete options: ${approval.id}`)
  }
  const sourceAnswer = item.options[approval.answerLetter as keyof typeof item.options]
  if (!sourceAnswer) throw new Error(`Teacher DOCX answer is missing: ${approval.id}`)
  const displayOptions = (options as string[]).map(formatSourceMath)
  const answer = formatSourceMath(sourceAnswer)
  const difficulty = item.level === 'nhận biết' ? 'easy' : item.level === 'thông hiểu' ? 'medium' : 'hard'
  const cognitiveLevel = item.level === 'nhận biết' ? 'remember' : item.level === 'thông hiểu' ? 'understand' : 'apply'
  const topic = item.categoryCode === 'elements' ? 'recognition' : 'formulas'
  return {
    id: item.id,
    shapeKey: item.shapeKey as CanonicalQuestion['shapeKey'],
    canonicalKey: item.id,
    variantFamilyId: item.id,
    gradeLevel: approval.gradeLevel,
    type: 'choice',
    topic,
    prompt: formatSourceMath(item.prompt),
    options: displayOptions,
    answer,
    correctOptionId: `option-${['A', 'B', 'C', 'D'].indexOf(approval.answerLetter) + 1}`,
    explanation: formatSourceMath(approval.explanation),
    difficulty,
    skill: item.categoryCode === 'elements' ? 'recognition' : 'calculation',
    skillCode: item.categoryCode === 'elements' ? 'recognition' : 'calculation',
    subtopicCode: item.categoryCode,
    practiceTopicCode: approval.practiceTopicCode,
    cognitiveLevel,
    visualType: approval.asset ? 'photo' : 'text',
    assetSpec: approval.asset,
    answerSpec: {
      practiceTopicCode: approval.practiceTopicCode,
      cognitiveLevel,
      teacherLevel: item.level,
      teacherCategory: item.categoryCode,
      sourceSha256: item.sourceSha256,
      optionDiagnostics: Object.fromEntries(displayOptions.map((option, index) => [`option-${index + 1}`, {
        correct: option === answer,
        feedback: option === answer ? null : item.categoryCode === 'elements'
          ? 'Hãy xác định các yếu tố của hình rồi đối chiếu với hình vẽ.'
          : 'Hãy xác định đúng công thức, thay số và kiểm tra đơn vị.',
      }])),
    },
    sourceKind: 'teacher_docx',
    sourceFile: item.sourceFile,
    sourceItemNo: item.sourceItemNo,
    status: 'published',
    isAiGenerated: false,
  }
})

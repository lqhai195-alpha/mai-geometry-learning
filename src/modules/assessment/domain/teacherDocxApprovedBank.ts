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
] as const

// These text-only items were checked against their four choices and answer.
// The remaining Word items still need their drawings or equations restored.
const reviewedTextOrdinals = {
  cube: [8],
  rectangular_prism: [8, 18, 22, 33],
  triangular_prism: [1, 3, 4, 16, 18, 32, 38],
  quadrilateral_prism: [1, 4, 16, 17, 18, 33],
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
    return {
      id, sourceSha256: item.sourceSha256, answerLetter: item.answerLetter,
      gradeLevel, sourceMediaSha256: null, asset: null, practiceTopicCode,
      explanation: `${formula} ${item.explanationRaw}`.trim(),
    }
  }),
)

export const TEACHER_DOCX_APPROVED_QUESTIONS: CanonicalQuestion[] = [...approvals, ...reviewedTextApprovals].map((approval) => {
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

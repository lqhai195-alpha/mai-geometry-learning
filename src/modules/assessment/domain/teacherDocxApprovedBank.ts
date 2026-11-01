import source from '../../../../data/teacher-docx-bank-2026-10-28.json'
import type { CanonicalQuestion } from './canonicalQuestionBank'
import { TEACHER_DOCX_REVIEWED_CORRECTIONS, TEACHER_DOCX_REVIEWED_SOURCE } from './teacherDocxReviewedCorrections'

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
    id: 'teacher-20261028-sphere-013',
    sourceSha256: '8195c4432970d3322e57517c8ef58172bae3ead198d56a944b6f0931fcf0c50b',
    answerLetter: 'A', gradeLevel: 9 as const,
    sourceMediaSha256: 'ac01d8ed735c8d9587c4c38ab5e583316c7280a641b7a5e0fce685657501f079',
    practiceTopicCode: 'formula',
    explanation: 'Diện tích mặt cầu bán kính R được tính bằng S = 4πR².',
    asset: {
      kind: 'question-image' as const,
      src: '/images/question-bank/teacher-docx/sphere-001-3513497f.png',
      alt: 'Hình cầu có tâm O và bán kính R', visualType: 'photo' as const,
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
  {
    id: 'teacher-20261028-triangular_prism-012',
    sourceSha256: '124cdd4a8413aa8ebdb2b8e5361f7fc978ef9c057057e34216743c0d6c67df6f',
    answerLetter: 'A', gradeLevel: 7 as const,
    sourceMediaSha256: '257b619b2afb9888219684b3a0acbb3e6703026f8cbd7e470bb9695c1a69c0ca',
    practiceTopicCode: 'fundamentals',
    explanation: 'Hai mặt đáy là các tam giác MNP và M′N′P′.',
    asset: {
      kind: 'question-image', src: '/images/question-bank/teacher-docx/triangular-prism-012.png',
      alt: 'Lăng trụ đứng tam giác MNP.M′N′P′ với cạnh NP khuất vẽ nét đứt',
      visualType: 'photo', generatedBy: 'gpt-image-2',
      sha256: '5319932449178115aacc4dace741bc138735d9d86a2b21a557de1b169718e757',
    },
  },
  {
    id: 'teacher-20261028-cylinder-009',
    sourceSha256: '0c1f1ee71d28f3c0f67bba76bce76c811e916c8d91b2370960dc78bf4211c03b',
    answerLetter: 'C', gradeLevel: 9 as const,
    sourceMediaSha256: '0ddf5cf12da91132e48078a7230c2e73cf18f4809b48fabf5a496259e942f471',
    practiceTopicCode: 'fundamentals',
    explanation: 'Chiều cao là khoảng cách giữa hai mặt phẳng chứa hai đáy của hình trụ.',
    asset: {
      kind: 'question-image', src: '/images/question-bank/teacher-docx/cylinder-009.png',
      alt: 'Hình trụ đứng với trục giữa và phần đáy bị khuất vẽ nét đứt',
      visualType: 'photo', generatedBy: 'gpt-image-2',
      sha256: 'e59aa1b1884768d68f432c6ed582fe8b79a47f523ddd962a197d02d90da3ad76',
    },
  },
  {
    id: 'teacher-20261028-cylinder-013',
    sourceSha256: '0c1f1ee71d28f3c0f67bba76bce76c811e916c8d91b2370960dc78bf4211c03b',
    answerLetter: 'A', gradeLevel: 9 as const,
    sourceMediaSha256: '81a74d5b8d36ab739b337f621769db2426299d0be2081b3fce46bbc9036f2fb1',
    practiceTopicCode: 'fundamentals',
    explanation: 'Hai hình trụ có cùng bán kính đáy R và chiều cao h nên cùng thể tích V = πR²h.',
    asset: {
      kind: 'question-image', src: '/images/question-bank/teacher-docx/cylinder-013.png',
      alt: 'Hình trụ có hai bán kính R, tâm đáy O và O′, chiều cao h',
      visualType: 'photo', generatedBy: 'gpt-image-2',
      sha256: '060b2837c0493bfb06dbf67260bdd87edaa3b2ba049d4be3621f6f09bdd0475b',
    },
  },
  {
    id: 'teacher-20261028-cylinder-016',
    sourceSha256: '0c1f1ee71d28f3c0f67bba76bce76c811e916c8d91b2370960dc78bf4211c03b',
    answerLetter: 'B', gradeLevel: 9 as const,
    sourceMediaSha256: 'fc7c68ecac6b990c1ee33f1b8ab901a2998cc28cd55960e7b3e01088a5270a5a',
    practiceTopicCode: 'direct_calculation',
    explanation: 'Diện tích xung quanh là 2πRh = 2π × 3 × 8 = 48π cm².',
    asset: {
      kind: 'question-image', src: '/images/question-bank/teacher-docx/cylinder-016.png',
      alt: 'Hình trụ bán kính đáy 3 cm và chiều cao 8 cm',
      visualType: 'photo', generatedBy: 'gpt-image-2',
      sha256: '3cd7fcc1f5fbeb357995c153e5252dee91f1f5ff1348dd4f3eaea1d1ea7b28e8',
    },
  },
  {
    id: 'teacher-20261028-cone-012',
    sourceSha256: '0310d8e4a5ee3989e737e504d81b146b1bf463d29d53e6d642c7686cce29de40',
    answerLetter: 'B', gradeLevel: 9 as const,
    sourceMediaSha256: 'b3a13c6efb97d6337738dae80fecafc9e26c7e1bf6a0460f95905b9015071c06',
    practiceTopicCode: 'direct_calculation',
    explanation: 'Đường kính đáy bằng hai lần bán kính: 2 × 5 = 10 cm.',
    asset: {
      kind: 'question-image', src: '/images/question-bank/teacher-docx/cone-012.png',
      alt: 'Hình nón có đỉnh S, tâm đáy O, chiều cao h, đường sinh l và bán kính R',
      visualType: 'photo', generatedBy: 'gpt-image-2',
      sha256: '69ca3df2781f60a4f729bddfbfc9cc958052fb89e6a4891d8fa06b65e4412fbc',
    },
  },
  {
    id: 'teacher-20261028-sphere-003',
    sourceSha256: '8195c4432970d3322e57517c8ef58172bae3ead198d56a944b6f0931fcf0c50b',
    answerLetter: 'C', gradeLevel: 9 as const,
    sourceMediaSha256: 'd1c400b626f39146a75e6620189492f7e9567bdc537559624f72f201aca09b72',
    practiceTopicCode: 'fundamentals', explanation: 'AB nối hai điểm trên mặt cầu và đi qua tâm O nên là đường kính.',
    asset: {
      kind: 'question-image', src: '/images/question-bank/teacher-docx/sphere-003.png',
      alt: 'Hình cầu có đường kính AB đi qua tâm O', visualType: 'photo', generatedBy: 'gpt-image-2',
      sha256: 'f4a1be078ec8f49a6c94a64bd9f895ca2ad891ca059156e84c9cc56281d84866',
    },
  },
  {
    id: 'teacher-20261028-sphere-004',
    sourceSha256: '8195c4432970d3322e57517c8ef58172bae3ead198d56a944b6f0931fcf0c50b',
    answerLetter: 'D', gradeLevel: 9 as const,
    sourceMediaSha256: '3a9e7a4b4d6c8e6dcf23804bdba0949d445bb6d8dd12a4bfa0ab5b9ef05ac782',
    practiceTopicCode: 'fundamentals', explanation: 'Đường kính bằng hai lần bán kính: 2 × 4 = 8 cm.',
    asset: {
      kind: 'question-image', src: '/images/question-bank/teacher-docx/sphere-004.png',
      alt: 'Hình cầu có tâm O, đường kính AB và bán kính R', visualType: 'photo', generatedBy: 'gpt-image-2',
      sha256: 'fc691fb5c66d4411cfafc27e067a819c970a334448600717b4031d5a567199a6',
    },
  },
  {
    id: 'teacher-20261028-sphere-005',
    sourceSha256: '8195c4432970d3322e57517c8ef58172bae3ead198d56a944b6f0931fcf0c50b',
    answerLetter: 'A', gradeLevel: 9 as const,
    sourceMediaSha256: 'e8744dbf8ae37a4ae266a00f286dd6b200a7f467417e6a8c75129b1becfcee6b',
    practiceTopicCode: 'fundamentals', explanation: 'Bán kính bằng nửa đường kính: 18 : 2 = 9 cm.',
    asset: {
      kind: 'question-image', src: '/images/question-bank/teacher-docx/sphere-005.png',
      alt: 'Hình cầu có đường kính AB dài 18 cm, tâm O', visualType: 'photo', generatedBy: 'gpt-image-2',
      sha256: 'ed14ec47a142a124629f0324b260a7d42dbca6dec3df00a66ef42c33eb62be5a',
    },
  },
  {
    id: 'teacher-20261028-sphere-006',
    sourceSha256: '8195c4432970d3322e57517c8ef58172bae3ead198d56a944b6f0931fcf0c50b',
    answerLetter: 'B', gradeLevel: 9 as const,
    sourceMediaSha256: '576b75925f92874b1bfb9314588a25006a7f3094c47df04157a05e42ddfd2794',
    practiceTopicCode: 'fundamentals', explanation: 'M nằm trên mặt cầu nên OM bằng bán kính R.',
    asset: {
      kind: 'question-image', src: '/images/question-bank/teacher-docx/sphere-006.png',
      alt: 'Điểm M trên mặt cầu tâm O, bán kính OA bằng R', visualType: 'photo', generatedBy: 'gpt-image-2',
      sha256: '9db3b5808e37a700fa8941b1e30429212c349547c2b80c4f6b6713e8b6f6fdc9',
    },
  },
  {
    id: 'teacher-20261028-sphere-007',
    sourceSha256: '8195c4432970d3322e57517c8ef58172bae3ead198d56a944b6f0931fcf0c50b',
    answerLetter: 'C', gradeLevel: 9 as const,
    sourceMediaSha256: '94dadb5915d6078cb33b3be9c60ab0203b671feeb5424714cd34fc467faf3b8b',
    practiceTopicCode: 'fundamentals', explanation: 'N nằm bên trong hình cầu nên ON nhỏ hơn bán kính R.',
    asset: {
      kind: 'question-image', src: '/images/question-bank/teacher-docx/sphere-007.png',
      alt: 'Điểm N bên trong hình cầu tâm O, bán kính OA bằng R', visualType: 'photo', generatedBy: 'gpt-image-2',
      sha256: 'ae41d402b17625c59bde13f1a639804468d97fdfe148ef43d7059d98ee967740',
    },
  },
  {
    id: 'teacher-20261028-sphere-009',
    sourceSha256: '8195c4432970d3322e57517c8ef58172bae3ead198d56a944b6f0931fcf0c50b',
    answerLetter: 'A', gradeLevel: 9 as const,
    sourceMediaSha256: 'd7dabe96649f13661ae9e1466f2282612184ad62808b0b326a31c7f5f271938f',
    practiceTopicCode: 'fundamentals', explanation: 'Quay nửa hình tròn quanh đường kính cố định tạo thành hình cầu.',
    asset: {
      kind: 'question-image', src: '/images/question-bank/teacher-docx/sphere-009.png',
      alt: 'Nửa hình tròn quay quanh đường kính AB qua tâm O', visualType: 'photo', generatedBy: 'gpt-image-2',
      sha256: 'ea1ef3c8fd4e2ea0ec9e659f389f1f76640f57c0aa0eb844762bce391b0c0744',
    },
  },
  {
    id: 'teacher-20261028-sphere-010',
    sourceSha256: '8195c4432970d3322e57517c8ef58172bae3ead198d56a944b6f0931fcf0c50b',
    answerLetter: 'B', gradeLevel: 9 as const,
    sourceMediaSha256: '2e1c5f1758e6df30f7c05f718524f70b96dced0eafbadc9b4cda8fc4655bd56b',
    practiceTopicCode: 'fundamentals', explanation: 'Quay nửa đường tròn quanh đường kính cố định tạo thành mặt cầu.',
    asset: {
      kind: 'question-image', src: '/images/question-bank/teacher-docx/sphere-010.png',
      alt: 'Nửa đường tròn quay quanh đường kính AB qua tâm O', visualType: 'photo', generatedBy: 'gpt-image-2',
      sha256: 'f4e52127f8b10218e0613b6a480ff4b194285d41100e860ba301a6330eec6779',
    },
  },
  {
    id: 'teacher-20261028-quadrilateral_prism-012',
    sourceSha256: '54de772499eb7373306e8187aca3796818a7df217f54879aaf80b6aa2e740e1a',
    answerLetter: 'A', gradeLevel: 7 as const,
    sourceMediaSha256: 'f747dce7db88e39656a1c03478e1fa2c09931a5d595cd2e1b97028e5fb545db4',
    practiceTopicCode: 'fundamentals',
    explanation: 'Hai mặt đáy của lăng trụ đứng tứ giác là ABCD và MNPQ.',
    asset: {
      kind: 'question-image', src: '/images/question-bank/teacher-docx/quadrilateral-prism-012.png',
      alt: 'Lăng trụ đứng tứ giác ABCD.MNPQ với cạnh BC khuất vẽ nét đứt',
      visualType: 'photo', generatedBy: 'gpt-image-2',
      sha256: 'a0faa4c1acd452ba9a3b84b648129923a3921c37371a620c5555ed0b999200ab',
    },
  },
] as const

// These text-only items were checked against their four choices and answer.
// The remaining Word items still need their drawings or equations restored.
const reviewedTextOrdinals = {
  cube: [8, 29, 30, 32, 35, 36, 39, 40, 42, 44, 46, 47, 48, 49, 50, 51],
  rectangular_prism: [8, 18, 22, 28, 29, 31, 33, 34, 35, 43, 46],
  triangular_prism: [1, 2, 3, 4, 16, 18, 23, 26, 27, 28, 29, 31, 32, 38, 39, 41, 43, 44, 45, 47, 48, 49, 50, 51],
  quadrilateral_prism: [1, 2, 4, 16, 17, 18, 20, 22, 23, 24, 27, 28, 29, 30, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52],
  triangular_pyramid: [10, 15, 13, 14, 16, 17, 18, 19, 20, 21, 22, 23, ...Array.from({ length: 20 }, (_, index) => index + 25)],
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
    const sourceExplanation = cleanSourceExplanation(item.explanationRaw)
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
  { shape: 'cone', reference: 'teacher-20261028-cone-012', ordinals: [13] },
  { shape: 'cylinder', reference: 'teacher-20261028-cylinder-001', ordinals: [2] },
  { shape: 'cylinder', reference: 'teacher-20261028-cylinder-009', ordinals: [11] },
  { shape: 'cylinder', reference: 'teacher-20261028-cylinder-013', ordinals: [14, 15] },
  { shape: 'cylinder', reference: 'teacher-20261028-cylinder-016', ordinals: [36] },
  { shape: 'square_pyramid', reference: 'teacher-20261028-square_pyramid-001', ordinals: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] },
  { shape: 'triangular_prism', reference: 'teacher-20261028-triangular_prism-006', ordinals: [7, 8, 9, 10, 11] },
  { shape: 'triangular_prism', reference: 'teacher-20261028-triangular_prism-012', ordinals: [13, 14, 15] },
  { shape: 'quadrilateral_prism', reference: 'teacher-20261028-quadrilateral_prism-006', ordinals: [7, 8, 9, 10] },
  { shape: 'quadrilateral_prism', reference: 'teacher-20261028-quadrilateral_prism-012', ordinals: [13, 14, 15] },
  { shape: 'triangular_pyramid', reference: 'teacher-20261028-triangular_pyramid-002', ordinals: [1, 3, 5, 7, 11, 12] },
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
      explanation: cleanSourceExplanation(item.explanationRaw).replace(/^Hướng dẫn giải:\s*[•]?\s*/i, ''),
    }
  })
})

function cleanSourceExplanation(value: string) {
  return (value.split(/\bDẠNG\s+\d+\s*[.]|\bBÀI TẬP VẬN DỤNG\b/i)[0] ?? '').trim()
}

const reviewedCylinderVisuals = [
  [3, 'C', 'e75cae5433263431084d4d516d3207cb11f0ca9cd2d2354f601b8272d5fd6482', '4d7eb2248c7c81d0ef72d8820534b9240649e7892bac5ee425436fbbfd7e5e20'],
  [4, 'C', 'b2a74fcb2599ca629ac69ef96538f169c9e5699f18b8ef2d376005031249a03b', '46a99e1c5bc4c48b57a24086fdbd84db6cbbecd38e29ec72de70dfaefe6a849d'],
  [7, 'C', '9d053c9dd5d86def7bedd383a644ea8628c902b0257e06ac2b72aa60bdff36d7', '29339bf5df5118aaf3d2e417516a32d4afbdb05569ccf75749b6cdc1a653bef1'],
  [8, 'B', 'e8dd465867056cc11c46acc24bc376c18fb2dd9462b7e3b91cc6a26cc2c1645b', '019a9ea0d09104eea0e19096d99776e898025f9d28c50305822e9924b2ca00b7'],
  [10, 'C', 'fafd7fc6ed16650f393b9d58cd65fca089c3288dda7fb04a243de22e55ea003a', '06d983f7ed968751c4ce2dd510332fbc2de2c32b5641addee4c7397a80c744b2'],
  [12, 'C', '4447e817a44d938662ca6fcc84f7c3c09f46e2da1ad2e58be65a613f61d52706', '07d133fde78c274b70f67b9f0f101988ce66a6ee640cab3932eb8c8892146cfd'],
  [17, 'B', '847290f557d42d2f1575be466ef7c9e281bc5fdf3af7ceabc7100a608b576084', 'ea721dc8967100a8e5252874c6839046b5dc98545685483daa61003355eb112c'],
  [18, 'C', '04a40e24550d51d7e1c5d5d457b304691f88a92438cd0a49a27b4d95fc56cf2c', 'eb24a1b24b37aa82a31a28aea566ce22c15783bb2bd0d053b96eeb990a285795'],
  [19, 'B', 'fdf28663854883958925d68932f239bd74526f039ff1f5a4812ae74e7f6e2c49', 'cf77ab152f7539fff2ed1c49a6b79dd21424b58d176ea6eaa08ac4c5132c1820'],
  [20, 'C', '85b01d6456b0ad8559003dd5a9c60c46991d545b80bc1c14df075250ab8ae70f', 'cb874189d601644be7e4bdb6b3c302c7c585775821b88c85957ef9e702638baa'],
  [5, 'B', 'f155b56f1d571c6c5361fd253c01db0fa98b76a77ba0c54631a5298012d2987b', '1f39d93c35c352eec194eaea94642e5b8732929e17e04014836435eaace4f715'],
  [6, 'C', 'd46ec77ee544175fda081f230f61986c741341e40e7830a35ec2e4a86e13aa04', '73a4d27d16f2e5cafd56cdefb134b6a82bcec313c77d87b796c64b8d48d343fc'],
  [21, 'C', '3c2c0b85254e72440d0496db161aeead92998e6e149e246c3fe2cc8d5f5baff8', '33d13d5fd54361296387ed35cabfbcb39f191f4228f48f14e461f463efeacea8'],
  [22, 'C', '2dca80692a2909c84607b955dcfc5224a2272d59bdf4672ac7d0e8461966ec09', 'c5785b5cc112bc338457975ec75b5352bb9eab4131b6bbccced471757189db34'],
  [23, 'C', 'c1867a95bd29bdffd446b89c4f8072e36c992d945bb33cc01554532dbfff03d7', 'f5e3ceea2fa3c4da87b52dcaa047c7ef6953169aee174ee11f9d93f819eeb1e4'],
  [24, 'B', '9231eee029b67d74b08d4e8cc3818316f774e8f804e1f517b87c676d7ba73ad9', 'e46203331b2ea7d3f54d6e951489a16950210c478f295781590eb412cd76f1f3'],
  [25, 'C', '4785e705a8af8fd7c8d1d4b1ae0468272ce1dfe4476716c59dbb06f728db03bb', '40bcc01dd6f7d334909e66414b629e8055769b134c01ba2fda7676e89693a786'],
  [26, 'B', '3a9a5113096f54a3d2a9751b602e051f59a7617651c20a3862cab6f6c2c3f9e3', '6f602967d82e906ef9a306efa99a45caedb4748790ff332623814f46d0ae822b'],
  [27, 'B', '01a7901ced66c69c6742c70392b89da7638a54aeeae0002608bdb3e6ad28ba87', '4e259ab0efc1d4b6701df4411dd57d069b39eb7be8d7a4af37ed3945443fc8e5'],
  [28, 'C', 'b595484e3ff060099dd5fe5c7c3e9b1c6bd26035303f573ab77e86f1883e4599', '60b62ccf530a7023206bd10957953af35d8eb7fc3a5776fb8b66fda4ad73c709'],
  [29, 'B', 'ee64cc917534da547736bbe93851f0c97faf198f50475b2ee9432c12bc1fd00a', 'd01d254d025dacdc99835358d2d0637604bb5b870110498d1a10b0de60b757a0'],
  [30, 'B', 'e30dfcd2a6bf0f1aaf8442eada8336b11b26e41a7d6888f070ab075cea1ec98d', '03008e4d88449162446b294d3d1ff6537de7bcb7e5ace5491b524a4c17fc929f'],
  [32, 'B', 'a63dc815dce856a591c7a299953ec6b98c9e046a6dfb97868be15078faa34bf0', '00a0251833f7ccef9fe25ede32380162fd289723672c9f0e5a704b9c81c48d92'],
  [33, 'C', '0fd2407a2888eca5863c6019164b3bdd335f769a361cd05c5d27399e2d1daa38', 'c77720830c0cfe55ddd31928f5c1164a54d4ecc62f063f4ab5a6770cfefeb118'],
  [34, 'D', 'a44053455be35bdd5abb278b353bc69e444d160d52ed57524971f156349fc8f0', 'f468729a6561af6b408369cc71a4252c1e9bfd5fafe961bd9d114b87b6e46a54'],
  [35, 'A', '6132fee8d9b234cf45c707d510dd7c42186fcf968fd4e0299cf89eae4e9dc53a', '68cae498393897000687fb417ee2e7c462a596b2c71e5ff4cf334256bea32701'],
  [46, 'B', '688692a74816bd07f834dfaabb030b1efeb05e5455cca56280237338c86f74ba', 'fccc68177a876057b9c7c69c4a43c802f6ef7d7208c83c500a5ff87f74795fa7'],
  [47, 'D', '4c2bc321abde20a0210c0c47f650a038e606210ecadbe56bf3024ebefcf9a857', 'c46d334602e4802916d36d6772390728b06e57586cd6dfb1dd71bc7c91b89def'],
  [48, 'A', '4a2840a939321eb349a40a8f929c0a57f41b412535176577d0a547f1dfff9d63', 'aeee7e452d4362e6ad2be514b2205eb4f2c04a11f27b25bb04bc201b7b70a47c'],
  [49, 'C', '1d35e355e49106b8236534f9351bc28036c57b2e3f3e2f0f6bb1ad788d94a9a7', 'c4fc3b1c4c38d51b7b3a42a65b32baa1bcc1f8df6a7a8424304f81a7ff03ee59'],
  [50, 'B', '7fca25a71546c4dae82f72fc5c336a7ad2c0d335f9aee4e11e9c331dd692c810', '2aae7f6e7b041c099bf2f0e4ac75951d4e289073c28a21103eb75ac3d1c6b19c'],
  [51, 'D', 'bb0aed2f2147fc19ff2b312a5375d8edf7656ff6613027fe9bab0f65b17157bc', '8c1edf659d153fb6b8e50d28264624d7f0627f61136a7b4f4ec429526b1a48ff'],
  [52, 'C', '07fb2e46ef18e2233b6db5f65df5bc9e095d2ca45254076088b4a8ae85cc94d9', '382d40b42abf40f3f6ee66855b23e00674a1cd8360f66ed458ad4f6d9f8af358'],
  [53, 'A', '6f1990369c0650d8ddcacec0f096e803867f74e62a91d01996483e9c48eea189', '9c3fe4de5a680c205d90fc3f1fa8919e8e9d02ce86f796055401673f98ac26fb'],
  [54, 'D', '0b22905badd8c78d40073b74da08301884ecb38dd0c15f318f6aeaa5e568746b', 'cdbf1d53425d005c8645f6f002a58637d75b06e204aaffbe00c6911b44eceb5a'],
  [55, 'C', 'd0040d9b47532a6186428f76943ac94d614b683df8f7c6001160b9299829e0cf', '233af56155ec7cbb721883b694b47ca69cfeb1e02d1e9e42a6376b258631af35'],
] as const

const reviewedCylinderApprovals = reviewedCylinderVisuals.map(([ordinal, answerLetter, sourceMediaSha256, sha256]) => {
  const id = `teacher-20261028-cylinder-${String(ordinal).padStart(3, '0')}`
  const item = source.questions.find((question) => question.id === id)
  if (!item || item.sourceSha256 !== '0c1f1ee71d28f3c0f67bba76bce76c811e916c8d91b2370960dc78bf4211c03b'
    || item.answerLetter !== answerLetter || item.sourceMedia.length !== 1
    || item.sourceMedia[0]?.sha256 !== sourceMediaSha256
    || item.reviewIssues.length !== 1) {
    throw new Error(`Reviewed cylinder illustration no longer matches source: ${id}`)
  }
  return {
    id, sourceSha256: item.sourceSha256, answerLetter, gradeLevel: 9 as const,
    sourceMediaSha256, practiceTopicCode: item.categoryCode === 'elements' ? 'fundamentals' as const : 'direct_calculation' as const,
    explanation: cleanSourceExplanation(item.explanationRaw).replace(/^Hướng dẫn giải:\s*/i, ''),
    asset: {
      kind: 'question-image' as const,
      src: `/images/question-bank/teacher-docx/cylinder-${String(ordinal).padStart(3, '0')}.png`,
      alt: item.prompt, visualType: 'photo' as const, generatedBy: 'gpt-image-2', sha256,
    },
  }
})

const reviewedConeVisuals = [
  [8, "D", "4b8b9750c38e0a5ad4fd7ff2afb3bb8f617a120be9c13c42efca8d88b52829c8", "32d5d93db3de7463922ae057222f6de56ca36f5e54f6e73f864a2d9904b78e1d"],
  [9, "A", "6f471b069919274b7a173018affbcb7393d3d95bc07e8bc0b83e45bfac541847", "a84c83d3f858cfc0e55f90515301ac4d64147689489c4f78a5b3d352ed0d2c3e"],
  [10, "B", "5ce2ea80ab28039316fbefe0b59a75fd44e81b8cf3d824695b8510c3e4eb5d29", "bd91799946f3723be55fb495aed497a27dec8c3dec21086a2e6868225911a34e"],
  [11, "C", "42f43b01bbe7657d1f6f0cb65381aca15b2b4d666d91dbea7cc66c4c72c0523e", "d6696f07ab080752ddb97583b2c365b2d4c5634ac19753ae649b189b6a3853ef"],
  [16, "B", "b586ccd48b63855d1820dacdccf85d6c45e4d4f640e0d175135bd4f7b76eecd5", "4c14988f2cb20385bbc667e6ab2c76f8250d528f1767a5fde715cb2715c98010"],
  [17, "B", "74f027320dcfc01f70cc58614a98a05437f12f0528b74bca35a2659ff127665c", "e2825cad35cff1ade1df958d5ec041b8630aeb6670cf9d103e5a36c91f3e5da1"],
  [18, "C", "4e7ea623c191299343c10ddfc09e7cab366c5edb2141d496be630426fadbe3ac", "7735a4318345d6f4696804a52459b6f6638ec501b3ae595a529a4a3fdc8c4212"],
  [19, "B", "9a32fc7aaad83d3e5d912dae69d4e058883ff3729aaa886eb7e63a8b0e4f1454", "4c8259fb304d62d78282ac8e7585af6c3d10ce4dad2c03a66c24b5e5fd051a3e"],
  [20, "A", "2fa0f672f3db7796f379127a54be3eeee77ef5b911c4e3eb5520a8cd0bdaed1f", "7aa3b3c4ae94cacc37133e36ba8cbb528a85f7421b0cbf0827a20fcd3e58cfd2"],
  [21, "B", "d13168d1ca8bd799278d4773ed122ca2b8a707b387c2de7341b97cbec607d62d", "385b5bb906bc7f65ee876310ff1b4c467b2fa8bee6b9246ddad7750987471101"],
  [26, "B", "c24803694af7000ca237d8fbefdab47db5f83920eefcd38a008a15c79eb2a5ce", "ea1102d48d227258bfb19f488aff222ae86c17fff90ddf84383540b345c22de6"],
  [27, "A", "e49446c71c7ca92ec1ab74ff8351d005ca1d769b8dba21a6634dcd6f14358ebc", "986f618738514859bfc763b0e2e7b2534d53e481ef4eb156666cf4f8228ea220"],
  [28, "B", "68e582636b40575a88bab1a038a0b4891f659f4c60f0cd7463e2bb7a579f0df7", "cf859cb50c755090c21c6e957f62fd4e543917c5d26bc0f1ea9cb7ac6a99af8c"],
  [29, "B", "94f011c5fc5b0f2ef223fa761424dadaba87e2cfc51ebe9776056e30861721c9", "4a3c76f6488e5a2eba98383e8a10f3e28083bfd705d59eff1a216432ac97439e"],
  [33, "B", "5ade3f8e79e6f42e74c644faf25233c97107a903b11e7b012fb5626258c67f66", "928b4e9dadee0b69f07328a3b183c5fb60fb283550ae7f5893dad621f8c624bf"],
  [34, "B", "9903f3c6fe3815546725d8a7faaca3afd590dee5c9d2996d6930b6be78297c62", "c030b4417a4518a36f4e5daf0a361ea0bae6ed9205c29209f5e6aa40d021fc72"],
] as const

const reviewedConeApprovals = reviewedConeVisuals.map(([ordinal, answerLetter, sourceMediaSha256, sha256]) => {
  const id = `teacher-20261028-cone-${String(ordinal).padStart(3, '0')}`
  const item = source.questions.find((question) => question.id === id)
  if (!item || item.sourceSha256 !== '0310d8e4a5ee3989e737e504d81b146b1bf463d29d53e6d642c7686cce29de40'
    || item.answerLetter !== answerLetter || item.sourceMedia.length !== 1
    || item.sourceMedia[0]?.sha256 !== sourceMediaSha256
    || item.reviewIssues.length !== 1) {
    throw new Error(`Reviewed cone illustration no longer matches source: ${id}`)
  }
  return {
    id, sourceSha256: item.sourceSha256, answerLetter, gradeLevel: 9 as const,
    sourceMediaSha256, practiceTopicCode: item.categoryCode === 'elements' ? 'fundamentals' as const : 'direct_calculation' as const,
    explanation: cleanSourceExplanation(item.explanationRaw).replace(/^Hướng dẫn giải:\s*/i, ''),
    asset: {
      kind: 'question-image' as const,
      src: `/images/question-bank/teacher-docx/cone-${String(ordinal).padStart(3, '0')}.png`,
      alt: item.prompt, visualType: 'photo' as const, generatedBy: 'gpt-image-2', sha256,
    },
  }
})

const reviewedSphereVisuals = [
  [38, 'C', 'e38abfb95683fd25ee2aa28cd4bf9d4b85993945732a9c888d8baa55201e8fca', '2afbd645d6b7f1679c45edddb46b5d44b5c2ae6683d72071d3204f0a499235e5'],
  [42, 'C', '2c7115c7f87c3f20f9d48b1e17934106bc5db162d61597aedf2045568dac8c47', 'b0a4cdc3974faf951ecbbfcc45e4e574f04080bad236135bcc950e83aeab4366'],
  [44, 'A', 'd4c1464a7a84993a1d20346bbf9920e191a3d3ef5e620cb6130563344a3e8c04', '1b69ec2e09bd24cc444facd2bd7390ae2441f883be7a0c4a95de761d5f48686b'],
  [55, 'B', '24cd3984b90f5339eeabf45dd239b7411c9e2786dfe56728894e61259e1d5482', 'ac23507f9b8dd07c81a47b575972d79facc618c99e80eb7190ab2945ce2748d5'],
  [15, 'C', '20efc14e9eb7c94306fc70d1b43accecc7084d56ee18d357f0015741290bf66a', '6c14ba631a6885212434b0876399f77b398955cd64989126b62ef5cb923bdc90'],
  [16, 'B', '32b8bd97ac19872addbadac41ef1ed4ad5560e151ee193b192ab019be63a1553', 'd48edb606fac491cc86b5c4bb8db6430fc348ed4a47c9892438f24268f9e3dd8'],
  [17, 'C', 'fc813d4d051e432f6184274cf4157264837e491a5d764ba3b9dc3a766f22e8ee', 'fcc1cddcfa28e25a0f8fb0fc7cb4c005872eaf19bdc58389b96e563ee0aa8d7f'],
  [18, 'D', '4e3d5ab6de764e9350c6ebe746c9e71a47ba8026daef60dfcca2d2b822aded70', '87d329bd50fd239cd5ff7f1b0699ed787840daf1db1c244eafc5eff6bea485c4'],
  [19, 'A', '618c33f0875b4d7738a221fe2b916df9325fb8b99b4650c34a8c84a941f627f8', 'a0f3de5178fe3f5ee73ed73bcfe3389e3d388f2526bed7e09dcc95842cf3d80b'],
  [20, 'C', '9779c8ddd5d8dfe0718605f31243bb935249ab4311685dbc844c4308a2cf1a13', '35e09823859cd263a6e7af2be5b5f975c26b642509690ff1b9d1250fb63fd906'],
  [21, 'B', 'b482dca1837246b7695fe61465b1facceccbdb9c461945d29b50c822f912ff8e', '14fbd8754477ad0eb9d7d41e406529f49970e6d2c956e3cda0da04e3da555567'],
  [22, 'D', '38d0c686c4828926a111d2f692d0eb92882d5a7efb75f620d1f0f5b6be92f3fa', '343c74dfb5f00961aaf768ec95d24ecf96f959770ee26bc32113714e07914f67'],
  [23, 'C', '7fe0124d6b277e5bf8341dd8c8ebc98444848dbd5e8d08ef97db14f53cb3dbc0', '3f1001b6a3282d0e87875b0b17e57e44af33cf282844c1aa265516ca032bc283'],
  [26, 'A', 'a7e679c23183312ea2a1f85bffa524d943f98de0967300c2272c475ffa36458e', 'b2fa42a75c7c0f656e595b702ab0f66dfd384215c8acb7baadfed6d11d6edd80'],
  [28, 'B', '86b180e7451de461b2806be6d37e94e1c56ff4b2b85b8200ec1550172f9b6352', '94d7736a0c35e941d9969e10378a1eecbea5c2b58d7553fbd9c0f388ad1db931'],
  [29, 'D', '65d419d07edfb7e0ebe661d3c81caee9890bdafff43c78dc470a97fcf081f92a', '1f245e5972902ced5b764af511d16d9b44438a2767a4aa53b2716e8c695a7df2'],
  [30, 'B', '58de6735dad9139e680810e66a496be037c2de3e091c313d500751cc1051b04b', '107a6b44998f769c2e25d3b8f1d1de06c35d73cfe6f1dbc27ba731e6c2234dc5'],
  [31, 'B', 'ff8b172ecd29a6796beb17008bb753abca1d2739e12087256288e0fea19509f8', '888897d6a6da8ae9d519f14cb24a6ba784ca38337606a18bd96e462818065389'],
  [32, 'B', '5055965d3ebe08a429608b5d1b0035f0aeb40bbd2d0db5a883b440f8654a47cd', '1793ffa1e41697848c682b350bc8f76d76392df80eeba2b79ebf359169e43cd3'],
  [33, 'C', '428a0556e90d61f50cc63ff60b20a82307a64f283ab2acc0ba52803f3788b4bc', 'e9d6cc481feb14c1c670d90683ce7e4993c76e665ebd9415d53b256e281a7fa9'],
  [34, 'C', '28adf4ff986bd840de8e629bd8c8bb4bdacb40081587630073858dd58ad859bf', 'a7793b5ba0a345f5b2cee42f70ed21335f05219a4ae5a12e20b075fba5d5a588'],
  [53, 'C', '8334120da4bb26dbf9a32ae156d16c13e0fe8e51959d3bcbb440585acfe32719', 'a2323677f5787878da9c05ce70eed988c7e30afdc65c6296adb2f4c9bf0052f5'],
  [35, 'C', 'fd51e5cffed87e1c0fe8f2ce33336ea9f46ca3cc81dee33a6f31fd38cfeb2905', '677213578b5b9b63ef9983b15e4c40f1691faae9caa35bba381a1cbaf69ddd6c'],
  [36, 'A', '7f1f8e2c240c42b01569be2d6c9317effaaadde24bbd2d8c0e67189a69fbf5bb', '21ec2a1e1c650dccd3fa4b371022f52aaa9bab915c1c9837b56eaa8be14f4721'],
  [37, 'B', 'aa9a2f9dd8ea9f9217f950e212ffd96bf8fe94eebb60b5638311a4f78e40f03f', 'fb81daf5cfac07506f5a1afc5a06e9706c91051cd52efb0ad5dc874d641022f1'],
  [39, 'D', '6ff79d7f9d5865b0be2b38e877f7cba956fe539483a275fc2c5d26cb23bc9c0e', '37f5cf89fb44115b33b21fc614eb4744bdbb20c962b44aa970601570ae917a6c'],
  [40, 'A', 'f782e457f512dab6ac9e073d0bfa5951b79aec29d6219f24bbb0d93b97e3c4f2', 'f3bcb626e0a83b649f7aa18f65a07c8004fa3d5e16691c296e12808d01384c44'],
  [41, 'B', '1b0be432a45845d09cd7fc02e8ff968ec7c7e152850b7f10c8bdee4f43662c9d', '94c692763f67adda0a8a453c1f9bbc78364491ade6e29eb382d392e94025c2d2'],
  [43, 'D', 'd7ac256645fe2dee329afa388f98236f7c88e7b3acaa632bebed674dbd13d56e', '86b5796119f477b0e80c2c441c5d5b7f12037c82bf9875b14e2c848e259722ba'],
  [45, 'B', '24f1085d6a2949c5d97ab0ad557a1c8cc2d9c7baf17cb3cfa85d5cb5b7c734fd', '8296e569519cefd4efcd10bd08ecf29b6920c78fae4ab5ddaad727c127353a59'],
  [46, 'D', '0aac0313b92d2818ad9fcd3434a6452e5ea9f2a38843e717d033d518928cfc6a', '97b0dc1796d6776c126a4c158e87d34cd14b368c531ea683f870ea1484aedcbe'],
  [47, 'C', 'f656575f97c57c6857d0078fd72200a153a615b7bfd8d895a17d800c96cf8b69', 'e6ae7fc998289326a9e399ae28227578c1ce25e82ea4c07d7d86300d917f1af4'],
  [48, 'A', '556a7a719bfded7d896b38990b92048ac9abf40160646ecadc5d4eed89a32fd8', '3a1351a9e4d880de997bc410a33584ad2ee46901bdbc3a2c87f191b69979b144'],
  [49, 'B', 'fb47aa06713f6aea429d3849b540ed8a809f4b675dd943a8005238a406ebce5e', '52b6a9d3bce1dbfa2f34ac54942bfacfc31d4e77e87bbec103addf43ed91d20e'],
  [50, 'D', 'f64895f8ecbaeba3ea8848ea317780ca46a83035d03160489b71ff4fda644292', '38be9314ee0b4520b7ef36cfff93f818247f7889f400da13e3fd3d3e32a0e25b'],
  [52, 'B', 'd0d94e5ecaaa5afea78e97ac5e65a4f8eb6036692072716c9d2e14d2ef90d3ba', '59cefcaf7fd07f60b3ded4a9adb78d5a033cd93be5ced7470d7eb6a49fb72055'],
  [54, 'C', 'ce86acee19d7accaea592ca6feea2424497360d1bf93fcb217067b529aa90720', 'c23c2dc9e826f6dd41b91282214ef922ff135910bbf2c276cd14136ca3c63fe4'],
] as const

const sphereVolumeExplanations: Record<number, string> = {
  36: 'V = (4/3)πR³ = (4/3)π·3³ = 36π cm³.',
  37: 'R = 12 : 2 = 6 cm; V = (4/3)π·6³ = 288π cm³.',
  39: 'Từ (4/3)πR³ = 36π suy ra R³ = 27, nên R = 3 cm.',
  40: 'Từ (4/3)πR³ = 288π suy ra R³ = 216, R = 6 cm và đường kính bằng 12 cm.',
  41: 'Thể tích tỉ lệ với lập phương bán kính, nên hình cầu bán kính 6 cm có thể tích gấp (6 : 3)³ = 8 lần.',
  43: 'Thể tích tỉ lệ với lập phương bán kính; bán kính gấp 3 thì thể tích gấp 3³ = 27 lần.',
  45: 'Bán kính hình cầu B bằng 2R nên thể tích của nó gấp 2³ = 8 lần hình cầu A.',
  46: 'Bán kính trong bằng 12 : 2 = 6 cm; thể tích khí cần bơm là (4/3)π·6³ = 288π cm³.',
  47: 'Mỗi viên bi cần (4/3)π·1,5³ = 4,5π cm³ thủy tinh; 20 viên cần 90π cm³.',
  48: 'Mỗi quả cam có thể tích (4/3)π·3³ = 36π cm³; 5 quả cho 5·36π·40% = 72π cm³ nước ép.',
  49: 'Thể tích lớp vỏ cầu trước khi trừ miệng là (4/3)π·(6³ − 5³) = (364/3)π cm³. Trừ phần khuyết (4/3)π còn 120π cm³.',
  50: 'Mỗi quả cầu tuyết cần (4/3)π·3³ = 36π cm³; 360π : 36π = 10 quả.',
  52: 'Mỗi quả cầu bán kính 1,5 cm cần (4/3)π·1,5³ ≈ 14,13 cm³. Mười hai quả cần 169,56 cm³, ít hơn 500 cm³.',
  54: 'Kem trong nón: (1/3)π·3²·12 = 36π cm³. Viên kem hình cầu: (4/3)π·3³ = 36π cm³. Tổng là 72π cm³.',
}

const reviewedSphereApprovals = reviewedSphereVisuals.map(([ordinal, answerLetter, sourceMediaSha256, sha256]) => {
  const id = `teacher-20261028-sphere-${String(ordinal).padStart(3, '0')}`
  const item = source.questions.find((question) => question.id === id)
  if (!item || item.sourceSha256 !== '8195c4432970d3322e57517c8ef58172bae3ead198d56a944b6f0931fcf0c50b'
    || item.answerLetter !== answerLetter || item.sourceMedia.length < 1
    || item.sourceMedia[0]?.sha256 !== sourceMediaSha256
    || item.sourceMedia.slice(1).some((media) => !media.part.endsWith('.wmf'))
    || item.reviewIssues.length !== 1) {
    throw new Error(`Reviewed sphere illustration no longer matches source: ${id}`)
  }
  return {
    id, sourceSha256: item.sourceSha256, answerLetter, gradeLevel: 9 as const,
    sourceMediaSha256,
    practiceTopicCode: item.categoryCode === 'elements' ? 'fundamentals' as const
      : /nhiều hơn|tăng|giảm|gấp|so với|tỉ số/i.test(item.prompt) ? 'direct_calculation' as const
      : /một cơ sở|một công viên|một xưởng|một quả bóng|một bình|bóng đèn|mâm cỗ/i.test(item.prompt)
        ? 'real_world' as const : 'direct_calculation' as const,
    explanation: sphereVolumeExplanations[ordinal] ?? (ordinal === 53
      ? 'Thể tích quả cầu là (4/3)π·3³ = 36π cm³. Diện tích đáy bình là π·4² = 16π cm², nên nước dâng 36π : 16π = 2,25 cm.'
      : cleanSourceExplanation(item.explanationRaw).replace(/^Hướng dẫn giải:\s*[•]?\s*/i, '')),
    asset: {
      kind: 'question-image' as const,
      src: `/images/question-bank/teacher-docx/sphere-${String(ordinal).padStart(3, '0')}.png`,
      alt: item.prompt, visualType: 'photo' as const, generatedBy: 'gpt-image-2', sha256,
    },
  }
})

const reviewedConeFormulaVisuals = [
  [22, 'C', '4f0fa805821610935ccd2030db20a6b371a512bb0638f037745a6c7f1cd95b58:f3e675a29f8c7c016224db324d8f5c36786d26df182f6f9e4183708db9e91495', '56143865e2878e667b65a97976deb2d782a1074a4950276e4735c31a5a792ffb'],
  [23, 'B', '397ecc4ab2138ef865f55b28445b3a7cbdb215183e04910b184e339112fe7dad:f93bfbf02198d33a947092d3b323ba7623fddfa8be40c70a04d9ef40ef0d5258', '47d1672e86cb4b7efe91e6ea4568303b4f4beab1ee741cd94311a64b8f026fee'],
  [30, 'C', '5567bfc2748227530be0432c5b7f8b5c039b46d1de044abe9f0b35ac8d12a95e:cc2f79f719d8048ab3462a6f71e7a0d3e25c0d75d4512c95990047f338793c4e', '24f1a9d8955258ecd11423e906e8dad73361640bfac27b33d46fceb1f0c93a0a'],
  [31, 'B', '71aaf2983df848d0665ce1a5de8edf0a62f66edc9c549947731e4c6ab2b37e3d:cc2f79f719d8048ab3462a6f71e7a0d3e25c0d75d4512c95990047f338793c4e', 'f12a7d373e9386f93cf752f53dba69bb4e19341e9c70a97ca1a0f0abf43c42a7'],
  [32, 'B', 'f4e00501aed3591d87830e68736f017be8d825d54b6fe863692378f42b563534:27ab45a95003eb5e3a97d918bf5e270b88243635fdce9db4f35a8e4ae9ac443c', 'cf983f5e69faa26c84a5630cc7a20716ce4bbba94d293e0539dfd3c2c167f660'],
  [35, 'C', 'b428ccadcf7c946597e8eef1c2c6ae156b9064a3fd80e23ce76b7ceb29c27700:cc2f79f719d8048ab3462a6f71e7a0d3e25c0d75d4512c95990047f338793c4e', 'c46f8274ee4fa1b4c88be1aed7356adf223e849aac8b61e4d6a9443e4446fc90'],
  [36, 'A', '7fbb9df840923edde88a09c9f5ee6dc5ebed15ddace71292d65545af94741283:3cef3b8b41d64caf9012b659ff8cface1f56e50ce58e706c3cee571856cb3b72', 'c2bee2003817844cc2562e4e5b682896314bf7b07002484f085bb6181cd1b78c'],
  [37, 'A', '51e9fda558c301246e0efa04966a4040e8da20cb0df397cd398487cebbe17d15:3cef3b8b41d64caf9012b659ff8cface1f56e50ce58e706c3cee571856cb3b72', '2250b1b44cb0d010bcba7ed620300a7c0bd7b5e43dc42d46647d9c58d956700d'],
  [38, 'B', 'f3764ffb29b39122f265a8945266905ea6dc7886af5489a00b12355ae2025022:3cef3b8b41d64caf9012b659ff8cface1f56e50ce58e706c3cee571856cb3b72', 'd03cd56828b0e707e58a38512c403df5eb486dcb319dfbf327869236cfde131a'],
  [39, 'B', '4962e82cd41ce0075a1848d8c5b6d0e2d4208198117a3c6e3f73c22025493bad:3cef3b8b41d64caf9012b659ff8cface1f56e50ce58e706c3cee571856cb3b72', '0da6283024c830187e30df1482499898f84f33c2c741f96003eadc521177fa34'],
  [40, 'B', '6e907456646d1b7d555c705b47c7657d0cbeb0ad85b25c84faf5112678c64f9d:3cef3b8b41d64caf9012b659ff8cface1f56e50ce58e706c3cee571856cb3b72', '18c0913da06d234e18ded08fa7bdba735f18340dcf2817b578ec3d442fb282bd'],
  [41, 'B', 'b7568d35584180d61247637e089916b85dddb89fa6eca8892b6cdc8f24588617:3cef3b8b41d64caf9012b659ff8cface1f56e50ce58e706c3cee571856cb3b72', '65b3ca286ac3776064443912b830d05c064b5852753995061b2ff867a0b69bd5'],
  [42, 'C', 'a255d85be1ed2db136a7a1e88f8eba08d33bbdc29a588855b6e90fe86b96a536:3cef3b8b41d64caf9012b659ff8cface1f56e50ce58e706c3cee571856cb3b72', '122856523706291ad85087316be1d6d7b9a18071c42b5678da1bf2148b98b6f7'],
  [43, 'C', '4f7b6208f90e4b6a2ac1d15aa72a85666d0de8579a308c634860943df47916ab:3cef3b8b41d64caf9012b659ff8cface1f56e50ce58e706c3cee571856cb3b72:2280258c92eaa5f6fafdd5f66de365bc8f6a890da19639212e1922f14e5203ab', '09c66ffe3552a7edf352eb48dfc0034cc9592343cd3b92d68ede7aab6d7ab54d'],
  [44, 'B', 'b0a806d1514d47c2881b2455166ae0eb830cc588fa11dbd352f7fde2a5a38cc8:3cef3b8b41d64caf9012b659ff8cface1f56e50ce58e706c3cee571856cb3b72', '0764ffbc9ce212c8bedebd224670bc0f6dbba269b7c14076bb4fa78c2d101293'],
  [46, 'B', '42efff387bd0f8f0fcc41e8fcfa41df0a6a7e0e2e1c0e152058464c1ebfae844:3cef3b8b41d64caf9012b659ff8cface1f56e50ce58e706c3cee571856cb3b72', '3a38c0fa5a4c5136f173a00f0a2e73e86d0ed2b2ae9c070ec91db5170f075921'],
  [47, 'A', '7e19bf066db141bcdfb5f14224230dcc2fbe3a90565f82bb90ebccc4ec98e490:3cef3b8b41d64caf9012b659ff8cface1f56e50ce58e706c3cee571856cb3b72', '1b708020c50d4f98f4479ee8dd9707ff20853f948f85de8c60c2b9c6764d8a3f'],
  [48, 'B', '79c6b4a997381f4c23fe27e585ebcc395120a923a86c98437078a8f4ed7e8ec3:3cef3b8b41d64caf9012b659ff8cface1f56e50ce58e706c3cee571856cb3b72', '5a6596878fd8ae1378d9f54d658bff0dde8da9c47b1765ac1bef1fd427f9aad4'],
  [49, 'C', '469fcfd21aef4c445f860a9253c9aa0622273c1d90069d02d331489226288189:3cef3b8b41d64caf9012b659ff8cface1f56e50ce58e706c3cee571856cb3b72', 'bdfbeb256e693a92b4615d1a13f472c39ba38705fc8b257f4316802195144789'],
  [50, 'B', 'e6b9cb494a8794baa2d053f844c08f50691df804f38852f4167125646fe1f3c8:3cef3b8b41d64caf9012b659ff8cface1f56e50ce58e706c3cee571856cb3b72', '69b0a73bc0814af7022c18fed84ca763729e236acdcea896bf612c320cbe4e13'],
  [51, 'B', '782802da33ad5668079c179dbc4da4d0412243aae92e7181ccbdce8f99c64d57:358bf76d4911b8c306a2b1fc06550692bf32c04c883b13d3f5c2e2c15a0cb4f8', 'faa1170a2754d1f9f28f80a59138803a35b67aeff03c1e279501821bd5b5c19d'],
  [52, 'B', '92a61e5175b02fe384bde7fc6a56f899bf88fee574c60b524127e59414ed9ff6:3cef3b8b41d64caf9012b659ff8cface1f56e50ce58e706c3cee571856cb3b72', '0c1722f24d8d22aad95e8240cc762d1aee87ade404524e1627d47ea5b37ac64a'],
  [53, 'B', '25adbf5f3528e2f04ed1710327281de6e80fd1c08091433bcfe603a48b978ff3:4930dc00af1a4459800915c833ab1345bea6603e767161a7ad8b5eb160114978:3cef3b8b41d64caf9012b659ff8cface1f56e50ce58e706c3cee571856cb3b72', '2f5d82faa9286c284fb77fe0a088759b25571b506e143ef5aeb8e95ded1065b0'],
  [54, 'B', 'd5e5e3e6c457c1d236ee7aee89e434d6a949fc9b04fd090f87830155f3e38269:077e741c48aeb7099bade46c238f4263bb60ed03d2c4625dfad077c8edf218d3:3cef3b8b41d64caf9012b659ff8cface1f56e50ce58e706c3cee571856cb3b72', '92c368a0e54784c5c4f47459c7e53dc8a0ce23380ea75645a42a0af9dce7a0fc'],
  [55, 'C', '9fc523c2c8665e9480bcd861a9e59d5c518c051d44fca6229bb9c4cb31afd325:cce9f31ca870241a06fdf21902cd2a322b23559834b26032d7e288054b59b6bf:3cef3b8b41d64caf9012b659ff8cface1f56e50ce58e706c3cee571856cb3b72', 'e7a3328c4d379e41848e82a11876fe3c5c6dec278183b37d0cf964b875f1fe69'],
] as const

const coneFormulaExplanations: Record<number, string> = {
  22: 'Đường sinh l = √(5² + 12²) = 13 cm, nên Sxq = πRl = 65π cm².',
  23: 'Đường sinh l = √(8² + 15²) = 17 cm, nên Sxq = π·8·17 = 136π cm².',
  30: 'Bán kính đáy R = 15 cm, đường sinh l = √(15² + 20²) = 25 cm. Diện tích thân và nắp là π·15·25 + π·15² = 600π cm².',
  31: 'R = 15 cm và l = √(15² + 20²) = 25 cm; diện tích giấy xung quanh là πRl = 375π cm².',
  32: 'Mỗi chụp có bán kính 10 cm và đường sinh √(10² + 24²) = 26 cm. Ba chụp cần 3·π·10·26 = 780π cm² nhựa.',
  35: 'Mỗi hộp có R = 15 cm, l = 25 cm. Thân và nắp cần π·15·25 + π·15² = 600π cm²; 10 hộp cần 6000π cm².',
  36: 'V = (1/3)πR²h = (1/3)π·3²·8 = 24π cm³.',
  37: 'V = (1/3)π·5²·12 = 100π cm³.',
  38: 'R = 8 : 2 = 4 cm; V = (1/3)π·4²·9 = 48π cm³.',
  39: 'V = (1/3)Sđáy·h = (1/3)·36π·10 = 120π cm³.',
  40: 'h = 3R = 12 cm; V = (1/3)π·4²·12 = 64π cm³.',
  41: 'V = (1/3)π·6²·5 = 60π cm³.',
  42: 'Từ V = (1/3)πR²h suy ra h = 3V/(πR²) = 3·75π/(π·5²) = 9 cm.',
  43: 'Từ V = (1/3)πR²h suy ra R² = 3V/(πh) = 3·48π/(9π) = 16, nên R = 4 cm.',
  44: 'V = (1/3)π·(2,5)²·12 = 25π cm³.',
  46: 'R = 12 : 2 = 6 cm; dung tích khuôn là (1/3)π·6²·9 = 108π cm³.',
  47: 'Từ 2πR = 4π suy ra R = 2 m; V = (1/3)π·2²·1,5 = 2π m³.',
  48: 'R = 10 : 2 = 5 cm, h = √(13² − 5²) = 12 cm; V = (1/3)π·5²·12 = 100π cm³.',
  49: 'Mỗi chiếc thạch có thể tích (1/3)π·4²·9 = 48π cm³; bốn chiếc có tổng thể tích 192π cm³.',
  50: 'Khuôn có R = 3 cm và V = (1/3)π·3²·12 = 36π cm³; 75% dung tích là 27π cm³.',
  51: 'Thân trụ có thể tích π·1²·2 = 2π m³; mái nón có thể tích (1/3)π·1²·0,75 = 0,25π m³. Tổng là 2,25π m³.',
  52: 'Mỗi nến cần π·4²·10 + (1/3)π·4²·6 = 192π cm³ sáp; 10 nến cần 1920π cm³.',
  53: 'Bán kính 3 cm. Mỗi nến cần π·3²·12 + (1/3)π·3²·9 = 135π cm³; năm nến cần 675π cm³.',
  54: 'Bán kính 1,5 m, chiều cao mái √(2,5² − 1,5²) = 2 m. Tổng thể tích là π·1,5²·3 + (1/3)π·1,5²·2 = 8,25π m³.',
  55: 'Thể tích bồn là π·0,5²·1,2 + (1/3)π·0,5²·0,6 = 0,35π m³ ≈ 1099 lít. Còn 80%·1099 − 150 = 729,2 lít, gần 729 lít.',
}

const reviewedConeFormulaApprovals = reviewedConeFormulaVisuals.map(([ordinal, answerLetter, mediaShas, sha256]) => {
  const id = `teacher-20261028-cone-${String(ordinal).padStart(3, '0')}`
  const item = source.questions.find((question) => question.id === id)
  if (!item || item.sourceSha256 !== '0310d8e4a5ee3989e737e504d81b146b1bf463d29d53e6d642c7686cce29de40'
    || item.answerLetter !== answerLetter || item.sourceMedia.map((media) => media.sha256).join(':') !== mediaShas
    || item.reviewIssues.length !== 1 || !coneFormulaExplanations[ordinal]) {
    throw new Error(`Reviewed cone formula illustration no longer matches source: ${id}`)
  }
  return {
    id, sourceSha256: item.sourceSha256, answerLetter, gradeLevel: 9 as const,
    sourceMediaSha256: item.sourceMedia[0]!.sha256,
    practiceTopicCode: ordinal >= 30 ? 'real_world' as const : 'direct_calculation' as const,
    explanation: coneFormulaExplanations[ordinal]!,
    asset: {
      kind: 'question-image' as const,
      src: `/images/question-bank/teacher-docx/cone-${String(ordinal).padStart(3, '0')}.png`,
      alt: item.prompt, visualType: 'photo' as const, generatedBy: 'gpt-image-2', sha256,
    },
  }
})

const reviewedPrismPyramidVisuals = [
  ['triangular_prism', 25, 'B', 'e5bd5cf040fcbcbccbdb086b94184be01a9c98083b29c7ed07fc0c089be516df', '0abaec114dde412e038048e1c72a26a04b73df7b1503cfb597e07608e3e4efa6'],
  ['triangular_prism', 40, 'B', 'edf7e0afe563a2f566f6da3e3024833521864248bf4af4bb407565867fe6d434', '0fdd7eb399cc9d74f6aa9ff947a17277ee79babac918dd54620e54e90365f9a2'],
  ['triangular_prism', 42, 'B', 'e5bd5cf040fcbcbccbdb086b94184be01a9c98083b29c7ed07fc0c089be516df', '0abaec114dde412e038048e1c72a26a04b73df7b1503cfb597e07608e3e4efa6'],
  ['square_pyramid', 35, 'C', 'd89166e18c2d5c76fdbe876462dedb9adf291e2829d16ec4aeb249d992a288e6', '2699ae28acdfd9d77f32da8e2d285b65edb2f82d24f936934b9af06167b36cfb'],
  ['triangular_prism', 20, 'B', 'beb8a6b1684b8536820a400ddcecdc6fc5c28fa92b1c2d6659a4a3dd44ffba6d', 'fb2b1a04a77dd876d1f4a525dd47bce029ae6c7af804b89f265d234227d7dd43'],
  ['triangular_prism', 21, 'B', '87c62bdf15109d0bae63ad7bd2a35f4d8907a6facc41812484ae006beeddfa64', '509f7f115486e205bb37917596189f3cb1589a3550d2681a3612dab5a47f0388'],
  ['triangular_prism', 22, 'B', '0e4008acab39c475ba124927d96f67e35e9d13c18028d27b4f9506e94b04c4d1', '08e250371eaf89fdf98061381efbf4776de02de148c4bb506f2765cea9aa16ff'],
  ['triangular_prism', 33, 'B', '67f175b6a1a038d6b33c32ef88f8feaf146174541ed67f8c4640e20078566a80', 'afe5d69b7962e5ea60ef5998f51a3aedb14d972d6c10bf33fd8b0bd475c5f159'],
  ['triangular_prism', 34, 'D', '2827dab0e15707fb048b3d84ab7b23aefad7dac73da56a136570a8d337d624fb', '4f93ca6f84c2bc0d63e9992772d6c084f0af5d97581b5cd88dbb7db61e774921'],
  ['triangular_prism', 35, 'D', 'ea83b6799559a3ee24602ca13a40e79914032daae6e3c1856948fc6601fc9e3f', 'ebcad586c4e437d529e7b8d28790269ee485ad1c2e96f7e4751e2c451a52e1bf'],
  ['triangular_prism', 36, 'D', '663b013b6842d22a96a9141effb5acf0cf25695b55c781dfb5a157d79b652e95', 'ee3f848b39c62aeb2231e42ea8623a336e2abceb17a36091350b3a4ed76a6aa9'],
  ['triangular_prism', 46, 'C', '38ab88d61c1cff47c350d87df2df0c44d328dfa702e6366328129aa657e08de8', '0656f6c9c0dad4dd4458643953b7d404cb7780366c5cafb1d500bc49a3b909fd'],
  ['quadrilateral_prism', 21, 'B', '4c3efbbe430af17ee026e6fb486c6c694b71e22ce29e326df8c3e42ea48bdf58', '49a92937ca521dfef5c1c912ae41e71514345db2c4ebc56101a9a9865a8bfc54'],
  ['quadrilateral_prism', 26, 'B', 'cdba8854055bed8b863ec0301d5e2dcc5c28cfccc76ff57735a7d6bd1dc1621c', '79f318086faf249aacf2b7ada3181797151852719f7d8d309dc685e5b769dc95'],
  ['triangular_pyramid', 6, 'D', '8657e5a1d50040593ac26fcdf30b0bc9735e589d90b6441bfd98946b037f3eab', '9a2d4970ba713339b86b297b805a2feaf9a7edb73640cc3b7fdf7dfa8e176b43'],
] as const

const reviewedPrismPyramidApprovals = reviewedPrismPyramidVisuals.map(([shape, ordinal, answerLetter, sourceMediaSha256, sha256]) => {
  const id = `teacher-20261028-${shape}-${String(ordinal).padStart(3, '0')}`
  const item = source.questions.find((question) => question.id === id)
  if (!item || item.answerLetter !== answerLetter || item.sourceMedia.length !== 1
    || item.sourceMedia[0]?.sha256 !== sourceMediaSha256 || item.reviewIssues.length !== 1) {
    throw new Error(`Reviewed prism/pyramid illustration no longer matches source: ${id}`)
  }
  return {
    id, sourceSha256: item.sourceSha256, answerLetter,
    gradeLevel: shape === 'triangular_pyramid' ? 8 as const : 7 as const,
    sourceMediaSha256,
    practiceTopicCode: item.categoryCode === 'elements' ? 'fundamentals' as const
      : /hộp|giá đỡ|thanh mái|bánh|khối gỗ|lăng kính/i.test(item.prompt) ? 'real_world' as const : 'direct_calculation' as const,
    explanation: cleanSourceExplanation(item.explanationRaw).replace(/^Hướng dẫn giải:\s*/i, ''),
    asset: {
      kind: 'question-image' as const,
      src: `/images/question-bank/teacher-docx/${shape.replaceAll('_', '-')}-${String(ordinal).padStart(3, '0')}.png`,
      alt: item.prompt, visualType: 'photo' as const, generatedBy: 'gpt-image-2', sha256,
    },
  }
})

const reviewedBoxVisuals = [
  ['cube', 10, 'A', '1fac66d2e5248ea1c55fdba931cd83fed8168fb38ebc054f5b6fb907d6ff3acf', '1ac9f15ecb789084133447b08930fdd58fa0e807354e16971b4eccb1bb8776bf'],
  ['cube', 11, 'C', '1fac66d2e5248ea1c55fdba931cd83fed8168fb38ebc054f5b6fb907d6ff3acf', '3fd963493abaec0aa988753527a6c6270a0325600f9bdbd395a659abe5134562'],
  ['rectangular_prism', 4, 'A', '191dafeb5079d689f200f8eddaa1d75dcc7f63764201203ecd7911b131d9b0de', '34b86d44b15b99f3b6fe806a317c36cb811b2e05b32d90b757e8e50e5cbe6b26'],
  ['rectangular_prism', 9, 'A', '191dafeb5079d689f200f8eddaa1d75dcc7f63764201203ecd7911b131d9b0de', '45bc81f85a8aa11ed4e52cc93db3dbe50f96d32e9041cd4d01efd5d17016e06b'],
  ['rectangular_prism', 11, 'C', 'bff947702003f2444a3b33e3e50abb39b4f4b4d0d80daf274ea4d805af259be3', '4dd486e341709e4c2fc100b75f3fcf849e57f98435063b7d7a66b045f1a08647'],
  ['rectangular_prism', 12, 'B', 'd107c597e05fe001c36cdcb3753381b3ec4e85efbd2feb72db00c4b1e09d2930', '8920405f02b7c4c2b47167a0c24f13dd50d671cd46d1deea0b03edf8a0c059b9'],
  ['rectangular_prism', 13, 'C', 'bff947702003f2444a3b33e3e50abb39b4f4b4d0d80daf274ea4d805af259be3', '584ce40a09da121470afafcea3e87d98890b5401f922a9adc38d300ad4a8159f'],
  ['rectangular_prism', 14, 'D', 'd107c597e05fe001c36cdcb3753381b3ec4e85efbd2feb72db00c4b1e09d2930', 'ec0fbd37d7311be8b4ddffe7df1150d9eac4c4df1fa6e63a385698700eb2214e'],
  ['rectangular_prism', 15, 'B', 'd107c597e05fe001c36cdcb3753381b3ec4e85efbd2feb72db00c4b1e09d2930', 'dfb1564c8bea263310319cc42b07f5fde0719d05e151eb1436c7644967a7ccbd'],
  ['cube', 26, 'B', '8f2c5449b426dbce4e43d8a20e960565d45fd16f73bdc3cbe167bd021b8fe093', '3f3d7c0b2ff32b537ac64ac2f4766486587081f7cce2b17f834f3484782f5024'],
  ['cube', 28, 'C', '5fdf28bb06619fe475c9012b3c5a4427aa8c823acd40a5baa98061723d53e162', '7f75813e99605282f64b79380cb23699d6114f2d45a80434055ceeb8b23231fb'],
  ['cube', 38, 'A', 'aa237a0495d99e0fdc292789ddc37bbfd589120daba9d6234e3e401025665863', '2e1a9c05d4c8b55c68b124c7344f6fe9b06c7856832084e97e292e4e468f1b92'],
  ['cube', 41, 'B', '5f47b164b7fbf09c7cf88c199299784ee749f02b003610d17df0d17a459d1e82', 'c39534e6909763e25ca0c61e82b32c7bbd0688b2f772268069cb2ab08e6aba1e'],
  ['cube', 6, 'A', '648e464d02d57d86cfe07ed10ba911c870101bde8ad1fb374ff6477a086fad0a', '9a679c184a032dc68c20a65edc3e5c27095b23cb8372034d906e9e53116accbd'],
  ['cube', 15, 'D', '838172d904cbb7632cc390b296d9495e68451d2eccce0db79babfe5b9a972dd2', 'a191488fa830b015f0552984307386a4317d6cab7c7e61d553a7441bb7e1feac'],
  ['cube', 16, 'A', '7521496de6284ab32ede6762ed6d460b3aace2235ef71c6747c53cc522732e41', '801002304fb243de603e97c4f20de3d1497f4a4558f2cc5a8074117cf09b9208'],
  ['cube', 22, 'A', '16623fea61923c907f563f24de0c92b03a57d0d913b917b71f0f411cfed4168a', '72b72605a26d366b6622d2aa09ff2001ae3f92886f7e3138d54c0c8becd8eaba'],
  ['cube', 24, 'A', 'af577ec5ed5e99512e58cfe5f97552d5bf427f83557e8a187e1d350878372d40', 'f61481465f7813c66359e6b29ddc3155bbf56c317f0b6b342a9e5868b80c7660'],
  ['cube', 31, 'D', 'c76805a3a32d0b9c477e62b2051c36adb6e3a1ff7bbb8a722ec429f01ee22639', 'e38a1abd49270423d1cec36a4c6ca1a0872e139ad788eedad631707a65f97575'],
  ['cube', 33, 'A', '217fe53fae0ad1c319ef964938326874b455172f54a4a8110be8ec99a7088276', '896d9c8c09026a6cc46a72fe65ee21c1d94648062f40c68ace25050ab5a90325'],
  ['cube', 37, 'D', 'ecabcc2a7f65289aba5b6f7109775e0a2f3d824f0e10c369df29d45fd3a12a29', 'a6572532960ac157273ead5edddd2149f895bde380e24c1cd28654e0fadafc9f'],
  ['cube', 43, 'B', '2f58e892796416600b779ec0e039e052054bed25a65aeea6dd151d2b84b0dc6b', 'e41a8f769b2dbfc16f863d22857e5419798fdeeeb0371a61d6c8b5b86ef39bcb'],
  ['rectangular_prism', 16, 'A', '8ebc33770583bfdb51da06b009a55b3b2c25bb722e5f9aaa647b963354ed2c90', '5a24049c374de50cf9d744a587269c1aeba544ec7b196fe3f68073e9b0041440'],
  ['rectangular_prism', 17, 'A', '1cd1a722ad34a65c8d587cc380ee594abb1a6152cb516e6dcdc15c71e3188031', '5ecd33f6a34457a3b7ca6eb5764d4086e591ddc37aad70d6797f2cd16f774abc'],
  ['rectangular_prism', 27, 'C', '1a0fa4f0903a18e85b519f0b3803e4efab0d342b07e5305e32f2369a657c5458', 'f738d3a5864ffa2deea31f0cb863ad60584e2b38a420571aea84b8f0017dfe97'],
  ['rectangular_prism', 42, 'B', 'ee44b1bee8d99bf1e080877bf4e9f51981b903cee30f7c76fa089cf202665740', '2bb663b4d2be578a43e8c149545254710250394541254ac141d55025c11295d2'],
  ['rectangular_prism', 45, 'C', '6e61f2502dd8159b6821ae7c8825f97063d34ff42ddc672e602ec7b21de6d672', '0d4aa8a2bf83450ae26522a0f31e425ca144359cfcedc97ef3265214b655e676'],
  ['rectangular_prism', 47, 'B', '3b1b0a9c815dea127e3ba2bf24fb1e2c756a1e5cc4402228c0ca172fae7235b6', '56c5d8189027228361f2470e3e150a36945a33fd8346ade82cf3f06e253e9c24'],
  ['rectangular_prism', 48, 'A', 'da423fdc3650b97506959a19e22376e331d20a6088173f6e57e1bdae5f281d71', '947d31af6209ef239b3a2f6d8a8a0c29a4d8a1554e9ce8b5d235550d5c00dca2'],
  ['rectangular_prism', 1, 'C', '26f7db5902adeedef64fc421610e3260a002e51500c430c12c443b745b152f46', '2d69a47bd8ba6dd80f595139379f6d9b2bed9ecada5475df338ee5d16919cf56'],
  ['rectangular_prism', 3, 'C', '196d66eeaef30bbde47973c39932fadc680fc62bb21bf96835b7f79410118aa9', 'c11f8fe389043fdcf35a4b0a8986ffb4d685b0aef6b5b920310d36676d12d42e'],
  ['rectangular_prism', 5, 'B', '677abb16755da486794f75f287e3f023acf2e80a3d340ea163d3fda67686d19f', '299602d33a721e362d9d8d9115cc45fee0338a669d4ac4dd3abd3801db7a2c3d'],
  ['rectangular_prism', 10, 'A', 'a4913a704b0ae7174d4361b4335b7e4b55fbecd466838cf0bcf7102fd78fe741', 'bd066eb58b59864e1f5eec428095c7f78b6d3ef2e530a272cacf2a81c87580b1'],
  ['rectangular_prism', 21, 'A', 'dbe08cf8efd9ab751397232bb5ec265d0279bf10d201f47661204636c87f014d', 'fbd519ef8a5e31ce6e0a901be3cd512e2da4fd11df9c49b500c7c26f43e84297'],
  ['rectangular_prism', 23, 'A', '8c8780c64ec4514d359623a9d838c66fb4e10fc06bca635e61ced4388ef5f508', '73a075f6793d6f6a33b2b5fa2d8a1326852efabeaa9c5d9ada29fb1875e1957f'],
  ['rectangular_prism', 25, 'B', '1a98e5ac527bb6694e00a6f49739a213867f912efa7054e329b9923748463382', '9fcebdba22fc5462e86a23eb4d9635a309504ff5f4b998fac82257662959d412'],
  ['rectangular_prism', 26, 'C', 'da423fdc3650b97506959a19e22376e331d20a6088173f6e57e1bdae5f281d71', '51166e3085c0dfd44da7d93397fe22a56f4baee742d08018db1a512e123b49f4'],
  ['rectangular_prism', 37, 'A', '762532dad1bf012cd57e97af47d13320b1b7b1976bc9f7b7451912a2f00fc200', '11fba5dca825465f37cb0188bc777076b48e1c01746e23c573ac473ab172dc4e'],
  ['rectangular_prism', 38, 'C', '8b984563d9c829628140ace86fe81288c46be56ddd9548c15b4c96e63f9e6090', '2f1b8e339db93c999a3a55fb03de6eef8a78670398eaf5312f493f750ea2f499'],
  ['rectangular_prism', 39, 'B', '29477c6195bc20b8d8e46f51b8bd785f73e9fc4af043b12e17e48c8ad99ac166', '7d8e367aa75c219388ab60097fa30c2ac232352c4972ee4eaedc450cc307f5ea'],
  ['rectangular_prism', 40, 'B', '5f47b164b7fbf09c7cf88c199299784ee749f02b003610d17df0d17a459d1e82', 'fff13864e1c638ee5811b24681f38e07e2f906be5e09c7aca79c523916849681'],
  ['rectangular_prism', 41, 'A', 'af1a23e29fc1bd54bbebed2b7f26754efd2e0bc99fe71b3ba31c3f2d171d2792', 'd65cdace22d6bab8d0fe960a2f65ed8eac6d8389712482c76ba1fd98d350c66c'],
  ['rectangular_prism', 44, 'C', '9a606951d8de2fa918d2b9237b2005123e934943bbc6de09daa09ec371ddb6f4', '04165228991fc6b4c3b850fa70c6e04debbe1208d320417f5209120d57069028'],
  ['rectangular_prism', 49, 'A', 'd6721a68ae4bd13911d2c82eb17a85ddf7387f86b8e837c00625d7724bf8e9d2', '538abc70f57df67b59015ac82231174907027514051b3c86369f0dd2d708d36b'],
  ['rectangular_prism', 50, 'C', 'dbe08cf8efd9ab751397232bb5ec265d0279bf10d201f47661204636c87f014d', '3944ca1426f5e83557365c26e9423d0666ecbf5af9bc8e69ca2ca772ad256165'],
] as const

const reviewedBoxApprovals = reviewedBoxVisuals.map(([shape, ordinal, answerLetter, sourceMediaSha256, sha256]) => {
  const id = `teacher-20261028-${shape}-${String(ordinal).padStart(3, '0')}`
  const item = source.questions.find((question) => question.id === id)
  if (!item || item.answerLetter !== answerLetter || item.sourceMedia.length !== 1
    || item.sourceMedia[0]?.sha256 !== sourceMediaSha256 || item.reviewIssues.length !== 1) {
    throw new Error(`Reviewed box illustration no longer matches source: ${id}`)
  }
  return {
    id, sourceSha256: item.sourceSha256, answerLetter, gradeLevel: 7 as const,
    sourceMediaSha256,
    practiceTopicCode: item.categoryCode === 'elements' ? 'fundamentals' as const : 'real_world' as const,
    explanation: ordinal === 15 && shape === 'cube'
      ? 'Hình khai triển gồm sáu hình vuông bằng nhau; gấp theo các cạnh chung được hình lập phương.'
      : cleanSourceExplanation(item.explanationRaw).replace(/^Hướng dẫn giải:\s*/i, ''),
    asset: {
      kind: 'question-image' as const,
      src: `/images/question-bank/teacher-docx/${shape.replaceAll('_', '-')}-${String(ordinal).padStart(3, '0')}.png`,
      alt: item.prompt, visualType: 'photo' as const, generatedBy: 'gpt-image-2', sha256,
    },
  }
})

const reviewedRealWorldVisuals = [
  ['rectangular_prism', 30, 'A', 'af1a23e29fc1bd54bbebed2b7f26754efd2e0bc99fe71b3ba31c3f2d171d2792', 'b7ee670381fb5adefb4680f54c85c0dd9065ea18b4aa249a765e6dd996449b0e'],
  ['rectangular_prism', 19, 'A', '3ff873270ca42e903e414dd787b0da42efa9c99a6ba3ca152d07911ee4bd1393:98a05365b078dfec45d062be6dd842dbfe6472bf645e27268de68af0eeb16f81', '3c66e82983abe51d26f8facd281e7d741ffa283883445b7275eb958983882ead'],
  ['sphere', 24, 'A', '3a9e7a4b4d6c8e6dcf23804bdba0949d445bb6d8dd12a4bfa0ab5b9ef05ac782:0ff5e075cb88f0cd05233c6864b7241db42722458d025717204e16c1d4517852', '90d43f347ee026731a618afbfa62c6f4e8b0685b29e337821c9c5e1dd10c7dd1'],
  ['sphere', 25, 'D', '6c3866eeb49b485affb0623a1b6dba80739ac1bfc9881083d28769446592bd85', '13482df174cbc76d5b9ba3e8a9cc0aa6f8b5b3ddfbcdd2c4fd2bbbe7221d2c5d'],
  ['sphere', 27, 'B', '113fbad5b84dfe24a09756217b0ba04ccc2afe6f5432b508b6709cc9c561e56f', '1fcbe28a959aae682c4e4b18791172b84eb35a17e4b1ee6a61f353ded418b5c8'],
  ['rectangular_prism', 36, 'D', 'd7169d7cd49530a10c3437f4bf838aa178210a3c7e3bde8d00e3a2751798aa62', '9f26665e74238f3d350a93fb19ac95a414592a3adccb9c4dc359ddc5f64bd883'],
  ['rectangular_prism', 51, 'D', 'af1a23e29fc1bd54bbebed2b7f26754efd2e0bc99fe71b3ba31c3f2d171d2792', 'b7ee670381fb5adefb4680f54c85c0dd9065ea18b4aa249a765e6dd996449b0e'],
] as const

const reviewedRealWorldApprovals = reviewedRealWorldVisuals.map(([shape, ordinal, answerLetter, mediaShas, sha256]) => {
  const id = `teacher-20261028-${shape}-${String(ordinal).padStart(3, '0')}`
  const item = source.questions.find((question) => question.id === id)
  if (!item || item.answerLetter !== answerLetter
    || item.sourceMedia.map((media) => media.sha256).join(':') !== mediaShas
    || item.reviewIssues.length !== 1) {
    throw new Error(`Reviewed real-world illustration no longer matches source: ${id}`)
  }
  return {
    id, sourceSha256: item.sourceSha256, answerLetter,
    gradeLevel: shape === 'sphere' ? 9 as const : 7 as const,
    sourceMediaSha256: item.sourceMedia[0]!.sha256,
    practiceTopicCode: 'real_world' as const,
    explanation: cleanSourceExplanation(item.explanationRaw).replace(/^Hướng dẫn giải:\s*/i, ''),
    asset: {
      kind: 'question-image' as const,
      src: `/images/question-bank/teacher-docx/${shape.replaceAll('_', '-')}-${String(ordinal).padStart(3, '0')}.png`,
      alt: item.prompt, visualType: 'photo' as const, generatedBy: 'gpt-image-2', sha256,
    },
  }
})

const reviewedWmfApprovals = [
  { id: 'teacher-20261028-cone-015', answerLetter: 'C', reference: 'teacher-20261028-cone-001', explanation: 'Thể tích hình nón bằng một phần ba diện tích đáy nhân chiều cao: V = (1/3)πR²h.' },
  { id: 'teacher-20261028-sphere-014', answerLetter: 'B', reference: 'teacher-20261028-sphere-001', explanation: 'Thể tích hình cầu bán kính R là V = (4/3)πR³.' },
].map(({ id, answerLetter, reference, explanation }) => {
  const item = source.questions.find((question) => question.id === id)
  const original = approvals.find((approval) => approval.id === reference)
  if (!item || !original?.asset || item.answerLetter !== answerLetter || item.reviewIssues.length !== 1
    || !item.sourceMedia.some((media) => media.sha256 === original.sourceMediaSha256)) {
    throw new Error(`Reviewed Word formula no longer matches source: ${id}`)
  }
  return {
    id, sourceSha256: item.sourceSha256, answerLetter,
    gradeLevel: 9 as const, sourceMediaSha256: item.sourceMedia[0]!.sha256,
    practiceTopicCode: 'formula' as const, explanation, asset: original.asset,
  }
})

const previouslyApprovedQuestions: CanonicalQuestion[] = [...approvals, ...reviewedTextApprovals, ...sharedVisualApprovals, ...reviewedCylinderApprovals, ...reviewedConeApprovals, ...reviewedSphereApprovals, ...reviewedConeFormulaApprovals, ...reviewedPrismPyramidApprovals, ...reviewedBoxApprovals, ...reviewedRealWorldApprovals, ...reviewedWmfApprovals].map((approval) => {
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
    prompt: item.id === 'teacher-20261028-triangular_prism-049'
      ? 'Một chiếc bể cá cảnh có dạng lăng trụ đứng tam giác. Mặt đáy là tam giác có cạnh đáy 50 cm và chiều cao tương ứng 40 cm; chiều dài bể 80 cm. Thể tích nước tối đa bể chứa được là bao nhiêu lít? (1 lít = 1 000 cm³)'
      : formatSourceMath(item.prompt),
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

const reviewedSourceById = new Map(TEACHER_DOCX_REVIEWED_SOURCE.questions.map((item) => [item.id, item]))

const newlyApprovedQuestions: CanonicalQuestion[] = Object.entries(TEACHER_DOCX_REVIEWED_CORRECTIONS).map(([shortId, correction]) => {
  const id = `teacher-20261028-${shortId}`
  const item = reviewedSourceById.get(id)
  const original = source.questions.find((question) => question.id === id)
  if (!item || !original || item.answerLetter !== correction.answerLetter
    || item.sourceSha256 !== TEACHER_DOCX_REVIEWED_SOURCE.sourceSha256
    || correction.options.length !== (shortId === 'square_pyramid-014' ? 3 : 4)
    || new Set(correction.options).size !== correction.options.length
    || !correction.options['ABCD'.indexOf(correction.answerLetter)]) {
    throw new Error(`Reviewed correction no longer matches the owner's Word file: ${id}`)
  }
  const answer = correction.options['ABCD'.indexOf(correction.answerLetter)]!
  const categoryCode = correction.categoryCode ?? item.categoryCode
  const semanticCategoryCode = correction.semanticCategoryCode ?? categoryCode
  const difficulty = item.level === 'nhận biết' ? 'easy' : item.level === 'thông hiểu' ? 'medium' : 'hard'
  const cognitiveLevel = item.level === 'nhận biết' ? 'remember' : item.level === 'thông hiểu' ? 'understand' : 'apply'
  const practiceTopicCode = correction.practiceTopicCode ?? (categoryCode === 'elements' ? 'fundamentals' : 'direct_calculation')
  const assetSpec = correction.asset ? {
    kind: 'question-image', src: correction.asset.src, alt: correction.asset.alt,
    visualType: 'photo', generatedBy: 'gpt-image-2', sha256: correction.asset.sha256,
  } : null
  return {
    id, shapeKey: item.shapeKey as CanonicalQuestion['shapeKey'], canonicalKey: id, variantFamilyId: id,
    gradeLevel: ['triangular_pyramid', 'square_pyramid'].includes(item.shapeKey) ? 8
      : ['cylinder', 'cone', 'sphere'].includes(item.shapeKey) ? 9 : 7,
    type: 'choice', topic: semanticCategoryCode === 'elements' ? 'recognition' : 'formulas',
    prompt: correction.prompt, options: correction.options, answer,
    correctOptionId: `option-${'ABCD'.indexOf(correction.answerLetter) + 1}`,
    explanation: correction.explanation, difficulty,
    skill: semanticCategoryCode === 'elements' ? 'recognition' : 'calculation',
    skillCode: semanticCategoryCode === 'elements' ? 'recognition' : 'calculation',
    subtopicCode: categoryCode, practiceTopicCode, cognitiveLevel,
    visualType: assetSpec ? 'photo' : 'text', assetSpec,
    answerSpec: {
      practiceTopicCode, cognitiveLevel, teacherLevel: item.level, teacherCategory: categoryCode,
      sourceSha256: item.sourceSha256,
      ...(correction.ownerCorrectionSha256 ? { ownerCorrectionSha256: correction.ownerCorrectionSha256 } : {}),
      optionDiagnostics: Object.fromEntries(correction.options.map((option, index) => [`option-${index + 1}`, {
        correct: option === answer, feedback: option === answer ? null : 'Hãy đối chiếu dữ kiện và hình vẽ rồi tính lại.',
      }])),
    },
    sourceKind: 'teacher_docx', sourceFile: item.sourceFile, sourceItemNo: item.sourceItemNo,
    status: 'published', isAiGenerated: false,
  }
})

export const TEACHER_DOCX_APPROVED_QUESTIONS: CanonicalQuestion[] = [...previouslyApprovedQuestions, ...newlyApprovedQuestions]

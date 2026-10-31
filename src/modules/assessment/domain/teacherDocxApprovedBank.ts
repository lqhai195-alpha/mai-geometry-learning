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
  { shape: 'cylinder', reference: 'teacher-20261028-cylinder-013', ordinals: [15] },
  { shape: 'cylinder', reference: 'teacher-20261028-cylinder-016', ordinals: [36] },
  { shape: 'square_pyramid', reference: 'teacher-20261028-square_pyramid-001', ordinals: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] },
  { shape: 'triangular_prism', reference: 'teacher-20261028-triangular_prism-006', ordinals: [7, 8, 9, 10, 11] },
  { shape: 'triangular_prism', reference: 'teacher-20261028-triangular_prism-012', ordinals: [13, 14, 15] },
  { shape: 'quadrilateral_prism', reference: 'teacher-20261028-quadrilateral_prism-006', ordinals: [7, 8, 9, 10] },
  { shape: 'quadrilateral_prism', reference: 'teacher-20261028-quadrilateral_prism-012', ordinals: [13, 14, 15] },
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

export const TEACHER_DOCX_APPROVED_QUESTIONS: CanonicalQuestion[] = [...approvals, ...reviewedTextApprovals, ...sharedVisualApprovals, ...reviewedCylinderApprovals].map((approval) => {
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

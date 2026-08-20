import type { CoreLessonKey } from '@/modules/curriculum/domain/lesson'
import type { AssessmentQuestion, AssessmentSkill, GradedTopic, QuestionDifficulty, QuestionType } from './question'
import { CONE_QUESTION_BANK } from './coneQuestionBank'
import { CUBE_QUESTION_BANK } from './cubeQuestionBank'
import { CYLINDER_QUESTION_BANK } from './cylinderQuestionBank'
import { QUADRILATERAL_PRISM_QUESTION_BANK } from './quadrilateralPrismQuestionBank'
import { RECTANGULAR_PRISM_QUESTION_BANK } from './rectangularPrismQuestionBank'
import { SPHERE_QUESTION_BANK } from './sphereQuestionBank'
import { SQUARE_PYRAMID_QUESTION_BANK } from './squarePyramidQuestionBank'
import { TRIANGULAR_PRISM_QUESTION_BANK } from './triangularPrismQuestionBank'
import { TRIANGULAR_PYRAMID_QUESTION_BANK } from './triangularPyramidQuestionBank'
import { SOURCE_VISUAL_QUESTION_BANKS } from './sourceVisualQuestionBank'

export type CanonicalQuestion = AssessmentQuestion & {
  shapeKey: CoreLessonKey
  canonicalKey: string
  variantFamilyId: string
  gradeLevel: 7 | 8 | 9
  skillCode: string
  subtopicCode: string
  sourceKind: string
  sourceFile: string
  status: 'published'
  isAiGenerated: boolean
}

type Candidate = {
  prompt: string
  options: string[]
  answer?: string
  type?: Extract<QuestionType, 'choice' | 'choice_blank'>
  difficulty: QuestionDifficulty
  skill: AssessmentSkill
  subtopicCode: string
  topic?: GradedTopic
  explanation: string
  hint?: string
  family: string
  withFigure?: boolean
  answerSpec?: Record<string, unknown>
}

type ShapeProfile = {
  key: CoreLessonKey
  label: string
  gradeLevel: 7 | 8 | 9
  sourceFile: string
  recognition: Candidate[]
}

const SOURCE_FILES: Record<CoreLessonKey, string> = {
  cube: 'KHOI 7/HÌNH LẬP PHƯƠNG.docx',
  rectangular_prism: 'KHOI 7/HÌNH HỘP CHỮ NHẬT.docx',
  triangular_prism: 'KHOI 7/HÌNH LĂNG TRỤ ĐỨNG TAM GIÁC.docx',
  quadrilateral_prism: 'KHOI 7/LĂNG TRỤ ĐỨNG TỨ GIÁC.docx',
  triangular_pyramid: 'KHOI 8/HÌNH CHÓP TAM GIÁC ĐỀU.docx',
  square_pyramid: 'KHOI 8/HÌNH CHÓP TỨ GIÁC ĐỀU.docx',
  cylinder: 'KHOI 9/HÌNH TRỤ.docx',
  cone: 'KHOI 9/HINH NON.docx',
  sphere: 'KHOI 9/HINH CAU.docx',
}

const SHAPE_PROFILES: Record<CoreLessonKey, ShapeProfile> = {
  cube: {
    key: 'cube', label: 'Hình lập phương', gradeLevel: 7, sourceFile: SOURCE_FILES.cube,
    recognition: [
      fact('Hình lập phương có bao nhiêu mặt?', ['4 mặt', '5 mặt', '6 mặt', '8 mặt'], '6 mặt', 'recognition', 'elements', 'Dễ', 'Hình lập phương có sáu mặt đều là hình vuông.', 'cube-elements', true),
      fact('Hình lập phương có bao nhiêu cạnh?', ['8 cạnh', '10 cạnh', '12 cạnh', '16 cạnh'], '12 cạnh', 'structure', 'elements', 'Dễ', 'Hình lập phương có mười hai cạnh bằng nhau.', 'cube-edges', true),
      fact('Hình lập phương có bao nhiêu đỉnh?', ['4 đỉnh', '6 đỉnh', '8 đỉnh', '12 đỉnh'], '8 đỉnh', 'structure', 'elements', 'Dễ', 'Có bốn đỉnh ở mỗi mặt đáy và hai lớp đỉnh.', 'cube-vertices', true),
      fact('Mỗi mặt của hình lập phương là hình gì?', ['Tam giác đều', 'Hình vuông', 'Hình chữ nhật bất kỳ', 'Hình tròn'], 'Hình vuông', 'recognition', 'base-shape', 'Dễ', 'Sáu mặt của hình lập phương đều là hình vuông bằng nhau.', 'cube-face', true),
      fact('Tất cả các cạnh của hình lập phương có quan hệ nào?', ['Không bằng nhau', 'Chỉ có bốn cạnh bằng nhau', 'Bằng nhau', 'Đều là đường cong'], 'Bằng nhau', 'structure', 'equal-edges', 'Dễ', 'Mười hai cạnh của hình lập phương có cùng độ dài.', 'cube-equal-edges', true),
    ],
  },
  rectangular_prism: {
    key: 'rectangular_prism', label: 'Hình hộp chữ nhật', gradeLevel: 7, sourceFile: SOURCE_FILES.rectangular_prism,
    recognition: [
      fact('Hình hộp chữ nhật có bao nhiêu mặt?', ['4', '6', '8', '12'], '6', 'recognition', 'elements', 'Dễ', 'Hình hộp chữ nhật có sáu mặt hình chữ nhật.', 'rectangular-prism-faces', true),
      fact('Hình hộp chữ nhật có bao nhiêu đỉnh?', ['6', '8', '10', '12'], '8', 'structure', 'elements', 'Dễ', 'Có bốn đỉnh ở mỗi đáy.', 'rectangular-prism-vertices', true),
      fact('Hình hộp chữ nhật có bao nhiêu cạnh?', ['8', '10', '12', '14'], '12', 'structure', 'elements', 'Dễ', 'Ba nhóm cạnh song song, mỗi nhóm có bốn cạnh.', 'rectangular-prism-edges', true),
      fact('Hai mặt đối diện của hình hộp chữ nhật có tính chất nào?', ['Vuông góc và khác nhau', 'Song song và bằng nhau', 'Có một cạnh chung', 'Luôn là hình tròn'], 'Song song và bằng nhau', 'structure', 'relations', 'Dễ', 'Các mặt đối diện nằm trên hai mặt phẳng song song và bằng nhau.', 'rectangular-prism-opposite', true),
      fact('Ba kích thước cơ bản của hình hộp chữ nhật là gì?', ['Dài, rộng, cao', 'Bán kính, đường kính, cao', 'Cạnh, cung, tâm', 'Đáy, trung đoạn, sinh'], 'Dài, rộng, cao', 'recognition', 'notation', 'Dễ', 'Hình hộp chữ nhật được xác định bởi chiều dài, chiều rộng và chiều cao.', 'rectangular-prism-dimensions', true),
    ],
  },
  triangular_prism: {
    key: 'triangular_prism', label: 'Lăng trụ đứng tam giác', gradeLevel: 7, sourceFile: SOURCE_FILES.triangular_prism,
    recognition: [
      fact('Lăng trụ đứng tam giác có bao nhiêu mặt?', ['4', '5', '6', '9'], '5', 'recognition', 'elements', 'Dễ', 'Có hai đáy tam giác và ba mặt bên hình chữ nhật.', 'triangular-prism-faces', true),
      fact('Lăng trụ đứng tam giác có bao nhiêu đỉnh?', ['5', '6', '8', '9'], '6', 'structure', 'elements', 'Dễ', 'Mỗi đáy tam giác có ba đỉnh.', 'triangular-prism-vertices', true),
      fact('Lăng trụ đứng tam giác có bao nhiêu cạnh?', ['6', '8', '9', '12'], '9', 'structure', 'elements', 'Dễ', 'Có sáu cạnh đáy và ba cạnh bên.', 'triangular-prism-edges', true),
      fact('Hai đáy của lăng trụ đứng tam giác là hai hình gì?', ['Tam giác bằng nhau', 'Hình tròn bằng nhau', 'Hình vuông bằng nhau', 'Hình quạt'], 'Tam giác bằng nhau', 'recognition', 'base-shape', 'Dễ', 'Hai đáy là hai tam giác bằng nhau nằm trên hai mặt phẳng song song.', 'triangular-prism-bases', true),
      fact('Mặt bên của lăng trụ đứng tam giác là hình gì?', ['Hình chữ nhật', 'Hình tròn', 'Tam giác đều', 'Hình quạt'], 'Hình chữ nhật', 'recognition', 'lateral-face', 'Dễ', 'Lăng trụ đứng có các mặt bên là hình chữ nhật.', 'triangular-prism-lateral', true),
    ],
  },
  quadrilateral_prism: {
    key: 'quadrilateral_prism', label: 'Lăng trụ đứng tứ giác', gradeLevel: 7, sourceFile: SOURCE_FILES.quadrilateral_prism,
    recognition: [
      fact('Lăng trụ đứng tứ giác có bao nhiêu mặt?', ['4', '5', '6', '8'], '6', 'recognition', 'elements', 'Dễ', 'Có hai đáy tứ giác và bốn mặt bên.', 'quadrilateral-prism-faces', true),
      fact('Lăng trụ đứng tứ giác có bao nhiêu đỉnh?', ['6', '8', '10', '12'], '8', 'structure', 'elements', 'Dễ', 'Mỗi đáy tứ giác có bốn đỉnh.', 'quadrilateral-prism-vertices', true),
      fact('Lăng trụ đứng tứ giác có bao nhiêu cạnh?', ['8', '10', '12', '16'], '12', 'structure', 'elements', 'Dễ', 'Có tám cạnh đáy và bốn cạnh bên.', 'quadrilateral-prism-edges', true),
      fact('Hai đáy của lăng trụ đứng tứ giác có quan hệ nào?', ['Bằng nhau và song song', 'Vuông góc và khác nhau', 'Có một đỉnh chung', 'Luôn là hình tròn'], 'Bằng nhau và song song', 'structure', 'relations', 'Dễ', 'Hai đáy của lăng trụ là hai hình bằng nhau trên hai mặt phẳng song song.', 'quadrilateral-prism-bases', true),
      fact('Mặt bên của lăng trụ đứng tứ giác là hình gì?', ['Hình chữ nhật', 'Tam giác', 'Hình tròn', 'Hình quạt'], 'Hình chữ nhật', 'recognition', 'lateral-face', 'Dễ', 'Vì là lăng trụ đứng nên các mặt bên là hình chữ nhật.', 'quadrilateral-prism-lateral', true),
    ],
  },
  triangular_pyramid: {
    key: 'triangular_pyramid', label: 'Hình chóp tam giác đều', gradeLevel: 8, sourceFile: SOURCE_FILES.triangular_pyramid,
    recognition: [
      fact('Hình chóp tam giác có bao nhiêu mặt?', ['3', '4', '5', '6'], '4', 'recognition', 'elements', 'Dễ', 'Có một đáy tam giác và ba mặt bên tam giác.', 'triangular-pyramid-faces', true),
      fact('Hình chóp tam giác có bao nhiêu đỉnh?', ['3', '4', '5', '6'], '4', 'structure', 'elements', 'Dễ', 'Ba đỉnh của đáy và một đỉnh chóp.', 'triangular-pyramid-vertices', true),
      fact('Hình chóp tam giác có bao nhiêu cạnh?', ['4', '6', '8', '9'], '6', 'structure', 'elements', 'Dễ', 'Có ba cạnh đáy và ba cạnh bên.', 'triangular-pyramid-edges', true),
      fact('Đường cao của hình chóp là đoạn nào?', ['Đoạn nằm trên đáy', 'Đoạn vuông góc từ đỉnh đến mặt đáy', 'Một cạnh đáy', 'Một đường tròn'], 'Đoạn vuông góc từ đỉnh đến mặt đáy', 'structure', 'height', 'Dễ', 'Đường cao vuông góc với mặt phẳng đáy.', 'triangular-pyramid-height', true),
      fact('Các mặt bên của hình chóp tam giác là hình gì?', ['Hình chữ nhật', 'Hình tam giác', 'Hình tròn', 'Hình quạt'], 'Hình tam giác', 'recognition', 'lateral-face', 'Dễ', 'Mỗi mặt bên có đỉnh chung là đỉnh chóp.', 'triangular-pyramid-lateral', true),
    ],
  },
  square_pyramid: {
    key: 'square_pyramid', label: 'Hình chóp tứ giác đều', gradeLevel: 8, sourceFile: SOURCE_FILES.square_pyramid,
    recognition: [
      fact('Hình chóp tứ giác đều có bao nhiêu mặt?', ['4', '5', '6', '8'], '5', 'recognition', 'elements', 'Dễ', 'Có một đáy hình vuông và bốn mặt bên tam giác.', 'square-pyramid-faces', true),
      fact('Hình chóp tứ giác đều có bao nhiêu đỉnh?', ['4', '5', '6', '8'], '5', 'structure', 'elements', 'Dễ', 'Bốn đỉnh của đáy và một đỉnh chóp.', 'square-pyramid-vertices', true),
      fact('Hình chóp tứ giác đều có bao nhiêu cạnh?', ['4', '6', '8', '10'], '8', 'structure', 'elements', 'Dễ', 'Có bốn cạnh đáy và bốn cạnh bên.', 'square-pyramid-edges', true),
      fact('Đáy của hình chóp tứ giác đều là hình gì?', ['Hình chữ nhật bất kỳ', 'Hình vuông', 'Tam giác đều', 'Hình tròn'], 'Hình vuông', 'recognition', 'base-shape', 'Dễ', 'Đáy của chóp tứ giác đều là hình vuông.', 'square-pyramid-base', true),
      fact('Trung đoạn của hình chóp tứ giác đều nằm ở đâu?', ['Trong đáy và song song cạnh đáy', 'Trên một mặt bên, vuông góc cạnh đáy', 'Ngoài hình', 'Trên đường tròn đáy'], 'Trên một mặt bên, vuông góc cạnh đáy', 'structure', 'slant-height', 'Dễ', 'Trung đoạn là đường cao của mặt bên.', 'square-pyramid-slant', true),
    ],
  },
  cylinder: {
    key: 'cylinder', label: 'Hình trụ', gradeLevel: 9, sourceFile: SOURCE_FILES.cylinder,
    recognition: [
      fact('Hình trụ có bao nhiêu đáy?', ['1', '2', '3', 'Không có đáy'], '2', 'recognition', 'elements', 'Dễ', 'Hình trụ có hai đáy là hai hình tròn bằng nhau.', 'cylinder-bases', true),
      fact('Mặt xung quanh của hình trụ là mặt gì?', ['Mặt phẳng', 'Mặt cầu', 'Mặt cong', 'Mặt tam giác'], 'Mặt cong', 'recognition', 'lateral-surface', 'Dễ', 'Hình trụ có một mặt xung quanh cong.', 'cylinder-lateral', true),
      fact('Hình trụ có bao nhiêu đỉnh?', ['0', '1', '2', '4'], '0', 'structure', 'elements', 'Dễ', 'Hình trụ không có đỉnh.', 'cylinder-vertices', true),
      fact('Đường sinh của hình trụ có quan hệ nào với chiều cao?', ['Bằng chiều cao', 'Gấp đôi chiều cao', 'Bằng bán kính', 'Vuông góc với chính nó'], 'Bằng chiều cao', 'structure', 'generatrix', 'Dễ', 'Ở hình trụ, độ dài đường sinh bằng chiều cao.', 'cylinder-generatrix', true),
      fact('Hai đáy của hình trụ là hai hình gì?', ['Tam giác bằng nhau', 'Hình tròn bằng nhau', 'Hình vuông bằng nhau', 'Hình quạt'], 'Hình tròn bằng nhau', 'recognition', 'base-shape', 'Dễ', 'Hai đáy là hai đường tròn bằng nhau trên hai mặt phẳng song song.', 'cylinder-base-shape', true),
    ],
  },
  cone: {
    key: 'cone', label: 'Hình nón', gradeLevel: 9, sourceFile: SOURCE_FILES.cone,
    recognition: [
      fact('Hình nón có bao nhiêu đáy?', ['0', '1', '2', '3'], '1', 'recognition', 'elements', 'Dễ', 'Hình nón có một đáy hình tròn.', 'cone-base', true),
      fact('Hình nón có bao nhiêu đỉnh?', ['0', '1', '2', '4'], '1', 'structure', 'elements', 'Dễ', 'Hình nón có một đỉnh ở ngoài mặt đáy.', 'cone-vertex', true),
      fact('Đường sinh của hình nón nối hai điểm nào?', ['Đỉnh với một điểm trên đường tròn đáy', 'Hai điểm trên đáy', 'Tâm với tâm', 'Hai đỉnh'], 'Đỉnh với một điểm trên đường tròn đáy', 'structure', 'generatrix', 'Dễ', 'Mỗi đường sinh nối đỉnh nón với một điểm trên đường tròn đáy.', 'cone-generatrix', true),
      fact('Đường cao của hình nón là đoạn nào?', ['Đường kính đáy', 'Đoạn vuông góc từ đỉnh đến tâm đáy', 'Một cung tròn', 'Một cạnh đáy'], 'Đoạn vuông góc từ đỉnh đến tâm đáy', 'structure', 'height', 'Dễ', 'Đường cao vuông góc với mặt đáy và đi qua tâm đáy.', 'cone-height', true),
      fact('Mặt xung quanh của hình nón là mặt gì?', ['Mặt cong', 'Mặt phẳng hình chữ nhật', 'Mặt vuông', 'Mặt cầu'], 'Mặt cong', 'recognition', 'lateral-surface', 'Dễ', 'Mặt xung quanh của hình nón là mặt cong.', 'cone-lateral', true),
    ],
  },
  sphere: {
    key: 'sphere', label: 'Hình cầu', gradeLevel: 9, sourceFile: SOURCE_FILES.sphere,
    recognition: [
      fact('Hình cầu được tạo thành khi quay hình nào quanh đường kính?', ['Một nửa hình tròn', 'Một tam giác', 'Một hình vuông', 'Một hình chữ nhật'], 'Một nửa hình tròn', 'recognition', 'generation', 'Dễ', 'Quay nửa hình tròn quanh đường kính cố định tạo thành hình cầu.', 'sphere-generation', true),
      fact('Đoạn nối tâm với một điểm trên mặt cầu gọi là gì?', ['Đường kính', 'Bán kính', 'Đường sinh', 'Trung đoạn'], 'Bán kính', 'structure', 'radius', 'Dễ', 'Khoảng cách từ tâm đến mọi điểm trên mặt cầu là bán kính.', 'sphere-radius', true),
      fact('Đường kính hình cầu bằng bao nhiêu lần bán kính?', ['1', '2', '3', '4'], '2', 'structure', 'diameter', 'Dễ', 'Đường kính đi qua tâm và bằng hai lần bán kính.', 'sphere-diameter', true),
      fact('Hình cầu có bao nhiêu mặt phẳng đáy?', ['0', '1', '2', '4'], '0', 'recognition', 'elements', 'Dễ', 'Hình cầu không có mặt phẳng đáy.', 'sphere-base', true),
      fact('Mọi điểm trên mặt cầu cách tâm một khoảng như thế nào?', ['Khác nhau', 'Bằng bán kính', 'Bằng đường kính', 'Bằng 0'], 'Bằng bán kính', 'structure', 'radius', 'Dễ', 'Định nghĩa mặt cầu là tập hợp các điểm cách tâm một khoảng bằng bán kính.', 'sphere-equal-radius', true),
    ],
  },
}

function fact(
  prompt: string,
  options: string[],
  answer: string,
  skill: AssessmentSkill,
  subtopicCode: string,
  difficultyLabel: 'Dễ' | 'Trung bình' | 'Khó',
  explanation: string,
  family: string,
  withFigure = false,
): Candidate {
  return {
    prompt,
    options,
    answer,
    skill,
    subtopicCode,
    difficulty: difficultyLabel === 'Dễ' ? 'easy' : difficultyLabel === 'Khó' ? 'hard' : 'medium',
    explanation,
    family,
    withFigure,
  }
}

function topicForSkill(skill: AssessmentSkill): GradedTopic {
  if (skill === 'recognition') return 'recognition'
  if (skill === 'structure') return 'objects'
  if (skill === 'formula' || skill === 'calculation') return 'formulas'
  return 'custom'
}

function formatNumber(value: number): string {
  if (Number.isInteger(value)) return value.toLocaleString('vi-VN')
  return value.toFixed(2).replace(/0+$/, '').replace(/\.$/, '').replace('.', ',')
}

function numericOptions(correct: number, unit: string, delta = Math.max(1, Math.round(Math.abs(correct) * 0.2))): string[] {
  const candidates = [correct - delta, correct + delta, correct * 2, correct / 2]
    .filter((value) => Number.isFinite(value) && value > 0)
    .map((value) => `${formatNumber(value)} ${unit}`)
  const answer = `${formatNumber(correct)} ${unit}`
  const values = [answer, ...candidates]
  const unique = [...new Set(values)]
  let fill = 1
  while (unique.length < 4) {
    const fallback = `${formatNumber(correct + delta * (fill + 2))} ${unit}`
    if (!unique.includes(fallback)) unique.push(fallback)
    fill += 1
  }
  return unique.slice(0, 4)
}

function formulaCandidate(
  prompt: string,
  options: string[],
  answer: string,
  difficulty: QuestionDifficulty,
  subtopicCode: string,
  explanation: string,
  family: string,
  type: 'choice' | 'choice_blank' = 'choice_blank',
): Candidate {
  return {
    prompt,
    options,
    answer,
    type,
    difficulty,
    skill: 'formula',
    subtopicCode,
    explanation,
    family,
    topic: 'formulas',
    answerSpec: { kind: 'choice_blank', fieldIds: ['blank-1'] },
  }
}

function calculationCandidate(
  prompt: string,
  options: string[],
  answer: string,
  difficulty: QuestionDifficulty,
  skill: AssessmentSkill,
  subtopicCode: string,
  explanation: string,
  family: string,
  withFigure = false,
): Candidate {
  return {
    prompt,
    options,
    answer,
    type: 'choice',
    difficulty,
    skill,
    subtopicCode,
    explanation,
    family,
    topic: topicForSkill(skill),
    withFigure,
  }
}

function generatedCandidates(profile: ShapeProfile): Candidate[] {
  const key = profile.key
  const output: Candidate[] = [...profile.recognition]
  const blankFormula = (prompt: string, options: string[], answer: string, code: string, explanation: string, difficulty: QuestionDifficulty = 'easy') => output.push(formulaCandidate(prompt, options, answer, difficulty, code, explanation, `${key}-${code}`))
  const calc = (prompt: string, options: string[], answer: string, difficulty: QuestionDifficulty, skill: AssessmentSkill, code: string, explanation: string, family: string, withFigure = false) => output.push(calculationCandidate(prompt, options, answer, difficulty, skill, code, explanation, family, withFigure))

  switch (key) {
    case 'cube': {
      blankFormula('Diện tích xung quanh của hình lập phương cạnh $a$ là $S_{xq} = [[blank]]$.', ['$4a^2$', '$6a^2$', '$a^3$', '$12a$'], '$4a^2$', 'sxq', 'Có bốn mặt bên, mỗi mặt có diện tích $a^2$.')
      blankFormula('Thể tích của hình lập phương cạnh $a$ là $V = [[blank]]$.', ['$a^2$', '$3a$', '$a^3$', '$6a^2$'], '$a^3$', 'volume', 'Thể tích bằng tích của ba cạnh bằng nhau.')
      blankFormula('Diện tích toàn phần của hình lập phương cạnh $a$ là $S_{tp} = [[blank]]$.', ['$4a^2$', '$6a^2$', '$a^3$', '$12a$'], '$6a^2$', 'stp', 'Hình lập phương có sáu mặt vuông bằng nhau.')
      blankFormula('Một mặt của hình lập phương cạnh $a$ có diện tích bằng [[blank]].', ['$a$', '$2a$', '$a^2$', '$a^3$'], '$a^2$', 'face-area', 'Mỗi mặt là hình vuông cạnh $a$.')
      blankFormula('Đơn vị phù hợp của thể tích khối lập phương là [[blank]].', ['cm', 'cm²', 'cm³', 'cm⁴'], 'cm³', 'units', 'Thể tích được đo bằng đơn vị khối.')
      ;[2, 3, 4, 5, 6, 8, 10, 12].forEach((a, index) => {
        const sxq = 4 * a * a
        const volume = a * a * a
        calc(`Hình lập phương có cạnh ${a} cm. Diện tích xung quanh bằng bao nhiêu?`, numericOptions(sxq, 'cm²'), `${formatNumber(sxq)} cm²`, 'medium', 'calculation', 'sxq', `Áp dụng $S_{xq}=4a^2=4\\times ${a}^2=${sxq}\\,cm^2$.`, `cube-sxq-${index}`)
        calc(`Hình lập phương có cạnh ${a} cm. Thể tích bằng bao nhiêu?`, numericOptions(volume, 'cm³'), `${formatNumber(volume)} cm³`, 'medium', 'calculation', 'volume', `Áp dụng $V=a^3=${a}^3=${volume}\\,cm^3$.`, `cube-volume-${index}`)
      })
      ;[8, 27, 64, 125, 216].forEach((volume, index) => {
        const edge = Math.round(Math.cbrt(volume))
        calc(`Một hình lập phương có thể tích ${volume} cm³. Cạnh của hình là bao nhiêu?`, numericOptions(edge, 'cm'), `${edge} cm`, 'medium', 'calculation', 'inverse-edge', `V=a^3 nên cạnh là căn bậc ba của ${volume}, bằng ${edge} cm.`, `cube-inverse-${index}`)
      })
      calc('Nếu cạnh hình lập phương tăng gấp đôi thì thể tích thay đổi thế nào?', ['Tăng 2 lần', 'Tăng 4 lần', 'Tăng 6 lần', 'Tăng 8 lần'], 'Tăng 8 lần', 'hard', 'reasoning', 'scale-volume', '$(2a)^3=8a^3$.', 'cube-scale-volume')
      calc('Nếu cạnh hình lập phương tăng gấp đôi thì diện tích xung quanh thay đổi thế nào?', ['Tăng 2 lần', 'Tăng 3 lần', 'Tăng 4 lần', 'Tăng 8 lần'], 'Tăng 4 lần', 'hard', 'reasoning', 'scale-area', '$4(2a)^2=4\\times 4a^2$, nên diện tích tăng bốn lần.', 'cube-scale-area')
      break
    }
    case 'rectangular_prism': {
      blankFormula('Thể tích hình hộp chữ nhật có kích thước $a,b,h$ là $V = [[blank]]$.', ['$a+b+h$', '$2(ab+ah+bh)$', '$abh$', '$4(a+b+h)$'], '$abh$', 'volume', 'Thể tích là tích của ba kích thước.')
      blankFormula('Diện tích xung quanh hình hộp chữ nhật là $S_{xq} = [[blank]]$.', ['$ab$', '$2h(a+b)$', '$2(ab+ah+bh)$', '$abh$'], '$2h(a+b)$', 'sxq', 'Diện tích xung quanh bằng chu vi đáy nhân chiều cao.')
      blankFormula('Diện tích toàn phần hình hộp chữ nhật là $S_{tp} = [[blank]]$.', ['$2(ab+ah+bh)$', '$2h(a+b)$', '$abh$', '$a+b+h$'], '$2(ab+ah+bh)$', 'stp', 'Có ba cặp mặt đối diện bằng nhau.')
      blankFormula('Một mặt đáy có kích thước $a$ và $b$ nên diện tích đáy là [[blank]].', ['$a+b$', '$2(a+b)$', '$ab$', '$abh$'], '$ab$', 'base-area', 'Diện tích hình chữ nhật bằng dài nhân rộng.')
      ;Array.from({ length: 15 }, (_, index): [number, number, number] => [index + 2, index + 3, index + 4]).forEach(([a, b, h], index) => {
        const volume = a * b * h
        const sxq = 2 * (a + b) * h
        calc(`Hình hộp chữ nhật dài ${a} cm, rộng ${b} cm, cao ${h} cm. Thể tích là?`, numericOptions(volume, 'cm³'), `${volume} cm³`, 'medium', 'calculation', 'volume', `V=${a}\\times${b}\\times${h}=${volume}\\,cm^3$.`, `rectangular-volume-${index}`, true)
        calc(`Hình hộp chữ nhật có đáy ${a} cm × ${b} cm và cao ${h} cm. Diện tích xung quanh là?`, numericOptions(sxq, 'cm²'), `${sxq} cm²`, 'medium', 'calculation', 'sxq', `S_{xq}=2(${a}+${b})\\times${h}=${sxq}\\,cm^2$.`, `rectangular-sxq-${index}`)
      })
      calc('Một hình hộp chữ nhật có thể tích 120 cm³, dài 6 cm và rộng 5 cm. Chiều cao là?', ['2 cm', '3 cm', '4 cm', '5 cm'], '4 cm', 'hard', 'calculation', 'inverse-height', 'h=V:(a\\times b)=120:(6\\times5)=4 cm.', 'rectangular-inverse-height')
      calc('Nếu chiều dài, rộng và cao cùng tăng gấp đôi thì thể tích tăng bao nhiêu lần?', ['2 lần', '4 lần', '6 lần', '8 lần'], '8 lần', 'hard', 'reasoning', 'scale-volume', 'Tích của ba kích thước đều tăng gấp đôi nên thể tích tăng $2^3=8$ lần.', 'rectangular-scale-volume')
      break
    }
    case 'triangular_prism': {
      blankFormula('Thể tích lăng trụ đứng bằng $V = [[blank]]$.', ['$S_{đáy}+h$', '$S_{đáy}\\times h$', '$2S_{đáy}+h$', '$S_{đáy}:h$'], '$S_{đáy}\\times h$', 'volume', 'Thể tích lăng trụ bằng diện tích đáy nhân chiều cao.')
      blankFormula('Diện tích xung quanh lăng trụ đứng tam giác là $S_{xq} = [[blank]]$.', ['$S_{đáy}\\times h$', '$C_{đáy}\\times h$', '$2S_{đáy}$', '$C_{đáy}+h$'], '$C_{đáy}\\times h$', 'sxq', 'Diện tích xung quanh bằng chu vi đáy nhân chiều cao.')
      blankFormula('Diện tích tam giác có đáy $b$, chiều cao $t$ là $S_{đáy} = [[blank]]$.', ['$bt$', '$2bt$', '$bt:2$', '$b+t$'], '$bt:2$', 'base-area', 'Diện tích tam giác bằng đáy nhân chiều cao rồi chia hai.')
      ;Array.from({ length: 16 }, (_, index): [number, number, number] => [index + 3, index + 4, index + 5]).forEach(([b, t, h], index) => {
        const base = b * t / 2
        const volume = base * h
        calc(`Lăng trụ đứng tam giác có diện tích đáy ${formatNumber(base)} cm² và chiều cao ${h} cm. Thể tích là?`, numericOptions(volume, 'cm³'), `${formatNumber(volume)} cm³`, 'medium', 'calculation', 'volume', `V=S_{đáy}\\times h=${formatNumber(base)}\\times${h}=${formatNumber(volume)}\\,cm^3$.`, `triangular-prism-volume-${index}`, true)
        calc(`Tam giác đáy có đáy ${b} cm, cao ${t} cm. Diện tích đáy là?`, numericOptions(base, 'cm²'), `${formatNumber(base)} cm²`, 'medium', 'calculation', 'base-area', `S_{đáy}=\\frac{${b}\\times${t}}2=${formatNumber(base)}\\,cm^2$.`, `triangular-prism-base-${index}`)
      })
      calc('Một lăng trụ đứng tam giác có diện tích đáy 12 cm² và thể tích 84 cm³. Chiều cao là?', ['5 cm', '6 cm', '7 cm', '8 cm'], '7 cm', 'hard', 'calculation', 'inverse-height', 'h=V:S_{đáy}=84:12=7 cm.', 'triangular-prism-inverse')
      break
    }
    case 'quadrilateral_prism': {
      blankFormula('Thể tích lăng trụ đứng tứ giác được tính bởi $V = [[blank]]$.', ['$S_{đáy}+h$', '$S_{đáy}\\times h$', '$2S_{đáy}+h$', '$S_{đáy}:h$'], '$S_{đáy}\\times h$', 'volume', 'Mọi lăng trụ đều có thể tích bằng diện tích đáy nhân chiều cao.')
      blankFormula('Diện tích xung quanh lăng trụ đứng là $S_{xq} = [[blank]]$.', ['$S_{đáy}\\times h$', '$C_{đáy}\\times h$', '$2S_{đáy}$', '$C_{đáy}+h$'], '$C_{đáy}\\times h$', 'sxq', 'Bốn mặt bên ghép lại thành hình chữ nhật có chiều dài là chu vi đáy.')
      blankFormula('Nếu đáy là hình chữ nhật cạnh $a,b$ thì $S_{đáy} = [[blank]]$.', ['$a+b$', '$2(a+b)$', '$ab$', '$4ab$'], '$ab$', 'base-area', 'Diện tích hình chữ nhật là tích hai cạnh.')
      ;Array.from({ length: 16 }, (_, index): [number, number, number] => [index + 2, index + 4, index + 5]).forEach(([a, b, h], index) => {
        const base = a * b
        const volume = base * h
        const sxq = 2 * (a + b) * h
        calc(`Đáy lăng trụ là hình chữ nhật ${a} cm × ${b} cm, chiều cao ${h} cm. Thể tích là?`, numericOptions(volume, 'cm³'), `${volume} cm³`, 'medium', 'calculation', 'volume', `V=${a}\\times${b}\\times${h}=${volume}\\,cm^3$.`, `quadrilateral-prism-volume-${index}`, true)
        calc(`Đáy hình chữ nhật ${a} cm × ${b} cm, chiều cao ${h} cm. Diện tích xung quanh là?`, numericOptions(sxq, 'cm²'), `${sxq} cm²`, 'medium', 'calculation', 'sxq', `S_{xq}=2(${a}+${b})\\times${h}=${sxq}\\,cm^2$.`, `quadrilateral-prism-sxq-${index}`)
      })
      calc('Lăng trụ đứng có thể tích 180 cm³ và diện tích đáy 30 cm². Chiều cao là?', ['4 cm', '5 cm', '6 cm', '7 cm'], '6 cm', 'hard', 'calculation', 'inverse-height', 'h=180:30=6 cm.', 'quadrilateral-prism-inverse')
      break
    }
    case 'triangular_pyramid': {
      blankFormula('Thể tích hình chóp tam giác là $V = [[blank]]$.', ['$S_{đáy}\\times h$', '$\\frac{1}{3}S_{đáy}h$', '$3S_{đáy}h$', '$S_{đáy}:h$'], '$\\frac{1}{3}S_{đáy}h$', 'volume', 'Thể tích hình chóp bằng một phần ba tích diện tích đáy và chiều cao.')
      blankFormula('Diện tích xung quanh chóp đều được tính bởi $S_{xq} = [[blank]]$.', ['$p\\times d$', '$2p\\times d$', '$S_{đáy}\\times h$', '$p+d$'], '$p\\times d$', 'sxq', 'Với chóp đều, $p$ là nửa chu vi đáy và $d$ là trung đoạn.')
      blankFormula('Nếu diện tích đáy là $S_{đáy}$ và chiều cao là $h$ thì thể tích chóp là [[blank]].', ['$S_{đáy}h$', '$\\frac{S_{đáy}h}{3}$', '$3S_{đáy}h$', '$S_{đáy}+h$'], '$\\frac{S_{đáy}h}{3}$', 'volume', 'Hệ số một phần ba là đặc trưng của thể tích hình chóp.')
      ;Array.from({ length: 20 }, (_, index): [number, number] => [12 + index * 3, 6 + index * 3]).forEach(([base, h], index) => {
        const volume = base * h / 3
        calc(`Hình chóp tam giác có diện tích đáy ${base} cm² và chiều cao ${h} cm. Thể tích là?`, numericOptions(volume, 'cm³'), `${formatNumber(volume)} cm³`, 'medium', 'calculation', 'volume', `V=\\frac{1}{3}\\times${base}\\times${h}=${formatNumber(volume)}\\,cm^3$.`, `triangular-pyramid-volume-${index}`, true)
      })
      ;Array.from({ length: 12 }, (_, index): [number, number] => [6 + index, 5 + index]).forEach(([halfPerimeter, slant], index) => {
        const sxq = halfPerimeter * slant
        calc(`Chóp tam giác đều có nửa chu vi đáy ${halfPerimeter} cm và trung đoạn ${slant} cm. Diện tích xung quanh là?`, numericOptions(sxq, 'cm²'), `${sxq} cm²`, 'medium', 'calculation', 'sxq', `S_{xq}=p\\times d=${halfPerimeter}\\times${slant}=${sxq}\\,cm^2$.`, `triangular-pyramid-sxq-${index}`)
      })
      calc('Nếu giữ nguyên diện tích đáy và tăng chiều cao hình chóp gấp đôi thì thể tích thay đổi thế nào?', ['Không đổi', 'Tăng 2 lần', 'Tăng 3 lần', 'Tăng 6 lần'], 'Tăng 2 lần', 'hard', 'reasoning', 'scale-volume', 'Trong $V=\\frac13S_{đáy}h$, khi $h$ tăng hai lần thì $V$ cũng tăng hai lần.', 'triangular-pyramid-scale')
      break
    }
    case 'square_pyramid': {
      blankFormula('Thể tích hình chóp tứ giác đều cạnh đáy $a$, cao $h$ là $V = [[blank]]$.', ['$a^2h$', '$\\frac13a^2h$', '$3a^2h$', '$4a^2h$'], '$\\frac13a^2h$', 'volume', 'Diện tích đáy hình vuông là $a^2$ rồi nhân chiều cao và chia ba.')
      blankFormula('Diện tích xung quanh chóp tứ giác đều là $S_{xq} = [[blank]]$.', ['$a\\times d$', '$2a\\times d$', '$4a\\times d$', '$a^2h$'], '$2a\\times d$', 'sxq', 'Nửa chu vi đáy hình vuông là $2a$.')
      blankFormula('Đáy hình chóp tứ giác đều cạnh $a$ có diện tích [[blank]].', ['$4a$', '$2a^2$', '$a^2$', '$a^3$'], '$a^2$', 'base-area', 'Đáy là hình vuông cạnh $a$.')
      ;Array.from({ length: 20 }, (_, index): [number, number] => [4 + index, 6 + index * 3]).forEach(([a, h], index) => {
        const volume = a * a * h / 3
        calc(`Chóp tứ giác đều có cạnh đáy ${a} cm, chiều cao ${h} cm. Thể tích là?`, numericOptions(volume, 'cm³'), `${formatNumber(volume)} cm³`, 'medium', 'calculation', 'volume', `V=\\frac13\\times${a}^2\\times${h}=${formatNumber(volume)}\\,cm^3$.`, `square-pyramid-volume-${index}`, true)
      })
      ;Array.from({ length: 12 }, (_, index): [number, number] => [4 + index, 5 + index]).forEach(([a, d], index) => {
        const sxq = 2 * a * d
        calc(`Chóp tứ giác đều có cạnh đáy ${a} cm và trung đoạn ${d} cm. Diện tích xung quanh là?`, numericOptions(sxq, 'cm²'), `${sxq} cm²`, 'medium', 'calculation', 'sxq', `S_{xq}=2a\\times d=2\\times${a}\\times${d}=${sxq}\\,cm^2$.`, `square-pyramid-sxq-${index}`)
      })
      calc('Nếu chiều cao chóp tăng gấp đôi, các đại lượng khác giữ nguyên, thể tích thay đổi thế nào?', ['Không đổi', 'Tăng 2 lần', 'Tăng 3 lần', 'Tăng 4 lần'], 'Tăng 2 lần', 'hard', 'reasoning', 'scale-volume', 'Thể tích tỉ lệ thuận với chiều cao.', 'square-pyramid-scale')
      break
    }
    case 'cylinder': {
      blankFormula('Diện tích xung quanh hình trụ bán kính $R$, cao $h$ là $S_{xq} = [[blank]]$.', ['$\\pi R^2h$', '$2\\pi Rh$', '$4\\pi R^2$', '$\\pi Rh$'], '$2\\pi Rh$', 'sxq', 'Chu vi đáy là $2\\pi R$, nhân chiều cao $h$.')
      blankFormula('Thể tích hình trụ bán kính $R$, cao $h$ là $V = [[blank]]$.', ['$2\\pi Rh$', '$\\pi R^2h$', '$4\\pi R^2$', '$\\pi Rh^2$'], '$\\pi R^2h$', 'volume', 'Thể tích bằng diện tích đáy tròn nhân chiều cao.')
      blankFormula('Diện tích một đáy hình trụ bán kính $R$ là [[blank]].', ['$2\\pi R$', '$\\pi R^2$', '$4\\pi R^2$', '$R^2$'], '$\\pi R^2$', 'base-area', 'Đáy là hình tròn bán kính $R$.')
      ;Array.from({ length: 16 }, (_, index): [number, number] => [index + 2, index + 3]).forEach(([r, h], index) => {
        const volume = 3.14 * r * r * h
        const sxq = 2 * 3.14 * r * h
        calc(`Hình trụ có bán kính ${r} cm, chiều cao ${h} cm, lấy $\\pi=3,14$. Thể tích là?`, numericOptions(volume, 'cm³', Math.max(1, Math.round(volume * 0.12))), `${formatNumber(volume)} cm³`, 'medium', 'calculation', 'volume', `V=\\pi R^2h=3,14\\times${r}^2\\times${h}=${formatNumber(volume)}\\,cm^3$.`, `cylinder-volume-${index}`, true)
        calc(`Hình trụ bán kính ${r} cm, cao ${h} cm, lấy $\\pi=3,14$. Diện tích xung quanh là?`, numericOptions(sxq, 'cm²', Math.max(1, Math.round(sxq * 0.12))), `${formatNumber(sxq)} cm²`, 'medium', 'calculation', 'sxq', `S_{xq}=2\\pi Rh=2\\times3,14\\times${r}\\times${h}=${formatNumber(sxq)}\\,cm^2$.`, `cylinder-sxq-${index}`)
      })
      calc('Nếu bán kính hình trụ tăng gấp đôi, chiều cao giữ nguyên, thể tích tăng bao nhiêu lần?', ['2 lần', '3 lần', '4 lần', '8 lần'], '4 lần', 'hard', 'reasoning', 'scale-radius', 'Thể tích chứa $R^2$ nên bán kính gấp đôi làm thể tích gấp bốn.', 'cylinder-scale-radius')
      break
    }
    case 'cone': {
      blankFormula('Diện tích xung quanh hình nón bán kính $R$, đường sinh $l$ là $S_{xq} = [[blank]]$.', ['$\\pi R^2$', '$\\pi Rl$', '$2\\pi Rh$', '$4\\pi R^2$'], '$\\pi Rl$', 'sxq', 'Diện tích xung quanh nón bằng nửa chu vi đáy nhân đường sinh.')
      blankFormula('Thể tích hình nón bán kính $R$, cao $h$ là $V = [[blank]]$.', ['$\\pi R^2h$', '$\\frac13\\pi R^2h$', '$\\pi Rh$', '$3\\pi R^2h$'], '$\\frac13\\pi R^2h$', 'volume', 'Thể tích nón bằng một phần ba thể tích khối trụ cùng đáy và chiều cao.')
      blankFormula('Diện tích đáy hình nón bán kính $R$ là [[blank]].', ['$2\\pi R$', '$\\pi R^2$', '$\\pi Rl$', '$R^3$'], '$\\pi R^2$', 'base-area', 'Đáy nón là hình tròn.')
      ;Array.from({ length: 16 }, (_, index): [number, number, number] => [index + 2, index + 3, index + 4]).forEach(([r, h, l], index) => {
        const volume = 3.14 * r * r * h / 3
        const sxq = 3.14 * r * l
        calc(`Hình nón bán kính ${r} cm, cao ${h} cm, lấy $\\pi=3,14$. Thể tích là?`, numericOptions(volume, 'cm³', Math.max(1, Math.round(volume * 0.15))), `${formatNumber(volume)} cm³`, 'medium', 'calculation', 'volume', `V=\\frac13\\pi R^2h=\\frac13\\times3,14\\times${r}^2\\times${h}=${formatNumber(volume)}\\,cm^3$.`, `cone-volume-${index}`, true)
        calc(`Hình nón bán kính ${r} cm, đường sinh ${l} cm, lấy $\\pi=3,14$. Diện tích xung quanh là?`, numericOptions(sxq, 'cm²', Math.max(1, Math.round(sxq * 0.12))), `${formatNumber(sxq)} cm²`, 'medium', 'calculation', 'sxq', `S_{xq}=\\pi Rl=3,14\\times${r}\\times${l}=${formatNumber(sxq)}\\,cm^2$.`, `cone-sxq-${index}`)
      })
      calc('Nếu chiều cao hình nón tăng gấp đôi, bán kính giữ nguyên, thể tích thay đổi thế nào?', ['Không đổi', 'Tăng 2 lần', 'Tăng 3 lần', 'Tăng 4 lần'], 'Tăng 2 lần', 'hard', 'reasoning', 'scale-height', 'Trong công thức thể tích, chiều cao là thừa số bậc nhất.', 'cone-scale-height')
      break
    }
    case 'sphere': {
      blankFormula('Diện tích mặt cầu bán kính $R$ là $S = [[blank]]$.', ['$2\\pi R$', '$4\\pi R^2$', '$\\pi R^2$', '$4\\pi R^3$'], '$4\\pi R^2$', 'surface-area', 'Diện tích mặt cầu bằng bốn lần diện tích hình tròn lớn.')
      blankFormula('Thể tích hình cầu bán kính $R$ là $V = [[blank]]$.', ['$4\\pi R^2$', '$\\frac43\\pi R^3$', '$2\\pi R^3$', '$\\pi R^2$'], '$\\frac43\\pi R^3$', 'volume', 'Công thức thể tích hình cầu có hệ số bốn phần ba.')
      blankFormula('Đường kính hình cầu bán kính $R$ bằng [[blank]].', ['$R$', '$2R$', '$R^2$', '$4R$'], '$2R$', 'diameter', 'Đường kính đi qua tâm nên bằng hai bán kính.')
      ;Array.from({ length: 16 }, (_, index) => index + 1).forEach((r, index) => {
        const surface = 4 * 3.14 * r * r
        const volume = 4 * 3.14 * r * r * r / 3
        calc(`Hình cầu bán kính ${r} cm, lấy $\\pi=3,14$. Diện tích mặt cầu là?`, numericOptions(surface, 'cm²', Math.max(1, Math.round(surface * 0.12))), `${formatNumber(surface)} cm²`, 'medium', 'calculation', 'surface-area', `S=4\\pi R^2=4\\times3,14\\times${r}^2=${formatNumber(surface)}\\,cm^2$.`, `sphere-surface-${index}`, true)
        calc(`Hình cầu bán kính ${r} cm, lấy $\\pi=3,14$. Thể tích là?`, numericOptions(volume, 'cm³', Math.max(1, Math.round(volume * 0.15))), `${formatNumber(volume)} cm³`, 'medium', 'calculation', 'volume', `V=\\frac43\\pi R^3=\\frac43\\times3,14\\times${r}^3=${formatNumber(volume)}\\,cm^3$.`, `sphere-volume-${index}`)
      })
      calc('Nếu bán kính hình cầu tăng gấp đôi thì thể tích tăng bao nhiêu lần?', ['2 lần', '4 lần', '6 lần', '8 lần'], '8 lần', 'hard', 'reasoning', 'scale-radius', 'Bán kính có lũy thừa ba trong công thức thể tích.', 'sphere-scale-radius')
      break
    }
  }
  return output
}

const CURRENT_BANKS: Record<CoreLessonKey, readonly AssessmentQuestion[]> = {
  cube: CUBE_QUESTION_BANK,
  rectangular_prism: RECTANGULAR_PRISM_QUESTION_BANK,
  triangular_prism: TRIANGULAR_PRISM_QUESTION_BANK,
  quadrilateral_prism: QUADRILATERAL_PRISM_QUESTION_BANK,
  triangular_pyramid: TRIANGULAR_PYRAMID_QUESTION_BANK,
  square_pyramid: SQUARE_PYRAMID_QUESTION_BANK,
  cylinder: CYLINDER_QUESTION_BANK,
  cone: CONE_QUESTION_BANK,
  sphere: SPHERE_QUESTION_BANK,
}

function normalizeCurrentQuestion(profile: ShapeProfile, question: AssessmentQuestion, index: number): CanonicalQuestion {
  const options = Array.isArray(question.options) && question.options.every((value) => typeof value === 'string')
    ? question.options as string[]
    : []
  const answerIndex = options.findIndex((option) => option === question.answer)
  const skill = question.skill ?? (question.topic === 'recognition' ? 'recognition' : question.topic === 'objects' ? 'structure' : 'formula')
  const type = question.type === 'blank' && options.length === 4 ? 'choice_blank' : question.type
  return {
    ...question,
    id: `${profile.key}-legacy-${index + 1}`,
    type,
    shapeKey: profile.key,
    canonicalKey: `${profile.key}.legacy.${index + 1}`,
    variantFamilyId: `${profile.key}.legacy.${index + 1}`,
    gradeLevel: profile.gradeLevel,
    skill,
    skillCode: skill,
    subtopicCode: skill === 'recognition' ? 'recognition' : skill === 'structure' ? 'elements' : skill === 'formula' ? 'formula' : 'application',
    topic: question.topic === 'matching' ? 'custom' : question.topic,
    correctOptionId: answerIndex >= 0 ? `option-${answerIndex + 1}` : undefined,
    answerSpec: type === 'choice_blank' ? { kind: 'choice_blank', fieldIds: ['blank-1'] } : { kind: 'choice', expected: question.answer },
    sourceKind: 'existing_curated_bank',
    sourceFile: 'src/modules/assessment/domain/*QuestionBank.ts',
    status: 'published',
    // Existing production questions are preserved as authored content, not AI content.
    isAiGenerated: false,
    hint: question.hint ?? 'Đọc kỹ dữ kiện, công thức và đơn vị trước khi chọn.',
  }
}

function normalizeSourceVisualQuestion(profile: ShapeProfile, question: AssessmentQuestion, index: number): CanonicalQuestion {
  const options = Array.isArray(question.options) && question.options.every((value) => typeof value === 'string')
    ? question.options as string[]
    : []
  const answerIndex = options.findIndex((option) => option === question.answer)
  const skill = question.skill ?? 'application'
  return {
    ...question,
    id: `source-${profile.key}-${index + 1}`,
    type: 'choice',
    shapeKey: profile.key,
    canonicalKey: `${profile.key}.source-visual.${index + 1}`,
    variantFamilyId: `${profile.key}.source-visual.${question.sourceItemNo ?? index + 1}`,
    gradeLevel: profile.gradeLevel,
    skill,
    skillCode: question.skillCode ?? skill,
    subtopicCode: question.subtopicCode ?? 'visual-application',
    correctOptionId: answerIndex >= 0 ? `option-${answerIndex + 1}` : undefined,
    answerSpec: { kind: 'choice', expected: question.answer },
    sourceKind: question.sourceKind ?? 'teacher_source_visual',
    sourceFile: question.sourceFile ?? profile.sourceFile,
    status: 'published',
    isAiGenerated: question.isAiGenerated ?? false,
  }
}

function materializeCandidate(profile: ShapeProfile, candidate: Candidate, index: number): CanonicalQuestion {
  const options = [...new Set(candidate.options)]
  const answer = candidate.answer ?? options[0]!
  if (!options.includes(answer)) options[0] = answer
  const answerIndex = options.findIndex((option) => option === answer)
  const type = candidate.type ?? 'choice'
  return {
    id: `ai-${profile.key}-${String(index + 1).padStart(3, '0')}`,
    type,
    topic: candidate.topic ?? topicForSkill(candidate.skill),
    prompt: candidate.prompt,
    answer,
    options,
    explanation: candidate.explanation,
    hint: candidate.hint ?? 'Đối chiếu mô hình, công thức và đơn vị trước khi chọn.',
    difficulty: candidate.difficulty,
    skill: candidate.skill,
    shapeKey: profile.key,
    canonicalKey: `${profile.key}.ai.${String(index + 1).padStart(3, '0')}`,
    variantFamilyId: `${profile.key}.${candidate.family}`,
    gradeLevel: profile.gradeLevel,
    skillCode: candidate.skill,
    subtopicCode: candidate.subtopicCode,
    correctOptionId: answerIndex >= 0 ? `option-${answerIndex + 1}` : undefined,
    answerSpec: candidate.answerSpec ?? { kind: type === 'choice_blank' ? 'choice_blank' : 'choice', fieldIds: type === 'choice_blank' ? ['blank-1'] : undefined },
    assetSpec: candidate.withFigure ? { kind: 'shape-diagram', shapeKey: profile.key, variant: 'labeled-standard' } : null,
    sourceKind: 'ai_curated_from_teacher_material',
    sourceFile: profile.sourceFile,
    sourcePage: null,
    sourceItemNo: `AI-${index + 1}`,
    status: 'published',
    isAiGenerated: true,
  }
}

function buildShapeBank(profile: ShapeProfile): CanonicalQuestion[] {
  const sourceVisual = SOURCE_VISUAL_QUESTION_BANKS[profile.key]
    .map((question, index) => normalizeSourceVisualQuestion(profile, question, index))
  const current = CURRENT_BANKS[profile.key].map((question, index) => normalizeCurrentQuestion(profile, question, index))
  const seen = new Set([...sourceVisual, ...current].map((question) => question.prompt.trim()))
  const generated = generatedCandidates(profile)
    .filter((candidate) => {
      const key = candidate.prompt.trim()
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
    .map((candidate, index) => materializeCandidate(profile, candidate, index))
  // Source visual questions take priority so the fixed-size bank does not
  // discard the teacher-authored real-world applications in favor of variants.
  const merged = [...sourceVisual, ...current, ...generated]
  if (merged.length < 50) throw new Error(`${profile.key} question bank only has ${merged.length} questions; expected at least 50.`)

  const selected = new Map<string, CanonicalQuestion>()
  function take(count: number, predicate: (question: CanonicalQuestion) => boolean, difficulty: QuestionDifficulty) {
    const candidates = merged.filter((question) => !selected.has(question.id) && predicate(question))
    for (const question of candidates.slice(0, count)) selected.set(question.id, { ...question, difficulty })
  }

  take(10, (question) => question.difficulty === 'hard', 'hard')
  if ([...selected.values()].filter((question) => question.difficulty === 'hard').length < 10) {
    take(10 - [...selected.values()].filter((question) => question.difficulty === 'hard').length, (question) => (
      question.difficulty === 'medium' && ['calculation', 'application', 'reasoning'].includes(question.skill ?? '')
    ), 'hard')
  }

  take(20, (question) => question.difficulty === 'easy', 'easy')
  if ([...selected.values()].filter((question) => question.difficulty === 'easy').length < 20) {
    take(20 - [...selected.values()].filter((question) => question.difficulty === 'easy').length, (question) => (
      question.difficulty === 'medium' && ['recognition', 'structure', 'formula'].includes(question.skill ?? '')
    ), 'easy')
  }
  if ([...selected.values()].filter((question) => question.difficulty === 'easy').length < 20) {
    take(20 - [...selected.values()].filter((question) => question.difficulty === 'easy').length, (question) => question.difficulty === 'medium', 'easy')
  }

  take(20, (question) => question.difficulty === 'medium', 'medium')
  if (selected.size < 50) take(50 - selected.size, () => true, 'medium')
  if (selected.size !== 50) throw new Error(`${profile.key} could not satisfy the 20/20/10 difficulty blueprint.`)

  const questions = [...selected.values()]
  let blankCount = questions.filter((question) => question.type === 'choice_blank').length
  const blankCandidates = questions.filter((question) => (
    question.type === 'choice'
    && ['formula', 'calculation'].includes(question.skill ?? '')
    && question.assetSpec?.kind !== 'question-image'
  ))
  for (const question of blankCandidates) {
    if (blankCount >= 15) break
    question.type = 'choice_blank'
    if (!question.prompt.includes('[[blank]]')) question.prompt = `${question.prompt} Chọn kết quả thích hợp cho [[blank]].`
    question.answerSpec = { kind: 'choice_blank', fieldIds: ['blank-1'] }
    blankCount += 1
  }
  if (blankCount < 15) throw new Error(`${profile.key} only has ${blankCount} choice_blank questions; expected 15.`)

  return questions.map((question, index) => ({
    ...question,
    id: `${question.isAiGenerated ? 'ai' : 'question'}-${profile.key}-${String(index + 1).padStart(3, '0')}`,
    canonicalKey: `${profile.key}.question.${String(index + 1).padStart(3, '0')}`,
  }))
}

export const CANONICAL_QUESTION_BANKS: Record<CoreLessonKey, readonly CanonicalQuestion[]> = {
  cube: buildShapeBank(SHAPE_PROFILES.cube),
  rectangular_prism: buildShapeBank(SHAPE_PROFILES.rectangular_prism),
  triangular_prism: buildShapeBank(SHAPE_PROFILES.triangular_prism),
  quadrilateral_prism: buildShapeBank(SHAPE_PROFILES.quadrilateral_prism),
  triangular_pyramid: buildShapeBank(SHAPE_PROFILES.triangular_pyramid),
  square_pyramid: buildShapeBank(SHAPE_PROFILES.square_pyramid),
  cylinder: buildShapeBank(SHAPE_PROFILES.cylinder),
  cone: buildShapeBank(SHAPE_PROFILES.cone),
  sphere: buildShapeBank(SHAPE_PROFILES.sphere),
}

export const ALL_CANONICAL_QUESTIONS = Object.values(CANONICAL_QUESTION_BANKS).flat()

export function canonicalQuestionCapacity(shapeKeys: string[]) {
  const selected = [...new Set(shapeKeys)].flatMap((shapeKey) => CANONICAL_QUESTION_BANKS[shapeKey as CoreLessonKey] ?? [])
  return {
    total: selected.length,
    byDifficulty: {
      easy: selected.filter((question) => question.difficulty === 'easy').length,
      medium: selected.filter((question) => question.difficulty === 'medium').length,
      hard: selected.filter((question) => question.difficulty === 'hard').length,
    },
  }
}

export function questionToSeedRow(question: CanonicalQuestion) {
  return {
    id: question.id,
    shapeKey: question.shapeKey,
    gradeLevel: question.gradeLevel,
    topic: question.topic,
    skillCode: question.skillCode,
    subtopicCode: question.subtopicCode,
    questionType: question.type,
    difficulty: question.difficulty ?? 'medium',
    prompt: question.prompt,
    options: question.options ? JSON.stringify(question.options) : null,
    answer: question.answer,
    correctOptionId: question.correctOptionId ?? null,
    answerSpec: question.answerSpec ? JSON.stringify(question.answerSpec) : null,
    explanation: question.explanation ?? null,
    hint: question.hint ?? null,
    assetSpec: question.assetSpec ? JSON.stringify(question.assetSpec) : null,
    canonicalKey: question.canonicalKey,
    variantFamilyId: question.variantFamilyId,
    sourceKind: question.sourceKind,
    sourceFile: question.sourceFile,
    sourcePage: question.sourcePage ?? null,
    sourceItemNo: question.sourceItemNo ?? null,
    status: question.status,
    isAiGenerated: question.isAiGenerated ? 1 : 0,
  }
}

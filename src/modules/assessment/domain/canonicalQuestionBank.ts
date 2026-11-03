import type { CoreLessonKey } from '@/modules/curriculum/domain/lesson'
import type { AssessmentQuestion, AssessmentSkill, GradedTopic, QuestionDifficulty, QuestionType, QuestionVisualType } from './question'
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
import { expandShapeQuestionBank } from './expandedQuestionBank'
import { teacherCategoryLabel } from './teacherDocxTaxonomy'
import legacyTaxonomy from '../../../../data/legacy-question-taxonomy-2026-11-03.json'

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

function supplementalCandidates(profile: ShapeProfile): Candidate[] {
  const easy = (prompt: string, options: string[], answer: string, code: string, explanation: string, family: string) => (
    fact(prompt, options, answer, 'structure', code, 'Dễ', explanation, `${profile.key}-${family}`)
  )
  const hard = (prompt: string, options: string[], answer: string, code: string, explanation: string, family: string) => (
    calculationCandidate(prompt, options, answer, 'hard', 'reasoning', code, explanation, `${profile.key}-${family}`)
  )

  switch (profile.key) {
    case 'cube':
      return [
        easy('Mỗi mặt của hình lập phương có bao nhiêu cạnh?', ['3 cạnh', '4 cạnh', '6 cạnh', '8 cạnh'], '4 cạnh', 'face-edges', 'Mỗi mặt là một hình vuông nên có bốn cạnh.', 'face-edge-count'),
      ]
    case 'rectangular_prism':
      return [
        easy('Tại mỗi đỉnh của hình hộp chữ nhật có bao nhiêu cạnh gặp nhau?', ['2 cạnh', '3 cạnh', '4 cạnh', '6 cạnh'], '3 cạnh', 'vertex-edges', 'Mỗi đỉnh là điểm chung của ba cạnh theo ba phương dài, rộng và cao.', 'vertex-edge-count'),
        easy('Sáu mặt của hình hộp chữ nhật tạo thành bao nhiêu cặp mặt đối diện?', ['2 cặp', '3 cặp', '4 cặp', '6 cặp'], '3 cặp', 'opposite-faces', 'Các mặt được ghép thành ba cặp song song và bằng nhau.', 'opposite-face-pairs'),
        easy('Mỗi nhóm cạnh song song của hình hộp chữ nhật có bao nhiêu cạnh?', ['2 cạnh', '3 cạnh', '4 cạnh', '6 cạnh'], '4 cạnh', 'parallel-edges', 'Mười hai cạnh chia thành ba nhóm phương, mỗi nhóm có bốn cạnh song song và bằng nhau.', 'parallel-edge-groups'),
        hard('Một bể hình hộp chữ nhật chứa 2 400 cm³ nước, đáy dài 20 cm và rộng 12 cm. Chiều cao mực nước là bao nhiêu?', ['8 cm', '10 cm', '12 cm', '15 cm'], '10 cm', 'inverse-height', 'Chiều cao bằng $2\\,400:(20\\times12)=10$ cm.', 'tank-inverse-height'),
        hard('Một hộp kín dài 12 cm, rộng 8 cm, cao 5 cm. Diện tích bìa cần dùng là bao nhiêu?', ['196 cm²', '272 cm²', '392 cm²', '480 cm²'], '392 cm²', 'total-area', '$S_{tp}=2(12\\times8+12\\times5+8\\times5)=392\\,cm^2$.', 'closed-box-area'),
        hard('Chiều dài tăng 2 lần, chiều rộng tăng 3 lần và chiều cao giảm còn một nửa. Thể tích thay đổi thế nào?', ['Không đổi', 'Tăng 2 lần', 'Tăng 3 lần', 'Tăng 6 lần'], 'Tăng 3 lần', 'scale-volume', 'Hệ số thay đổi thể tích là $2\\times3\\times\\frac12=3$.', 'mixed-scale'),
        hard('Một hộp không nắp dài 15 cm, rộng 10 cm, cao 6 cm. Diện tích vật liệu là bao nhiêu?', ['300 cm²', '360 cm²', '450 cm²', '600 cm²'], '450 cm²', 'open-box-area', 'Diện tích gồm đáy và bốn mặt bên: $15\\times10+2(15+10)\\times6=450\\,cm^2$.', 'open-box-area'),
        hard('Hai hộp có cùng thể tích. Hộp A có đáy 8 cm × 6 cm, cao 5 cm; hộp B có đáy 10 cm × 4 cm. Chiều cao hộp B là bao nhiêu?', ['4 cm', '5 cm', '6 cm', '8 cm'], '6 cm', 'equal-volume', '$V_A=8\\times6\\times5=240\\,cm^3$ nên $h_B=240:(10\\times4)=6$ cm.', 'equal-volume'),
        hard('Một thùng 40 cm × 25 cm × 30 cm được đổ đầy nước. Thể tích nước bằng bao nhiêu lít?', ['3 lít', '30 lít', '300 lít', '3 000 lít'], '30 lít', 'capacity-conversion', '$40\\times25\\times30=30\\,000\\,cm^3=30$ lít.', 'capacity-litres'),
      ]
    case 'triangular_prism':
      return [
        easy('Lăng trụ đứng tam giác có bao nhiêu mặt đáy?', ['1 mặt', '2 mặt', '3 mặt', '5 mặt'], '2 mặt', 'bases', 'Lăng trụ có hai đáy tam giác bằng nhau và song song.', 'base-count'),
        easy('Lăng trụ đứng tam giác có bao nhiêu mặt bên?', ['2 mặt', '3 mặt', '4 mặt', '5 mặt'], '3 mặt', 'lateral-faces', 'Mỗi cạnh của đáy tam giác tạo nên một mặt bên.', 'lateral-face-count'),
        easy('Lăng trụ đứng tam giác có bao nhiêu cạnh bên?', ['2 cạnh', '3 cạnh', '6 cạnh', '9 cạnh'], '3 cạnh', 'lateral-edges', 'Ba cạnh bên nối ba cặp đỉnh tương ứng của hai đáy.', 'lateral-edge-count'),
        easy('Cạnh bên của lăng trụ đứng có quan hệ gì với mặt đáy?', ['Song song với đáy', 'Vuông góc với đáy', 'Nằm trong đáy', 'Là đường cong'], 'Vuông góc với đáy', 'height', 'Trong lăng trụ đứng, các cạnh bên vuông góc với hai mặt đáy.', 'lateral-edge-perpendicular'),
        easy('Chiều cao của lăng trụ đứng tam giác bằng độ dài nào?', ['Một cạnh đáy', 'Một cạnh bên', 'Chu vi đáy', 'Đường cao tam giác đáy'], 'Một cạnh bên', 'height', 'Cạnh bên vuông góc với đáy nên độ dài cạnh bên chính là chiều cao lăng trụ.', 'height-equals-lateral-edge'),
        easy('Hình khai triển của lăng trụ đứng tam giác gồm những mặt nào?', ['2 tam giác và 3 hình chữ nhật', '1 tam giác và 4 hình vuông', '2 hình tròn và 1 hình chữ nhật', '4 tam giác'], '2 tam giác và 3 hình chữ nhật', 'net', 'Hai tam giác là hai đáy, ba hình chữ nhật là ba mặt bên.', 'net-faces'),
        easy('Mỗi mặt đáy của lăng trụ đứng tam giác có bao nhiêu đỉnh?', ['2 đỉnh', '3 đỉnh', '4 đỉnh', '6 đỉnh'], '3 đỉnh', 'base-vertices', 'Mỗi đáy là một tam giác nên có ba đỉnh.', 'base-vertex-count'),
        easy('Số cạnh nằm trên hai mặt đáy của lăng trụ đứng tam giác là bao nhiêu?', ['3 cạnh', '6 cạnh', '9 cạnh', '12 cạnh'], '6 cạnh', 'base-edges', 'Mỗi đáy tam giác có ba cạnh, hai đáy có sáu cạnh đáy.', 'base-edge-count'),
        hard('Lăng trụ có thể tích 180 cm³, đáy tam giác có đáy 10 cm và cao 6 cm. Chiều cao lăng trụ là bao nhiêu?', ['4 cm', '5 cm', '6 cm', '8 cm'], '6 cm', 'inverse-height', '$S_{đáy}=10\\times6:2=30\\,cm^2$; do đó $h=180:30=6$ cm.', 'inverse-height-from-triangle'),
        hard('Lăng trụ có đáy tam giác vuông cạnh 6 cm, 8 cm, 10 cm và cao 12 cm. Diện tích toàn phần là bao nhiêu?', ['288 cm²', '336 cm²', '384 cm²', '432 cm²'], '336 cm²', 'total-area', '$S_{đáy}=24\\,cm^2$, $S_{xq}=(6+8+10)\\times12=288\\,cm^2$; tổng là 336 cm².', 'total-area'),
        hard('Tam giác đáy có đáy 12 cm. Lăng trụ cao 5 cm và có thể tích 240 cm³. Chiều cao của tam giác đáy là bao nhiêu?', ['4 cm', '6 cm', '8 cm', '10 cm'], '8 cm', 'inverse-base-height', '$S_{đáy}=240:5=48\\,cm^2$ nên chiều cao tam giác bằng $2\\times48:12=8$ cm.', 'inverse-triangle-height'),
        hard('Một lăng trụ có chu vi đáy 30 cm và cao 20 cm. Phủ mặt xung quanh với giá 500 đồng/cm² thì hết bao nhiêu tiền?', ['30 000 đồng', '150 000 đồng', '300 000 đồng', '600 000 đồng'], '300 000 đồng', 'lateral-area-cost', '$S_{xq}=30\\times20=600\\,cm^2$; chi phí bằng $600\\times500=300\\,000$ đồng.', 'covering-cost'),
        hard('Diện tích đáy tăng 3 lần, chiều cao lăng trụ giảm còn một nửa. Thể tích thay đổi thế nào?', ['Giảm 2 lần', 'Tăng 1,5 lần', 'Tăng 3 lần', 'Không đổi'], 'Tăng 1,5 lần', 'scale-volume', 'Thể tích nhân với $3\\times\\frac12=1,5$.', 'mixed-scale'),
        hard('Hai lăng trụ có cùng chiều cao. Diện tích đáy khối A gấp 2,5 lần khối B. Thể tích khối A gấp bao nhiêu lần khối B?', ['1,5 lần', '2 lần', '2,5 lần', '5 lần'], '2,5 lần', 'volume-comparison', 'Với cùng chiều cao, tỉ số thể tích bằng tỉ số diện tích đáy.', 'equal-height-comparison'),
      ]
    case 'quadrilateral_prism':
      return [
        easy('Lăng trụ đứng tứ giác có bao nhiêu mặt đáy?', ['1 mặt', '2 mặt', '4 mặt', '6 mặt'], '2 mặt', 'bases', 'Hai đáy là hai tứ giác bằng nhau và song song.', 'base-count'),
        easy('Lăng trụ đứng tứ giác có bao nhiêu mặt bên?', ['2 mặt', '3 mặt', '4 mặt', '6 mặt'], '4 mặt', 'lateral-faces', 'Mỗi cạnh của đáy tứ giác tạo nên một mặt bên.', 'lateral-face-count'),
        easy('Lăng trụ đứng tứ giác có bao nhiêu cạnh bên?', ['2 cạnh', '4 cạnh', '8 cạnh', '12 cạnh'], '4 cạnh', 'lateral-edges', 'Bốn cạnh bên nối bốn cặp đỉnh tương ứng.', 'lateral-edge-count'),
        easy('Cạnh bên của lăng trụ đứng có quan hệ gì với mặt đáy?', ['Vuông góc', 'Song song', 'Nằm trong đáy', 'Không xác định'], 'Vuông góc', 'height', 'Cạnh bên của lăng trụ đứng vuông góc với hai mặt đáy.', 'lateral-edge-perpendicular'),
        easy('Chiều cao lăng trụ đứng bằng độ dài nào?', ['Một cạnh bên', 'Một cạnh đáy', 'Một đường chéo đáy', 'Nửa chu vi đáy'], 'Một cạnh bên', 'height', 'Cạnh bên là đoạn vuông góc nối hai mặt đáy.', 'height-equals-lateral-edge'),
        easy('Hình khai triển của lăng trụ đứng tứ giác có bao nhiêu mặt bên hình chữ nhật?', ['2', '3', '4', '6'], '4', 'net', 'Bốn mặt bên tương ứng với bốn cạnh của đáy.', 'net-lateral-faces'),
        easy('Mặt cắt song song với đáy của lăng trụ là một hình như thế nào so với đáy?', ['Bằng đáy', 'Luôn nhỏ hơn đáy', 'Luôn là hình tròn', 'Vuông góc với đáy'], 'Bằng đáy', 'parallel-section', 'Mặt cắt song song với đáy của lăng trụ cho hình bằng với đáy.', 'parallel-cross-section'),
        easy('Mỗi mặt đáy của lăng trụ đứng tứ giác có bao nhiêu đỉnh?', ['3 đỉnh', '4 đỉnh', '6 đỉnh', '8 đỉnh'], '4 đỉnh', 'base-vertices', 'Mỗi đáy là một tứ giác nên có bốn đỉnh.', 'base-vertex-count'),
        easy('Hai mặt đáy của lăng trụ đứng tứ giác có tổng cộng bao nhiêu cạnh đáy?', ['4 cạnh', '6 cạnh', '8 cạnh', '12 cạnh'], '8 cạnh', 'base-edges', 'Mỗi đáy có bốn cạnh, hai đáy có tổng cộng tám cạnh đáy.', 'base-edge-count'),
        hard('Lăng trụ có đáy hình thang với hai đáy 8 cm, 14 cm và chiều cao 5 cm; lăng trụ cao 12 cm. Thể tích là bao nhiêu?', ['330 cm³', '660 cm³', '1 100 cm³', '1 320 cm³'], '660 cm³', 'trapezoid-volume', '$S_{đáy}=(8+14)\\times5:2=55\\,cm^2$; $V=55\\times12=660\\,cm^3$.', 'trapezoid-volume'),
        hard('Lăng trụ có thể tích 540 cm³ và diện tích đáy 45 cm². Chiều cao lăng trụ là bao nhiêu?', ['9 cm', '10 cm', '12 cm', '15 cm'], '12 cm', 'inverse-height', '$h=V:S_{đáy}=540:45=12$ cm.', 'inverse-height'),
        hard('Chu vi đáy là 36 cm, chiều cao lăng trụ 15 cm. Diện tích xung quanh bằng bao nhiêu?', ['240 cm²', '360 cm²', '540 cm²', '720 cm²'], '540 cm²', 'lateral-area', '$S_{xq}=C_{đáy}\\times h=36\\times15=540\\,cm^2$.', 'lateral-area'),
        hard('Diện tích đáy tăng gấp đôi, chiều cao tăng 1,5 lần. Thể tích tăng bao nhiêu lần?', ['1,5 lần', '2 lần', '3 lần', '4 lần'], '3 lần', 'scale-volume', 'Hệ số thể tích là $2\\times1,5=3$.', 'mixed-scale'),
      ]
    case 'triangular_pyramid':
      return [
        easy('Hình chóp tam giác có bao nhiêu mặt đáy?', ['1 mặt', '2 mặt', '3 mặt', '4 mặt'], '1 mặt', 'bases', 'Hình chóp chỉ có một mặt đáy.', 'base-count'),
        easy('Hình chóp tam giác có bao nhiêu mặt bên?', ['2 mặt', '3 mặt', '4 mặt', '6 mặt'], '3 mặt', 'lateral-faces', 'Ba cạnh của đáy tạo nên ba mặt bên tam giác.', 'lateral-face-count'),
        easy('Chân đường cao của hình chóp tam giác đều nằm ở đâu?', ['Tâm của tam giác đáy', 'Một đỉnh bất kỳ', 'Ngoài mặt đáy', 'Trên một cạnh bên'], 'Tâm của tam giác đáy', 'height-foot', 'Với chóp đều, chân đường cao trùng với tâm của đáy đều.', 'height-foot'),
        easy('Đỉnh chóp là điểm chung của bao nhiêu mặt bên trong hình chóp tam giác?', ['2 mặt', '3 mặt', '4 mặt', '6 mặt'], '3 mặt', 'apex', 'Cả ba mặt bên tam giác cùng gặp nhau tại đỉnh chóp.', 'apex-face-count'),
        easy('Các mặt bên của hình chóp tam giác đều là những hình gì?', ['Ba tam giác cân bằng nhau', 'Ba hình chữ nhật', 'Hai hình tròn', 'Ba tam giác bất kỳ không bằng nhau'], 'Ba tam giác cân bằng nhau', 'lateral-faces', 'Hình chóp đều có các mặt bên là tam giác cân bằng nhau.', 'lateral-face-shape'),
        hard('Hình chóp có thể tích 120 cm³ và diện tích đáy 30 cm². Chiều cao là bao nhiêu?', ['4 cm', '8 cm', '12 cm', '15 cm'], '12 cm', 'inverse-height', '$h=3V:S_{đáy}=360:30=12$ cm.', 'inverse-height'),
        hard('Hình chóp cao 9 cm và có thể tích 90 cm³. Diện tích đáy bằng bao nhiêu?', ['10 cm²', '20 cm²', '30 cm²', '270 cm²'], '30 cm²', 'inverse-base-area', '$S_{đáy}=3V:h=270:9=30\\,cm^2$.', 'inverse-base-area'),
        hard('Chóp đều có nửa chu vi đáy 18 cm, trung đoạn 10 cm và diện tích đáy 48 cm². Diện tích toàn phần là bao nhiêu?', ['180 cm²', '208 cm²', '228 cm²', '360 cm²'], '228 cm²', 'total-area', '$S_{xq}=18\\times10=180\\,cm^2$; $S_{tp}=180+48=228\\,cm^2$.', 'total-area'),
        hard('Hai hình chóp có cùng đáy. Chiều cao chóp A gấp 2,5 lần chóp B. Thể tích A gấp bao nhiêu lần B?', ['1,5 lần', '2 lần', '2,5 lần', '7,5 lần'], '2,5 lần', 'volume-comparison', 'Với cùng đáy, thể tích tỉ lệ thuận với chiều cao.', 'same-base-comparison'),
        hard('Diện tích đáy tăng 4 lần, chiều cao giảm còn một nửa. Thể tích thay đổi thế nào?', ['Không đổi', 'Tăng 2 lần', 'Tăng 4 lần', 'Tăng 8 lần'], 'Tăng 2 lần', 'scale-volume', 'Hệ số thể tích là $4\\times\\frac12=2$.', 'mixed-scale'),
        hard('Chóp đều có diện tích xung quanh 252 cm² và nửa chu vi đáy 21 cm. Trung đoạn dài bao nhiêu?', ['6 cm', '9 cm', '12 cm', '18 cm'], '12 cm', 'inverse-slant-height', '$d=S_{xq}:p=252:21=12$ cm.', 'inverse-slant-height'),
        hard('Cần phủ ba mặt bên của chóp tam giác đều có nửa chu vi đáy 15 cm và trung đoạn 8 cm. Vật liệu giá 2 000 đồng/cm². Chi phí là bao nhiêu?', ['24 000 đồng', '120 000 đồng', '240 000 đồng', '480 000 đồng'], '240 000 đồng', 'lateral-area-cost', '$S_{xq}=15\\times8=120\\,cm^2$; chi phí bằng 240 000 đồng.', 'covering-cost'),
        hard('Hình chóp và lăng trụ có cùng đáy, cùng chiều cao. Thể tích lăng trụ gấp bao nhiêu lần thể tích hình chóp?', ['2 lần', '3 lần', '4 lần', '6 lần'], '3 lần', 'volume-comparison', 'Thể tích hình chóp bằng một phần ba thể tích lăng trụ cùng đáy và chiều cao.', 'pyramid-prism-comparison'),
      ]
    case 'square_pyramid':
      return [
        easy('Hình chóp tứ giác đều có bao nhiêu mặt đáy?', ['1 mặt', '2 mặt', '4 mặt', '5 mặt'], '1 mặt', 'bases', 'Hình chóp chỉ có một mặt đáy.', 'base-count'),
        easy('Hình chóp tứ giác đều có bao nhiêu mặt bên?', ['2 mặt', '3 mặt', '4 mặt', '5 mặt'], '4 mặt', 'lateral-faces', 'Bốn cạnh đáy tạo nên bốn mặt bên tam giác.', 'lateral-face-count'),
        easy('Chân đường cao của chóp tứ giác đều nằm ở đâu?', ['Tâm hình vuông đáy', 'Một đỉnh đáy', 'Trung điểm một cạnh bên', 'Ngoài đáy'], 'Tâm hình vuông đáy', 'height-foot', 'Với chóp đều, chân đường cao trùng tâm đáy.', 'height-foot'),
        easy('Bốn cạnh bên của chóp tứ giác đều có quan hệ nào?', ['Bằng nhau', 'Đôi một bằng nhau', 'Vuông góc nhau', 'Không có quan hệ'], 'Bằng nhau', 'equal-lateral-edges', 'Các cạnh bên của hình chóp đều bằng nhau.', 'equal-lateral-edges'),
        easy('Các mặt bên của chóp tứ giác đều là những hình gì?', ['Bốn tam giác cân bằng nhau', 'Bốn hình chữ nhật', 'Hai hình tròn', 'Bốn tam giác vuông bất kỳ'], 'Bốn tam giác cân bằng nhau', 'lateral-faces', 'Mặt bên của chóp đều là các tam giác cân bằng nhau.', 'lateral-face-shape'),
        easy('Đỉnh chóp là điểm chung của bao nhiêu mặt bên?', ['2 mặt', '3 mặt', '4 mặt', '5 mặt'], '4 mặt', 'apex', 'Cả bốn mặt bên cùng gặp nhau tại đỉnh chóp.', 'apex-face-count'),
        easy('Chân trung đoạn của chóp tứ giác đều nằm ở đâu trên cạnh đáy?', ['Trung điểm cạnh đáy', 'Một đỉnh đáy', 'Ngoài cạnh đáy', 'Tâm hình vuông'], 'Trung điểm cạnh đáy', 'slant-height', 'Trung đoạn là đường cao của mặt bên tam giác cân nên hạ tại trung điểm cạnh đáy.', 'slant-height-foot'),
        easy('Hình chóp tứ giác đều có bao nhiêu cạnh bên?', ['2 cạnh', '4 cạnh', '6 cạnh', '8 cạnh'], '4 cạnh', 'lateral-edges', 'Bốn cạnh bên nối đỉnh chóp với bốn đỉnh đáy.', 'lateral-edge-count'),
        hard('Chóp tứ giác đều có thể tích 432 cm³ và cạnh đáy 12 cm. Chiều cao là bao nhiêu?', ['6 cm', '8 cm', '9 cm', '12 cm'], '9 cm', 'inverse-height', '$h=3V:a^2=1\,296:144=9$ cm.', 'inverse-height'),
        hard('Chóp tứ giác đều cạnh đáy 10 cm, trung đoạn 13 cm. Diện tích toàn phần là bao nhiêu?', ['130 cm²', '230 cm²', '260 cm²', '360 cm²'], '360 cm²', 'total-area', '$S_{xq}=2ad=2\\times10\\times13=260\\,cm^2$; cộng đáy 100 cm² được 360 cm².', 'total-area'),
        hard('Cạnh đáy tăng gấp đôi, chiều cao giữ nguyên. Thể tích chóp tứ giác đều tăng bao nhiêu lần?', ['2 lần', '3 lần', '4 lần', '8 lần'], '4 lần', 'scale-volume', 'Diện tích đáy tăng $2^2=4$ lần nên thể tích cũng tăng bốn lần.', 'base-edge-scale'),
        hard('Một mô hình chóp cạnh đáy 8 cm, cao 9 cm. Ba mô hình như vậy có tổng thể tích bao nhiêu?', ['192 cm³', '384 cm³', '576 cm³', '1 728 cm³'], '576 cm³', 'multiple-volumes', 'Mỗi chóp có $V=\\frac13\\times8^2\\times9=192\\,cm^3$; ba chóp có 576 cm³.', 'multiple-pyramids'),
        hard('Chóp tứ giác đều có diện tích xung quanh 280 cm² và cạnh đáy 10 cm. Trung đoạn dài bao nhiêu?', ['7 cm', '10 cm', '14 cm', '28 cm'], '14 cm', 'inverse-slant-height', '$d=S_{xq}:(2a)=280:20=14$ cm.', 'inverse-slant-height'),
      ]
    case 'cylinder':
      return [
        easy('Trục của hình trụ nối hai điểm nào?', ['Hai tâm đáy', 'Hai điểm bất kỳ trên mặt cong', 'Một tâm với một điểm trên đường tròn', 'Hai điểm trên cùng đáy'], 'Hai tâm đáy', 'axis', 'Trục là đường thẳng qua tâm của hai đáy.', 'axis-centers'),
        easy('Chiều cao hình trụ biểu thị khoảng cách nào?', ['Khoảng cách giữa hai mặt phẳng đáy', 'Bán kính đáy', 'Chu vi đáy', 'Đường kính đáy'], 'Khoảng cách giữa hai mặt phẳng đáy', 'height', 'Hai đáy song song và chiều cao là khoảng cách vuông góc giữa chúng.', 'height-between-bases'),
        easy('Đường sinh của hình trụ có quan hệ nào với trục?', ['Song song', 'Vuông góc', 'Cắt nhau tại trung điểm', 'Trùng với bán kính'], 'Song song', 'generatrix', 'Các đường sinh thẳng song song với trục và có độ dài bằng chiều cao.', 'generatrix-parallel-axis'),
        easy('Hình khai triển của hình trụ gồm những hình nào?', ['Một hình chữ nhật và hai hình tròn', 'Một hình quạt và một hình tròn', 'Sáu hình vuông', 'Hai tam giác và ba hình chữ nhật'], 'Một hình chữ nhật và hai hình tròn', 'net', 'Mặt xung quanh trải phẳng thành hình chữ nhật, hai đáy là hai hình tròn.', 'net-parts'),
        easy('Hình trụ có bao nhiêu đỉnh?', ['0', '1', '2', '4'], '0', 'elements', 'Mặt cong của hình trụ không tạo ra đỉnh.', 'vertex-count'),
        easy('Hai mặt phẳng chứa hai đáy của hình trụ có quan hệ nào?', ['Song song', 'Vuông góc', 'Cắt nhau', 'Trùng nhau'], 'Song song', 'base-planes', 'Hai đáy tròn bằng nhau nằm trên hai mặt phẳng song song.', 'parallel-base-planes'),
        easy('Đường kính đáy hình trụ bằng bao nhiêu lần bán kính?', ['1 lần', '2 lần', '3 lần', '4 lần'], '2 lần', 'diameter', 'Đường kính của đường tròn đáy bằng $2R$.', 'diameter-radius'),
        easy('Chu vi một đáy hình trụ bán kính $R$ là bao nhiêu?', ['$\\pi R$', '$2\\pi R$', '$\\pi R^2$', '$4\\pi R^2$'], '$2\\pi R$', 'base-circumference', 'Đáy là đường tròn bán kính $R$ nên có chu vi $2\\pi R$.', 'base-circumference'),
        hard('Hình trụ có thể tích $900\\pi$ cm³ và bán kính 10 cm. Chiều cao là bao nhiêu?', ['6 cm', '9 cm', '10 cm', '18 cm'], '9 cm', 'inverse-height', '$h=900\\pi:(\\pi\\times10^2)=9$ cm.', 'inverse-height'),
        hard('Lon hình trụ kín có bán kính 5 cm, cao 12 cm. Diện tích toàn phần bằng bao nhiêu?', ['$120\\pi$ cm²', '$145\\pi$ cm²', '$170\\pi$ cm²', '$300\\pi$ cm²'], '$170\\pi$ cm²', 'total-area', '$S_{tp}=2\\pi Rh+2\\pi R^2=120\\pi+50\\pi=170\\pi\\,cm^2$.', 'closed-cylinder-area'),
        hard('Một ống hình trụ hở một đầu có bán kính 4 cm, cao 15 cm. Diện tích vật liệu bằng bao nhiêu?', ['$120\\pi$ cm²', '$136\\pi$ cm²', '$152\\pi$ cm²', '$240\\pi$ cm²'], '$136\\pi$ cm²', 'open-cylinder-area', 'Diện tích gồm mặt xung quanh $120\\pi$ và một đáy $16\\pi$, tổng $136\\pi$ cm².', 'open-cylinder-area'),
        hard('Bán kính tăng gấp đôi, chiều cao giảm còn một nửa. Thể tích hình trụ thay đổi thế nào?', ['Không đổi', 'Tăng 2 lần', 'Tăng 4 lần', 'Tăng 8 lần'], 'Tăng 2 lần', 'scale-volume', 'Hệ số thể tích là $2^2\\times\\frac12=2$.', 'mixed-scale'),
        hard('Bể hình trụ bán kính 0,5 m, cao 2 m. Lấy $\\pi=3,14$, bể chứa được bao nhiêu lít nước?', ['157 lít', '1 570 lít', '15 700 lít', '157 000 lít'], '1 570 lít', 'capacity-conversion', '$V=3,14\\times0,5^2\\times2=1,57\\,m^3=1\\,570$ lít.', 'capacity-litres'),
      ]
    case 'cone':
      return [
        easy('Trục của hình nón tròn xoay đi qua những điểm nào?', ['Đỉnh và tâm đáy', 'Hai điểm trên đường tròn đáy', 'Hai đỉnh', 'Trung điểm hai đường sinh'], 'Đỉnh và tâm đáy', 'axis', 'Trục là đường thẳng qua đỉnh và tâm của đáy tròn.', 'axis'),
        easy('Đường cao của hình nón vuông góc với mặt đáy tại đâu?', ['Tâm đáy', 'Một điểm bất kỳ trên đường tròn', 'Đỉnh nón', 'Ngoài hình'], 'Tâm đáy', 'height', 'Với hình nón tròn xoay, chân đường cao là tâm đáy.', 'height-foot'),
        easy('Các đường sinh của một hình nón tròn xoay có độ dài như thế nào?', ['Bằng nhau', 'Khác nhau', 'Bằng bán kính', 'Bằng đường kính'], 'Bằng nhau', 'generatrix', 'Mọi đường sinh từ đỉnh đến đường tròn đáy có cùng độ dài $l$.', 'equal-generatrices'),
        easy('Hình khai triển của hình nón gồm những phần nào?', ['Một hình quạt và một hình tròn', 'Một hình chữ nhật và hai hình tròn', 'Bốn tam giác', 'Sáu hình vuông'], 'Một hình quạt và một hình tròn', 'net', 'Hình quạt là mặt xung quanh, hình tròn là mặt đáy.', 'net-parts'),
        easy('Bán kính đáy hình nón là đoạn nào?', ['Từ tâm đáy đến một điểm trên đường tròn đáy', 'Từ đỉnh đến tâm đáy', 'Từ đỉnh đến đường tròn đáy', 'Nối hai điểm bất kỳ trên mặt cong'], 'Từ tâm đáy đến một điểm trên đường tròn đáy', 'radius', 'Bán kính nằm trong mặt đáy tròn.', 'base-radius'),
        easy('Trong hình nón tròn xoay, bán kính $R$, chiều cao $h$ và đường sinh $l$ tạo thành tam giác gì?', ['Tam giác vuông', 'Tam giác đều', 'Tam giác tù', 'Tam giác không xác định'], 'Tam giác vuông', 'axial-triangle', 'Chiều cao vuông góc với bán kính đáy, còn đường sinh là cạnh huyền.', 'radius-height-generatrix'),
        easy('Khi trải mặt xung quanh hình nón, độ dài cung của hình quạt bằng đại lượng nào?', ['Chu vi đáy', 'Diện tích đáy', 'Chiều cao', 'Đường kính của hình quạt'], 'Chu vi đáy', 'net', 'Cung của hình quạt ghép vừa khít với đường tròn đáy.', 'sector-arc'),
        hard('Hình nón có bán kính 9 cm và chiều cao 12 cm. Diện tích xung quanh bằng bao nhiêu?', ['$108\\pi$ cm²', '$135\\pi$ cm²', '$180\\pi$ cm²', '$225\\pi$ cm²'], '$135\\pi$ cm²', 'pythagorean-area', 'Đường sinh $l=\\sqrt{9^2+12^2}=15$ cm; $S_{xq}=\\pi\\times9\\times15=135\\pi$ cm².', 'pythagorean-lateral-area'),
        hard('Hình nón có thể tích $192\\pi$ cm³ và bán kính 8 cm. Chiều cao là bao nhiêu?', ['6 cm', '8 cm', '9 cm', '12 cm'], '9 cm', 'inverse-height', '$h=3V:(\\pi R^2)=576\\pi:(64\\pi)=9$ cm.', 'inverse-height'),
        hard('Một hình nón và một hình trụ cùng bán kính. Chiều cao hình nón gấp đôi chiều cao hình trụ. Thể tích nón bằng bao nhiêu thể tích trụ?', ['$\\frac13$', '$\\frac23$', '$\\frac32$', '2'], '$\\frac23$', 'volume-comparison', '$V_{nón}=\\frac13\\pi R^2(2h)=\\frac23\\pi R^2h=\\frac23V_{trụ}$.', 'cone-cylinder-comparison'),
      ]
    case 'sphere':
      return [
        easy('Hình cầu có bao nhiêu đỉnh và cạnh?', ['0 đỉnh, 0 cạnh', '1 đỉnh, 0 cạnh', '0 đỉnh, 1 cạnh', '2 đỉnh, 1 cạnh'], '0 đỉnh, 0 cạnh', 'elements', 'Mặt cầu cong liên tục nên không tạo đỉnh hay cạnh.', 'elements'),
        easy('Mặt phẳng đi qua tâm của hình cầu cắt hình cầu theo hình gì?', ['Hình tròn bán kính R', 'Hình tròn bán kính 2R', 'Hình vuông cạnh R', 'Tam giác đều'], 'Hình tròn bán kính R', 'great-circle', 'Mặt cắt qua tâm là hình tròn lớn có cùng bán kính với hình cầu.', 'great-circle-section'),
        easy('Đường kính của hình cầu có đặc điểm nào?', ['Hai đầu nằm trên mặt cầu và đi qua tâm', 'Chỉ có một đầu trên mặt cầu', 'Nằm hoàn toàn ngoài hình cầu', 'Luôn ngắn hơn bán kính'], 'Hai đầu nằm trên mặt cầu và đi qua tâm', 'diameter', 'Đường kính là dây cung đi qua tâm và dài $2R$.', 'diameter-definition'),
        easy('Hình cầu có bao nhiêu mặt phẳng?', ['0', '1', '2', 'Vô số'], '0', 'elements', 'Biên của hình cầu là một mặt cong, không có mặt phẳng.', 'flat-face-count'),
        easy('Bán kính hình cầu nối tâm với điểm nào?', ['Một điểm trên mặt cầu', 'Một điểm bất kỳ ngoài hình cầu', 'Tâm của một hình cầu khác', 'Một điểm trên mặt phẳng đáy'], 'Một điểm trên mặt cầu', 'radius', 'Theo định nghĩa, bán kính là đoạn từ tâm đến một điểm trên mặt cầu.', 'radius-endpoints'),
        easy('Mặt phẳng cắt hình cầu nhưng không đi qua tâm tạo ra hình tròn như thế nào so với hình tròn lớn?', ['Nhỏ hơn', 'Bằng nhau', 'Lớn hơn', 'Không tạo hình tròn'], 'Nhỏ hơn', 'cross-section', 'Hình tròn lớn chỉ xuất hiện khi mặt phẳng cắt đi qua tâm.', 'off-center-section'),
        hard('Quả cầu có đường kính 12 cm. Thể tích bằng bao nhiêu?', ['$144\\pi$ cm³', '$216\\pi$ cm³', '$288\\pi$ cm³', '$576\\pi$ cm³'], '$288\\pi$ cm³', 'diameter-volume', '$R=6$ cm nên $V=\\frac43\\pi\\times6^3=288\\pi$ cm³.', 'diameter-volume'),
        hard('Một khối cầu rỗng có bán kính ngoài 5 cm và bán kính trong 3 cm. Thể tích vật liệu bằng bao nhiêu?', ['$\\frac{98\\pi}{3}$ cm³', '$\\frac{196\\pi}{3}$ cm³', '$\\frac{392\\pi}{3}$ cm³', '$\\frac{500\\pi}{3}$ cm³'], '$\\frac{392\\pi}{3}$ cm³', 'spherical-shell-volume', '$V=\\frac43\\pi(5^3-3^3)=\\frac43\\pi\\times98=\\frac{392\\pi}{3}$ cm³.', 'spherical-shell-volume'),
        hard('Bán kính tăng 3 lần. Tỉ số giữa hệ số tăng thể tích và hệ số tăng diện tích là bao nhiêu?', ['1', '2', '3', '9'], '3', 'scale-comparison', 'Thể tích tăng $3^3=27$ lần, diện tích tăng $3^2=9$ lần; tỉ số là $27:9=3$.', 'scale-area-volume'),
      ]
  }

  return []
}

function choiceBlankPrompt(prompt: string): string {
  if (prompt.includes('[[blank]]')) return prompt

  const replacements: Array<[RegExp, string]> = [
    [/^Vì sao (.+?)[?.!]*$/i, '$1 vì [[blank]].'],
    [/^Biểu thức nào tính (.+?)[?.!]*$/i, '$1 được tính bằng [[blank]].'],
    [/\bcạnh dài bao nhiêu[?.!]*$/i, 'có cạnh dài [[blank]].'],
    [/\bđược tính thế nào[?.!]*$/i, 'được tính bằng [[blank]].'],
    [/\bbằng bao nhiêu thể tích (.+?)[?.!]*$/i, 'bằng [[blank]] thể tích $1.'],
    [/(\blà|\bbằng) bao nhiêu[?.!]*$/i, '$1 [[blank]].'],
    [/\blà gì[?.!]*$/i, 'là [[blank]].'],
    [/\blà[?.!]*$/i, 'là [[blank]].'],
    [/\bbằng[?.!]*$/i, 'bằng [[blank]].'],
    [/\bcông thức nào[?.!]*$/i, 'công thức [[blank]].'],
    [/\bđại lượng nào[?.!]*$/i, '[[blank]].'],
    [/\bđoạn nào trên hình[?.!]*$/i, 'đoạn [[blank]].'],
  ]

  for (const [pattern, replacement] of replacements) {
    if (pattern.test(prompt)) return prompt.replace(pattern, replacement)
  }

  return `${prompt.replace(/[?.!]+$/, '')} [[blank]].`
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
        calc(`Hình lập phương có cạnh ${a} cm. Diện tích xung quanh bằng bao nhiêu?`, numericOptions(sxq, 'cm²'), `${formatNumber(sxq)} cm²`, 'medium', 'calculation', 'sxq', `Áp dụng $S_{xq}=4a^2=4\\times ${a}^2=${sxq}\\,cm^2$.`, 'cube-sxq-direct')
        calc(`Hình lập phương có cạnh ${a} cm. Thể tích bằng bao nhiêu?`, numericOptions(volume, 'cm³'), `${formatNumber(volume)} cm³`, 'medium', 'calculation', 'volume', `Áp dụng $V=a^3=${a}^3=${volume}\\,cm^3$.`, 'cube-volume-direct')
      })
      ;[8, 27, 64, 125, 216].forEach((volume, index) => {
        const edge = Math.round(Math.cbrt(volume))
        calc(`Một hình lập phương có thể tích ${volume} cm³. Cạnh của hình là bao nhiêu?`, numericOptions(edge, 'cm'), `${edge} cm`, 'medium', 'calculation', 'inverse-edge', `V=a^3 nên cạnh là căn bậc ba của ${volume}, bằng ${edge} cm.`, 'cube-inverse-edge')
      })
      calc('Nếu cạnh hình lập phương tăng gấp đôi thì thể tích thay đổi thế nào?', ['Tăng 2 lần', 'Tăng 4 lần', 'Tăng 6 lần', 'Tăng 8 lần'], 'Tăng 8 lần', 'hard', 'reasoning', 'scale-volume', '$(2a)^3=8a^3$.', 'cube-scale-volume')
      calc('Nếu cạnh hình lập phương tăng gấp đôi thì diện tích xung quanh thay đổi thế nào?', ['Tăng 2 lần', 'Tăng 3 lần', 'Tăng 4 lần', 'Tăng 8 lần'], 'Tăng 4 lần', 'hard', 'reasoning', 'scale-area', '$4(2a)^2=4\\times 4a^2$, nên diện tích tăng bốn lần.', 'cube-scale-area')
      break
    }
    case 'rectangular_prism': {
      blankFormula('Thể tích hình hộp chữ nhật có kích thước $a,b,c$ là $V = [[blank]]$.', ['$a+b+c$', '$2(ab+bc+ac)$', '$abc$', '$4(a+b+c)$'], '$abc$', 'volume', 'Thể tích là tích của ba kích thước.')
      blankFormula('Diện tích xung quanh hình hộp chữ nhật là $S_{xq} = [[blank]]$.', ['$ab$', '$2c(a+b)$', '$2(ab+bc+ac)$', '$abc$'], '$2c(a+b)$', 'sxq', 'Diện tích xung quanh bằng chu vi đáy nhân chiều cao c.')
      blankFormula('Diện tích toàn phần hình hộp chữ nhật là $S_{tp} = [[blank]]$.', ['$2(ab+bc+ac)$', '$2c(a+b)$', '$abc$', '$a+b+c$'], '$2(ab+bc+ac)$', 'stp', 'Có ba cặp mặt đối diện bằng nhau.')
      blankFormula('Một mặt đáy có kích thước $a$ và $b$ nên diện tích đáy là [[blank]].', ['$a+b$', '$2(a+b)$', '$ab$', '$abc$'], '$ab$', 'base-area', 'Diện tích hình chữ nhật bằng dài nhân rộng.')
      ;Array.from({ length: 15 }, (_, index): [number, number, number] => [index + 2, index + 3, index + 4]).forEach(([a, b, c], index) => {
        const volume = a * b * c
        const sxq = 2 * (a + b) * c
        calc(`Hình hộp chữ nhật dài ${a} cm, rộng ${b} cm, cao ${c} cm. Thể tích là?`, numericOptions(volume, 'cm³'), `${volume} cm³`, 'medium', 'calculation', 'volume', `V=${a}\\times${b}\\times${c}=${volume}\\,cm^3$.`, 'rectangular-volume-direct', true)
        calc(`Hình hộp chữ nhật có đáy ${a} cm × ${b} cm và cao ${c} cm. Diện tích xung quanh là?`, numericOptions(sxq, 'cm²'), `${sxq} cm²`, 'medium', 'calculation', 'sxq', `S_{xq}=2(${a}+${b})\\times${c}=${sxq}\\,cm^2$.`, 'rectangular-sxq-direct')
      })
      calc('Một hình hộp chữ nhật có thể tích 120 cm³, dài 6 cm và rộng 5 cm. Chiều cao c là?', ['2 cm', '3 cm', '4 cm', '5 cm'], '4 cm', 'hard', 'calculation', 'inverse-height', 'c=V:(a\\times b)=120:(6\\times5)=4 cm.', 'rectangular-inverse-height')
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
        calc(`Lăng trụ đứng tam giác có diện tích đáy ${formatNumber(base)} cm² và chiều cao ${h} cm. Thể tích là?`, numericOptions(volume, 'cm³'), `${formatNumber(volume)} cm³`, 'medium', 'calculation', 'volume', `V=S_{đáy}\\times h=${formatNumber(base)}\\times${h}=${formatNumber(volume)}\\,cm^3$.`, 'triangular-prism-volume-direct', true)
        calc(`Tam giác đáy có đáy ${b} cm, cao ${t} cm. Diện tích đáy là?`, numericOptions(base, 'cm²'), `${formatNumber(base)} cm²`, 'medium', 'calculation', 'base-area', `S_{đáy}=\\frac{${b}\\times${t}}2=${formatNumber(base)}\\,cm^2$.`, 'triangular-prism-base-area-direct')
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
        calc(`Đáy lăng trụ là hình chữ nhật ${a} cm × ${b} cm, chiều cao ${h} cm. Thể tích là?`, numericOptions(volume, 'cm³'), `${volume} cm³`, 'medium', 'calculation', 'volume', `V=${a}\\times${b}\\times${h}=${volume}\\,cm^3$.`, 'quadrilateral-prism-volume-direct', true)
        calc(`Đáy hình chữ nhật ${a} cm × ${b} cm, chiều cao ${h} cm. Diện tích xung quanh là?`, numericOptions(sxq, 'cm²'), `${sxq} cm²`, 'medium', 'calculation', 'sxq', `S_{xq}=2(${a}+${b})\\times${h}=${sxq}\\,cm^2$.`, 'quadrilateral-prism-sxq-direct')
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
        calc(`Hình chóp tam giác có diện tích đáy ${base} cm² và chiều cao ${h} cm. Thể tích là?`, numericOptions(volume, 'cm³'), `${formatNumber(volume)} cm³`, 'medium', 'calculation', 'volume', `V=\\frac{1}{3}\\times${base}\\times${h}=${formatNumber(volume)}\\,cm^3$.`, 'triangular-pyramid-volume-direct', true)
      })
      ;Array.from({ length: 12 }, (_, index): [number, number] => [6 + index, 5 + index]).forEach(([halfPerimeter, slant], index) => {
        const sxq = halfPerimeter * slant
        calc(`Chóp tam giác đều có nửa chu vi đáy ${halfPerimeter} cm và trung đoạn ${slant} cm. Diện tích xung quanh là?`, numericOptions(sxq, 'cm²'), `${sxq} cm²`, 'medium', 'calculation', 'sxq', `S_{xq}=p\\times d=${halfPerimeter}\\times${slant}=${sxq}\\,cm^2$.`, 'triangular-pyramid-sxq-direct')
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
        calc(`Chóp tứ giác đều có cạnh đáy ${a} cm, chiều cao ${h} cm. Thể tích là?`, numericOptions(volume, 'cm³'), `${formatNumber(volume)} cm³`, 'medium', 'calculation', 'volume', `V=\\frac13\\times${a}^2\\times${h}=${formatNumber(volume)}\\,cm^3$.`, 'square-pyramid-volume-direct', true)
      })
      ;Array.from({ length: 12 }, (_, index): [number, number] => [4 + index, 5 + index]).forEach(([a, d], index) => {
        const sxq = 2 * a * d
        calc(`Chóp tứ giác đều có cạnh đáy ${a} cm và trung đoạn ${d} cm. Diện tích xung quanh là?`, numericOptions(sxq, 'cm²'), `${sxq} cm²`, 'medium', 'calculation', 'sxq', `S_{xq}=2a\\times d=2\\times${a}\\times${d}=${sxq}\\,cm^2$.`, 'square-pyramid-sxq-direct')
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
        calc(`Hình trụ có bán kính ${r} cm, chiều cao ${h} cm, lấy $\\pi=3,14$. Thể tích là?`, numericOptions(volume, 'cm³', Math.max(1, Math.round(volume * 0.12))), `${formatNumber(volume)} cm³`, 'medium', 'calculation', 'volume', `V=\\pi R^2h=3,14\\times${r}^2\\times${h}=${formatNumber(volume)}\\,cm^3$.`, 'cylinder-volume-direct', true)
        calc(`Hình trụ bán kính ${r} cm, cao ${h} cm, lấy $\\pi=3,14$. Diện tích xung quanh là?`, numericOptions(sxq, 'cm²', Math.max(1, Math.round(sxq * 0.12))), `${formatNumber(sxq)} cm²`, 'medium', 'calculation', 'sxq', `S_{xq}=2\\pi Rh=2\\times3,14\\times${r}\\times${h}=${formatNumber(sxq)}\\,cm^2$.`, 'cylinder-sxq-direct')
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
        calc(`Hình nón bán kính ${r} cm, cao ${h} cm, lấy $\\pi=3,14$. Thể tích là?`, numericOptions(volume, 'cm³', Math.max(1, Math.round(volume * 0.15))), `${formatNumber(volume)} cm³`, 'medium', 'calculation', 'volume', `V=\\frac13\\pi R^2h=\\frac13\\times3,14\\times${r}^2\\times${h}=${formatNumber(volume)}\\,cm^3$.`, 'cone-volume-direct', true)
        calc(`Hình nón bán kính ${r} cm, đường sinh ${l} cm, lấy $\\pi=3,14$. Diện tích xung quanh là?`, numericOptions(sxq, 'cm²', Math.max(1, Math.round(sxq * 0.12))), `${formatNumber(sxq)} cm²`, 'medium', 'calculation', 'sxq', `S_{xq}=\\pi Rl=3,14\\times${r}\\times${l}=${formatNumber(sxq)}\\,cm^2$.`, 'cone-sxq-direct')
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
        calc(`Hình cầu bán kính ${r} cm, lấy $\\pi=3,14$. Diện tích mặt cầu là?`, numericOptions(surface, 'cm²', Math.max(1, Math.round(surface * 0.12))), `${formatNumber(surface)} cm²`, 'medium', 'calculation', 'surface-area', `S=4\\pi R^2=4\\times3,14\\times${r}^2=${formatNumber(surface)}\\,cm^2$.`, 'sphere-surface-direct', true)
        calc(`Hình cầu bán kính ${r} cm, lấy $\\pi=3,14$. Thể tích là?`, numericOptions(volume, 'cm³', Math.max(1, Math.round(volume * 0.15))), `${formatNumber(volume)} cm³`, 'medium', 'calculation', 'volume', `V=\\frac43\\pi R^3=\\frac43\\times3,14\\times${r}^3=${formatNumber(volume)}\\,cm^3$.`, 'sphere-volume-direct')
      })
      calc('Nếu bán kính hình cầu tăng gấp đôi thì thể tích tăng bao nhiêu lần?', ['2 lần', '4 lần', '6 lần', '8 lần'], '8 lần', 'hard', 'reasoning', 'scale-radius', 'Bán kính có lũy thừa ba trong công thức thể tích.', 'sphere-scale-radius')
      break
    }
  }
  output.push(...supplementalCandidates(profile))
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
  function take(count: number, predicate: (question: CanonicalQuestion) => boolean) {
    const candidates = merged.filter((question) => !selected.has(question.id) && predicate(question))
    for (const question of candidates.slice(0, count)) selected.set(question.id, { ...question })
  }

  take(10, (question) => question.difficulty === 'hard')
  take(20, (question) => question.difficulty === 'easy')
  take(20, (question) => question.difficulty === 'medium')
  if (selected.size !== 50) {
    const available = (difficulty: QuestionDifficulty) => merged.filter((question) => question.difficulty === difficulty).length
    throw new Error(`${profile.key} could not satisfy the 20/20/10 difficulty blueprint (available: ${available('easy')}/${available('medium')}/${available('hard')}).`)
  }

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
    question.prompt = choiceBlankPrompt(question.prompt)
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

const BASE_CANONICAL_QUESTION_BANKS: Record<CoreLessonKey, readonly CanonicalQuestion[]> = {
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

const EXPANDED_QUESTION_BANKS: Record<CoreLessonKey, readonly CanonicalQuestion[]> = {
  cube: expandShapeQuestionBank('cube', BASE_CANONICAL_QUESTION_BANKS.cube),
  rectangular_prism: expandShapeQuestionBank('rectangular_prism', BASE_CANONICAL_QUESTION_BANKS.rectangular_prism),
  triangular_prism: expandShapeQuestionBank('triangular_prism', BASE_CANONICAL_QUESTION_BANKS.triangular_prism),
  quadrilateral_prism: expandShapeQuestionBank('quadrilateral_prism', BASE_CANONICAL_QUESTION_BANKS.quadrilateral_prism),
  triangular_pyramid: expandShapeQuestionBank('triangular_pyramid', BASE_CANONICAL_QUESTION_BANKS.triangular_pyramid),
  square_pyramid: expandShapeQuestionBank('square_pyramid', BASE_CANONICAL_QUESTION_BANKS.square_pyramid),
  cylinder: expandShapeQuestionBank('cylinder', BASE_CANONICAL_QUESTION_BANKS.cylinder),
  cone: expandShapeQuestionBank('cone', BASE_CANONICAL_QUESTION_BANKS.cone),
  sphere: expandShapeQuestionBank('sphere', BASE_CANONICAL_QUESTION_BANKS.sphere),
}

function disambiguateCrossShapePrompts(
  banks: Record<CoreLessonKey, readonly CanonicalQuestion[]>,
): Record<CoreLessonKey, readonly CanonicalQuestion[]> {
  const promptOccurrences = new Map<string, number>()
  const contexts: Record<QuestionVisualType, string[]> = {
    text: ['Trong chủ đề đang học', 'Khi ôn lại chủ đề này', 'Trong một bài toán cùng dạng'],
    svg: ['Dựa vào sơ đồ của bài học này', 'Quan sát kỹ các yếu tố trên sơ đồ', 'Khi đổi hướng nhìn của sơ đồ'],
    photo: ['Quan sát kỹ vật thể trong ảnh', 'Bỏ qua chi tiết trang trí của vật thể', 'Đối chiếu đường bao chính của vật thể'],
    mixed: ['Quan sát lần lượt các hình minh họa', 'So sánh đặc trưng của các lựa chọn', 'Đối chiếu bốn hình trước khi chọn'],
  }

  const result = {} as Record<CoreLessonKey, readonly CanonicalQuestion[]>
  for (const shapeKey of Object.keys(banks) as CoreLessonKey[]) {
    result[shapeKey] = banks[shapeKey].map((question) => {
      const occurrence = (promptOccurrences.get(question.prompt) ?? 0) + 1
      promptOccurrences.set(question.prompt, occurrence)
      if (occurrence === 1) return question
      const options = contexts[question.visualType ?? 'text']
      const context = options[(occurrence - 2) % options.length]!
      return {
        ...question,
        prompt: `${context}, ${question.prompt[0]!.toLocaleLowerCase('vi')}${question.prompt.slice(1)}`,
      }
    })
  }
  return result
}

export const CANONICAL_QUESTION_BANKS = disambiguateCrossShapePrompts(EXPANDED_QUESTION_BANKS)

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
  const isLegacyPublished = !question.isAiGenerated
    && ['existing_curated_bank', 'teacher_source_visual'].includes(question.sourceKind)
  const classification = (legacyTaxonomy as Record<string, { level: string; category: string; form?: string }>)[question.canonicalKey]
  if (isLegacyPublished && !classification) throw new Error(`Missing reviewed taxonomy for ${question.id}`)
  const answerSpec = classification && isLegacyPublished
    ? {
      ...question.answerSpec,
      teacherLevel: classification.level,
      teacherCategory: classification.category,
      teacherForm: classification.form ?? teacherCategoryLabel(question.shapeKey, classification.category),
    }
    : question.answerSpec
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
    answerSpec: answerSpec ? JSON.stringify(answerSpec) : null,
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

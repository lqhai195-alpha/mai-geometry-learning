import type { AssessmentQuestion } from './question'
import { selectCubeAssessment } from './cubeQuestionBank'
import { selectQuadrilateralPrismAssessment } from './quadrilateralPrismQuestionBank'
import { selectRectangularPrismAssessment } from './rectangularPrismQuestionBank'
import { selectTriangularPrismAssessment } from './triangularPrismQuestionBank'
import { selectTriangularPyramidAssessment } from './triangularPyramidQuestionBank'
import { selectSquarePyramidAssessment } from './squarePyramidQuestionBank'
import { selectCylinderAssessment } from './cylinderQuestionBank'
import { selectConeAssessment } from './coneQuestionBank'
import { selectSphereAssessment } from './sphereQuestionBank'

type CuratedLessonAssessmentSelector = (random?: () => number) => AssessmentQuestion[]

const CURATED_LESSON_ASSESSMENTS: Record<string, CuratedLessonAssessmentSelector> = {
  cube: selectCubeAssessment,
  rectangular_prism: selectRectangularPrismAssessment,
  triangular_prism: selectTriangularPrismAssessment,
  quadrilateral_prism: selectQuadrilateralPrismAssessment,
  triangular_pyramid: selectTriangularPyramidAssessment,
  square_pyramid: selectSquarePyramidAssessment,
  cylinder: selectCylinderAssessment,
  cone: selectConeAssessment,
  sphere: selectSphereAssessment,
}

export function selectCuratedLessonAssessment(
  shapeKey: string,
  random: () => number = Math.random,
): AssessmentQuestion[] | null {
  return CURATED_LESSON_ASSESSMENTS[shapeKey]?.(random) ?? null
}

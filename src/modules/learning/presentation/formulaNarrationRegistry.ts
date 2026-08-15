import type { CoreLessonKey } from '@/modules/curriculum/domain/lesson'
import { getCubeFormulaNarration } from './cubeFormulaNarration'
import { getRectangularPrismFormulaNarration } from './rectangularPrismFormulaNarration'
import { getTriangularPrismFormulaNarration } from './triangularPrismFormulaNarration'
import { getQuadrilateralPrismFormulaNarration } from './quadrilateralPrismFormulaNarration'
import { getTriangularPyramidFormulaNarration } from './triangularPyramidFormulaNarration'
import { getSquarePyramidFormulaNarration } from './squarePyramidFormulaNarration'
import { getCylinderFormulaNarration } from './cylinderFormulaNarration'
import { getConeFormulaNarration } from './coneFormulaNarration'
import { getSphereFormulaNarration } from './sphereFormulaNarration'

export interface FormulaNarrationEntry {
  id: string
  speechText: string
  audioSrc: string
}

const providers: Partial<Record<CoreLessonKey, (id: string) => FormulaNarrationEntry | null>> = {
  cube: getCubeFormulaNarration,
  rectangular_prism: getRectangularPrismFormulaNarration,
  triangular_prism: getTriangularPrismFormulaNarration,
  quadrilateral_prism: getQuadrilateralPrismFormulaNarration,
  triangular_pyramid: getTriangularPyramidFormulaNarration,
  square_pyramid: getSquarePyramidFormulaNarration,
  cylinder: getCylinderFormulaNarration,
  cone: getConeFormulaNarration,
  sphere: getSphereFormulaNarration,
}

export function getLessonFormulaNarration(lessonKey: CoreLessonKey, formulaId: string): FormulaNarrationEntry | null {
  return providers[lessonKey]?.(formulaId) ?? null
}

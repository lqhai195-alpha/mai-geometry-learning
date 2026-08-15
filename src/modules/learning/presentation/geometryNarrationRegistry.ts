import type { CoreLessonKey } from '@/modules/curriculum/domain/lesson'
import type { GeometryTargetType } from '@/components/student/geometry/viewerContract'
import { displayCubeLabel, getCubeNarration } from './cubeNarration'
import { displayRectangularPrismLabel, getRectangularPrismNarration } from './rectangularPrismNarration'
import { displayTriangularPrismLabel, getTriangularPrismNarration } from './triangularPrismNarration'
import { displayQuadrilateralPrismLabel, getQuadrilateralPrismNarration } from './quadrilateralPrismNarration'
import { displayTriangularPyramidLabel, getTriangularPyramidNarration } from './triangularPyramidNarration'
import { displaySquarePyramidLabel, getSquarePyramidNarration } from './squarePyramidNarration'
import { displayCylinderLabel, getCylinderNarration } from './cylinderNarration'
import { displayConeLabel, getConeNarration } from './coneNarration'
import { displaySphereLabel, getSphereNarration } from './sphereNarration'

export interface GeometryNarrationEntry {
  id: string
  type: GeometryTargetType
  displayLabel: string
  displayText: string
  speechText: string
  audioSrc: string
}

type GeometryNarrationProvider = {
  get: (id: string, type: GeometryTargetType) => GeometryNarrationEntry | null
  displayLabel: (id: string) => string
}

const providers: Partial<Record<CoreLessonKey, GeometryNarrationProvider>> = {
  cube: { get: getCubeNarration, displayLabel: displayCubeLabel },
  rectangular_prism: { get: getRectangularPrismNarration, displayLabel: displayRectangularPrismLabel },
  triangular_prism: { get: getTriangularPrismNarration, displayLabel: displayTriangularPrismLabel },
  quadrilateral_prism: { get: getQuadrilateralPrismNarration, displayLabel: displayQuadrilateralPrismLabel },
  triangular_pyramid: { get: getTriangularPyramidNarration, displayLabel: displayTriangularPyramidLabel },
  square_pyramid: { get: getSquarePyramidNarration, displayLabel: displaySquarePyramidLabel },
  cylinder: { get: getCylinderNarration, displayLabel: displayCylinderLabel },
  cone: { get: getConeNarration, displayLabel: displayConeLabel },
  sphere: { get: getSphereNarration, displayLabel: displaySphereLabel },
}

export function getLessonGeometryNarration(lessonKey: CoreLessonKey, id: string, type: GeometryTargetType): GeometryNarrationEntry | null {
  return providers[lessonKey]?.get(id, type) ?? null
}

export function displayLessonGeometryLabel(lessonKey: CoreLessonKey, id: string): string {
  return providers[lessonKey]?.displayLabel(id) ?? id.replace(/([A-Z])1/g, '$1′')
}

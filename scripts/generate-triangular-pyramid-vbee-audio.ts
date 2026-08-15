import { generateVbeeLessonAudio } from './lib/generate-vbee-lesson-audio'
import {
  TRIANGULAR_PYRAMID_NARRATIONS,
  TRIANGULAR_PYRAMID_NARRATION_REVISION,
} from '../src/modules/learning/presentation/triangularPyramidNarration'
import {
  TRIANGULAR_PYRAMID_FORMULA_NARRATIONS,
  TRIANGULAR_PYRAMID_FORMULA_NARRATION_REVISION,
} from '../src/modules/learning/presentation/triangularPyramidFormulaNarration'

await generateVbeeLessonAudio({
  lessonKey: 'triangular_pyramid',
  narrationRevision: TRIANGULAR_PYRAMID_NARRATION_REVISION,
  formulaRevision: TRIANGULAR_PYRAMID_FORMULA_NARRATION_REVISION,
  narrations: TRIANGULAR_PYRAMID_NARRATIONS,
  formulas: TRIANGULAR_PYRAMID_FORMULA_NARRATIONS,
})

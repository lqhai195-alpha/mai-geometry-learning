import { generateVbeeLessonAudio } from './lib/generate-vbee-lesson-audio'
import {
  SQUARE_PYRAMID_NARRATIONS,
  SQUARE_PYRAMID_NARRATION_REVISION,
} from '../src/modules/learning/presentation/squarePyramidNarration'
import {
  SQUARE_PYRAMID_FORMULA_NARRATIONS,
  SQUARE_PYRAMID_FORMULA_NARRATION_REVISION,
} from '../src/modules/learning/presentation/squarePyramidFormulaNarration'

await generateVbeeLessonAudio({
  lessonKey: 'square_pyramid',
  narrationRevision: SQUARE_PYRAMID_NARRATION_REVISION,
  formulaRevision: SQUARE_PYRAMID_FORMULA_NARRATION_REVISION,
  narrations: SQUARE_PYRAMID_NARRATIONS,
  formulas: SQUARE_PYRAMID_FORMULA_NARRATIONS,
})

import { generateVbeeLessonAudio } from './lib/generate-vbee-lesson-audio'
import {
  CYLINDER_NARRATIONS,
  CYLINDER_NARRATION_REVISION,
} from '../src/modules/learning/presentation/cylinderNarration'
import {
  CYLINDER_FORMULA_NARRATIONS,
  CYLINDER_FORMULA_NARRATION_REVISION,
} from '../src/modules/learning/presentation/cylinderFormulaNarration'

await generateVbeeLessonAudio({
  lessonKey: 'cylinder',
  narrationRevision: CYLINDER_NARRATION_REVISION,
  formulaRevision: CYLINDER_FORMULA_NARRATION_REVISION,
  narrations: CYLINDER_NARRATIONS,
  formulas: CYLINDER_FORMULA_NARRATIONS,
})

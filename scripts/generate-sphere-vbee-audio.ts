import { generateVbeeLessonAudio } from './lib/generate-vbee-lesson-audio'
import {
  SPHERE_NARRATIONS,
  SPHERE_NARRATION_REVISION,
} from '../src/modules/learning/presentation/sphereNarration'
import {
  SPHERE_FORMULA_NARRATIONS,
  SPHERE_FORMULA_NARRATION_REVISION,
} from '../src/modules/learning/presentation/sphereFormulaNarration'

await generateVbeeLessonAudio({
  lessonKey: 'sphere',
  narrationRevision: SPHERE_NARRATION_REVISION,
  formulaRevision: SPHERE_FORMULA_NARRATION_REVISION,
  narrations: SPHERE_NARRATIONS,
  formulas: SPHERE_FORMULA_NARRATIONS,
})

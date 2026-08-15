import { generateVbeeLessonAudio } from './lib/generate-vbee-lesson-audio'
import {
  CONE_NARRATIONS,
  CONE_NARRATION_REVISION,
} from '../src/modules/learning/presentation/coneNarration'
import {
  CONE_FORMULA_NARRATIONS,
  CONE_FORMULA_NARRATION_REVISION,
} from '../src/modules/learning/presentation/coneFormulaNarration'

await generateVbeeLessonAudio({
  lessonKey: 'cone',
  narrationRevision: CONE_NARRATION_REVISION,
  formulaRevision: CONE_FORMULA_NARRATION_REVISION,
  narrations: CONE_NARRATIONS,
  formulas: CONE_FORMULA_NARRATIONS,
})

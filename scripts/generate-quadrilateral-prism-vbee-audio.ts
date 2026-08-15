import { generateVbeeLessonAudio } from './lib/generate-vbee-lesson-audio'
import {
  QUADRILATERAL_PRISM_NARRATIONS,
  QUADRILATERAL_PRISM_NARRATION_REVISION,
} from '../src/modules/learning/presentation/quadrilateralPrismNarration'
import {
  QUADRILATERAL_PRISM_FORMULA_NARRATIONS,
  QUADRILATERAL_PRISM_FORMULA_NARRATION_REVISION,
} from '../src/modules/learning/presentation/quadrilateralPrismFormulaNarration'

await generateVbeeLessonAudio({
  lessonKey: 'quadrilateral_prism',
  narrationRevision: QUADRILATERAL_PRISM_NARRATION_REVISION,
  formulaRevision: QUADRILATERAL_PRISM_FORMULA_NARRATION_REVISION,
  narrations: QUADRILATERAL_PRISM_NARRATIONS,
  formulas: QUADRILATERAL_PRISM_FORMULA_NARRATIONS,
})

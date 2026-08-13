import type { VirtualExperiment } from './types'

export const QUADRILATERAL_PRISM_VOLUME_EXPERIMENT: VirtualExperiment = {
  type: 'quadrilateral_prism_volume',
  shapeName: 'Lăng trụ đứng tứ giác',
  frames: [
    {
      time: 0,
      narration: 'Lăng trụ đứng tứ giác có hai đáy là hai tứ giác bằng nhau và song song.',
      waterLevel: 0,
      highlightFaces: ['ABCD', 'A1B1C1D1'],
    },
    {
      time: 0.3,
      narration: 'Mỗi lớp cắt song song với đáy đều có cùng diện tích Sđáy.',
      waterLevel: 0.35,
      showFormula: 'S_{lớp} = S_{đáy}',
      highlightFaces: ['ABCD'],
    },
    {
      time: 0.65,
      narration: 'Các lớp bằng nhau được xếp liên tục theo chiều cao h.',
      waterLevel: 0.75,
      highlightEdges: ['AA1', 'BB1', 'CC1', 'DD1'],
    },
    {
      time: 1,
      narration: 'Vì vậy thể tích bằng diện tích đáy nhân chiều cao.',
      waterLevel: 1,
      showFormula: 'V = S_{đáy}h',
      highlightFaces: ['ABCD', 'A1B1C1D1'],
      highlightEdges: ['AA1', 'BB1', 'CC1', 'DD1'],
    },
  ],
  finalFormula: 'V = Sđáy × h',
  finalFormulaLatex: 'V = S_{đáy}h',
}

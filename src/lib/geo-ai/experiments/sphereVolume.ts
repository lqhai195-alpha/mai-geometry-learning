/**
 * Hình thành V = (4/3)πR³ bằng thí nghiệm trong tài liệu lớp 9:
 * hình cầu nằm khít trong cốc hình trụ bán kính R, cao 2R. Sau khi đổ đầy
 * nước và nhấc hình cầu ra, cột nước còn lại cao 1/3 cốc. Vì vậy hình cầu
 * chiếm 2/3 thể tích hình trụ ngoại tiếp.
 *
 * O, A, B, M và các đoạn OM, AB là mốc giảng dạy, không phải đỉnh/cạnh đa diện.
 */

import type { VirtualExperiment } from './types'

export const SPHERE_VOLUME_EXPERIMENT: VirtualExperiment = {
  type: 'sphere_volume',
  shapeName: 'Hình cầu',
  frames: [
    {
      time: 0,
      narration: 'Đặt hình cầu bán kính R nằm khít trong cốc hình trụ bán kính R, chiều cao 2R.',
      waterLevel: 0,
      highlightVertices: ['O', 'A', 'B', 'M'],
      highlightEdges: ['OM', 'AB'],
      highlightFaces: ['sphere'],
    },
    {
      time: 0.2,
      narration: 'Giữ hình cầu trong cốc rồi đổ nước đầy đến miệng cốc.',
      waterLevel: 1,
      showFormula: 'V_{trụ} = \\pi R^2 \\times 2R',
      highlightVertices: ['O'],
      highlightEdges: ['OM'],
      highlightFaces: ['sphere'],
    },
    {
      time: 0.4,
      narration: 'Nhấc hình cầu ra; cột nước còn lại cao bằng một phần ba chiều cao cốc.',
      waterLevel: 0.33,
      showFormula: 'V_{nước} = \\frac{1}{3}V_{trụ}',
      highlightVertices: ['O'],
      highlightFaces: ['sphere'],
    },
    {
      time: 0.6,
      narration: 'Phần thể tích hình cầu chiếm bằng hai phần ba thể tích hình trụ ngoại tiếp.',
      waterLevel: 0.33,
      showFormula: 'V_{cầu} = \\frac{2}{3}V_{trụ}',
      highlightVertices: ['O'],
      highlightFaces: ['sphere'],
    },
    {
      time: 0.8,
      narration: 'Thay thể tích hình trụ bằng hai pi R lập phương rồi rút gọn.',
      waterLevel: 0.33,
      showFormula: 'V = \\frac{2}{3} \\times 2\\pi R^3',
      highlightVertices: ['O'],
      highlightFaces: ['sphere'],
    },
    {
      time: 1,
      narration: 'Vậy thể tích hình cầu V bằng bốn phần ba pi R lập phương.',
      waterLevel: 0.33,
      showFormula: 'V = \\frac{4}{3}\\pi R^3',
      highlightVertices: ['O'],
      highlightFaces: ['sphere'],
    },
  ],
  finalFormula: 'V = (4/3)πR³',
  finalFormulaLatex: 'V = \\frac{4}{3}\\pi R^3',
}

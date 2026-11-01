import reviewed from '../../../../data/teacher-docx-reviewed-2026-11-01.json'
import type { CanonicalQuestion } from './canonicalQuestionBank'

export const TEACHER_DOCX_REVIEWED_SOURCE = reviewed

type Correction = {
  prompt: string
  options: [string, string, string] | [string, string, string, string]
  answerLetter: 'A' | 'B' | 'C' | 'D'
  explanation: string
  asset?: { src: string; alt: string; sha256: string }
  practiceTopicCode?: CanonicalQuestion['practiceTopicCode']
  categoryCode?: 'elements' | 'surface_area' | 'volume'
  semanticCategoryCode?: 'elements' | 'surface_area' | 'volume'
  ownerCorrectionSha256?: string
}

const corrections: Record<string, Correction> = {
  'cube-005': {
    prompt: 'Cho hình lập phương ABCD.MNPQ. Khẳng định nào sau đây sai?',
    options: [
      'Hình lập phương có 8 đường chéo AQ; CQ; DM; DB; AN; MB; BP; CN.',
      'Hình lập phương có hai đáy là ABCD; MNPQ.',
      'Hình lập phương có 4 mặt bên là AMNB; BCPN; CDQP; AMQD.',
      'AQ = BP = DM = CN.',
    ],
    answerLetter: 'A',
    explanation: 'Hình lập phương chỉ có 4 đường chéo khối: AP, BQ, CM, DN. Các đoạn liệt kê ở A là đường chéo mặt, nên khẳng định có 8 đường chéo của hình lập phương là sai.',
    asset: { src: '/images/question-bank/teacher-docx/cube-abcd-mnpq-square-reviewed.png', alt: 'Hình lập phương ABCD.MNPQ với đúng tám nhãn đỉnh như ảnh chủ sở hữu gửi', sha256: '6e8ddd35b91c58236378226c68d577fadb1d688b7b225865c65b828a7530eb75' },
    ownerCorrectionSha256: '852404c1f72ad0bafcd36fff1f7e6844fea7d14814042f7ec17913a9efa13cb0',
  },
  'cube-004': {
    prompt: 'Cho hình lập phương ABCD.MNPQ, biết DQ = 4 cm. Khẳng định nào sau đây đúng?',
    options: ['NB = 4 cm', 'CB = 5 cm', 'AB = 6 cm', 'NP = 7 cm'],
    answerLetter: 'A',
    explanation: 'Các cạnh của hình lập phương đều bằng nhau, nên NB = DQ = 4 cm.',
    asset: { src: '/images/question-bank/teacher-docx/cube-abcd-mnpq-square-reviewed.png', alt: 'Hình lập phương ABCD.MNPQ với tám nhãn đỉnh', sha256: '6e8ddd35b91c58236378226c68d577fadb1d688b7b225865c65b828a7530eb75' },
  },
  'cube-025': {
    prompt: 'Một bồn trồng rau dạng hình lập phương không có nắp, cạnh 0,8 m. Diện tích cần sơn của bốn mặt bên phía ngoài là:',
    options: ['2,56 m²', '5,12 m²', '5,12 dm²', '3,2 m²'],
    answerLetter: 'A',
    explanation: 'Diện tích bốn mặt bên là 4 × 0,8² = 2,56 m².',
    practiceTopicCode: 'real_world',
  },
  'cube-002': {
    prompt: 'Các đường chéo của hình lập phương EFGH.ABCD là:',
    options: ['AD; BC; EH; HG', 'FE; HB; AG; DF', 'HB; AG; FD; EC', 'AE; BF; HD; AB'],
    answerLetter: 'C',
    explanation: 'Bốn đường chéo khối nối hai đỉnh đối diện không cùng nằm trên một mặt là HB, AG, FD và EC.',
    asset: { src: '/images/question-bank/teacher-docx/cube-002-reviewed.png', alt: 'Hình lập phương EFGH.ABCD có đủ tám nhãn đỉnh', sha256: '4765e3f096c27031ced929cf98cd4188313a380435c84057377234b6f6db8668' },
  },
  'cube-007': {
    prompt: 'Các đường chéo của hình lập phương EFGH.ABCD là:',
    options: ['AD; BC; EH; HG', 'FE; HB; AG; DF', 'HB; EC; FD; AG', 'AE; BF; HD; AB'],
    answerLetter: 'C',
    explanation: 'Bốn đường chéo khối là HB, EC, FD và AG.',
    asset: { src: '/images/question-bank/teacher-docx/cube-002-reviewed.png', alt: 'Hình lập phương EFGH.ABCD có đủ tám nhãn đỉnh', sha256: '4765e3f096c27031ced929cf98cd4188313a380435c84057377234b6f6db8668' },
  },
  'cube-009': {
    prompt: 'Cho hình lập phương ABCD.MNPQ, biết AB = 6 cm. Khẳng định nào sau đây đúng?',
    options: ['QP = 6 cm', 'CB = 3 cm', 'NB = 12 cm', 'NP = 18 cm'],
    answerLetter: 'A',
    explanation: 'Mọi cạnh của hình lập phương đều bằng nhau, nên QP = AB = 6 cm.',
    asset: { src: '/images/question-bank/teacher-docx/cube-abcd-mnpq-square-reviewed.png', alt: 'Hình lập phương ABCD.MNPQ với tám nhãn đỉnh', sha256: '6e8ddd35b91c58236378226c68d577fadb1d688b7b225865c65b828a7530eb75' },
  },
  'cube-012': {
    prompt: 'Cho hình lập phương ABCD.MNPQ. Các cạnh của mặt đáy MNPQ là:',
    options: ['AN; BQ; PD; MC', 'AB; BC; CD; DA', 'AM; NB; DQ; PC', 'MN; NP; PQ; QM'],
    answerLetter: 'D',
    explanation: 'Bốn cạnh liên tiếp của mặt đáy MNPQ là MN, NP, PQ và QM.',
    asset: { src: '/images/question-bank/teacher-docx/cube-abcd-mnpq-square-reviewed.png', alt: 'Hình lập phương ABCD.MNPQ với tám nhãn đỉnh', sha256: '6e8ddd35b91c58236378226c68d577fadb1d688b7b225865c65b828a7530eb75' },
  },
  'cube-013': {
    prompt: 'Cho hình lập phương có các đỉnh ký hiệu như hình vẽ. Chọn câu đúng:',
    options: ['Hai đáy là ABFE và BDGF', 'Có bốn mặt bên là ABFE; BFGC; ABCD; DHEA', 'Có bốn đường chéo AG; FC; BH; DE', 'AG = BH = FG = EH'],
    answerLetter: 'C',
    explanation: 'Theo hình vẽ, AG, FC, BH và DE nối bốn cặp đỉnh đối diện của khối lập phương. FG và EH là cạnh nên D sai.',
    asset: { src: '/images/question-bank/teacher-docx/cube-013-reviewed.png', alt: 'Hình lập phương với vị trí đỉnh A, B, C, D, E, F, G, H đúng theo ảnh Word', sha256: '0027275745edaa460acc12e2d84f6fcf9cfa85243e981c277877793c020361d5' },
  },
  'cube-014': {
    prompt: 'Cho hình lập phương ABCD.MNPQ. Các cạnh bên của hình lập phương này là:',
    options: ['BC, AD, NA, QA', 'AM, BN, DQ, CP', 'AM, NA, NB, CP', 'BD, AQ, CQ, AD'],
    answerLetter: 'B',
    explanation: 'Bốn cạnh bên nối hai mặt đáy tương ứng là AM, BN, CP và DQ.',
    asset: { src: '/images/question-bank/teacher-docx/cube-abcd-mnpq-square-reviewed.png', alt: 'Hình lập phương ABCD.MNPQ với tám nhãn đỉnh', sha256: '6e8ddd35b91c58236378226c68d577fadb1d688b7b225865c65b828a7530eb75' },
  },
  'rectangular_prism-002': {
    prompt: 'Các đường chéo của hình hộp chữ nhật ABCD.MNPQ là:',
    options: ['AN; PQ; PD; MC', 'AP; BQ; ND; CM', 'AP; MB; DN; QC', 'AN; BQ; ND; AP'],
    answerLetter: 'B',
    explanation: 'Bốn đường chéo khối là AP, BQ, ND và CM.',
    asset: { src: '/images/question-bank/teacher-docx/cube-014-reviewed.png', alt: 'Hình hộp chữ nhật ABCD.MNPQ với tám nhãn đỉnh', sha256: 'db9b0fcae0fbcfe5cc3e85c853830782102e1f4f688460c23b2751eff5d5816c' },
  },
  'rectangular_prism-007': {
    prompt: 'Các đường chéo của hình hộp chữ nhật EFGH.ABCD là:',
    options: ['AD; BC; EH; HG', 'FE; HB; AG; DF', 'HB; GA; FD; EC', 'AE; BF; HD; AB'],
    answerLetter: 'C',
    explanation: 'Bốn đường chéo khối là HB, GA, FD và EC.',
    asset: { src: '/images/question-bank/teacher-docx/cube-002-reviewed.png', alt: 'Hình hộp chữ nhật EFGH.ABCD với tám nhãn đỉnh', sha256: '4765e3f096c27031ced929cf98cd4188313a380435c84057377234b6f6db8668' },
  },
  'rectangular_prism-020': {
    prompt: 'Một bể cá dạng hình hộp chữ nhật có chiều dài đáy 30 dm, chiều rộng đáy 20 dm và chiều cao 15 dm. Diện tích xung quanh của bể cá là:',
    options: ['15 m²', '15 dm²', '15 000 cm²', '15 000 dm²'],
    answerLetter: 'A',
    explanation: 'Sxq = 2 × (30 + 20) × 15 = 1 500 dm² = 15 m².',
    asset: { src: '/images/question-bank/teacher-docx/rectangular-prism-020-reviewed.png', alt: 'Bể cá dạng hình hộp chữ nhật có nước và năm con cá', sha256: '10b3c5f3d6c5fe76973867fa1fd0014e7f1d108d4f5d66a47283bc9246f31e2e' },
  },
  'rectangular_prism-024': {
    prompt: 'Một bồn trồng rau hình hộp chữ nhật không nắp, dài 2 m, rộng 1,2 m, cao 0,8 m. Diện tích cần sơn của bốn mặt bên phía ngoài là:',
    options: ['2,56 m²', '5,12 m²', '5,12 dm²', '3,2 m²'],
    answerLetter: 'B',
    explanation: 'Diện tích xung quanh là 2 × (2 + 1,2) × 0,8 = 5,12 m².',
    practiceTopicCode: 'real_world',
  },
  'rectangular_prism-032': {
    prompt: 'Một hộp bút dạng hình hộp chữ nhật có thân vải màu xanh, chiều dài 32 cm; mặt đáy hình vuông cạnh 6 cm màu đỏ. Tính thể tích hộp bút.',
    options: ['1 152 cm³', '768 cm³', '384 cm³', '2 304 cm³'],
    answerLetter: 'A',
    explanation: 'Thể tích bằng diện tích đáy nhân chiều dài: 6² × 32 = 1 152 cm³.',
    asset: { src: '/images/question-bank/teacher-docx/rectangular-prism-032-reviewed.png', alt: 'Hộp bút hình hộp chữ nhật thân xanh, mặt đầu đỏ', sha256: '683dfd2223f859a8f03aa2f336f027ad6318e47b0d1217a8e830bad145471e36' },
  },
  'triangular_prism-005': {
    prompt: 'Chọn khẳng định đúng về lăng trụ đứng tam giác:',
    options: ['Các mặt bên là tam giác', 'Các mặt bên là hình thang cân', 'Các mặt đáy là tứ giác', 'Các mặt đáy là tam giác'],
    answerLetter: 'D',
    explanation: 'Lăng trụ đứng tam giác có hai mặt đáy là các tam giác bằng nhau.',
  },
  'triangular_prism-017': {
    prompt: 'Tính diện tích xung quanh của hình lăng trụ đứng tam giác dưới đây, biết AB = AC.',
    options: ['2 640 cm²', '2 640 cm³', '682 cm²', '836 cm³'],
    answerLetter: 'C',
    explanation: 'AB = AC = 8 cm, BC = 15 cm nên chu vi đáy là 8 + 8 + 15 = 31 cm. Diện tích xung quanh là 31 × 22 = 682 cm².',
    asset: { src: '/images/question-bank/teacher-docx/triangular-prism-017-reviewed.png', alt: 'Lăng trụ tam giác với AB 8 cm, BC 15 cm và chiều dài 22 cm', sha256: '2734ec18c47f7b5a48aab248546b097c76cccd377855fe9272109201a131ba51' },
  },
  'triangular_prism-019': {
    prompt: 'Lăng trụ đứng có diện tích xung quanh 336 cm² và chiều cao 14 cm. Chu vi đáy của lăng trụ bằng bao nhiêu?',
    options: ['12 cm', '24 cm', '36 cm', '48 cm'],
    answerLetter: 'B',
    explanation: 'Chu vi đáy bằng diện tích xung quanh chia chiều cao: 336 : 14 = 24 cm.',
    practiceTopicCode: 'inverse_calculation',
  },
  'triangular_prism-024': {
    prompt: 'Khối gỗ hình lăng trụ đứng tam giác vuông có ba cạnh đáy 6 cm, 8 cm, 10 cm và chiều cao 15 cm. Diện tích xung quanh của khối gỗ bằng bao nhiêu?',
    options: ['180 cm²', '360 cm²', '240 cm²', '720 cm²'],
    answerLetter: 'B',
    explanation: 'Chu vi đáy là 6 + 8 + 10 = 24 cm, nên diện tích xung quanh là 24 × 15 = 360 cm².',
  },
  'triangular_prism-030': {
    prompt: 'Một gian phòng dạng lăng trụ đứng tam giác, đáy là tam giác vuông có các cạnh 6 m, 8 m, 10 m; chiều cao phòng 4 m. Sơn các mặt bên, trừ 12 m² diện tích cửa, với đơn giá 50 000 đồng/m². Tổng chi phí là:',
    options: ['4 200 000 đồng', '4 800 000 đồng', '5 100 000 đồng', '3 900 000 đồng'],
    answerLetter: 'A',
    explanation: 'Diện tích các mặt bên là (6 + 8 + 10) × 4 = 96 m². Trừ 12 m² cửa còn 84 m²; chi phí là 84 × 50 000 = 4 200 000 đồng.',
    practiceTopicCode: 'real_world',
  },
  'triangular_prism-037': {
    prompt: 'Tính thể tích lăng trụ đứng tam giác có đáy vuông với hai cạnh góc vuông 14 cm và 16 cm, chiều cao lăng trụ 20 cm.',
    options: ['4 480 cm³', '2 240 cm³', '8 860 cm³', '8 960 cm³'],
    answerLetter: 'B',
    explanation: 'Diện tích đáy là (14 × 16)/2 = 112 cm², nên thể tích là 112 × 20 = 2 240 cm³.',
    asset: { src: '/images/question-bank/teacher-docx/triangular-prism-037-reviewed.png', alt: 'Lăng trụ tam giác vuông có cạnh đáy 14 cm, 16 cm và chiều cao 20 cm', sha256: 'd0f7c08a81620733e582e513f894dbbc36e8a8575d2f470db7cc25400e7bf5bf' },
  },
  'quadrilateral_prism-003': {
    prompt: 'Hai mặt đáy của hình lăng trụ đứng tứ giác có quan hệ gì?',
    options: ['Cắt nhau', 'Trùng nhau', 'Vuông góc', 'Song song'],
    answerLetter: 'D',
    explanation: 'Theo định nghĩa lăng trụ, hai mặt đáy bằng nhau và song song.',
  },
  'quadrilateral_prism-005': {
    prompt: 'Chọn khẳng định đúng về lăng trụ đứng tứ giác:',
    options: ['Các mặt bên là tam giác', 'Các mặt bên là hình thang cân', 'Các mặt đáy là tứ giác', 'Các mặt đáy là tam giác'],
    answerLetter: 'C',
    explanation: 'Lăng trụ đứng tứ giác có hai mặt đáy là các tứ giác bằng nhau.',
  },
  'quadrilateral_prism-011': {
    prompt: 'Các cạnh của mặt đáy ABCD của lăng trụ đứng tứ giác ABCD.A’B’C’D’ dưới đây là:',
    options: ['AC; BB’; CA; DD’', 'A’B; BB’; CC’; CD', 'AA’; BB’; AB; CD', 'AB; AD; BC; CD'],
    answerLetter: 'D',
    explanation: 'Bốn cạnh của mặt đáy ABCD là AB, BC, CD và DA.',
    asset: { src: '/images/question-bank/teacher-docx/quadrilateral-prism-011-reviewed.png', alt: 'Lăng trụ đứng tứ giác ABCD.A’B’C’D’ có đủ nhãn đỉnh', sha256: '2a5b31ddf28e5ce0d833a85629f58bb6d14a5f2f4048149091fe5231d953eb03' },
  },
  'quadrilateral_prism-019': {
    prompt: 'Lăng trụ đứng tứ giác có diện tích xung quanh 336 cm² và chiều cao 7 cm. Chu vi đáy bằng bao nhiêu?',
    options: ['12 cm', '48 cm', '36 cm', '480 cm'],
    answerLetter: 'B',
    explanation: 'Chu vi đáy bằng diện tích xung quanh chia chiều cao: 336 : 7 = 48 cm.',
    practiceTopicCode: 'inverse_calculation',
  },
  'quadrilateral_prism-025': {
    prompt: 'Một lăng trụ đứng tứ giác có đáy hình vuông cạnh 6 cm và diện tích xung quanh 144 cm². Chiều cao của lăng trụ là:',
    options: ['8 cm', '6 cm', '4 cm', '7 cm'],
    answerLetter: 'B',
    explanation: 'Chu vi đáy là 4 × 6 = 24 cm; chiều cao bằng 144 : 24 = 6 cm.',
    practiceTopicCode: 'inverse_calculation',
  },
  'quadrilateral_prism-031': {
    prompt: 'Một gian phòng dạng lăng trụ đứng tứ giác có đáy hình chữ nhật 6 m × 8 m, cao 4 m. Sơn bốn bức tường bên trong, trừ 12 m² diện tích cửa, với đơn giá 50 000 đồng/m². Tổng chi phí là:',
    options: ['5 000 000 đồng', '4 800 000 đồng', '5 100 000 đồng', '3 900 000 đồng'],
    answerLetter: 'A',
    explanation: 'Diện tích tường là 2 × (6 + 8) × 4 = 112 m². Trừ 12 m² cửa còn 100 m²; chi phí là 100 × 50 000 = 5 000 000 đồng.',
    practiceTopicCode: 'real_world',
  },
  'triangular_pyramid-004': {
    prompt: 'Trong bốn vật thể ở hình dưới đây, vật thể nào có dạng hình chóp tam giác đều?',
    options: ['Hình A', 'Hình B', 'Hình C', 'Hình D'],
    answerLetter: 'D',
    explanation: 'Hình D là đồ chơi hình chóp tam giác; A và C có dạng hình nón, B có dạng hình trụ.',
    asset: { src: '/images/question-bank/teacher-docx/triangular-pyramid-004-reviewed.png', alt: 'Bốn vật thể A mũ nón, B lồng đèn trụ, C cọc tiêu nón, D đồ chơi chóp tam giác', sha256: '49073dda3fa244188d400c66ea1ee463fe1df495c11ac70b87f04f60d401d845' },
  },
  'triangular_pyramid-008': {
    prompt: 'Trong bốn hình dưới đây, hình nào là hình chóp tam giác đều?',
    options: ['Hình A', 'Hình B', 'Hình C', 'Hình D'],
    answerLetter: 'A',
    explanation: 'Hình A có một đáy tam giác đều và ba mặt bên là các tam giác cân bằng nhau.',
    asset: { src: '/images/question-bank/teacher-docx/pyramid-four-choices-reviewed.png', alt: 'Bốn lựa chọn A chóp tam giác đều, B chóp tứ giác, C lăng trụ tam giác, D khối hộp', sha256: 'd85e9a04194d1e0849b632c042fca698bbd1a8eae918b497ee86341afb13c4ee' },
  },
  'triangular_pyramid-009': {
    prompt: 'Khẳng định nào sau đây sai về hình chóp tam giác đều?',
    options: ['Đỉnh là đỉnh chung của các mặt bên', 'Đường cao nối đỉnh với trọng tâm tam giác đáy', 'Các mặt bên là tam giác cân bằng nhau có chung đỉnh', 'Mặt đáy là hình thang cân'],
    answerLetter: 'D',
    explanation: 'Mặt đáy của hình chóp tam giác đều là tam giác đều, không thể là hình thang cân.',
  },
  'triangular_pyramid-024': {
    prompt: 'Một chụp đèn giấy dạng hình chóp tam giác đều có cạnh đáy 14 cm và trung đoạn 10 cm. Diện tích giấy làm ba mặt bên, không tính phần dán chồng, là:',
    options: ['420 cm²', '140 cm²', '210 cm²', '70 cm²'],
    answerLetter: 'C',
    explanation: 'Chu vi đáy là 3 × 14 = 42 cm; diện tích xung quanh là (42 × 10)/2 = 210 cm².',
  },
  'square_pyramid-013': {
    prompt: 'Trong bốn hình dưới đây, hình nào là hình chóp tứ giác đều?',
    options: ['Hình A', 'Hình B', 'Hình C', 'Hình D'],
    answerLetter: 'B',
    explanation: 'Hình B có đáy tứ giác đều và các mặt bên là những tam giác cân bằng nhau.',
    asset: { src: '/images/question-bank/teacher-docx/pyramid-four-choices-reviewed.png', alt: 'Bốn lựa chọn A chóp tam giác đều, B chóp tứ giác, C lăng trụ tam giác, D khối hộp', sha256: 'd85e9a04194d1e0849b632c042fca698bbd1a8eae918b497ee86341afb13c4ee' },
    practiceTopicCode: 'fundamentals',
    semanticCategoryCode: 'elements',
  },
  'square_pyramid-015': {
    prompt: 'Chụp đèn đá muối có dạng hình chóp tứ giác đều. Mỗi mặt bên là tam giác cân có cạnh đáy 20 cm và đường cao tương ứng 22,4 cm. Diện tích xung quanh của chụp đèn là:',
    options: ['1 792 cm²', '224 cm²', '896 cm²', '448 cm²'],
    answerLetter: 'C',
    explanation: 'Diện tích bốn mặt bên là 4 × (20 × 22,4)/2 = 896 cm².',
    asset: { src: '/images/question-bank/teacher-docx/square-pyramid-015-reviewed.png', alt: 'Đèn đá muối có chụp dạng hình chóp tứ giác đều', sha256: 'bbf7d4c9ba13cea88e756620805a31831713759790e3869cfa0cd5fe16f0a845' },
  },
  'square_pyramid-014': {
    prompt: 'Những miếng bìa nào dưới đây khi gấp theo đường nét đứt sẽ tạo lập thành hình chóp tứ giác đều?',
    options: ['Hình A', 'Hình B', 'Hình C'],
    answerLetter: 'C',
    explanation: 'Miếng bìa C gấp theo các đường nét đứt để tạo một đáy hình vuông và bốn mặt bên tam giác của hình chóp tứ giác đều.',
    asset: { src: '/images/question-bank/teacher-docx/square-pyramid-014-reviewed.png', alt: 'Ba hình khai triển A, B, C từ file Word; đáp án C', sha256: '87b62d41c7053e67803502f60936fffce8abdbc43bff2b58710f29ddeaa8417a' },
  },
  'cone-045': {
    prompt: 'Hình nón có bán kính đáy 9 cm và chiều cao bằng 2/3 bán kính đáy. Thể tích hình nón bằng bao nhiêu?',
    options: ['54π cm³', '81π cm³', '162π cm³', '486π cm³'],
    answerLetter: 'C',
    explanation: 'Chiều cao h = (2/3) × 9 = 6 cm. Thể tích V = (1/3)π × 9² × 6 = 162π cm³.',
    asset: { src: '/images/question-bank/teacher-docx/cone-045-reviewed.png', alt: 'Hình nón bán kính đáy 9 cm và đường cao h', sha256: '6d9093bc31c6c5a59dddbf243f349fb3595e8b1167162dea43d6cf2248bb58fd' },
  },
  'sphere-051': {
    prompt: 'Khinh khí cầu có phần vỏ gần đúng là hình cầu, đường kính trong 12 m. Không khí nóng chiếm 80% thể tích hình cầu. Thể tích không khí nóng là bao nhiêu?',
    options: ['288π m³', '230,4π m³', '144π m³', '576π m³'],
    answerLetter: 'B',
    explanation: 'Bán kính là 6 m. Thể tích hình cầu là (4/3)π × 6³ = 288π m³; 80% của thể tích này là 230,4π m³.',
    asset: { src: '/images/question-bank/teacher-docx/sphere-051-reviewed.png', alt: 'Khinh khí cầu và sơ đồ đường kính trong 12 m', sha256: 'fb1a746c5fdfc5c4ed07a1f7cb78d328121c60e49176c4fd8a0ee2cea8821913' },
  },
}

export const TEACHER_DOCX_REVIEWED_CORRECTIONS = corrections

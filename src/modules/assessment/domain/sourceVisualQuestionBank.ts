import type { CoreLessonKey } from '@/modules/curriculum/domain/lesson'
import type { AssessmentQuestion, AssessmentSkill, QuestionDifficulty } from './question'

type VisualQuestionInput = {
  id: string
  prompt: string
  options: [string, string, string, string]
  answer: string
  explanation: string
  difficulty: QuestionDifficulty
  skill: AssessmentSkill
  subtopicCode: string
  page: number
  itemNo: string
  image: string
  alt: string
}

const SOURCE_FILES: Record<CoreLessonKey, string> = {
  cube: 'BAI TAP HINH LAP PHUONG.pdf',
  rectangular_prism: 'BAI TAP HH CHU NHAT.pdf',
  triangular_prism: 'BAI TAP LANG TRU DUNG TAM GIAC.pdf',
  quadrilateral_prism: 'BAI TAP LANG TRU DUNG TU GIAC.pdf',
  triangular_pyramid: 'BAI TAP HINH CHOP TAM GIAC DEU.pdf',
  square_pyramid: 'BAI TAP HINH CHOP TU GIAC DEU.pdf',
  cylinder: 'BT HINH TRU.pdf',
  cone: 'BT HINH NON.pdf',
  sphere: 'BT HINH CAU.pdf',
}

const GRADE_LEVELS: Record<CoreLessonKey, 7 | 8 | 9> = {
  cube: 7,
  rectangular_prism: 7,
  triangular_prism: 7,
  quadrilateral_prism: 7,
  triangular_pyramid: 8,
  square_pyramid: 8,
  cylinder: 9,
  cone: 9,
  sphere: 9,
}

const DETERMINISTIC_VISUALS = new Set([
  'cube/cube-net.svg',
  'cube/storage-box-40cm.webp',
  'rectangular_prism/rectangular-prism-net.svg',
  'triangular_prism/camp-tent-diagram.webp',
  'triangular_prism/wood-wheel-chock-60-70-90.svg',
  'quadrilateral_prism/wheel-chock.webp',
  'cylinder/painted-trash-bin.webp',
  'cone/cylinder-cone-composite.svg',
  'sphere/earth-globe.webp',
  'sphere/spherical-end-tank.webp',
])

function visualQuestion(shapeKey: CoreLessonKey, input: VisualQuestionInput): AssessmentQuestion {
  const answerIndex = input.options.indexOf(input.answer)
  const isDeterministicDiagram = DETERMINISTIC_VISUALS.has(`${shapeKey}/${input.image}`)
  return {
    id: `visual-${shapeKey}-${input.id}`,
    type: 'choice',
    topic: input.skill === 'recognition' ? 'recognition' : input.skill === 'structure' ? 'objects' : input.skill === 'calculation' ? 'formulas' : 'custom',
    prompt: input.prompt,
    options: input.options,
    answer: input.answer,
    explanation: input.explanation,
    hint: 'Quan sát kỹ hình, xác định đúng dữ kiện rồi mới chọn đáp án.',
    difficulty: input.difficulty,
    skill: input.skill,
    shapeKey,
    gradeLevel: GRADE_LEVELS[shapeKey],
    skillCode: input.skill,
    subtopicCode: input.subtopicCode,
    correctOptionId: answerIndex >= 0 ? `option-${answerIndex + 1}` : undefined,
    answerSpec: { kind: 'choice', expected: input.answer },
    assetSpec: {
      kind: 'question-image',
      src: `/question-bank/visual/${shapeKey}/${input.image}`,
      alt: input.alt,
      caption: 'Quan sát hình và đối chiếu các dữ kiện trong câu hỏi.',
      provenance: isDeterministicDiagram ? 'teacher-source-redrawn' : 'teacher-source-imagegen-recreated',
      sourceFile: SOURCE_FILES[shapeKey],
      sourcePage: input.page,
      sourceItemNo: input.itemNo,
      regenerationTarget: isDeterministicDiagram ? 'deterministic-vector' : 'imagegen-photoreal-reference',
      visualOrigin: isDeterministicDiagram ? 'deterministic-teacher-source' : 'imagegen-from-teacher-reference',
      imageModel: isDeterministicDiagram ? undefined : 'gpt-image-2',
      imageProviderModel: isDeterministicDiagram ? undefined : 'cx/gpt-5.5-image',
    },
    // The question comes from the teacher's source even when its reference
    // photo was recreated with ImageGen. Visual provenance is tracked above.
    sourceKind: 'teacher_source_visual',
    sourceFile: SOURCE_FILES[shapeKey],
    sourcePage: input.page,
    sourceItemNo: input.itemNo,
    status: 'published',
    isAiGenerated: false,
  }
}

function bank(shapeKey: CoreLessonKey, questions: VisualQuestionInput[]) {
  return questions.map((question) => visualQuestion(shapeKey, question))
}

export const SOURCE_VISUAL_QUESTION_BANKS: Record<CoreLessonKey, readonly AssessmentQuestion[]> = {
  cube: bank('cube', [
    { id: 'source-box', prompt: 'Chiếc hộp vải trong hình có dạng khối nào?', options: ['Hình lập phương', 'Hình trụ', 'Hình nón', 'Hình cầu'], answer: 'Hình lập phương', explanation: 'Chiếc hộp có sáu mặt gần vuông và ba kích thước gần bằng nhau nên được mô hình hóa bằng hình lập phương.', difficulty: 'easy', skill: 'recognition', subtopicCode: 'real-object-recognition', page: 1, itemNo: 'Ví dụ 1', image: 'storage-cube.webp', alt: 'Chiếc hộp vải có dạng hình lập phương' },
    { id: 'source-fabric-area', prompt: 'Một hộp vải hình lập phương cạnh 30 cm chỉ bọc bốn mặt xung quanh và mặt đáy. Diện tích vải cần dùng là bao nhiêu?', options: ['3 600 cm²', '4 500 cm²', '5 400 cm²', '27 000 cm²'], answer: '4 500 cm²', explanation: 'Diện tích bốn mặt bên là 4 × 30² = 3 600 cm²; thêm mặt đáy 30² = 900 cm², tổng cộng 4 500 cm².', difficulty: 'medium', skill: 'application', subtopicCode: 'surface-area-application', page: 1, itemNo: 'Ví dụ 1', image: 'storage-cube.webp', alt: 'Chiếc hộp vải hình lập phương không có nắp' },
    { id: 'source-net', prompt: 'Mảnh bìa trong hình có thể gấp thành khối nào?', options: ['Hình lập phương', 'Hình hộp chữ nhật không đều', 'Hình trụ', 'Hình nón'], answer: 'Hình lập phương', explanation: 'Hình khai triển gồm sáu hình vuông bằng nhau và có cách nối phù hợp để gấp thành hình lập phương.', difficulty: 'easy', skill: 'structure', subtopicCode: 'net-recognition', page: 3, itemNo: 'Câu 9', image: 'cube-net.svg', alt: 'Hình khai triển gồm sáu hình vuông bằng nhau' },
    { id: 'source-storage-volume', prompt: 'Hộp hình lập phương trong hình có cạnh 40 cm. Thể tích của hộp bằng bao nhiêu?', options: ['6 400 cm³', '16 000 cm³', '64 000 cm³', '160 000 cm³'], answer: '64 000 cm³', explanation: 'V = 40³ = 64 000 cm³.', difficulty: 'medium', skill: 'calculation', subtopicCode: 'volume-application', page: 1, itemNo: 'Ví dụ 2', image: 'storage-box-40cm.webp', alt: 'Hộp hình lập phương có ba kích thước 40 cm' },
    { id: 'source-ice-tray', prompt: 'Khay có 18 ngăn hình lập phương cạnh 2 cm. Tổng thể tích đá khi các ngăn đầy là bao nhiêu?', options: ['140 cm³', '144 cm³', '180 cm³', '540 cm³'], answer: '144 cm³', explanation: 'Mỗi viên đá có thể tích 2³ = 8 cm³; 18 viên có tổng thể tích 18 × 8 = 144 cm³.', difficulty: 'medium', skill: 'application', subtopicCode: 'volume-application', page: 4, itemNo: 'Bài 2', image: 'ice-cube-tray.webp', alt: 'Khay làm đá có nhiều ngăn hình lập phương' },
  ]),
  rectangular_prism: bank('rectangular_prism', [
    { id: 'source-plastic-tray', prompt: 'Khay nhựa dài 27 cm, rộng 20 cm, cao 10 cm và không có nắp. Diện tích nhựa cần dùng là bao nhiêu?', options: ['940 cm²', '1 080 cm²', '1 480 cm²', '5 400 cm²'], answer: '1 480 cm²', explanation: 'Diện tích xung quanh là 2 × (27 + 20) × 10 = 940 cm²; diện tích đáy là 27 × 20 = 540 cm². Tổng là 1 480 cm².', difficulty: 'medium', skill: 'application', subtopicCode: 'open-box-area', page: 1, itemNo: 'Ví dụ 1', image: 'plastic-tray-27-20-10.webp', alt: 'Khay nhựa hình hộp chữ nhật không nắp có kích thước 27 cm, 20 cm và 10 cm' },
    { id: 'source-milk-volume', prompt: 'Hộp sữa trong hình dài 10 cm, rộng 10 cm và cao 15 cm. Thể tích của hộp là bao nhiêu?', options: ['150 cm³', '1 000 cm³', '1 500 cm³', '15 000 cm³'], answer: '1 500 cm³', explanation: 'V = 10 × 10 × 15 = 1 500 cm³.', difficulty: 'easy', skill: 'calculation', subtopicCode: 'volume-application', page: 1, itemNo: 'Ví dụ 2', image: 'milk-box-10-10-15.webp', alt: 'Hộp sữa dạng hình hộp chữ nhật có kích thước 10 cm, 10 cm và 15 cm' },
    { id: 'source-net', prompt: 'Mảnh bìa có các mặt kích thước 8 cm × 5 cm, 8 cm × 4 cm và 5 cm × 4 cm như hình có thể gấp thành khối nào?', options: ['Hình lập phương', 'Hình hộp chữ nhật', 'Hình trụ', 'Hình chóp tứ giác'], answer: 'Hình hộp chữ nhật', explanation: 'Sáu hình chữ nhật ghép theo ba cặp kích thước bằng nhau tạo thành một hình khai triển của hình hộp chữ nhật.', difficulty: 'easy', skill: 'structure', subtopicCode: 'net-recognition', page: 2, itemNo: 'Câu 3', image: 'rectangular-prism-net.svg', alt: 'Hình khai triển của hình hộp chữ nhật kích thước 8 cm, 5 cm và 4 cm' },
    { id: 'source-object-count', prompt: 'Trong bốn đồ vật ở hình, có bao nhiêu đồ vật được mô hình hóa bằng hình hộp chữ nhật?', options: ['1 đồ vật', '2 đồ vật', '3 đồ vật', '4 đồ vật'], answer: '2 đồ vật', explanation: 'Hộp màu đỏ và hộp gỗ có dạng hình hộp chữ nhật; đĩa và bát có mặt cong.', difficulty: 'easy', skill: 'recognition', subtopicCode: 'real-object-recognition', page: 2, itemNo: 'Câu 5', image: 'object-count.webp', alt: 'Bốn đồ vật gồm hai chiếc hộp, một chiếc đĩa và một chiếc bát' },
    { id: 'source-brick', prompt: 'Viên gạch trong hình có dạng khối nào?', options: ['Hình lập phương', 'Hình hộp chữ nhật', 'Hình chữ nhật', 'Hình vuông'], answer: 'Hình hộp chữ nhật', explanation: 'Viên gạch là vật thể ba chiều có sáu mặt hình chữ nhật nên được mô hình hóa bằng hình hộp chữ nhật.', difficulty: 'easy', skill: 'recognition', subtopicCode: 'real-object-recognition', page: 3, itemNo: 'Câu 7', image: 'hollow-brick.webp', alt: 'Viên gạch rỗng có dạng hình hộp chữ nhật' },
    { id: 'source-refrigerated-truck', prompt: 'Lòng thùng xe dài 5,6 m, rộng 2 m và cao 2 m. Thể tích lòng thùng là bao nhiêu?', options: ['2,24 m³', '22,4 m³', '224 m³', '442 m³'], answer: '22,4 m³', explanation: 'V = 5,6 × 2 × 2 = 22,4 m³.', difficulty: 'medium', skill: 'application', subtopicCode: 'volume-application', page: 5, itemNo: 'Bài 2', image: 'refrigerated-truck.webp', alt: 'Xe tải đông lạnh có thùng hàng dạng hình hộp chữ nhật' },
    { id: 'source-trash-bin', prompt: 'Thùng rác có kích thước 30 cm × 24 cm × 61 cm. Thể tích của thùng bằng bao nhiêu?', options: ['4 392 cm³', '43 920 cm³', '43,92 cm³', '329 200 cm³'], answer: '43 920 cm³', explanation: 'V = 30 × 24 × 61 = 43 920 cm³.', difficulty: 'medium', skill: 'application', subtopicCode: 'volume-application', page: 6, itemNo: 'Bài 3', image: 'steel-trash-bin.webp', alt: 'Thùng rác inox dạng hình hộp chữ nhật có ghi kích thước' },
    { id: 'source-cooler', prompt: 'Lòng thùng giữ nhiệt dài 50 cm, rộng 30 cm và cao 30 cm. Dung tích của thùng là bao nhiêu?', options: ['4,5 lít', '45 lít', '450 lít', '4 500 lít'], answer: '45 lít', explanation: 'V = 50 × 30 × 30 = 45 000 cm³ = 45 lít.', difficulty: 'medium', skill: 'application', subtopicCode: 'capacity-conversion', page: 6, itemNo: 'Bài 4', image: 'cooler-box.webp', alt: 'Thùng giữ nhiệt màu xanh có dạng hình hộp chữ nhật' },
  ]),
  triangular_prism: bank('triangular_prism', [
    { id: 'source-calendar', prompt: 'Giá đỡ của quyển lịch để bàn trong hình được mô hình hóa bằng khối nào?', options: ['Lăng trụ đứng tam giác', 'Hình chóp tam giác', 'Hình hộp chữ nhật', 'Hình trụ'], answer: 'Lăng trụ đứng tam giác', explanation: 'Hai đầu của giá đỡ là hai tam giác bằng nhau, các mặt bên là hình chữ nhật.', difficulty: 'easy', skill: 'recognition', subtopicCode: 'real-object-recognition', page: 1, itemNo: 'Ví dụ 1', image: 'desk-calendar.webp', alt: 'Quyển lịch để bàn có giá đỡ dạng lăng trụ đứng tam giác' },
    { id: 'source-calendar-area', prompt: 'Giá đỡ lịch dài 25 cm, tam giác đáy có ba cạnh 20 cm, 20 cm và 7 cm. Diện tích bìa làm ba mặt xung quanh là bao nhiêu?', options: ['940 cm²', '1 175 cm²', '1 350 cm²', '2 350 cm²'], answer: '1 175 cm²', explanation: 'Chu vi tam giác đáy là 20 + 20 + 7 = 47 cm; Sxq = 47 × 25 = 1 175 cm².', difficulty: 'medium', skill: 'application', subtopicCode: 'lateral-area-application', page: 1, itemNo: 'Ví dụ 1', image: 'desk-calendar.webp', alt: 'Lịch để bàn dạng lăng trụ đứng tam giác có ghi các kích thước' },
    { id: 'source-wood-chock', prompt: 'Khối gỗ có đáy là tam giác vuông với hai cạnh góc vuông 60 cm và 90 cm, chiều dài khối là 70 cm. Thể tích bằng bao nhiêu?', options: ['18 900 cm³', '94 500 cm³', '189 000 cm³', '378 000 cm³'], answer: '189 000 cm³', explanation: 'Diện tích đáy là 60 × 90 : 2 = 2 700 cm²; V = 2 700 × 70 = 189 000 cm³.', difficulty: 'medium', skill: 'application', subtopicCode: 'volume-application', page: 1, itemNo: 'Ví dụ 2', image: 'wood-wheel-chock-60-70-90.svg', alt: 'Khối gỗ chèn bánh xe dạng lăng trụ đứng tam giác có ghi kích thước' },
    { id: 'source-tent-area', prompt: 'Lều chữ A dài 5 m, tiết diện tam giác có ba cạnh đều dài 2 m. Diện tích vải làm hai mái và phần đáy là bao nhiêu?', options: ['15 m²', '30 m²', '32 m²', '60 m²'], answer: '30 m²', explanation: 'Phần vải cần tính là diện tích xung quanh: (2 + 2 + 2) × 5 = 30 m².', difficulty: 'medium', skill: 'application', subtopicCode: 'lateral-area-application', page: 5, itemNo: 'Bài 1', image: 'a-frame-tent.webp', alt: 'Lều chữ A và sơ đồ lăng trụ đứng tam giác' },
    { id: 'source-glass-prism', prompt: 'Lăng kính có đáy tam giác với đáy 10 cm, chiều cao 8,7 cm và chiều dài 20 cm. Thể tích bằng bao nhiêu?', options: ['780 cm³', '800 cm³', '860 cm³', '870 cm³'], answer: '870 cm³', explanation: 'Sđáy = 10 × 8,7 : 2 = 43,5 cm²; V = 43,5 × 20 = 870 cm³.', difficulty: 'medium', skill: 'application', subtopicCode: 'volume-application', page: 5, itemNo: 'Bài 2', image: 'glass-prism.webp', alt: 'Lăng kính thủy tinh dạng lăng trụ đứng tam giác có ghi kích thước' },
    { id: 'source-camp-tent', prompt: 'Lều có đáy tam giác dài 3,2 m, cao 1,2 m và chiều dài 5 m. Thể tích khoảng không trong lều là bao nhiêu?', options: ['6,9 m³', '9,6 m³', '69 m³', '96 m³'], answer: '9,6 m³', explanation: 'Sđáy = 3,2 × 1,2 : 2 = 1,92 m²; V = 1,92 × 5 = 9,6 m³.', difficulty: 'hard', skill: 'application', subtopicCode: 'volume-application', page: 6, itemNo: 'Bài 3', image: 'camp-tent-diagram-v2.webp', alt: 'Sơ đồ lều dạng lăng trụ đứng tam giác có ghi kích thước' },
  ]),
  quadrilateral_prism: bank('quadrilateral_prism', [
    { id: 'source-harvester', prompt: 'Thùng máy có đáy hình thang với hai đáy 3 m và 1,5 m, chiều cao 1,5 m; thùng dài 2 m. Dung tích bằng bao nhiêu?', options: ['5,67 m³', '6,75 m³', '67,5 m³', '675 m³'], answer: '6,75 m³', explanation: 'Sđáy = (3 + 1,5) × 1,5 : 2 = 3,375 m²; V = 3,375 × 2 = 6,75 m³.', difficulty: 'hard', skill: 'application', subtopicCode: 'trapezoid-base-volume', page: 5, itemNo: 'Bài 2', image: 'harvester-container.webp', alt: 'Máy nông nghiệp có thùng dạng lăng trụ đứng đáy hình thang' },
    { id: 'source-mask-box', prompt: 'Hộp khẩu trang dài 20 cm, rộng 10 cm và cao 8 cm. Thể tích hộp bằng bao nhiêu?', options: ['16 cm³', '160 cm³', '1 600 cm³', '16 000 cm³'], answer: '1 600 cm³', explanation: 'V = 20 × 10 × 8 = 1 600 cm³.', difficulty: 'medium', skill: 'application', subtopicCode: 'volume-application', page: 5, itemNo: 'Bài 3a', image: 'mask-box.webp', alt: 'Hộp khẩu trang dạng lăng trụ đứng tứ giác có ghi kích thước' },
    { id: 'source-wheel-chock', prompt: 'Khúc gỗ có chu vi đáy 75 cm và dài 60 cm. Nếu sơn mặt xung quanh với giá 20 000 đồng/m² thì chi phí là bao nhiêu?', options: ['900 đồng', '9 000 đồng', '90 000 đồng', '980 đồng'], answer: '9 000 đồng', explanation: 'Sxq = 0,75 × 0,6 = 0,45 m²; chi phí = 0,45 × 20 000 = 9 000 đồng.', difficulty: 'hard', skill: 'application', subtopicCode: 'lateral-area-cost', page: 6, itemNo: 'Bài 4', image: 'wheel-chock.webp', alt: 'Khúc gỗ chặn bánh xe dạng lăng trụ đứng đáy hình thang' },
    { id: 'source-parts-tray', prompt: 'Khay có đáy hình thang vuông với hai đáy 30 cm và 40 cm, cao 15 cm; chiều dài khay 20 cm. Thể tích là bao nhiêu?', options: ['1 050 cm³', '10 500 cm³', '105 000 cm³', '10,5 cm³'], answer: '10 500 cm³', explanation: 'Sđáy = (30 + 40) × 15 : 2 = 525 cm²; V = 525 × 20 = 10 500 cm³.', difficulty: 'hard', skill: 'application', subtopicCode: 'trapezoid-base-volume', page: 7, itemNo: 'Bài 5', image: 'parts-tray.webp', alt: 'Khay đựng linh kiện dạng lăng trụ đứng đáy hình thang' },
  ]),
  triangular_pyramid: bank('triangular_pyramid', [
    { id: 'source-planter', prompt: 'Chậu treo trong hình gần với dạng khối nào nhất?', options: ['Hình chóp tam giác', 'Hình trụ', 'Hình cầu', 'Hình hộp chữ nhật'], answer: 'Hình chóp tam giác', explanation: 'Chậu có một đỉnh hướng xuống và các mặt bên tam giác nên có thể mô hình hóa gần đúng bằng hình chóp tam giác.', difficulty: 'easy', skill: 'recognition', subtopicCode: 'real-object-recognition', page: 6, itemNo: 'Hình minh họa', image: 'hanging-planters.webp', alt: 'Các chậu cây treo có dạng gần với hình chóp tam giác' },
    { id: 'source-planter-area', prompt: 'Giỏ hoa gỗ dạng chóp tam giác đều có cạnh đáy 10 cm và trung đoạn 20 cm. Diện tích xung quanh bằng bao nhiêu?', options: ['30 cm²', '150 cm²', '300 cm²', '600 cm²'], answer: '300 cm²', explanation: 'Nửa chu vi đáy là (3 × 10) : 2 = 15 cm; Sxq = 15 × 20 = 300 cm².', difficulty: 'medium', skill: 'application', subtopicCode: 'lateral-area-application', page: 6, itemNo: 'Bài 2', image: 'hanging-planters.webp', alt: 'Giỏ hoa treo có dạng chóp tam giác đều' },
    { id: 'source-fansipan', prompt: 'Chóp inox Fansipan có diện tích đáy khoảng 1 560 cm² và chiều cao 90 cm. Thể tích xấp xỉ bao nhiêu?', options: ['468 cm³', '4 680 cm³', '46 800 cm³', '480 000 cm³'], answer: '46 800 cm³', explanation: 'V = 1/3 × 1 560 × 90 = 46 800 cm³.', difficulty: 'medium', skill: 'application', subtopicCode: 'volume-application', page: 6, itemNo: 'Bài 3', image: 'fansipan-marker.webp', alt: 'Chóp inox trên đỉnh Fansipan và sơ đồ hình chóp tam giác' },
    { id: 'source-magnetic-model', prompt: 'Mô hình nam châm chóp tam giác đều có cạnh đáy 6 cm và trung đoạn 7 cm. Diện tích xung quanh bằng bao nhiêu?', options: ['36 cm²', '60 cm²', '63 cm²', '630 cm²'], answer: '63 cm²', explanation: 'Nửa chu vi đáy p = 3 × 6 : 2 = 9 cm; Sxq = 9 × 7 = 63 cm².', difficulty: 'medium', skill: 'application', subtopicCode: 'lateral-area-application', page: 6, itemNo: 'Bài 4', image: 'magnetic-pyramid.webp', alt: 'Mô hình nam châm nhiều màu dạng hình chóp tam giác' },
  ]),
  square_pyramid: bank('square_pyramid', [
    { id: 'source-louvre', prompt: 'Mô hình kim tự tháp Louvre cao 21 m, cạnh đáy 34 m. Thể tích bằng bao nhiêu?', options: ['892 m³', '8 092 m³', '8 920 m³', '80 920 m³'], answer: '8 092 m³', explanation: 'V = 1/3 × 34² × 21 = 8 092 m³.', difficulty: 'hard', skill: 'application', subtopicCode: 'volume-application', page: 4, itemNo: 'Bài 1', image: 'louvre-pyramid.webp', alt: 'Kim tự tháp kính tại bảo tàng Louvre' },
    { id: 'source-gift-box', prompt: 'Hộp quà dạng chóp tứ giác đều có cạnh đáy 10 cm và chiều cao 15 cm. Thể tích bằng bao nhiêu?', options: ['50 cm³', '100 cm³', '500 cm³', '510 cm³'], answer: '500 cm³', explanation: 'V = 1/3 × 10² × 15 = 500 cm³.', difficulty: 'medium', skill: 'application', subtopicCode: 'volume-application', page: 5, itemNo: 'Bài 2', image: 'pyramid-gift-box.webp', alt: 'Hộp quà màu tím dạng hình chóp tứ giác đều' },
    { id: 'source-tent', prompt: 'Lều dạng chóp tứ giác đều có cạnh đáy 2 m và chiều cao 2 m. Thể tích không khí trong lều xấp xỉ bao nhiêu?', options: ['0,27 m³', '2,7 m³', '27 m³', '270 m³'], answer: '2,7 m³', explanation: 'V = 1/3 × 2² × 2 = 8/3 ≈ 2,7 m³.', difficulty: 'medium', skill: 'application', subtopicCode: 'volume-application', page: 5, itemNo: 'Bài 3', image: 'square-pyramid-tent.webp', alt: 'Chiếc lều và sơ đồ hình chóp tứ giác đều có kích thước' },
    { id: 'source-kheops', prompt: 'Kim tự tháp Kheops cao 147 m, cạnh đáy 230 m. Thể tích bằng bao nhiêu?', options: ['259 210 m³', '2 592 100 m³', '25 921 000 m³', '2 592 m³'], answer: '2 592 100 m³', explanation: 'V = 1/3 × 230² × 147 = 2 592 100 m³.', difficulty: 'hard', skill: 'application', subtopicCode: 'volume-application', page: 6, itemNo: 'Bài 5', image: 'kheops-pyramid.webp', alt: 'Kim tự tháp Kheops ở Ai Cập' },
  ]),
  cylinder: bank('cylinder', [
    { id: 'source-painted-bin', prompt: 'Thùng rác hình trụ có bán kính 11 cm, cao 30 cm; sơn mặt xung quanh và một nắp. Diện tích cần sơn bằng bao nhiêu?', options: ['780π cm²', '781π cm²', '783π cm²', '787π cm²'], answer: '781π cm²', explanation: 'Diện tích cần sơn là 2πRh + πR² = 660π + 121π = 781π cm².', difficulty: 'hard', skill: 'application', subtopicCode: 'total-area-application', page: 4, itemNo: 'Bài 1a', image: 'painted-trash-bin-v2.webp', alt: 'Thùng rác hình trụ có ghi bán kính và chiều cao' },
    { id: 'source-sky-lantern', prompt: 'Đèn trời dạng hình trụ có đường kính 0,8 m và cao 1 m. Chỉ tính phần giấy dán ở mặt xung quanh, không tính hai mặt đáy. Diện tích giấy là bao nhiêu?', options: ['0,8π m²', '0,9π m²', '8π m²', '10 m²'], answer: '0,8π m²', explanation: 'R = 0,4 m; diện tích giấy ở mặt xung quanh là 2πRh = 2π × 0,4 × 1 = 0,8π m².', difficulty: 'medium', skill: 'application', subtopicCode: 'lateral-area-application', page: 5, itemNo: 'Bài 3', image: 'sky-lantern.webp', alt: 'Đèn trời đang phát sáng có dạng hình trụ' },
    { id: 'source-office-bin', prompt: 'Thùng rác văn phòng cao 0,8 m, đường kính 0,4 m. Lấy π ≈ 3,14, thể tích gần đúng đến bốn chữ số thập phân bằng bao nhiêu?', options: ['0,0105 m³', '0,1005 m³', '0,1055 m³', '1,558 m³'], answer: '0,1005 m³', explanation: 'R = 0,2 m; V = 3,14 × 0,2² × 0,8 = 0,10048 m³, làm tròn đến bốn chữ số thập phân được 0,1005 m³.', difficulty: 'medium', skill: 'application', subtopicCode: 'volume-application', page: 6, itemNo: 'Bài 5', image: 'office-trash-bin.webp', alt: 'Thùng rác văn phòng dạng hình trụ có nắp mở' },
  ]),
  cone: bank('cone', [
    { id: 'source-composite-tool', prompt: 'Dụng cụ gồm một hình trụ bán kính 40 cm, cao 100 cm và một hình nón cùng đáy, cao 50 cm. Thể tích của dụng cụ là bao nhiêu?', options: ['$160\\,000\\pi$ cm³', '$\\frac{80\\,000\\pi}{3}$ cm³', '$\\frac{560\\,000\\pi}{3}$ cm³', '$240\\,000\\pi$ cm³'], answer: '$\\frac{560\\,000\\pi}{3}$ cm³', explanation: 'Phần trụ có thể tích 160 000π cm³, phần nón có thể tích 80 000π/3 cm³. Tổng bằng 560 000π/3 cm³.', difficulty: 'hard', skill: 'application', subtopicCode: 'composite-volume', page: 4, itemNo: 'Bài 2', image: 'cylinder-cone-composite.svg', alt: 'Dụng cụ ghép từ hình trụ cao 100 cm và hình nón cao 50 cm, bán kính 40 cm' },
    { id: 'source-clown-hat', prompt: 'Mũ chú hề có đường sinh 30 cm, đường kính vành ngoài 35 cm, bề rộng vành 10 cm. Lấy π ≈ 3,1416, tổng diện tích vải làm tròn đến hàng phần mười bằng bao nhiêu?', options: ['149,2 cm²', '1 492 cm²', '1 492,3 cm²', '1 493,2 cm²'], answer: '1 492,3 cm²', explanation: 'Bán kính vành ngoài là 17,5 cm, bán kính đáy nón là 7,5 cm. Diện tích phần nón là 225π cm², diện tích vành khăn là 250π cm²; tổng 475π ≈ 1 492,3 cm².', difficulty: 'hard', skill: 'application', subtopicCode: 'composite-area', page: 5, itemNo: 'Bài 3', image: 'clown-hat.webp', alt: 'Mũ chú hề gồm phần nón và vành khăn có ghi kích thước' },
    { id: 'source-cultural-center', prompt: 'Mái nhà hình nón có đường kính 45 m và chiều cao 24 m. Lấy π ≈ 3,14, diện tích xung quanh làm tròn đến mét vuông bằng bao nhiêu?', options: ['232 m²', '242 m²', '2 324 m²', '23 240 m²'], answer: '2 324 m²', explanation: 'R = 22,5 m, l = √(22,5² + 24²) ≈ 32,8976 m; Sxq ≈ 3,14 × 22,5 × 32,8976 ≈ 2 324,2 m², làm tròn được 2 324 m².', difficulty: 'hard', skill: 'application', subtopicCode: 'lateral-area-application', page: 6, itemNo: 'Bài 4', image: 'cao-van-lau-roof.webp', alt: 'Công trình kiến trúc có các mái lớn dạng hình nón' },
    { id: 'source-birthday-hat', prompt: 'Mũ sinh nhật có đường kính đáy 22 cm và chiều cao 18 cm. Lấy π ≈ 3,14, diện tích bìa làm mặt xung quanh làm tròn đến xăng-ti-mét vuông bằng bao nhiêu?', options: ['726 cm²', '728 cm²', '729 cm²', '792 cm²'], answer: '729 cm²', explanation: 'R = 11 cm; đường sinh l = √(18² + 11²) = √445 ≈ 21,095 cm. Do đó Sxq ≈ 3,14 × 11 × √445 ≈ 728,62 cm², làm tròn được 729 cm². Kết quả 726 cm² trong bản nguồn do làm tròn đường sinh quá sớm.', difficulty: 'medium', skill: 'application', subtopicCode: 'lateral-area-application', page: 7, itemNo: 'Bài 5', image: 'birthday-hat.webp', alt: 'Mũ sinh nhật dạng hình nón và sơ đồ các đại lượng' },
  ]),
  sphere: bank('sphere', [
    { id: 'source-football', prompt: 'Quả bóng đá trong hình được mô hình hóa gần đúng bằng khối nào?', options: ['Hình cầu', 'Hình trụ', 'Hình nón', 'Hình lập phương'], answer: 'Hình cầu', explanation: 'Bề mặt quả bóng gần như cách đều tâm nên được mô hình hóa bằng hình cầu.', difficulty: 'easy', skill: 'recognition', subtopicCode: 'real-object-recognition', page: 1, itemNo: 'Ví dụ 2', image: 'football.webp', alt: 'Quả bóng đá có dạng hình cầu' },
    { id: 'source-earth', prompt: 'Đường Xích đạo dài khoảng 40 075 km. Lấy C = πd, đường kính Trái Đất làm tròn đến hàng phần trăm bằng bao nhiêu?', options: ['12 756,27 km', '12 756,32 km', '12 750,27 km', '12 765,27 km'], answer: '12 756,27 km', explanation: 'd = 40 075 : π ≈ 12 756,269 km; làm tròn đến hàng phần trăm được 12 756,27 km.', difficulty: 'hard', skill: 'application', subtopicCode: 'great-circle-application', page: 4, itemNo: 'Bài 1', image: 'earth-globe-v2.webp', alt: 'Sơ đồ Trái Đất với đường Xích đạo và cực Bắc' },
    { id: 'source-fishbowl', prompt: 'Bể cá có đường kính 20 cm và chứa lượng nước bằng 2/3 thể tích hình cầu. Thể tích nước làm tròn đến xăng-ti-mét khối bằng bao nhiêu?', options: ['279 cm³', '2 793 cm³', '2 794 cm³', '27,93 cm³'], answer: '2 793 cm³', explanation: 'R = 10 cm; lượng nước bằng 2/3 × 4/3πR³ = 8 000π/9 ≈ 2 792,53 cm³, làm tròn được 2 793 cm³.', difficulty: 'hard', skill: 'application', subtopicCode: 'fractional-sphere-volume', page: 5, itemNo: 'Bài 2', image: 'fishbowl.webp', alt: 'Bể cá tròn có dạng một phần hình cầu' },
    { id: 'source-balloon', prompt: 'Khinh khí cầu dạng hình cầu có đường kính 11 m. Diện tích mặt cầu làm tròn đến mét vuông bằng bao nhiêu?', options: ['380 m²', '380,13 m²', '381 m²', '382 m²'], answer: '380 m²', explanation: 'R = 5,5 m; S = 4πR² = 121π ≈ 380,13 m², làm tròn đến mét vuông được 380 m².', difficulty: 'medium', skill: 'application', subtopicCode: 'surface-area-application', page: 5, itemNo: 'Bài 3', image: 'hot-air-balloon.webp', alt: 'Khinh khí cầu có dạng gần với hình cầu' },
    { id: 'source-fuel-tank', prompt: 'Bồn gồm một hình trụ dài 3,6 m và hai nửa cầu đường kính 1,8 m. Thể tích làm tròn đến hàng phần trăm bằng bao nhiêu?', options: ['12,2 m³', '12,21 m³', '12,22 m³', '122,1 m³'], answer: '12,21 m³', explanation: 'Hai nửa cầu tạo thành một hình cầu bán kính 0,9 m. Tổng thể tích là 0,972π + 2,916π = 3,888π ≈ 12,2145 m³, làm tròn đến hàng phần trăm được 12,21 m³.', difficulty: 'hard', skill: 'application', subtopicCode: 'composite-volume', page: 6, itemNo: 'Bài 5', image: 'spherical-end-tank-v2.webp', alt: 'Bồn hình trụ có hai đầu là hai nửa hình cầu' },
  ]),
}

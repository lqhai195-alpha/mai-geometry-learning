import type { CoreLessonKey } from '@/modules/curriculum/domain/lesson'
import type { CanonicalQuestion } from './canonicalQuestionBank'
import type {
  AssessmentSkill,
  CognitiveLevel,
  PracticeTopicCode,
  QuestionDifficulty,
  QuestionVisualType,
} from './question'

type CompetencyCode = PracticeTopicCode

type ObjectAsset = {
  slug: string
  label: string
  promptSubject: string
}

type ShapeProfile = {
  key: CoreLessonKey
  label: string
  gradeLevel: 7 | 8 | 9
  sourceFile: string
  formulas: Array<{ label: string; value: string; distractors: [string, string, string] }>
  recognitionFacts: Array<{ prompt: string; answer: string; distractors: [string, string, string]; explanation: string }>
  structureFacts: Array<{ prompt: string; answer: string; distractors: [string, string, string]; explanation: string }>
  spatialFacts: Array<{ prompt: string; answer: string; distractors: [string, string, string]; explanation: string }>
  objects: ObjectAsset[]
}

type Draft = {
  prompt: string
  answer: string
  distractors: [string, string, string]
  explanation: string
  hint: string
  skill: AssessmentSkill
  subtopicCode: string
  contextType: CanonicalQuestion['contextType']
  verification?: { expectedNumber?: number; tolerance?: number; rule?: string }
}

const COMPETENCY_TARGETS: Record<CompetencyCode, Record<QuestionDifficulty, number>> = {
  fundamentals: { easy: 14, medium: 6, hard: 0 },
  structure: { easy: 18, medium: 8, hard: 4 },
  spatial: { easy: 10, medium: 10, hard: 5 },
  formula: { easy: 12, medium: 8, hard: 0 },
  direct_calculation: { easy: 14, medium: 18, hard: 3 },
  inverse_calculation: { easy: 4, medium: 11, hard: 10 },
  units_estimation: { easy: 4, medium: 9, hard: 2 },
  real_world: { easy: 4, medium: 7, hard: 9 },
  reasoning: { easy: 0, medium: 3, hard: 7 },
}

const VISUAL_TARGETS: Record<QuestionDifficulty, Record<QuestionVisualType, number>> = {
  easy: { text: 25, svg: 25, photo: 25, mixed: 5 },
  medium: { text: 25, svg: 40, photo: 11, mixed: 4 },
  hard: { text: 20, svg: 15, photo: 4, mixed: 1 },
}

const BLANK_TARGETS: Record<QuestionDifficulty, number> = { easy: 15, medium: 25, hard: 10 }
const DIFFICULTIES: QuestionDifficulty[] = ['easy', 'medium', 'hard']
const COMPETENCIES = Object.keys(COMPETENCY_TARGETS) as CompetencyCode[]

const SHAPE_LABELS = [
  'Hình lập phương',
  'Hình hộp chữ nhật',
  'Lăng trụ đứng tam giác',
  'Lăng trụ đứng tứ giác',
  'Hình chóp tam giác đều',
  'Hình chóp tứ giác đều',
  'Hình trụ',
  'Hình nón',
  'Hình cầu',
]

function objectAssets(entries: string[]): ObjectAsset[] {
  return entries.map((entry) => {
    const [slug, label, promptSubject] = entry.split('|')
    return { slug: slug!, label: label!, promptSubject: promptSubject! }
  })
}

const PROFILE_DATA: Record<CoreLessonKey, ShapeProfile> = {
  cube: {
    key: 'cube', label: 'Hình lập phương', gradeLevel: 7, sourceFile: 'BAI TAP HINH LAP PHUONG.pdf',
    formulas: [
      { label: 'diện tích xung quanh', value: '$S_{xq}=4a^2$', distractors: ['$S_{xq}=6a^2$', '$S_{xq}=a^3$', '$S_{xq}=4a$'] },
      { label: 'diện tích toàn phần', value: '$S_{tp}=6a^2$', distractors: ['$S_{tp}=4a^2$', '$S_{tp}=6a$', '$S_{tp}=a^3$'] },
      { label: 'thể tích', value: '$V=a^3$', distractors: ['$V=6a^2$', '$V=4a^2$', '$V=3a$'] },
    ],
    recognitionFacts: [
      fact('Hình lập phương có bao nhiêu mặt?', '6 mặt', ['4 mặt', '8 mặt', '12 mặt'], 'Hình lập phương có sáu mặt.'),
      fact('Mỗi mặt của hình lập phương là hình gì?', 'Hình vuông', ['Hình chữ nhật bất kỳ', 'Tam giác đều', 'Hình tròn'], 'Sáu mặt đều là các hình vuông bằng nhau.'),
      fact('Hình lập phương có bao nhiêu đỉnh?', '8 đỉnh', ['6 đỉnh', '10 đỉnh', '12 đỉnh'], 'Có tám đỉnh.'),
      fact('Hình lập phương có bao nhiêu cạnh?', '12 cạnh', ['8 cạnh', '10 cạnh', '16 cạnh'], 'Có mười hai cạnh bằng nhau.'),
    ],
    structureFacts: [
      fact('Trong hình lập phương $ABCD.A\'B\'C\'D\'$, mặt đối diện với $ABCD$ là mặt nào?', '$A\'B\'C\'D\'$', ['$ABB\'A\'$', '$BCC\'B\'$', '$CDD\'C\'$'], 'Hai mặt đáy nằm đối diện nhau.'),
      fact('Các cạnh của hình lập phương có quan hệ nào?', 'Tất cả bằng nhau', ['Chỉ các cạnh đáy bằng nhau', 'Đôi một khác nhau', 'Chỉ bốn cạnh bằng nhau'], 'Mười hai cạnh cùng độ dài.'),
      fact('Ba cạnh cùng xuất phát từ một đỉnh của hình lập phương có quan hệ nào?', 'Đôi một vuông góc', ['Đôi một song song', 'Nằm trên một đường thẳng', 'Tạo góc $60^\\circ$'], 'Ba phương cạnh tại một đỉnh đôi một vuông góc.'),
      fact('Mỗi cạnh của hình lập phương thuộc bao nhiêu mặt?', '2 mặt', ['1 mặt', '3 mặt', '4 mặt'], 'Một cạnh là giao tuyến của hai mặt.'),
    ],
    spatialFacts: [
      fact('Một hình khai triển đúng của hình lập phương gồm bao nhiêu hình vuông bằng nhau?', '6 hình vuông', ['4 hình vuông', '5 hình vuông', '8 hình vuông'], 'Sáu mặt vuông được trải phẳng.'),
      fact('Mặt cắt qua tâm và song song với một mặt của hình lập phương là hình gì?', 'Hình vuông', ['Hình chữ nhật không vuông', 'Tam giác', 'Hình tròn'], 'Mặt cắt song song với mặt cho một hình vuông bằng mặt đó.'),
      fact('Nhìn vuông góc vào một mặt của hình lập phương, hình chiếu thu được là gì?', 'Hình vuông', ['Hình tròn', 'Tam giác', 'Hình thang'], 'Hình chiếu trực diện trùng dạng với mặt vuông.'),
    ],
    objects: objectAssets([
      'fabric-storage-cube|hộp vải vuông|a fabric cube storage box', 'wooden-block|khối gỗ đồ chơi|a wooden toy cube', 'ice-cube|viên đá lạnh|a clear ice cube', 'rubik-cube|khối xoay màu|a generic colored puzzle cube', 'gift-box-cube|hộp quà vuông|a cubic gift box', 'dice|con xúc xắc|a classic cube-shaped die with standard black pips', 'sugar-cube|viên đường|a white sugar cube', 'cube-lamp|đèn bàn dạng khối|a cubic table lamp', 'cube-stool|ghế đôn vuông|a cube-shaped stool', 'cube-shelf|ô kệ vuông|a single cubic shelf compartment', 'building-block|khối xếp hình|a cubic building block', 'cube-planter|chậu cây vuông|a cubic planter', 'cube-candle|nến khối vuông|a cube candle', 'cube-soap|bánh xà phòng vuông|a cube-shaped soap bar', 'cube-package|hộp đóng gói vuông|a cubic shipping package', 'cube-ottoman|ghế bọc nệm vuông|a cube ottoman', 'cube-aquarium|bể cá vuông|a cubic glass aquarium', 'cube-clock|đồng hồ để bàn vuông|a cube desk clock with no readable digits', 'cube-container|hộp nhựa vuông|a cubic plastic container', 'cube-tissue-box|hộp khăn giấy vuông|a cubic tissue box', 'cube-puzzle|đồ chơi ghép khối|a cubic wooden puzzle', 'cube-bin|thùng vuông nhỏ|a small cube-shaped bin', 'cube-cheese|miếng phô mai khối|a cube of cheese', 'cube-chocolate|viên sô-cô-la vuông|a cubic chocolate piece',
    ]),
  },
  rectangular_prism: {
    key: 'rectangular_prism', label: 'Hình hộp chữ nhật', gradeLevel: 7, sourceFile: 'BAI TAP HH CHU NHAT.pdf',
    formulas: [
      { label: 'diện tích xung quanh', value: '$S_{xq}=2(l+w)h$', distractors: ['$S_{xq}=2lw$', '$S_{xq}=lwh$', '$S_{xq}=2(l+w)$'] },
      { label: 'diện tích toàn phần', value: '$S_{tp}=2(lw+lh+wh)$', distractors: ['$S_{tp}=2(l+w)h$', '$S_{tp}=lwh$', '$S_{tp}=lw+lh+wh$'] },
      { label: 'thể tích', value: '$V=lwh$', distractors: ['$V=2(l+w)h$', '$V=lw+h$', '$V=2(lw+lh+wh)$'] },
    ],
    recognitionFacts: [
      fact('Hình hộp chữ nhật có bao nhiêu mặt?', '6 mặt', ['4 mặt', '8 mặt', '12 mặt'], 'Hình hộp chữ nhật có sáu mặt.'),
      fact('Hình hộp chữ nhật có bao nhiêu đỉnh?', '8 đỉnh', ['6 đỉnh', '10 đỉnh', '12 đỉnh'], 'Có tám đỉnh.'),
      fact('Ba kích thước cơ bản của hình hộp chữ nhật là gì?', 'Dài, rộng, cao', ['Bán kính, đường kính, cao', 'Cạnh, cung, tâm', 'Đáy, trung đoạn, đường sinh'], 'Ba kích thước là chiều dài, chiều rộng và chiều cao.'),
      fact('Các mặt của hình hộp chữ nhật thường là hình gì?', 'Hình chữ nhật', ['Hình tròn', 'Tam giác đều', 'Hình quạt'], 'Mỗi mặt là một hình chữ nhật; hình vuông là trường hợp đặc biệt.'),
    ],
    structureFacts: [
      fact('Hai mặt đối diện của hình hộp chữ nhật có quan hệ nào?', 'Song song và bằng nhau', ['Vuông góc và khác nhau', 'Có đúng một cạnh chung', 'Luôn là hình vuông'], 'Các cặp mặt đối diện song song và bằng nhau.'),
      fact('Hình hộp chữ nhật có mấy nhóm cạnh song song?', '3 nhóm', ['2 nhóm', '4 nhóm', '6 nhóm'], 'Ba nhóm tương ứng với dài, rộng và cao.'),
      fact('Ba cạnh gặp nhau tại một đỉnh có quan hệ nào?', 'Đôi một vuông góc', ['Đôi một song song', 'Cùng nằm trên một đường thẳng', 'Bằng nhau trong mọi hình'], 'Ba phương dài, rộng, cao đôi một vuông góc.'),
      fact('Mỗi đỉnh của hình hộp chữ nhật thuộc bao nhiêu mặt?', '3 mặt', ['1 mặt', '2 mặt', '4 mặt'], 'Ba mặt gặp nhau tại mỗi đỉnh.'),
    ],
    spatialFacts: [
      fact('Hình khai triển của hình hộp chữ nhật gồm bao nhiêu hình chữ nhật?', '6 hình', ['4 hình', '5 hình', '8 hình'], 'Sáu mặt được trải phẳng.'),
      fact('Mặt cắt song song với đáy của hình hộp chữ nhật là hình gì?', 'Hình chữ nhật bằng đáy', ['Tam giác', 'Hình tròn', 'Hình chữ nhật luôn nhỏ hơn đáy'], 'Mặt cắt song song với đáy bằng đáy.'),
      fact('Hình chiếu vuông góc theo chiều cao là hình gì?', 'Hình chữ nhật có kích thước dài và rộng', ['Hình tròn', 'Tam giác', 'Hình chữ nhật có rộng và cao'], 'Nhìn từ trên xuống cho hình chữ nhật dài-rộng.'),
    ],
    objects: objectAssets([
      'milk-carton|hộp sữa|a generic rectangular milk carton', 'book|quyển sách|a closed hardcover book', 'brick|viên gạch|a terracotta rectangular brick', 'shoe-box|hộp giày|a plain shoe box', 'refrigerator|tủ lạnh|a compact refrigerator', 'cargo-box|thùng hàng|a cardboard shipping box', 'aquarium|bể cá chữ nhật|a rectangular glass aquarium', 'pencil-case|hộp bút|a rectangular pencil case', 'lunch-box|hộp cơm|a rectangular lunch box', 'eraser|cục tẩy|a rectangular eraser', 'tissue-box|hộp khăn giấy|a rectangular tissue box', 'wooden-chest|rương gỗ|a rectangular wooden chest', 'water-tank|bể nước|a rectangular water tank', 'drawer|ngăn kéo|a single rectangular drawer', 'speaker|loa hộp|a rectangular speaker', 'cereal-box|hộp ngũ cốc|a generic cereal box without text', 'soap-box|hộp xà phòng|a rectangular soap box', 'tool-box|hộp dụng cụ|a rectangular tool box', 'parcel|bưu kiện|a rectangular parcel', 'glass-case|tủ kính|a rectangular glass display case', 'bench|ghế băng|a blocky rectangular bench', 'cooler|thùng giữ nhiệt|a rectangular cooler box', 'truck-cargo|thùng xe tải|a truck cargo box', 'plastic-tray|khay nhựa|a deep rectangular plastic tray',
    ]),
  },
  triangular_prism: prismProfile('triangular_prism', 'Lăng trụ đứng tam giác', 7, 'BAI TAP LANG TRU DUNG TAM GIAC.pdf', [
    'a-frame-tent|lều chữ A|an A-frame camping tent', 'desk-calendar|lịch để bàn|a triangular desk calendar', 'glass-prism|lăng kính thủy tinh|a clear triangular glass prism', 'roof-beam|thanh mái|a triangular-prism roof beam', 'chocolate-bar|thanh sô-cô-la|a triangular prism chocolate bar', 'door-wedge|nêm cửa|a triangular door wedge', 'cheese-wedge|miếng phô mai|a long triangular cheese wedge', 'cake-slice|miếng bánh|a triangular prism cake slice', 'pencil-body|hộp bút tam giác|a long pencil case with an exact triangular-prism body', 'road-barrier|gờ chắn đường|a triangular road barrier', 'bookend|chặn sách|a triangular prism bookend', 'drain-channel|máng thoát nước|a triangular drainage channel', 'greenhouse-roof|mái nhà kính|a triangular prism greenhouse roof', 'camp-shelter|mái che cắm trại|a triangular camping shelter', 'package|hộp quà tam giác|a triangular prism gift package', 'wood-block|khối gỗ tam giác|a triangular prism wood block', 'metal-channel|thanh kim loại|a triangular metal channel', 'sandwich|miếng sandwich|a triangular prism sandwich', 'wedge-ramp|dốc chèn|a triangular wedge ramp', 'roof-tile|ngói nóc|a triangular ridge tile', 'toblerone-box|hộp kẹo tam giác|a generic triangular candy package without branding', 'tent-bag|túi cắm trại|a triangular prism fabric bag', 'display-stand|kệ trưng bày|a triangular prism display stand', 'paperweight|chặn giấy|a triangular glass paperweight',
  ]),
  quadrilateral_prism: prismProfile('quadrilateral_prism', 'Lăng trụ đứng tứ giác', 7, 'BAI TAP LANG TRU DUNG TU GIAC.pdf', [
    'trapezoid-bin|khay linh kiện|a red parts bin with trapezoidal side profile', 'irrigation-channel|mương tưới|a trapezoidal irrigation channel', 'wheel-chock|chèn bánh xe|a trapezoidal wheel chock', 'harvester-bin|thùng máy nông nghiệp|an agricultural machine bin with trapezoidal side', 'bridge-beam|dầm cầu|a quadrilateral prism bridge beam', 'roof-gutter|máng xối|a trapezoidal roof gutter', 'flower-trough|chậu hoa dài|a trapezoidal flower trough', 'feed-trough|máng thức ăn|a livestock feed trough', 'concrete-block|khối bê tông|a quadrilateral prism concrete block', 'metal-duct|ống gió|a trapezoidal metal duct', 'storage-tray|khay chứa|a quadrilateral prism storage tray', 'machine-cover|vỏ máy|a trapezoidal machine cover', 'road-divider|dải phân cách|a trapezoidal road divider', 'boat-hull|thân thuyền mô hình|a simple trapezoidal model boat hull', 'packaging|hộp bao bì|a quadrilateral prism package', 'bench-base|chân ghế|a trapezoidal bench base', 'solar-base|đế pin mặt trời|a trapezoidal solar panel base', 'speaker-cabinet|thùng loa|a trapezoidal speaker cabinet', 'lamp-base|đế đèn|a quadrilateral prism lamp base', 'tool-tray|khay dụng cụ|a trapezoidal tool tray', 'construction-form|ván khuôn|a trapezoidal construction form', 'grain-hopper|phễu chứa hạt|a short quadrilateral-prism grain hopper', 'display-plinth|bệ trưng bày|a trapezoidal display plinth', 'drain-cover|nắp mương|a quadrilateral prism drain cover',
  ]),
  triangular_pyramid: pyramidProfile('triangular_pyramid', 'Hình chóp tam giác đều', 8, 'BAI TAP HINH CHOP TAM GIAC DEU.pdf', false, [
    'magnetic-frame|mô hình nam châm|a magnetic tetrahedron model', 'hanging-planter|chậu treo|an inverted triangular pyramid planter', 'summit-marker|cột mốc|a triangular pyramid summit marker', 'tetra-die|xúc xắc bốn mặt|a plain four-sided tetrahedral die', 'gift-package|hộp quà|a triangular pyramid gift package', 'paper-model|mô hình giấy|a paper tetrahedron model', 'crystal|tinh thể|a tetrahedral crystal', 'roof-cap|chóp mái|a triangular pyramid roof cap', 'toy-block|khối đồ chơi|a tetrahedral toy block', 'tea-bag|túi trà|a pyramid-shaped tea bag', 'desk-ornament|đồ trang trí|a triangular pyramid desk ornament', 'tent|lều nhỏ|a triangular pyramid tent', 'lamp-shade|chụp đèn|a triangular pyramid lampshade', 'metal-frame|khung kim loại|a tetrahedral metal frame', 'ceramic-piece|khối gốm|a ceramic triangular pyramid', 'stone-marker|mốc đá|a triangular pyramid stone marker', 'science-model|mô hình khoa học|a tetrahedron science model', 'chocolate|viên sô-cô-la|a tetrahedral chocolate', 'origami|khối origami|an origami tetrahedron', 'paperweight|chặn giấy|a tetrahedral glass paperweight', 'display-case|hộp trưng bày|a transparent tetrahedral display case', 'garden-light|đèn sân vườn|a triangular pyramid garden light', 'wood-frame|khung gỗ|a tetrahedral wooden frame', 'art-sculpture|tượng trang trí|a geometric tetrahedron sculpture',
  ]),
  square_pyramid: pyramidProfile('square_pyramid', 'Hình chóp tứ giác đều', 8, 'BAI TAP HINH CHOP TU GIAC DEU.pdf', true, [
    'giza-pyramid|kim tự tháp đá|an ancient square stone pyramid', 'glass-pyramid|kim tự tháp kính|a modern glass square pyramid', 'pyramid-tent|lều chóp vuông|a square pyramid camping tent', 'gift-box|hộp quà chóp|a square pyramid gift box', 'roof|mái chóp|a square pyramid roof', 'lantern|đèn trang trí|a square pyramid lantern', 'tea-bag|túi trà|a square pyramid tea bag', 'paper-model|mô hình giấy|a paper square pyramid', 'display-case|hộp trưng bày|a glass square pyramid display case', 'garden-light|đèn sân vườn|a square pyramid garden light', 'monument|đài tưởng niệm|a square pyramid monument', 'crystal|tinh thể|a square pyramid crystal', 'chocolate|viên sô-cô-la|a square pyramid chocolate', 'toy-block|khối đồ chơi|a square pyramid toy block', 'roof-cap|chóp mái|a square pyramid roof cap', 'desk-ornament|đồ trang trí|a square pyramid desk ornament', 'stone-cap|mũ cột đá|a square pyramid stone post cap', 'jewelry-box|hộp trang sức|a square pyramid jewelry box', 'origami|khối origami|an origami square pyramid', 'canopy|mái che|a square pyramid canopy', 'metal-frame|khung kim loại|a square pyramid metal frame', 'sand-pile|đống cát mô hình|a neat square pyramid sand pile', 'paperweight|chặn giấy|a square pyramid glass paperweight', 'architecture-model|mô hình kiến trúc|a square pyramid architecture model',
  ]),
  cylinder: roundProfile('cylinder', 'Hình trụ', 'BT HINH TRU.pdf', [
    'drink-can|lon nước|a generic aluminum drink can', 'paint-can|thùng sơn|a cylindrical paint can', 'trash-bin|thùng rác|a stainless cylindrical trash bin', 'water-tank|bồn nước|a vertical cylindrical water tank', 'pipe|đoạn ống|a short cylindrical pipe', 'drum|cái trống|a cylindrical drum', 'candle|cây nến|a cylindrical candle', 'glass|cốc thủy tinh|a straight cylindrical drinking glass', 'thermos|bình giữ nhiệt|a cylindrical thermos bottle', 'battery|viên pin|a plain cylindrical battery without text', 'tin-can|hộp thiếc|a cylindrical tin can', 'paper-roll|cuộn giấy|a cylindrical paper roll', 'pencil-holder|ống cắm bút|a cylindrical pencil holder', 'column|cột tròn|a cylindrical architectural column', 'silo|tháp chứa|a cylindrical grain silo', 'gas-tank|bình chứa|a horizontal cylindrical tank', 'bucket|xô thẳng|a straight-sided cylindrical bucket', 'cake|bánh tròn|a cylindrical layer cake without text', 'stool|ghế tròn|a cylindrical stool', 'filter|lõi lọc|a cylindrical filter cartridge', 'jar|lọ thủy tinh|a cylindrical glass jar', 'spool|ống cuộn|a cylindrical cable spool core', 'medicine-box|hộp thuốc|a plain cylindrical medicine container', 'lantern|đèn lồng|a cylindrical paper lantern',
  ]),
  cone: coneProfile([
    'party-hat|mũ sinh nhật|a conical party hat', 'traffic-cone|cọc giao thông|a traffic cone without text', 'ice-cream-cone|ốc quế|an empty ice cream cone', 'funnel|cái phễu|a clean kitchen funnel', 'megaphone|loa cầm tay|a plain conical megaphone', 'conical-hat|nón lá|a Vietnamese conical hat', 'roof|mái nón|a conical roof', 'paper-cup|cốc giấy nón|a conical paper cup', 'sand-pile|đống cát|a neat conical sand pile', 'volcano-model|mô hình núi lửa|a simple cone-shaped volcano model', 'lamp-shade|chụp đèn|a conical lampshade', 'tree|cây thông|a stylized natural conical fir tree', 'tent|lều nón|a conical camping tent', 'speaker|loa nón|a conical speaker horn', 'drill-bit|mũi khoan|a clean conical drill tip', 'pencil-tip|đầu bút chì|a sharpened conical pencil tip', 'filter|phễu lọc|a conical coffee filter', 'cake|bánh hình nón|a cone-shaped cake', 'ornament|đồ trang trí|a conical desk ornament', 'marker|cột mốc|a small conical marker', 'chimney-cap|chụp ống khói|a conical chimney cap', 'rocket-nose|mũi tên lửa|a generic conical rocket nose', 'beaker|bình nón|a conical laboratory flask without markings', 'shell|vỏ ốc mô hình|a simple cone-like seashell',
  ]),
  sphere: sphereProfile([
    'football|quả bóng đá|a classic football without logos', 'globe|quả địa cầu|a globe without readable labels', 'orange|quả cam|a fresh orange', 'marble|viên bi|a glass marble', 'balloon|bóng bay tròn|a round balloon', 'fishbowl|bể cá tròn|a spherical fishbowl', 'basketball|quả bóng rổ|a basketball without logos', 'tennis-ball|quả bóng tennis|a tennis ball', 'pearl|viên ngọc|a spherical pearl', 'soap-bubble|bong bóng xà phòng|a single soap bubble', 'planet-model|mô hình hành tinh|a spherical planet model without text', 'ornament|quả châu|a plain spherical ornament', 'lamp|đèn cầu|a spherical table lamp', 'water-tank|bồn cầu|a spherical water tank', 'candy|viên kẹo|a round candy without wrapper', 'bead|hạt cườm|a spherical bead', 'metal-ball|quả cầu kim loại|a polished metal sphere', 'snowball|quả cầu tuyết|a compact snowball', 'yarn-ball|cuộn len tròn|a spherical ball of yarn', 'bowling-ball|quả bóng bowling|a bowling ball without logo', 'crystal-ball|quả cầu thủy tinh|a clear crystal ball', 'rubber-ball|quả bóng cao su|a plain rubber ball', 'moon-model|mô hình mặt trăng|a spherical moon model', 'seed|hạt tròn|a nearly spherical seed',
  ]),
}

function fact(prompt: string, answer: string, distractors: [string, string, string], explanation: string) {
  return { prompt, answer, distractors, explanation }
}

function prismProfile(key: 'triangular_prism' | 'quadrilateral_prism', label: string, gradeLevel: 7, sourceFile: string, objects: string[]): ShapeProfile {
  const triangular = key === 'triangular_prism'
  return {
    key, label, gradeLevel, sourceFile,
    formulas: [
      { label: 'diện tích xung quanh', value: '$S_{xq}=P_{đáy}h$', distractors: ['$S_{xq}=S_{đáy}h$', '$S_{xq}=2P_{đáy}$', '$S_{xq}=\\frac13S_{đáy}h$'] },
      { label: 'diện tích toàn phần', value: '$S_{tp}=P_{đáy}h+2S_{đáy}$', distractors: ['$S_{tp}=P_{đáy}h$', '$S_{tp}=S_{đáy}h$', '$S_{tp}=2P_{đáy}+S_{đáy}$'] },
      { label: 'thể tích', value: '$V=S_{đáy}h$', distractors: ['$V=P_{đáy}h$', '$V=\\frac13S_{đáy}h$', '$V=2S_{đáy}+h$'] },
    ],
    recognitionFacts: [
      fact(`${label} có bao nhiêu mặt đáy?`, '2 mặt đáy', ['1 mặt đáy', '3 mặt đáy', 'Không có mặt đáy'], 'Lăng trụ có hai đáy bằng nhau và song song.'),
      fact(`Mặt bên của ${label.toLocaleLowerCase('vi')} là hình gì?`, 'Hình chữ nhật', ['Hình tròn', 'Hình quạt', 'Tam giác trong mọi trường hợp'], 'Lăng trụ đứng có các mặt bên là hình chữ nhật.'),
      fact(`Hai đáy của ${label.toLocaleLowerCase('vi')} có quan hệ nào?`, 'Bằng nhau và song song', ['Vuông góc và khác nhau', 'Có một cạnh chung', 'Luôn đồng phẳng'], 'Hai đáy bằng nhau, nằm trên hai mặt phẳng song song.'),
      fact(`${label} có bao nhiêu cạnh bên?`, triangular ? '3 cạnh bên' : '4 cạnh bên', triangular ? ['2 cạnh bên', '6 cạnh bên', '9 cạnh bên'] : ['2 cạnh bên', '6 cạnh bên', '8 cạnh bên'], 'Số cạnh bên bằng số đỉnh của một đáy.'),
    ],
    structureFacts: [
      fact('Cạnh bên của lăng trụ đứng có quan hệ nào với mặt đáy?', 'Vuông góc với mặt đáy', ['Song song với mặt đáy', 'Nằm trong mặt đáy', 'Tạo góc $45^\\circ$'], 'Cạnh bên của lăng trụ đứng vuông góc với hai đáy.'),
      fact('Chiều cao của lăng trụ đứng bằng độ dài nào?', 'Một cạnh bên', ['Một cạnh đáy', 'Nửa chu vi đáy', 'Đường chéo đáy'], 'Cạnh bên chính là đoạn vuông góc nối hai đáy.'),
      fact('Các cạnh bên của lăng trụ có quan hệ nào?', 'Song song và bằng nhau', ['Vuông góc từng đôi', 'Có độ dài khác nhau', 'Cắt nhau tại một điểm'], 'Các cạnh bên song song và bằng nhau.'),
      fact('Mỗi mặt bên nối với hai đáy theo các cạnh nào?', 'Hai cạnh tương ứng', ['Hai đường chéo', 'Hai bán kính', 'Hai cung tròn'], 'Mỗi mặt bên ứng với một cặp cạnh đáy tương ứng.'),
    ],
    spatialFacts: [
      fact(`Hình khai triển của ${label.toLocaleLowerCase('vi')} có bao nhiêu mặt đáy?`, '2 mặt đáy bằng nhau', ['1 mặt đáy', '3 mặt đáy', 'Không có mặt đáy'], 'Khai triển giữ đủ hai đáy.'),
      fact('Mặt cắt song song với đáy của lăng trụ là hình như thế nào?', 'Bằng với đáy', ['Luôn nhỏ hơn đáy', 'Luôn là hình tròn', 'Vuông góc với đáy'], 'Mọi mặt cắt song song đáy của lăng trụ đều bằng đáy.'),
      fact('Khi trải mặt xung quanh của lăng trụ đứng, ta nhận được dạng gì?', 'Một dải các hình chữ nhật', ['Một hình tròn', 'Chỉ một tam giác', 'Một hình quạt tròn'], 'Các mặt bên chữ nhật ghép thành một dải.'),
    ],
    objects: objectAssets(objects),
  }
}

function pyramidProfile(key: 'triangular_pyramid' | 'square_pyramid', label: string, gradeLevel: 8, sourceFile: string, square: boolean, objects: string[]): ShapeProfile {
  return {
    key, label, gradeLevel, sourceFile,
    formulas: [
      { label: 'diện tích xung quanh', value: '$S_{xq}=p\\,d$', distractors: ['$S_{xq}=P_{đáy}d$', '$S_{xq}=S_{đáy}h$', '$S_{xq}=\\frac13p\\,d$'] },
      { label: 'diện tích toàn phần', value: '$S_{tp}=p\\,d+S_{đáy}$', distractors: ['$S_{tp}=p\\,d$', '$S_{tp}=2p\\,d$', '$S_{tp}=S_{đáy}h$'] },
      { label: 'thể tích', value: '$V=\\frac13S_{đáy}h$', distractors: ['$V=S_{đáy}h$', '$V=\\frac12S_{đáy}h$', '$V=3S_{đáy}h$'] },
    ],
    recognitionFacts: [
      fact(`${label} có bao nhiêu mặt đáy?`, '1 mặt đáy', ['2 mặt đáy', '3 mặt đáy', 'Không có mặt đáy'], 'Hình chóp chỉ có một mặt đáy.'),
      fact(`Đáy của ${label.toLocaleLowerCase('vi')} là hình gì?`, square ? 'Hình vuông' : 'Tam giác đều', square ? ['Hình chữ nhật bất kỳ', 'Hình tròn', 'Tam giác đều'] : ['Hình vuông', 'Hình tròn', 'Tam giác bất kỳ'], 'Tên của hình chóp cho biết loại đa giác đều ở đáy.'),
      fact('Các mặt bên của hình chóp đều là hình gì?', 'Các tam giác cân bằng nhau', ['Các hình chữ nhật', 'Các hình tròn', 'Các tam giác bất kỳ'], 'Hình chóp đều có các mặt bên là tam giác cân bằng nhau.'),
      fact(`${label} có bao nhiêu đỉnh chóp?`, '1 đỉnh chóp', ['2 đỉnh chóp', '3 đỉnh chóp', 'Không có đỉnh'], 'Các mặt bên cùng gặp tại một đỉnh chóp.'),
    ],
    structureFacts: [
      fact('Chân đường cao của hình chóp đều nằm ở đâu?', 'Tâm của đáy', ['Một đỉnh đáy', 'Ngoài mặt đáy', 'Trên một cạnh bên'], 'Đường cao đi từ đỉnh chóp đến tâm đa giác đều ở đáy.'),
      fact('Trung đoạn của hình chóp đều là đoạn nào?', 'Đường cao của một mặt bên', ['Đường cao của khối', 'Một cạnh đáy', 'Một đường chéo đáy'], 'Trung đoạn nằm trên mặt bên và vuông góc cạnh đáy.'),
      fact('Đường cao của hình chóp có quan hệ nào với mặt đáy?', 'Vuông góc với mặt đáy', ['Song song với mặt đáy', 'Nằm trong mặt đáy', 'Trùng một cạnh đáy'], 'Đường cao là khoảng cách vuông góc từ đỉnh đến đáy.'),
      fact('Cạnh bên của hình chóp nối các điểm nào?', 'Đỉnh chóp với một đỉnh đáy', ['Hai tâm đáy', 'Hai điểm trên cùng cạnh đáy', 'Hai đỉnh chóp'], 'Mỗi cạnh bên nối đỉnh chóp với một đỉnh của đáy.'),
    ],
    spatialFacts: [
      fact(`Hình khai triển của ${label.toLocaleLowerCase('vi')} có bao nhiêu mặt đáy?`, '1 mặt đáy', ['2 mặt đáy', '3 mặt đáy', 'Không có mặt đáy'], 'Hình chóp có một đáy và các tam giác bên.'),
      fact('Khi cắt hình chóp bởi mặt phẳng song song đáy, mặt cắt có dạng nào?', 'Đồng dạng với đáy', ['Luôn là hình tròn', 'Vuông góc với đáy', 'Lớn hơn đáy'], 'Mặt cắt song song đáy đồng dạng và nhỏ hơn đáy.'),
      fact('Các tam giác mặt bên gặp nhau tại điểm nào khi gấp hình khai triển?', 'Đỉnh chóp', ['Tâm đáy', 'Trung điểm một cạnh đáy', 'Một điểm ngoài hình'], 'Các đỉnh ngoài của các tam giác trùng nhau thành đỉnh chóp.'),
    ],
    objects: objectAssets(objects),
  }
}

function roundProfile(key: 'cylinder', label: string, sourceFile: string, objects: string[]): ShapeProfile {
  return {
    key, label, gradeLevel: 9, sourceFile,
    formulas: [
      { label: 'diện tích xung quanh', value: '$S_{xq}=2\\pi Rh$', distractors: ['$S_{xq}=\\pi R^2h$', '$S_{xq}=2\\pi R^2$', '$S_{xq}=\\pi Rh$'] },
      { label: 'diện tích toàn phần', value: '$S_{tp}=2\\pi R(h+R)$', distractors: ['$S_{tp}=2\\pi Rh$', '$S_{tp}=\\pi R^2h$', '$S_{tp}=\\pi R(h+R)$'] },
      { label: 'thể tích', value: '$V=\\pi R^2h$', distractors: ['$V=2\\pi Rh$', '$V=\\frac13\\pi R^2h$', '$V=\\pi Rh^2$'] },
    ],
    recognitionFacts: [
      fact('Hình trụ có bao nhiêu đáy?', '2 đáy', ['1 đáy', '3 đáy', 'Không có đáy'], 'Hình trụ có hai đáy tròn bằng nhau.'),
      fact('Hai đáy của hình trụ là hai hình gì?', 'Hai hình tròn bằng nhau', ['Hai tam giác', 'Hai hình vuông', 'Hai hình quạt'], 'Hai đáy là hai hình tròn bằng nhau và song song.'),
      fact('Hình trụ có bao nhiêu đỉnh?', 'Không có đỉnh', ['1 đỉnh', '2 đỉnh', '4 đỉnh'], 'Mặt xung quanh trơn cong nên không tạo đỉnh.'),
      fact('Mặt xung quanh của hình trụ là loại mặt nào?', 'Mặt cong', ['Mặt tam giác', 'Mặt vuông', 'Mặt cầu'], 'Hình trụ có một mặt xung quanh cong.'),
    ],
    structureFacts: [
      fact('Đường sinh của hình trụ có độ dài bằng đại lượng nào?', 'Chiều cao', ['Bán kính', 'Đường kính', 'Chu vi đáy'], 'Ở hình trụ đứng, đường sinh bằng chiều cao.'),
      fact('Trục của hình trụ đi qua các điểm nào?', 'Tâm của hai đáy', ['Hai điểm bất kỳ trên một đáy', 'Một tâm và một điểm ngoài hình', 'Hai điểm trên mặt cong'], 'Trục nối tâm hai đáy.'),
      fact('Bán kính hai đáy của hình trụ có quan hệ nào?', 'Bằng nhau', ['Một bán kính gấp đôi', 'Khác nhau tùy chiều cao', 'Bằng chiều cao'], 'Hai đường tròn đáy bằng nhau.'),
      fact('Chiều cao hình trụ là khoảng cách nào?', 'Khoảng cách giữa hai mặt đáy', ['Chu vi một đáy', 'Đường kính đáy', 'Độ dài cung đáy'], 'Chiều cao là khoảng cách vuông góc giữa hai đáy.'),
    ],
    spatialFacts: [
      fact('Khai triển mặt xung quanh hình trụ được hình gì?', 'Hình chữ nhật', ['Hình tròn', 'Hình quạt tròn', 'Tam giác'], 'Mặt cong trải phẳng thành hình chữ nhật.'),
      fact('Mặt cắt qua trục của hình trụ là hình gì?', 'Hình chữ nhật', ['Hình tròn', 'Tam giác', 'Hình quạt'], 'Mặt phẳng qua trục cắt hai đường sinh và hai đường kính.'),
      fact('Mặt cắt song song với đáy hình trụ là hình gì?', 'Hình tròn bằng đáy', ['Hình chữ nhật', 'Tam giác', 'Hình tròn luôn nhỏ hơn đáy'], 'Mặt cắt song song đáy bằng đáy.'),
    ],
    objects: objectAssets(objects),
  }
}

function coneProfile(objects: string[]): ShapeProfile {
  return {
    key: 'cone', label: 'Hình nón', gradeLevel: 9, sourceFile: 'BT HINH NON.pdf',
    formulas: [
      { label: 'diện tích xung quanh', value: '$S_{xq}=\\pi Rl$', distractors: ['$S_{xq}=2\\pi Rh$', '$S_{xq}=\\pi R^2$', '$S_{xq}=\\frac13\\pi Rl$'] },
      { label: 'diện tích toàn phần', value: '$S_{tp}=\\pi R(l+R)$', distractors: ['$S_{tp}=\\pi Rl$', '$S_{tp}=2\\pi R(l+R)$', '$S_{tp}=\\pi R^2h$'] },
      { label: 'thể tích', value: '$V=\\frac13\\pi R^2h$', distractors: ['$V=\\pi R^2h$', '$V=\\frac12\\pi R^2h$', '$V=\\pi Rlh$'] },
    ],
    recognitionFacts: [
      fact('Hình nón có bao nhiêu đáy?', '1 đáy', ['2 đáy', '3 đáy', 'Không có đáy'], 'Hình nón có một đáy tròn.'),
      fact('Hình nón có bao nhiêu đỉnh?', '1 đỉnh', ['Không có đỉnh', '2 đỉnh', '4 đỉnh'], 'Các đường sinh gặp nhau tại một đỉnh.'),
      fact('Đáy của hình nón là hình gì?', 'Hình tròn', ['Hình vuông', 'Tam giác', 'Hình quạt'], 'Đáy nón là một hình tròn.'),
      fact('Mặt xung quanh hình nón là loại mặt nào?', 'Mặt cong', ['Mặt chữ nhật', 'Mặt vuông', 'Mặt cầu'], 'Mặt xung quanh của nón là mặt cong.'),
    ],
    structureFacts: [
      fact('Đường cao hình nón nối đỉnh với điểm nào?', 'Tâm đáy', ['Một điểm bất kỳ trên đường tròn đáy', 'Trung điểm đường sinh', 'Một điểm ngoài đáy'], 'Đường cao đi từ đỉnh vuông góc đến tâm đáy.'),
      fact('Đường sinh của hình nón nối những điểm nào?', 'Đỉnh với một điểm trên đường tròn đáy', ['Hai điểm trên đáy', 'Tâm với tâm', 'Hai đỉnh'], 'Mỗi đường sinh nối đỉnh với đường tròn đáy.'),
      fact('Trong hình nón tròn xoay, $R,h,l$ tạo tam giác có quan hệ nào?', '$l^2=R^2+h^2$', ['$h^2=R^2+l^2$', '$R=l+h$', '$l=Rh$'], 'Mặt cắt qua trục cho tam giác vuông với cạnh huyền là đường sinh.'),
      fact('Chiều cao hình nón có quan hệ nào với mặt đáy?', 'Vuông góc với mặt đáy', ['Song song với mặt đáy', 'Nằm trên đường tròn đáy', 'Bằng chu vi đáy'], 'Chiều cao vuông góc với đáy tại tâm.'),
    ],
    spatialFacts: [
      fact('Khai triển mặt xung quanh hình nón được hình gì?', 'Hình quạt tròn', ['Hình chữ nhật', 'Hình tròn đầy đủ', 'Tam giác'], 'Mặt cong trải phẳng thành một hình quạt.'),
      fact('Độ dài cung của hình quạt khai triển bằng đại lượng nào?', 'Chu vi đường tròn đáy', ['Bán kính đáy', 'Chiều cao nón', 'Diện tích đáy'], 'Cung quạt ghép đúng quanh đường tròn đáy.'),
      fact('Mặt cắt qua trục hình nón là hình gì?', 'Tam giác cân', ['Hình chữ nhật', 'Hình tròn', 'Hình thang'], 'Hai đường sinh đối xứng tạo tam giác cân.'),
    ],
    objects: objectAssets(objects),
  }
}

function sphereProfile(objects: string[]): ShapeProfile {
  return {
    key: 'sphere', label: 'Hình cầu', gradeLevel: 9, sourceFile: 'BT HINH CAU.pdf',
    formulas: [
      { label: 'diện tích mặt cầu', value: '$S=4\\pi R^2$', distractors: ['$S=\\pi R^2$', '$S=2\\pi R^2$', '$S=4\\pi R^3$'] },
      { label: 'thể tích hình cầu', value: '$V=\\frac43\\pi R^3$', distractors: ['$V=4\\pi R^2$', '$V=\\frac23\\pi R^3$', '$V=\\pi R^3$'] },
      { label: 'đường kính', value: '$d=2R$', distractors: ['$d=R$', '$d=\\pi R$', '$d=R^2$'] },
    ],
    recognitionFacts: [
      fact('Đoạn nối tâm với một điểm trên mặt cầu gọi là gì?', 'Bán kính', ['Đường sinh', 'Trung đoạn', 'Chiều cao'], 'Mọi điểm trên mặt cầu cách tâm một khoảng bằng bán kính.'),
      fact('Hình cầu có bao nhiêu mặt đáy?', 'Không có mặt đáy', ['1 mặt đáy', '2 mặt đáy', '4 mặt đáy'], 'Hình cầu không có mặt phẳng đáy.'),
      fact('Đường kính hình cầu bằng bao nhiêu lần bán kính?', '2 lần', ['1 lần', '3 lần', '4 lần'], 'Đường kính bằng hai bán kính.'),
      fact('Hình cầu được tạo khi quay hình nào quanh đường kính?', 'Nửa hình tròn', ['Tam giác vuông', 'Hình chữ nhật', 'Hình vuông'], 'Quay nửa hình tròn quanh đường kính tạo hình cầu.'),
    ],
    structureFacts: [
      fact('Mọi điểm trên mặt cầu cách tâm một khoảng như thế nào?', 'Bằng bán kính', ['Bằng đường kính', 'Khác nhau', 'Bằng 0'], 'Đây là tính chất định nghĩa của mặt cầu.'),
      fact('Hai đầu mút của một đường kính nằm ở đâu?', 'Trên mặt cầu và đối diện qua tâm', ['Cùng một phía của tâm', 'Bên trong hình cầu', 'Ngoài mặt cầu'], 'Đường kính đi qua tâm và có hai đầu trên mặt cầu.'),
      fact('Bán kính và đường kính cùng đơn vị với đại lượng nào?', 'Độ dài', ['Diện tích', 'Thể tích', 'Góc'], 'Đây đều là các độ dài.'),
      fact('Tâm hình cầu có vị trí nào?', 'Cách đều mọi điểm trên mặt cầu', ['Nằm trên mặt cầu', 'Nằm ngoài hình cầu', 'Trùng mọi điểm'], 'Tâm là điểm cách đều các điểm trên mặt cầu.'),
    ],
    spatialFacts: [
      fact('Mặt cắt qua tâm của hình cầu là hình gì?', 'Hình tròn lớn', ['Hình vuông', 'Tam giác', 'Hình quạt'], 'Mặt cắt qua tâm có bán kính bằng bán kính cầu.'),
      fact('Mặt cắt không qua tâm của hình cầu có bán kính như thế nào?', 'Nhỏ hơn bán kính cầu', ['Bằng đường kính cầu', 'Lớn hơn bán kính cầu', 'Luôn bằng bán kính cầu'], 'Càng xa tâm, đường tròn mặt cắt càng nhỏ.'),
      fact('Hình cầu có hình khai triển phẳng chính xác không?', 'Không có', ['Có một hình tròn', 'Có một hình chữ nhật', 'Có một hình quạt'], 'Mặt cầu không thể trải phẳng chính xác mà không biến dạng.'),
    ],
    objects: objectAssets(objects),
  }
}

function normalizedVisualType(question: CanonicalQuestion): QuestionVisualType {
  if (question.assetSpec?.kind === 'shape-diagram' || question.assetSpec?.kind === 'geometry-svg') return 'svg'
  if (question.assetSpec?.kind === 'option-image-grid' || question.assetSpec?.kind === 'comparison-grid') return 'mixed'
  if (question.assetSpec?.kind === 'question-image') {
    return question.assetSpec.visualOrigin === 'deterministic-teacher-source' ? 'svg' : 'photo'
  }
  return 'text'
}

function classify(question: CanonicalQuestion): CompetencyCode {
  const code = `${question.skillCode ?? ''} ${question.subtopicCode ?? ''}`.toLocaleLowerCase('vi')
  if (/inverse|unknown|find-|tìm-ngược/.test(code)) return 'inverse_calculation'
  if (/unit|convert|capacity|round|estimate|litre|liter/.test(code)) return 'units_estimation'
  if (/net|cross|section|rotation|projection|view|spatial|diagonal/.test(code)) return 'spatial'
  if (/application|cost|material|tank|container|real|object|covering|composite|open-/.test(code)) return 'real_world'
  if (/scale|comparison|error|reasoning|ratio/.test(code) || question.skill === 'reasoning') return 'reasoning'
  if (question.skill === 'formula') return 'formula'
  if (question.skill === 'calculation') return 'direct_calculation'
  if (question.skill === 'structure' || question.topic === 'objects') return 'structure'
  return 'fundamentals'
}

function cognitiveLevel(competency: CompetencyCode, difficulty: QuestionDifficulty): CognitiveLevel {
  if (difficulty === 'hard' || competency === 'reasoning') return 'analyze'
  if (['direct_calculation', 'inverse_calculation', 'units_estimation', 'real_world'].includes(competency)) return 'apply'
  if (['structure', 'spatial', 'formula'].includes(competency)) return 'understand'
  return 'remember'
}

function skillFor(competency: CompetencyCode): AssessmentSkill {
  if (competency === 'fundamentals') return 'recognition'
  if (competency === 'structure' || competency === 'spatial') return 'structure'
  if (competency === 'formula') return 'formula'
  if (competency === 'direct_calculation' || competency === 'inverse_calculation' || competency === 'units_estimation') return 'calculation'
  if (competency === 'reasoning') return 'reasoning'
  return 'application'
}

function formatNumber(value: number) {
  if (Number.isInteger(value)) return value.toLocaleString('vi-VN')
  return value.toFixed(2).replace(/0+$/, '').replace(/\.$/, '').replace('.', ',')
}

function numericDraft(prompt: string, correct: number, unit: string, explanation: string, subtopicCode: string, difficulty: QuestionDifficulty, index: number): Draft {
  const delta = Math.max(1, Math.round(Math.abs(correct) * (difficulty === 'easy' ? 0.25 : 0.15)))
  const values = [correct + delta, Math.max(0.1, correct - delta), correct * 2]
  const answer = `${formatNumber(correct)} ${unit}`.trim()
  const distractors = values.map((value) => `${formatNumber(value)} ${unit}`.trim()) as [string, string, string]
  if (new Set([answer, ...distractors]).size < 4) distractors[2] = `${formatNumber(correct + delta * (index + 2))} ${unit}`.trim()
  return {
    prompt,
    answer,
    distractors,
    explanation,
    hint: 'Ghi công thức, thay số theo cùng một đơn vị rồi kiểm tra bậc của đơn vị kết quả.',
    skill: 'calculation',
    subtopicCode,
    contextType: 'abstract',
    verification: { expectedNumber: correct, tolerance: 0.011, rule: subtopicCode },
  }
}

function directDraft(profile: ShapeProfile, difficulty: QuestionDifficulty, index: number): Draft {
  const a = 2 + index % 8
  const b = 3 + index % 7
  const h = 4 + index % 9
  const mode = index % 3
  if (profile.key === 'cube') {
    if (mode === 0) return numericDraft(`Hình lập phương cạnh ${a} cm có thể tích bằng bao nhiêu?`, a ** 3, 'cm³', `$V=${a}^3=${a ** 3}\\,cm^3$.`, 'volume-direct', difficulty, index)
    if (mode === 1) return numericDraft(`Hình lập phương cạnh ${a} cm có diện tích xung quanh bằng bao nhiêu?`, 4 * a * a, 'cm²', `$S_{xq}=4\\times${a}^2=${4 * a * a}\\,cm^2$.`, 'lateral-area-direct', difficulty, index)
    return numericDraft(`Hình lập phương cạnh ${a} cm có diện tích toàn phần bằng bao nhiêu?`, 6 * a * a, 'cm²', `$S_{tp}=6\\times${a}^2=${6 * a * a}\\,cm^2$.`, 'total-area-direct', difficulty, index)
  }
  if (profile.key === 'rectangular_prism') {
    if (mode === 0) return numericDraft(`Hình hộp chữ nhật dài ${a + 4} cm, rộng ${b} cm, cao ${h} cm có thể tích bằng bao nhiêu?`, (a + 4) * b * h, 'cm³', `$V=${a + 4}\\times${b}\\times${h}=${(a + 4) * b * h}\\,cm^3$.`, 'volume-direct', difficulty, index)
    if (mode === 1) return numericDraft(`Hình hộp chữ nhật dài ${a + 4} cm, rộng ${b} cm, cao ${h} cm có diện tích xung quanh bằng bao nhiêu?`, 2 * (a + 4 + b) * h, 'cm²', `$S_{xq}=2(${a + 4}+${b})\\times${h}=${2 * (a + 4 + b) * h}\\,cm^2$.`, 'lateral-area-direct', difficulty, index)
    return numericDraft(`Hình hộp chữ nhật dài ${a + 4} cm, rộng ${b} cm, cao ${h} cm có diện tích toàn phần bằng bao nhiêu?`, 2 * ((a + 4) * b + (a + 4) * h + b * h), 'cm²', 'Cộng diện tích của ba cặp mặt đối diện.', 'total-area-direct', difficulty, index)
  }
  if (profile.key === 'triangular_prism') {
    const baseArea = b * h / 2
    const prismHeight = a + 5
    if (mode === 0) return numericDraft(`Lăng trụ đứng có đáy tam giác với đáy ${b} cm, chiều cao tam giác ${h} cm và chiều cao lăng trụ ${prismHeight} cm. Thể tích bằng bao nhiêu?`, baseArea * prismHeight, 'cm³', `$S_{đáy}=${b}\\times${h}:2=${formatNumber(baseArea)}\\,cm^2$; $V=S_{đáy}h=${formatNumber(baseArea * prismHeight)}\\,cm^3$.`, 'volume-direct', difficulty, index)
    const perimeter = 3 * (a + 2)
    if (mode === 1) return numericDraft(`Lăng trụ đứng tam giác có chu vi đáy ${perimeter} cm và cao ${prismHeight} cm. Diện tích xung quanh bằng bao nhiêu?`, perimeter * prismHeight, 'cm²', `$S_{xq}=P_{đáy}h=${perimeter}\\times${prismHeight}=${perimeter * prismHeight}\\,cm^2$.`, 'lateral-area-direct', difficulty, index)
    return numericDraft(`Lăng trụ đứng tam giác có diện tích đáy ${Math.round(baseArea)} cm², chu vi đáy ${perimeter} cm và cao ${prismHeight} cm. Diện tích toàn phần bằng bao nhiêu?`, perimeter * prismHeight + 2 * Math.round(baseArea), 'cm²', '$S_{tp}=P_{đáy}h+2S_{đáy}$.', 'total-area-direct', difficulty, index)
  }
  if (profile.key === 'quadrilateral_prism') {
    const baseArea = (a + 3) * b
    const prismHeight = h + 2
    if (mode === 0) return numericDraft(`Lăng trụ đứng có đáy hình chữ nhật ${a + 3} cm × ${b} cm và cao ${prismHeight} cm. Thể tích bằng bao nhiêu?`, baseArea * prismHeight, 'cm³', `$V=S_{đáy}h=${baseArea}\\times${prismHeight}=${baseArea * prismHeight}\\,cm^3$.`, 'volume-direct', difficulty, index)
    const perimeter = 2 * (a + 3 + b)
    if (mode === 1) return numericDraft(`Lăng trụ đứng tứ giác có chu vi đáy ${perimeter} cm và cao ${prismHeight} cm. Diện tích xung quanh bằng bao nhiêu?`, perimeter * prismHeight, 'cm²', `$S_{xq}=P_{đáy}h=${perimeter * prismHeight}\\,cm^2$.`, 'lateral-area-direct', difficulty, index)
    return numericDraft(`Lăng trụ đứng tứ giác có diện tích đáy ${baseArea} cm², chu vi đáy ${perimeter} cm và cao ${prismHeight} cm. Diện tích toàn phần bằng bao nhiêu?`, perimeter * prismHeight + 2 * baseArea, 'cm²', '$S_{tp}=P_{đáy}h+2S_{đáy}$.', 'total-area-direct', difficulty, index)
  }
  if (profile.key === 'triangular_pyramid' || profile.key === 'square_pyramid') {
    const baseArea = profile.key === 'square_pyramid' ? (a + 2) ** 2 : 3 * (a + 2)
    const height = 3 * (2 + index % 5)
    if (mode === 0) return numericDraft(`${profile.label} có diện tích đáy ${baseArea} cm² và chiều cao ${height} cm. Thể tích bằng bao nhiêu?`, baseArea * height / 3, 'cm³', `$V=\\frac13S_{đáy}h=${formatNumber(baseArea * height / 3)}\\,cm^3$.`, 'volume-direct', difficulty, index)
    const semiperimeter = 8 + index % 8
    const slant = 5 + index % 7
    if (mode === 1) return numericDraft(`${profile.label} có nửa chu vi đáy ${semiperimeter} cm và trung đoạn ${slant} cm. Diện tích xung quanh bằng bao nhiêu?`, semiperimeter * slant, 'cm²', `$S_{xq}=p\\,d=${semiperimeter}\\times${slant}=${semiperimeter * slant}\\,cm^2$.`, 'lateral-area-direct', difficulty, index)
    return numericDraft(`${profile.label} có diện tích đáy ${baseArea} cm², nửa chu vi đáy ${semiperimeter} cm và trung đoạn ${slant} cm. Diện tích toàn phần bằng bao nhiêu?`, baseArea + semiperimeter * slant, 'cm²', '$S_{tp}=S_{đáy}+p\\,d$.', 'total-area-direct', difficulty, index)
  }
  if (profile.key === 'cylinder') {
    const r = 2 + index % 7
    const height = 4 + index % 9
    if (mode === 0) return numericDraft(`Hình trụ bán kính ${r} cm, cao ${height} cm, lấy $\\pi=3,14$. Thể tích bằng bao nhiêu?`, round2(3.14 * r * r * height), 'cm³', `$V=3,14\\times${r}^2\\times${height}=${formatNumber(round2(3.14 * r * r * height))}\\,cm^3$.`, 'volume-direct', difficulty, index)
    if (mode === 1) return numericDraft(`Hình trụ bán kính ${r} cm, cao ${height} cm, lấy $\\pi=3,14$. Diện tích xung quanh bằng bao nhiêu?`, round2(2 * 3.14 * r * height), 'cm²', '$S_{xq}=2\\pi Rh$.', 'lateral-area-direct', difficulty, index)
    return numericDraft(`Hình trụ bán kính ${r} cm, cao ${height} cm, lấy $\\pi=3,14$. Diện tích toàn phần bằng bao nhiêu?`, round2(2 * 3.14 * r * (height + r)), 'cm²', '$S_{tp}=2\\pi R(h+R)$.', 'total-area-direct', difficulty, index)
  }
  if (profile.key === 'cone') {
    const triples = [[3, 4, 5], [5, 12, 13], [6, 8, 10], [8, 15, 17]] as const
    const [r, height, slant] = triples[index % triples.length]!
    if (mode === 0) return numericDraft(`Hình nón bán kính ${r} cm, cao ${height} cm, lấy $\\pi=3,14$. Thể tích bằng bao nhiêu?`, round2(3.14 * r * r * height / 3), 'cm³', '$V=\\frac13\\pi R^2h$.', 'volume-direct', difficulty, index)
    if (mode === 1) return numericDraft(`Hình nón bán kính ${r} cm, đường sinh ${slant} cm, lấy $\\pi=3,14$. Diện tích xung quanh bằng bao nhiêu?`, round2(3.14 * r * slant), 'cm²', '$S_{xq}=\\pi Rl$.', 'lateral-area-direct', difficulty, index)
    return numericDraft(`Hình nón bán kính ${r} cm, đường sinh ${slant} cm, lấy $\\pi=3,14$. Diện tích toàn phần bằng bao nhiêu?`, round2(3.14 * r * (slant + r)), 'cm²', '$S_{tp}=\\pi R(l+R)$.', 'total-area-direct', difficulty, index)
  }
  const r = 3 + index % 6
  if (mode === 0) return numericDraft(`Hình cầu bán kính ${r} cm, lấy $\\pi=3,14$. Diện tích mặt cầu bằng bao nhiêu?`, round2(4 * 3.14 * r * r), 'cm²', '$S=4\\pi R^2$.', 'surface-area-direct', difficulty, index)
  if (mode === 1) return numericDraft(`Hình cầu bán kính ${r} cm, lấy $\\pi=3,14$. Thể tích bằng bao nhiêu?`, round2(4 * 3.14 * r ** 3 / 3), 'cm³', '$V=\\frac43\\pi R^3$.', 'volume-direct', difficulty, index)
  return numericDraft(`Hình cầu có đường kính ${2 * r} cm. Bán kính bằng bao nhiêu?`, r, 'cm', `$R=${2 * r}:2=${r}$ cm.`, 'radius-direct', difficulty, index)
}

function inverseDraft(profile: ShapeProfile, difficulty: QuestionDifficulty, index: number): Draft {
  const a = 2 + index % 8
  if (profile.key === 'cube') {
    if (index % 2 === 0) return numericDraft(`Hình lập phương có thể tích ${a ** 3} cm³. Cạnh của hình bằng bao nhiêu?`, a, 'cm', `V=a^3 nên $a=\\sqrt[3]{${a ** 3}}=${a}$ cm.`, 'inverse-edge-volume', difficulty, index)
    return numericDraft(`Hình lập phương có diện tích toàn phần ${6 * a * a} cm². Cạnh của hình bằng bao nhiêu?`, a, 'cm', `$a=\\sqrt{S_{tp}:6}=${a}$ cm.`, 'inverse-edge-area', difficulty, index)
  }
  if (profile.key === 'rectangular_prism') {
    const l = a + 5; const w = a + 1; const h = a + 2
    return numericDraft(`Hình hộp chữ nhật có thể tích ${l * w * h} cm³, dài ${l} cm và rộng ${w} cm. Chiều cao bằng bao nhiêu?`, h, 'cm', `$h=V:(lw)=${l * w * h}:(${l}\\times${w})=${h}$ cm.`, 'inverse-height', difficulty, index)
  }
  if (profile.key === 'triangular_prism' || profile.key === 'quadrilateral_prism') {
    const baseArea = 12 + 3 * (index % 7); const height = 5 + index % 8
    return numericDraft(`${profile.label} có thể tích ${baseArea * height} cm³ và diện tích đáy ${baseArea} cm². Chiều cao bằng bao nhiêu?`, height, 'cm', `$h=V:S_{đáy}=${height}$ cm.`, 'inverse-height', difficulty, index)
  }
  if (profile.key === 'triangular_pyramid' || profile.key === 'square_pyramid') {
    const baseArea = 12 + 3 * (index % 9); const height = 6 + 3 * (index % 5); const volume = baseArea * height / 3
    if (index % 2 === 0) return numericDraft(`${profile.label} có thể tích ${volume} cm³ và diện tích đáy ${baseArea} cm². Chiều cao bằng bao nhiêu?`, height, 'cm', `$h=3V:S_{đáy}=${height}$ cm.`, 'inverse-height', difficulty, index)
    return numericDraft(`${profile.label} có thể tích ${volume} cm³ và chiều cao ${height} cm. Diện tích đáy bằng bao nhiêu?`, baseArea, 'cm²', `$S_{đáy}=3V:h=${baseArea}\\,cm^2$.`, 'inverse-base-area', difficulty, index)
  }
  if (profile.key === 'cylinder') {
    const r = 2 + index % 7; const h = 4 + index % 8; const volume = round2(3.14 * r * r * h)
    if (index % 2 === 0) return numericDraft(`Hình trụ có thể tích ${formatNumber(volume)} cm³, bán kính ${r} cm, lấy $\\pi=3,14$. Chiều cao bằng bao nhiêu?`, h, 'cm', '$h=V:(\\pi R^2)$.', 'inverse-height', difficulty, index)
    const lateral = round2(2 * 3.14 * r * h)
    return numericDraft(`Hình trụ có diện tích xung quanh ${formatNumber(lateral)} cm², cao ${h} cm, lấy $\\pi=3,14$. Bán kính bằng bao nhiêu?`, r, 'cm', '$R=S_{xq}:(2\\pi h)$.', 'inverse-radius', difficulty, index)
  }
  if (profile.key === 'cone') {
    const r = 3 + index % 6; const h = 6 + 3 * (index % 5); const volume = round2(3.14 * r * r * h / 3)
    return numericDraft(`Hình nón có thể tích ${formatNumber(volume)} cm³, bán kính ${r} cm, lấy $\\pi=3,14$. Chiều cao bằng bao nhiêu?`, h, 'cm', '$h=3V:(\\pi R^2)$.', 'inverse-height', difficulty, index)
  }
  const r = 3 + index % 6
  const area = round2(4 * 3.14 * r * r)
  return numericDraft(`Hình cầu có diện tích mặt cầu ${formatNumber(area)} cm², lấy $\\pi=3,14$. Bán kính bằng bao nhiêu?`, r, 'cm', '$R=\\sqrt{S:(4\\pi)}$.', 'inverse-radius', difficulty, index)
}

function round2(value: number) {
  return Math.round(value * 100) / 100
}

function baseDraft(profile: ShapeProfile, competency: CompetencyCode, difficulty: QuestionDifficulty, index: number): Draft {
  if (competency === 'fundamentals') {
    if (index < profile.recognitionFacts.length) return factDraft(profile.recognitionFacts[index]!, 'recognition', `fundamentals-${index + 1}`)
    const object = profile.objects[index % profile.objects.length]!
    const distractors = SHAPE_LABELS.filter((label) => label !== profile.label).slice(index % 5, index % 5 + 3) as [string, string, string]
    return {
      prompt: `${object.label[0]!.toLocaleUpperCase('vi')}${object.label.slice(1)} thường được mô hình hóa gần đúng bởi khối hình nào?`,
      answer: profile.label, distractors,
      explanation: `${object.label[0]!.toLocaleUpperCase('vi')}${object.label.slice(1)} có đặc trưng hình học gần với ${profile.label.toLocaleLowerCase('vi')}.`,
      hint: 'Bỏ qua chi tiết nhỏ và so sánh đường bao chính của vật thể.', skill: 'recognition', subtopicCode: `object-recognition-${index + 1}`, contextType: 'daily_life',
    }
  }
  if (competency === 'structure') {
    const selected = profile.structureFacts[index % profile.structureFacts.length]!
    const draft = factDraft(selected, 'structure', `structure-${index + 1}`)
    const shapeLabel = profile.label.toLocaleLowerCase('vi')
    if (index < profile.structureFacts.length && difficulty === 'easy') {
      return selected.prompt.toLocaleLowerCase('vi').includes(shapeLabel)
        ? draft
        : { ...draft, prompt: `Trên mô hình ${shapeLabel}, ${selected.prompt[0]!.toLocaleLowerCase('vi')}${selected.prompt.slice(1)}` }
    }
    const mediumContexts = [
      'Khi quan sát mô hình trong suốt',
      'Khi làm nổi bật các cạnh trên mô hình',
      'Sau khi xoay mô hình để nhìn rõ các mặt',
      'Trong bước nhận diện cấu tạo',
      'Khi đối chiếu các mặt đối diện',
      'Khi nhìn mô hình từ một góc xiên',
      'Trên mô hình đã ghi tên các đỉnh',
      'Khi kiểm tra các yếu tố gặp nhau tại một đỉnh',
    ]
    const hardContexts = [
      'Một học sinh xoay mô hình theo nhiều hướng để kiểm chứng cấu tạo',
      'Sau khi loại bỏ các nhận xét nhầm giữa mặt, cạnh và đỉnh',
      'Khi đồng thời xét quan hệ giữa các mặt và các cạnh',
      'Trong bước giải thích vì sao mô hình giữ nguyên cấu trúc khi xoay',
    ]
    const contexts = difficulty === 'hard' ? hardContexts : mediumContexts
    const context = contexts[Math.floor(index / profile.structureFacts.length) % contexts.length]!
    return { ...draft, prompt: `${context}, xét ${shapeLabel}: ${selected.prompt[0]!.toLocaleLowerCase('vi')}${selected.prompt.slice(1)}` }
  }
  if (competency === 'spatial') {
    const selected = profile.spatialFacts[index % profile.spatialFacts.length]!
    const draft = factDraft(selected, 'structure', `spatial-${index + 1}`)
    const shapeLabel = profile.label.toLocaleLowerCase('vi')
    if (index < profile.spatialFacts.length && difficulty === 'easy') {
      return selected.prompt.toLocaleLowerCase('vi').includes(shapeLabel)
        ? draft
        : { ...draft, prompt: `Với ${shapeLabel}, ${selected.prompt[0]!.toLocaleLowerCase('vi')}${selected.prompt.slice(1)}` }
    }
    const mediumContexts = [
      'sau khi gấp mô hình giấy',
      'khi mở phẳng hình khai triển',
      'khi nhìn theo phương vuông góc',
      'sau khi xoay mô hình một phần tư vòng',
      'khi so sánh hình trước và sau khi gấp',
      'khi xác định các mặt sẽ ghép với nhau',
    ]
    const hardContexts = [
      'sau khi dự đoán vị trí các mặt rồi mới gấp mô hình',
      'khi kết hợp hình khai triển với hướng nhìn vuông góc',
      'sau khi xoay mô hình và đối chiếu lại các mặt tương ứng',
      'khi kiểm tra đồng thời hình chiếu và mặt cắt',
      'sau khi loại bỏ các cách gấp làm hai mặt chồng lên nhau',
    ]
    const contexts = difficulty === 'hard' ? hardContexts : mediumContexts
    const context = contexts[Math.floor(index / profile.spatialFacts.length) % contexts.length]!
    return { ...draft, prompt: `Xét ${shapeLabel} ${context}, ${selected.prompt[0]!.toLocaleLowerCase('vi')}${selected.prompt.slice(1)}` }
  }
  if (competency === 'formula') {
    const formula = profile.formulas[index % profile.formulas.length]!
    const formulaPrompts = [
      `Công thức đúng để tính ${formula.label} của ${profile.label.toLocaleLowerCase('vi')} là công thức nào?`,
      `Một bạn cần tính ${formula.label} của ${profile.label.toLocaleLowerCase('vi')}. Bạn ấy phải dùng biểu thức nào?`,
      `Biểu thức nào mô tả đúng ${formula.label} của ${profile.label.toLocaleLowerCase('vi')}?`,
      `Để không nhầm ${formula.label} của ${profile.label.toLocaleLowerCase('vi')} với đại lượng khác, em chọn công thức nào?`,
      `Trong bảng ghi nhớ, dòng nào phải được dùng cho ${formula.label} của ${profile.label.toLocaleLowerCase('vi')}?`,
      `Khi lập kế hoạch giải bài ${formula.label} của ${profile.label.toLocaleLowerCase('vi')}, bước chọn công thức nào là chính xác?`,
      `Công thức nào có đúng số mặt đáy hoặc hệ số cần thiết để tính ${formula.label} của ${profile.label.toLocaleLowerCase('vi')}?`,
    ]
    return {
      prompt: formulaPrompts[Math.floor(index / profile.formulas.length) % formulaPrompts.length]!,
      answer: formula.value,
      distractors: formula.distractors,
      explanation: `${formula.label[0]!.toLocaleUpperCase('vi')}${formula.label.slice(1)} được tính bởi ${formula.value}.`,
      hint: 'Phân biệt đại lượng độ dài, diện tích và thể tích trước khi chọn công thức.',
      skill: 'formula', subtopicCode: `formula-${index % profile.formulas.length}`, contextType: 'abstract',
    }
  }
  if (competency === 'direct_calculation') return directDraft(profile, difficulty, index)
  if (competency === 'inverse_calculation') return inverseDraft(profile, difficulty, index)
  if (competency === 'units_estimation') {
    const value = 2 + index % 8
    const unitContext = `Trong bài toán về ${profile.label.toLocaleLowerCase('vi')}`
    if (index % 3 === 0) return numericDraft(`${unitContext}, một thể tích ${value} dm³ tương ứng bao nhiêu lít?`, value, 'lít', `$1\\,dm^3=1$ lít nên ${value} dm³ = ${value} lít.`, 'volume-unit-conversion', difficulty, index)
    if (index % 3 === 1) return numericDraft(`${unitContext}, một thể tích ${value * 1000} cm³ tương ứng bao nhiêu lít?`, value, 'lít', `$1\\,000\\,cm^3=1$ lít.`, 'capacity-conversion', difficulty, index)
    return numericDraft(`${unitContext}, diện tích ${value * 10000} cm² tương ứng bao nhiêu m²?`, value, 'm²', `$10\\,000\\,cm^2=1\\,m^2$.`, 'area-unit-conversion', difficulty, index)
  }
  if (competency === 'real_world') {
    const draft = directDraft(profile, difficulty, index + 7)
    const object = profile.objects[index % profile.objects.length]!
    return {
      ...draft,
      prompt: `Một ${object.label} được mô hình hóa gần đúng bởi ${profile.label.toLocaleLowerCase('vi')}. ${draft.prompt}`,
      explanation: `${draft.explanation} Mô hình hóa giúp chuyển tình huống thực tế về công thức của ${profile.label.toLocaleLowerCase('vi')}.`,
      subtopicCode: `real-world-${draft.subtopicCode}`,
      contextType: 'daily_life',
      skill: 'application',
    }
  }
  const factor = 2 + index % 3
  const exponent = index % 2 === 0 ? 2 : 3
  const answer = exponent === 2 ? `${factor ** 2} lần` : `${factor ** 3} lần`
  return {
    prompt: `Giữ nguyên dạng ${profile.label.toLocaleLowerCase('vi')} và tăng mọi kích thước dài lên ${factor} lần. ${exponent === 2 ? 'Diện tích tương ứng' : 'Thể tích'} tăng bao nhiêu lần?`,
    answer,
    distractors: exponent === 2
      ? [`${factor} lần`, `${factor ** 3} lần`, `${factor ** 2 + factor} lần`]
      : [`${factor} lần`, `${factor ** 2} lần`, `${factor ** 3 + factor} lần`],
    explanation: `${exponent === 2 ? 'Diện tích' : 'Thể tích'} biến đổi theo lũy thừa bậc ${exponent} của tỉ số độ dài, nên hệ số là $${factor}^${exponent}=${exponent === 2 ? factor ** 2 : factor ** 3}$.`,
    hint: 'Không dùng hệ số độ dài trực tiếp cho diện tích hoặc thể tích.',
    skill: 'reasoning', subtopicCode: exponent === 2 ? 'linear-scale-for-area' : 'linear-scale-for-volume', contextType: 'abstract',
    verification: { expectedNumber: exponent === 2 ? factor ** 2 : factor ** 3, tolerance: 0, rule: `scale-power-${exponent}` },
  }
}

function factDraft(input: { prompt: string; answer: string; distractors: [string, string, string]; explanation: string }, skill: AssessmentSkill, subtopicCode: string): Draft {
  return { ...input, hint: 'Quan sát cấu tạo và nhớ đúng tên từng yếu tố của hình.', skill, subtopicCode, contextType: 'abstract' }
}

function optionDiagnostics(options: string[], answer: string, competency: CompetencyCode) {
  const codes: Record<CompetencyCode, string[]> = {
    fundamentals: ['shape_recognition_confusion', 'element_count_confusion', 'object_model_confusion'],
    structure: ['edge_face_confusion', 'parallel_perpendicular_confusion', 'height_slant_confusion'],
    spatial: ['net_folding_confusion', 'cross_section_confusion', 'spatial_view_confusion'],
    formula: ['lateral_total_confusion', 'missing_base_face', 'missing_one_third'],
    direct_calculation: ['wrong_operation', 'missing_base_face', 'arithmetic_check'],
    inverse_calculation: ['wrong_inverse_operation', 'wrong_height', 'radius_diameter_confusion'],
    units_estimation: ['area_volume_unit', 'conversion_factor_confusion', 'rounding_confusion'],
    real_world: ['modeling_scope_confusion', 'missing_surface', 'unit_context_confusion'],
    reasoning: ['linear_scale_for_area', 'linear_scale_for_volume', 'ratio_reasoning_confusion'],
  }
  let wrongIndex = 0
  return Object.fromEntries(options.map((option, index) => {
    if (option === answer) return [`option-${index + 1}`, { correct: true }]
    const misconceptionCode = competency === 'formula'
      ? formulaMisconceptionCode(option, answer) ?? codes[competency][wrongIndex % 3]!
      : codes[competency][wrongIndex % 3]!
    wrongIndex += 1
    return [`option-${index + 1}`, {
      correct: false,
      misconceptionCode,
      feedback: feedbackFor(misconceptionCode),
    }]
  }))
}

function formulaMisconceptionCode(option: string, answer: string) {
  const normalize = (value: string) => value
    .replaceAll('\\', '')
    .replaceAll('$', '')
    .replaceAll('{', '')
    .replaceAll('}', '')
    .replaceAll('²', '^2')
    .replaceAll('³', '^3')
    .replace(/\s+/g, '')
    .toLocaleLowerCase('vi')
  const selected = normalize(option)
  const correct = normalize(answer)
  const selectedIsVolume = selected.startsWith('v=') || selected.includes('^3')
  const correctIsVolume = correct.startsWith('v=') || correct.includes('^3')
  const selectedIsArea = selected.startsWith('s') || selected.includes('^2')
  const correctIsArea = correct.startsWith('s') || correct.includes('^2')

  if ((correct.includes('sxq') && selected.includes('stp')) || (correct.includes('stp') && selected.includes('sxq'))) {
    return 'lateral_total_confusion'
  }
  if ((correctIsVolume && selectedIsArea) || (correctIsArea && selectedIsVolume)) {
    return 'area_volume_formula_confusion'
  }
  if (correct.includes('frac13') && !selected.includes('frac13')) return 'missing_one_third'
  if ((correct.includes('^2') || correct.includes('^3')) && !selected.includes('^2') && !selected.includes('^3')) {
    return 'formula_dimension_confusion'
  }
  return null
}

function feedbackFor(code: string) {
  const feedback: Record<string, string> = {
    radius_diameter_confusion: 'Em hãy kiểm tra dữ kiện đang cho bán kính hay đường kính; đường kính bằng hai lần bán kính.',
    lateral_total_confusion: 'Diện tích xung quanh không gồm mặt đáy; diện tích toàn phần còn phải cộng phần đáy cần thiết.',
    missing_base_face: 'Em đang bỏ sót một hoặc nhiều mặt đáy trong phần diện tích cần tính.',
    missing_one_third: 'Thể tích hình chóp hoặc hình nón có hệ số một phần ba.',
    area_volume_formula_confusion: 'Em đang dùng biểu thức của diện tích cho thể tích, hoặc ngược lại. Diện tích gắn với bậc hai; thể tích gắn với bậc ba.',
    formula_dimension_confusion: 'Biểu thức bậc nhất chỉ mô tả độ dài hoặc tổng cạnh, không thể thay cho công thức diện tích hay thể tích.',
    area_volume_unit: 'Diện tích dùng đơn vị vuông, thể tích dùng đơn vị khối.',
    linear_scale_for_area: 'Khi độ dài tăng k lần, diện tích tăng k bình phương lần.',
    linear_scale_for_volume: 'Khi độ dài tăng k lần, thể tích tăng k lập phương lần.',
    wrong_height: 'Chiều cao phải là khoảng cách vuông góc giữa đỉnh hoặc hai đáy.',
    parallel_perpendicular_confusion: 'Hãy phân biệt rõ quan hệ song song và vuông góc trên mô hình.',
    net_folding_confusion: 'Thử hình dung các mặt quay quanh cạnh chung khi gấp hình khai triển.',
    conversion_factor_confusion: 'Viết riêng hệ số đổi đơn vị trước khi thay số.',
  }
  return feedback[code] ?? 'Em hãy đối chiếu lại dữ kiện, công thức và đơn vị trước khi tính.'
}

function rotateOptions(answer: string, distractors: [string, string, string], rotation: number) {
  const values = [answer, ...distractors]
  const offset = rotation % 4
  return [...values.slice(offset), ...values.slice(0, offset)]
}

function toBlankPrompt(prompt: string) {
  const clean = prompt.trim().replace(/[?.]$/, '')
  return `${clean}; kết quả hoặc kết luận phù hợp là [[blank]].`
}

function buildGeneratedQuestion(profile: ShapeProfile, competency: CompetencyCode, difficulty: QuestionDifficulty, index: number): CanonicalQuestion {
  // Separate the parameter space for each difficulty so a medium or hard item
  // is not merely the easy item with a different badge.
  const difficultyOffset = difficulty === 'medium' ? 37 : difficulty === 'hard' ? 83 : 0
  const draft = baseDraft(profile, competency, difficulty, index + difficultyOffset)
  const options = rotateOptions(draft.answer, draft.distractors, index + DIFFICULTIES.indexOf(difficulty))
  const answerIndex = options.indexOf(draft.answer)
  const suffix = `${competency}.${difficulty}.${String(index + 1).padStart(3, '0')}`
  return {
    id: `ai-${profile.key}-${competency}-${difficulty}-${String(index + 1).padStart(3, '0')}`,
    canonicalKey: `${profile.key}.expanded.${suffix}`,
    variantFamilyId: `${profile.key}.${suffix}`,
    type: 'choice',
    topic: competency === 'fundamentals' ? 'recognition' : competency === 'structure' ? 'objects' : competency === 'formula' || competency === 'direct_calculation' || competency === 'inverse_calculation' || competency === 'units_estimation' ? 'formulas' : 'custom',
    prompt: draft.prompt,
    answer: draft.answer,
    options,
    explanation: draft.explanation,
    hint: draft.hint,
    difficulty,
    skill: draft.skill,
    shapeKey: profile.key,
    gradeLevel: profile.gradeLevel,
    skillCode: draft.skill,
    subtopicCode: draft.subtopicCode,
    practiceTopicCode: competency,
    cognitiveLevel: cognitiveLevel(competency, difficulty),
    visualType: 'text',
    contextType: draft.contextType,
    correctOptionId: `option-${answerIndex + 1}`,
    answerSpec: {
      kind: 'choice',
      expected: draft.answer,
      practiceTopicCode: competency,
      cognitiveLevel: cognitiveLevel(competency, difficulty),
      optionDiagnostics: optionDiagnostics(options, draft.answer, competency),
      verification: { method: 'deterministic_factory', version: 1, ...(draft.verification ?? {}) },
    },
    assetSpec: null,
    sourceKind: 'ai_curated_from_teacher_material',
    sourceFile: profile.sourceFile,
    sourcePage: null,
    sourceItemNo: `AI-1800-${competency}-${difficulty}-${index + 1}`,
    status: 'published',
    isAiGenerated: true,
  }
}

function normalizeBaseQuestion(question: CanonicalQuestion, competency: CompetencyCode): CanonicalQuestion {
  const options = Array.isArray(question.options) && question.options.every((option) => typeof option === 'string')
    ? question.options as string[]
    : []
  return {
    ...question,
    practiceTopicCode: competency,
    cognitiveLevel: cognitiveLevel(competency, question.difficulty ?? 'medium'),
    visualType: normalizedVisualType(question),
    contextType: question.contextType ?? (normalizedVisualType(question) === 'photo' ? 'daily_life' : 'abstract'),
    answerSpec: {
      ...(question.answerSpec ?? {}),
      practiceTopicCode: competency,
      cognitiveLevel: cognitiveLevel(competency, question.difficulty ?? 'medium'),
      optionDiagnostics: optionDiagnostics(options, question.answer, competency),
      verification: { method: 'legacy_reviewed_and_normalized', version: 1 },
    },
    assetSpec: question.assetSpec ? { ...question.assetSpec, visualType: normalizedVisualType(question) } : null,
  }
}

function applyBlank(question: CanonicalQuestion) {
  const options = question.options as string[]
  return {
    ...question,
    type: 'choice_blank' as const,
    prompt: question.prompt.includes('[[blank]]') ? question.prompt : toBlankPrompt(question.prompt),
    answerSpec: {
      ...(question.answerSpec ?? {}),
      kind: 'choice_blank',
      fieldIds: ['blank-1'],
      expected: question.answer,
      optionDiagnostics: optionDiagnostics(options, question.answer, question.practiceTopicCode ?? 'fundamentals'),
    },
  }
}

function balanceAnswerPosition(question: CanonicalQuestion, targetIndex: number): CanonicalQuestion {
  const options = Array.isArray(question.options) && question.options.every((option) => typeof option === 'string')
    ? question.options as string[]
    : []
  const distractors = options.filter((option) => option !== question.answer)
  if (distractors.length !== 3) return question
  const balanced = [...distractors]
  balanced.splice(targetIndex, 0, question.answer)
  return {
    ...question,
    options: balanced,
    correctOptionId: `option-${targetIndex + 1}`,
    answerSpec: {
      ...(question.answerSpec ?? {}),
      optionDiagnostics: optionDiagnostics(balanced, question.answer, question.practiceTopicCode ?? 'fundamentals'),
    },
  }
}

function applySvg(question: CanonicalQuestion, profile: ShapeProfile, sceneIndex: number): CanonicalQuestion {
  return {
    ...question,
    prompt: question.prompt.startsWith('Quan sát sơ đồ') ? question.prompt : `Quan sát sơ đồ. ${question.prompt}`,
    visualType: 'svg',
    assetSpec: {
      kind: 'geometry-svg', visualType: 'svg', shapeKey: profile.key,
      scene: `scene-${String(sceneIndex % 32 + 1).padStart(2, '0')}`,
      alt: `Sơ đồ chính xác của ${profile.label.toLocaleLowerCase('vi')} phục vụ câu hỏi`,
      caption: 'Sơ đồ được dựng bằng SVG; dữ kiện số chính xác nằm trong đề bài.',
    },
  }
}

function applyPhoto(question: CanonicalQuestion, profile: ShapeProfile, photoIndex: number): CanonicalQuestion {
  const normalizedPrompt = question.prompt.toLocaleLowerCase('vi')
  const matchedObject = profile.objects.find((candidate) => normalizedPrompt.includes(candidate.label.toLocaleLowerCase('vi')))
  const object = matchedObject ?? profile.objects[photoIndex % profile.objects.length]!
  return {
    ...question,
    prompt: matchedObject ? question.prompt : `Quan sát ${object.label} trong hình; coi vật thể có dạng ${profile.label.toLocaleLowerCase('vi')}. ${question.prompt}`,
    visualType: 'photo',
    contextType: 'daily_life',
    assetSpec: {
      kind: 'question-image', visualType: 'photo',
      src: `/question-bank/real-objects/${profile.key}/${object.slug}.webp`,
      alt: `${object.label} được dùng làm mô hình ${profile.label.toLocaleLowerCase('vi')}`,
      caption: 'Ảnh vật thể thực do ImageGen tái tạo; dữ kiện toán học được hiển thị riêng bằng lớp giao diện.',
      visualOrigin: 'imagegen-ai-curated', imageModel: 'gpt-image-2', objectSlug: object.slug,
      overlay: { shapeKey: profile.key },
    },
  }
}

function applyMixed(question: CanonicalQuestion, profile: ShapeProfile, mixedIndex: number): CanonicalQuestion {
  const targetPosition = mixedIndex % 4
  const otherProfiles = Object.values(PROFILE_DATA).filter((candidate) => candidate.key !== profile.key)
  const items = Array.from({ length: 4 }, (_, index) => {
    const itemProfile = index === targetPosition ? profile : otherProfiles[(mixedIndex + index) % otherProfiles.length]!
    const object = itemProfile.objects[(mixedIndex * 3 + index) % itemProfile.objects.length]!
    return {
      label: String.fromCharCode(65 + index),
      src: `/question-bank/real-objects/${itemProfile.key}/${object.slug}.webp`,
      alt: object.label,
      shapeKey: itemProfile.key,
    }
  })
  const answer = `Hình ${String.fromCharCode(65 + targetPosition)}`
  const options = ['Hình A', 'Hình B', 'Hình C', 'Hình D']
  return {
    ...question,
    prompt: `Quan sát bốn vật thể A, B, C, D. Vật thể nào được mô hình hóa gần đúng bởi ${profile.label.toLocaleLowerCase('vi')}?`,
    answer,
    options,
    explanation: `${answer} có đặc trưng hình học phù hợp nhất với ${profile.label.toLocaleLowerCase('vi')}; các vật thể còn lại thuộc dạng khối khác.`,
    visualType: 'mixed',
    contextType: 'daily_life',
    correctOptionId: `option-${targetPosition + 1}`,
    answerSpec: {
      ...(question.answerSpec ?? {}), kind: 'choice', expected: answer,
      optionDiagnostics: optionDiagnostics(options, answer, question.practiceTopicCode ?? 'fundamentals'),
    },
    assetSpec: { kind: 'option-image-grid', visualType: 'mixed', items, alt: `Bốn vật thể để nhận diện ${profile.label.toLocaleLowerCase('vi')}` },
  }
}

function preferenceScore(question: CanonicalQuestion, visualType: Exclude<QuestionVisualType, 'text'>) {
  const competency = question.practiceTopicCode ?? 'fundamentals'
  const preferences: Record<Exclude<QuestionVisualType, 'text'>, CompetencyCode[]> = {
    mixed: ['fundamentals', 'spatial', 'reasoning', 'real_world', 'structure', 'direct_calculation', 'inverse_calculation', 'formula', 'units_estimation'],
    photo: ['fundamentals', 'real_world', 'units_estimation', 'direct_calculation', 'structure', 'inverse_calculation', 'spatial', 'formula', 'reasoning'],
    svg: ['spatial', 'structure', 'direct_calculation', 'inverse_calculation', 'formula', 'reasoning', 'real_world', 'units_estimation', 'fundamentals'],
  }
  return preferences[visualType].indexOf(competency)
}

export function expandShapeQuestionBank(shapeKey: CoreLessonKey, baseQuestions: readonly CanonicalQuestion[]): CanonicalQuestion[] {
  const profile = PROFILE_DATA[shapeKey]
  const buckets = new Map<string, CanonicalQuestion[]>()
  for (const competency of COMPETENCIES) for (const difficulty of DIFFICULTIES) buckets.set(`${competency}:${difficulty}`, [])

  for (const rawQuestion of baseQuestions) {
    const difficulty = rawQuestion.difficulty ?? 'medium'
    const competency = classify(rawQuestion)
    const key = `${competency}:${difficulty}`
    const bucket = buckets.get(key)!
    if (bucket.length < COMPETENCY_TARGETS[competency][difficulty]) bucket.push(normalizeBaseQuestion(rawQuestion, competency))
  }

  for (const competency of COMPETENCIES) {
    for (const difficulty of DIFFICULTIES) {
      const key = `${competency}:${difficulty}`
      const bucket = buckets.get(key)!
      const target = COMPETENCY_TARGETS[competency][difficulty]
      while (bucket.length < target) bucket.push(buildGeneratedQuestion(profile, competency, difficulty, bucket.length))
    }
  }

  let questions = COMPETENCIES.flatMap((competency) => DIFFICULTIES.flatMap((difficulty) => buckets.get(`${competency}:${difficulty}`)!))

  let mixedIndex = 0
  let photoIndex = 0
  let sceneIndex = 0
  for (const difficulty of DIFFICULTIES) {
    const difficultyQuestions = questions.filter((question) => question.difficulty === difficulty)
    let blankCount = difficultyQuestions.filter((question) => question.type === 'choice_blank').length
    const candidates = difficultyQuestions
      .filter((question) => question.type === 'choice' && !question.prompt.includes('[[blank]]'))
      .sort((left, right) => {
        const order: CompetencyCode[] = ['formula', 'direct_calculation', 'inverse_calculation', 'units_estimation', 'real_world', 'structure', 'spatial', 'fundamentals', 'reasoning']
        return order.indexOf(left.practiceTopicCode!) - order.indexOf(right.practiceTopicCode!)
      })
    for (const candidate of candidates) {
      if (blankCount >= BLANK_TARGETS[difficulty]) break
      questions = questions.map((question) => question.id === candidate.id ? applyBlank(question) : question)
      blankCount += 1
    }
  }

  for (const difficulty of DIFFICULTIES) {
    const targets = VISUAL_TARGETS[difficulty]
    const current = Object.fromEntries((['text', 'svg', 'photo', 'mixed'] as QuestionVisualType[]).map((visualType) => [
      visualType,
      questions.filter((question) => question.difficulty === difficulty && normalizedVisualType(question) === visualType).length,
    ])) as Record<QuestionVisualType, number>

    for (const visualType of ['mixed', 'photo', 'svg'] as const) {
      const needed = targets[visualType] - current[visualType]
      if (needed <= 0) continue
      const candidates = questions
        .filter((question) => question.difficulty === difficulty && normalizedVisualType(question) === 'text')
        .sort((left, right) => preferenceScore(left, visualType) - preferenceScore(right, visualType))
        .slice(0, needed)
      if (candidates.length !== needed) throw new Error(`${shapeKey}: not enough ${difficulty} questions to assign ${visualType} assets.`)
      for (const candidate of candidates) {
        questions = questions.map((question) => {
          if (question.id !== candidate.id) return question
          if (visualType === 'mixed') return applyMixed(question, profile, mixedIndex++)
          if (visualType === 'photo') return applyPhoto(question, profile, photoIndex++)
          return applySvg(question, profile, sceneIndex++)
        })
      }
    }
  }

  const duplicateLeadIns: Record<QuestionVisualType, string[]> = {
    mixed: [
      'So sánh bốn hình A, B, C, D.',
      'Đối chiếu đường bao chính của bốn vật thể A, B, C, D.',
      'Bỏ qua chi tiết trang trí ở bốn lựa chọn A, B, C, D.',
      'Hình dung mỗi vật thể A, B, C, D được thay bằng một khối hình học.',
      'Nhìn tổng thể bốn vật thể A, B, C, D trước khi chọn.',
    ],
    svg: [
      'Quan sát các nét thấy và nét khuất trên sơ đồ.',
      'Đối chiếu ký hiệu với cấu tạo của hình.',
      'Nhìn kỹ quan hệ giữa các yếu tố được làm nổi bật.',
      'Xoay hình trong tưởng tượng rồi đối chiếu với sơ đồ.',
      'Dựa vào hình vẽ hình học đi kèm.',
      'Đổi hướng nhìn của sơ đồ trước khi trả lời.',
    ],
    photo: [
      'Quan sát vật thể ở góc nhìn này.',
      'Bỏ qua các chi tiết nhỏ của vật thể.',
      'Đối chiếu đường bao của vật thể với mô hình hình học.',
      'Nhìn phần chính của vật thể trong ảnh.',
      'Coi vật thể là một mô hình hình học lý tưởng.',
    ],
    text: [
      'Xét một tình huống tương tự.',
      'Dữ kiện sau được diễn đạt theo một cách khác.',
      'Kiểm tra lại kết luận bằng một cách khác.',
      'Tự giải thích kết quả trước khi chọn.',
      'Đối chiếu với định nghĩa đã học.',
      'Xét một bài toán cùng dạng.',
    ],
  }
  const promptOccurrences = new Map<string, number>()
  questions = questions.map((question) => {
    const occurrence = (promptOccurrences.get(question.prompt) ?? 0) + 1
    promptOccurrences.set(question.prompt, occurrence)
    if (occurrence === 1) return question
    const visualType = question.visualType ?? 'text'
    const leadIns = duplicateLeadIns[visualType]
    const leadIn = leadIns[(occurrence - 2) % leadIns.length]!
    const promptBody = visualType === 'mixed'
      ? question.prompt.replace(/^Quan sát bốn vật thể A, B, C, D\.\s*/i, '')
      : visualType === 'svg'
        ? question.prompt.replace(/^Quan sát sơ đồ\.\s*/i, '')
        : question.prompt
    return { ...question, prompt: `${leadIn} ${promptBody}` }
  })

  const usedPrompts = new Set<string>()
  questions = questions.map((question, index) => {
    let prompt = question.prompt
    if (usedPrompts.has(prompt)) {
      const context = `Trong tình huống luyện tập ${index + 1}`
      prompt = `${context}, ${prompt[0]!.toLocaleLowerCase('vi')}${prompt.slice(1)}`
    }
    usedPrompts.add(prompt)
    return { ...question, prompt }
  })

  return questions.map((question, index) => ({
    ...balanceAnswerPosition(question, index % 4),
    id: `${question.isAiGenerated ? 'ai' : 'question'}-${shapeKey}-${String(index + 1).padStart(3, '0')}`,
    canonicalKey: `${shapeKey}.question.${String(index + 1).padStart(3, '0')}`,
    variantFamilyId: `${shapeKey}.family.${String(index + 1).padStart(3, '0')}`,
    sourceItemNo: question.isAiGenerated ? `AI-1800-${String(index + 1).padStart(3, '0')}` : question.sourceItemNo,
  }))
}

export const REAL_OBJECT_ASSET_MANIFEST = Object.values(PROFILE_DATA).flatMap((profile) => profile.objects.map((object) => ({
  shapeKey: profile.key,
  shapeLabel: profile.label,
  ...object,
  publicPath: `/question-bank/real-objects/${profile.key}/${object.slug}.webp`,
})))

export const QUESTION_BANK_1800_BLUEPRINT = {
  competencyTargets: COMPETENCY_TARGETS,
  visualTargets: VISUAL_TARGETS,
  blankTargets: BLANK_TARGETS,
} as const

export function practiceTopicLabel(code: PracticeTopicCode) {
  const labels: Record<PracticeTopicCode, string> = {
    fundamentals: 'Kiến thức cơ bản', structure: 'Cấu tạo và quan hệ', spatial: 'Hình dung không gian', formula: 'Công thức',
    direct_calculation: 'Tính trực tiếp', inverse_calculation: 'Tính ngược', units_estimation: 'Đơn vị và ước lượng',
    real_world: 'Vận dụng thực tế', reasoning: 'So sánh và suy luận',
  }
  return labels[code]
}

export function allShapeLabels() {
  return SHAPE_LABELS
}

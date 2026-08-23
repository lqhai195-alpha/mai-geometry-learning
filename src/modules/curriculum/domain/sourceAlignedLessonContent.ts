import type { CoreLessonKey, LessonObjectGroup } from './lesson'

/**
 * Canonical names from the nine source lessons. Interactive copy can be richer,
 * but these lists stay faithful to the teacher's terminology and notation.
 */
export const SOURCE_RECOGNITION: Record<CoreLessonKey, readonly string[]> = {
  rectangular_prism: [
    'Hình hộp chữ nhật có 6 mặt đều là hình chữ nhật.',
    'Hình hộp chữ nhật có 8 đỉnh, 12 cạnh và 4 đường chéo không gian.',
    'Có 2 mặt đáy bằng nhau, 4 mặt bên; các cạnh bên song song và bằng nhau.',
    'Các kích thước thường dùng là chiều dài a, chiều rộng b và chiều cao c.',
  ],
  cube: [
    'Hình lập phương có 6 mặt đều là hình vuông bằng nhau.',
    'Hình lập phương có 8 đỉnh, 12 cạnh bằng nhau và 4 đường chéo không gian.',
    'Có 2 mặt đáy và 4 mặt bên; hình lập phương là hình hộp chữ nhật có ba kích thước bằng nhau.',
    'Độ dài cạnh được ký hiệu là a.',
  ],
  triangular_prism: [
    'Lăng trụ đứng tam giác có 2 mặt đáy là hai tam giác bằng nhau và song song.',
    'Có 6 đỉnh, 9 cạnh, 2 mặt đáy và 3 mặt bên hình chữ nhật.',
    'Ba cạnh bên song song, bằng nhau và vuông góc với hai mặt đáy.',
    'Độ dài cạnh bên chính là chiều cao h của lăng trụ.',
  ],
  quadrilateral_prism: [
    'Lăng trụ đứng tứ giác có 2 mặt đáy là hai tứ giác bằng nhau và nằm trên hai mặt phẳng song song.',
    'Có 8 đỉnh, 12 cạnh, 2 mặt đáy và 4 mặt bên hình chữ nhật.',
    'Bốn cạnh bên song song, bằng nhau và vuông góc với hai mặt đáy.',
    'Hình hộp chữ nhật là một trường hợp riêng khi đáy là hình chữ nhật.',
  ],
  triangular_pyramid: [
    'Hình chóp tam giác đều S.ABC có đáy ABC là tam giác đều.',
    'Có đỉnh chóp S, 3 đỉnh đáy, 6 cạnh, 1 mặt đáy và 3 mặt bên.',
    'Ba mặt bên là các tam giác cân bằng nhau và cùng chung đỉnh S.',
    'SO là đường cao; SH là trung đoạn của một mặt bên.',
  ],
  square_pyramid: [
    'Hình chóp tứ giác đều S.ABCD có đáy ABCD là hình vuông.',
    'Có đỉnh chóp S, 4 đỉnh đáy, 8 cạnh, 1 mặt đáy và 4 mặt bên.',
    'Bốn mặt bên là các tam giác cân bằng nhau và cùng chung đỉnh S.',
    'Chân đường cao O là giao điểm hai đường chéo đáy; SO là đường cao và SH là trung đoạn.',
  ],
  cylinder: [
    'Hình trụ có hai đáy là hai hình tròn bằng nhau nằm trên hai mặt phẳng song song.',
    'Hình trụ không có đỉnh và không có cạnh của đa diện; mặt xung quanh là mặt cong.',
    'Các đường sinh như AB, CD song song, bằng nhau và có độ dài bằng chiều cao h.',
    'O, O′ là tâm hai đáy; R là bán kính đáy; OO′ là chiều cao.',
  ],
  cone: [
    'Hình nón có một đỉnh S, một đáy là hình tròn tâm O và một mặt xung quanh cong.',
    'SO = h là đường cao, vuông góc với mặt đáy tại O.',
    'OA = R là bán kính đáy; SA, SB là các đường sinh có cùng độ dài l.',
    'Khai triển mặt xung quanh được một hình quạt bán kính l, có cung dài bằng chu vi đáy 2πR.',
  ],
  sphere: [
    'Quay nửa đường tròn quanh đường kính AB cố định tạo thành mặt cầu.',
    'Quay nửa hình tròn quanh đường kính AB cố định tạo thành hình cầu.',
    'O là tâm; OA = OB = OM = R là các bán kính và AB = 2R là đường kính.',
    'Hình cầu không có đỉnh, không có cạnh và được bao quanh bởi một mặt cong liên tục.',
  ],
}

export const SOURCE_OBJECTS: Record<CoreLessonKey, readonly LessonObjectGroup[]> = {
  rectangular_prism: [
    { label: 'Đỉnh', items: ['A, B, C, D — bốn đỉnh của đáy', 'A′, B′, C′, D′ — bốn đỉnh của đáy còn lại'] },
    { label: 'Cạnh', items: ['AB, BC, CD, DA — bốn cạnh đáy', 'A′B′, B′C′, C′D′, D′A′ — bốn cạnh đáy tương ứng', 'AA′, BB′, CC′, DD′ — bốn cạnh bên'] },
    { label: 'Đường chéo', items: ['AC′, BD′, C′A, D′B — bốn đường chéo không gian'] },
    { label: 'Mặt', items: ['ABCD và A′B′C′D′ — hai mặt đáy', 'ABB′A′, BCC′B′, CDD′C′, DAA′D′ — bốn mặt bên'] },
  ],
  cube: [
    { label: 'Đỉnh', items: ['A, B, C, D, A′, B′, C′, D′ — tám đỉnh'] },
    { label: 'Cạnh', items: ['AB, BC, CD, DA; A′B′, B′C′, C′D′, D′A′ — tám cạnh đáy', 'AA′, BB′, CC′, DD′ — bốn cạnh bên'] },
    { label: 'Đường chéo', items: ['AC′, BD′, CA′, DB′ — bốn đường chéo không gian'] },
    { label: 'Mặt', items: ['ABCD và A′B′C′D′ — hai mặt đáy', 'ABB′A′, BCC′B′, CDD′C′, DAA′D′ — bốn mặt bên'] },
  ],
  triangular_prism: [
    { label: 'Đỉnh', items: ['A, B, C, A′, B′, C′ — sáu đỉnh'] },
    { label: 'Cạnh', items: ['AB, BC, CA và A′B′, B′C′, C′A′ — sáu cạnh đáy', 'AA′, BB′, CC′ — ba cạnh bên'] },
    { label: 'Mặt', items: ['ABC và A′B′C′ — hai mặt đáy tam giác', 'ABB′A′, BCC′B′, CAA′C′ — ba mặt bên hình chữ nhật'] },
  ],
  quadrilateral_prism: [
    { label: 'Đỉnh', items: ['A, B, C, D, A′, B′, C′, D′ — tám đỉnh'] },
    { label: 'Cạnh', items: ['AB, BC, CD, DA và A′B′, B′C′, C′D′, D′A′ — tám cạnh đáy', 'AA′, BB′, CC′, DD′ — bốn cạnh bên'] },
    { label: 'Mặt', items: ['ABCD và A′B′C′D′ — hai mặt đáy tứ giác', 'ABB′A′, BCC′B′, CDD′C′, DAA′D′ — bốn mặt bên hình chữ nhật'] },
  ],
  triangular_pyramid: [
    { label: 'Đỉnh', items: ['S — đỉnh chóp', 'A, B, C — ba đỉnh của đáy'] },
    { label: 'Cạnh', items: ['AB, BC, CA — ba cạnh đáy', 'SA, SB, SC — ba cạnh bên'] },
    { label: 'Mặt', items: ['ABC — mặt đáy tam giác đều', 'SAB, SBC, SCA — ba mặt bên'] },
    { label: 'Đoạn đặc biệt', items: ['SO — đường cao', 'SH — trung đoạn của mặt bên'] },
  ],
  square_pyramid: [
    { label: 'Đỉnh', items: ['S — đỉnh chóp', 'A, B, C, D — bốn đỉnh của đáy'] },
    { label: 'Cạnh', items: ['AB, BC, CD, DA — bốn cạnh đáy', 'SA, SB, SC, SD — bốn cạnh bên'] },
    { label: 'Mặt', items: ['ABCD — mặt đáy hình vuông', 'SAB, SBC, SCD, SDA — bốn mặt bên'] },
    { label: 'Đoạn đặc biệt', items: ['SO — đường cao, với O là giao điểm hai đường chéo đáy', 'SH — trung đoạn của mặt bên'] },
  ],
  cylinder: [
    { label: 'Tâm và điểm mốc', items: ['O — tâm mặt đáy dưới', 'O′ — tâm mặt đáy trên', 'A, B, C, D — các điểm mốc trên hai đường tròn đáy'] },
    { label: 'Đoạn đặc biệt', items: ['OO′ — chiều cao h', 'OA, O′A — bán kính đáy R', 'AB, CD — các đường sinh có độ dài bằng h'] },
    { label: 'Mặt', items: ['Hai mặt đáy tròn bằng nhau', 'Mặt xung quanh cong'] },
  ],
  cone: [
    { label: 'Đỉnh và điểm mốc', items: ['S — đỉnh hình nón', 'O — tâm mặt đáy', 'A, B — các điểm trên đường tròn đáy'] },
    { label: 'Đoạn đặc biệt', items: ['SO — đường cao h', 'OA — bán kính đáy R', 'SA, SB — đường sinh có độ dài l'] },
    { label: 'Mặt', items: ['Mặt đáy hình tròn tâm O', 'Mặt xung quanh cong; khi trải phẳng là hình quạt'] },
  ],
  sphere: [
    { label: 'Tâm và điểm mốc', items: ['O — tâm mặt cầu và hình cầu', 'A, B — hai đầu mút đường kính', 'M — một điểm trên mặt cầu'] },
    { label: 'Đoạn đặc biệt', items: ['OM, OA, OB — các bán kính có độ dài R', 'AB — đường kính đi qua tâm, có độ dài 2R'] },
    { label: 'Mặt và phần không gian', items: ['Mặt cầu — bề mặt cong gồm các điểm cách O một khoảng R', 'Hình cầu — mặt cầu cùng toàn bộ phần không gian bên trong'] },
  ],
}

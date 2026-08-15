export type LandingShapeKey =
  | 'cube'
  | 'rectangular-prism'
  | 'triangular-prism'
  | 'square-pyramid'

export type LandingShapeGeometry =
  | { kind: 'box'; size: [number, number, number] }
  | { kind: 'triangular-prism' }
  | { kind: 'square-pyramid' }

export type LandingNetHinge = 'base' | 'left' | 'right' | 'top' | 'bottom'

export interface LandingNetFace {
  points: string
  hinge: LandingNetHinge
}

export interface LandingShapeDefinition {
  key: LandingShapeKey
  name: string
  label: string
  lessonNote: string
  faces: number
  edges: number
  vertices: number
  geometry: LandingShapeGeometry
  vertexPoints: [number, number, number][]
  netFaces: LandingNetFace[]
}

function boxVertices(width: number, height: number, depth: number): [number, number, number][] {
  const points: [number, number, number][] = []
  for (const x of [-width / 2, width / 2]) {
    for (const y of [-height / 2, height / 2]) {
      for (const z of [-depth / 2, depth / 2]) points.push([x, y, z])
    }
  }
  return points
}

export const LANDING_SHAPES = [
  {
    key: 'cube',
    name: 'Hình lập phương',
    label: 'khối lập phương',
    lessonNote: 'Sáu mặt vuông bằng nhau tạo thành một khối cân đối.',
    faces: 6,
    edges: 12,
    vertices: 8,
    geometry: { kind: 'box', size: [2, 2, 2] },
    vertexPoints: boxVertices(2, 2, 2),
    netFaces: [
      { points: '20,100 80,100 80,160 20,160', hinge: 'right' },
      { points: '80,100 140,100 140,160 80,160', hinge: 'base' },
      { points: '140,100 200,100 200,160 140,160', hinge: 'left' },
      { points: '200,100 260,100 260,160 200,160', hinge: 'left' },
      { points: '80,40 140,40 140,100 80,100', hinge: 'bottom' },
      { points: '80,160 140,160 140,220 80,220', hinge: 'top' },
    ],
  },
  {
    key: 'rectangular-prism',
    name: 'Hình hộp chữ nhật',
    label: 'khối hộp chữ nhật',
    lessonNote: 'Các mặt đối diện bằng nhau và cùng ghép thành sáu mặt chữ nhật.',
    faces: 6,
    edges: 12,
    vertices: 8,
    geometry: { kind: 'box', size: [2.6, 1.6, 1.85] },
    vertexPoints: boxVertices(2.6, 1.6, 1.85),
    netFaces: [
      { points: '16,96 64,96 64,160 16,160', hinge: 'right' },
      { points: '64,96 136,96 136,160 64,160', hinge: 'base' },
      { points: '136,96 184,96 184,160 136,160', hinge: 'left' },
      { points: '184,96 256,96 256,160 184,160', hinge: 'left' },
      { points: '64,48 136,48 136,96 64,96', hinge: 'bottom' },
      { points: '64,160 136,160 136,208 64,208', hinge: 'top' },
    ],
  },
  {
    key: 'triangular-prism',
    name: 'Lăng trụ tam giác',
    label: 'lăng trụ tam giác',
    lessonNote: 'Hai mặt tam giác song song được nối bởi ba mặt chữ nhật.',
    faces: 5,
    edges: 9,
    vertices: 6,
    geometry: { kind: 'triangular-prism' },
    vertexPoints: [
      [-1, -0.82, 0.92],
      [1, -0.82, 0.92],
      [0, 1, 0.92],
      [-1, -0.82, -0.92],
      [1, -0.82, -0.92],
      [0, 1, -0.92],
    ],
    netFaces: [
      { points: '64,80 128,80 128,160 64,160', hinge: 'right' },
      { points: '128,80 192,80 192,160 128,160', hinge: 'base' },
      { points: '192,80 256,80 256,160 192,160', hinge: 'left' },
      { points: '128,80 192,80 160,25', hinge: 'bottom' },
      { points: '128,160 192,160 160,215', hinge: 'top' },
    ],
  },
  {
    key: 'square-pyramid',
    name: 'Chóp tứ giác',
    label: 'khối chóp tứ giác',
    lessonNote: 'Một đáy vuông kết nối với đỉnh chóp qua bốn mặt tam giác.',
    faces: 5,
    edges: 8,
    vertices: 5,
    geometry: { kind: 'square-pyramid' },
    vertexPoints: [
      [-1, -0.85, -1],
      [1, -0.85, -1],
      [1, -0.85, 1],
      [-1, -0.85, 1],
      [0, 1.2, 0],
    ],
    netFaces: [
      { points: '110,90 190,90 190,170 110,170', hinge: 'base' },
      { points: '110,90 190,90 150,25', hinge: 'bottom' },
      { points: '190,90 190,170 265,130', hinge: 'left' },
      { points: '110,170 190,170 150,235', hinge: 'top' },
      { points: '110,90 110,170 35,130', hinge: 'right' },
    ],
  },
] as const satisfies readonly LandingShapeDefinition[]

export function getRandomLandingShapeIndex(
  excludedIndex: number | null = null,
  randomValue = Math.random(),
): number {
  const availableIndexes = LANDING_SHAPES.map((_, index) => index).filter((index) => index !== excludedIndex)
  const boundedRandom = Math.min(Math.max(randomValue, 0), 0.999999)
  return availableIndexes[Math.floor(boundedRandom * availableIndexes.length)] ?? 0
}

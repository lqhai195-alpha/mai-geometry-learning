export type CubeNetId = 'cross' | 'offset' | 'stair'

export interface CubeNetDefinition {
  id: CubeNetId
  label: string
  cells: ReadonlyArray<readonly [number, number]>
}

export const CUBE_NETS: readonly CubeNetDefinition[] = [
  {
    id: 'cross',
    label: 'Chữ thập cân',
    cells: [[1, 0], [0, 1], [1, 1], [2, 1], [3, 1], [1, 2]],
  },
  {
    id: 'offset',
    label: 'Chữ thập lệch',
    cells: [[0, 0], [0, 1], [1, 1], [2, 1], [3, 1], [2, 2]],
  },
  {
    id: 'stair',
    label: 'Bậc thang',
    cells: [[0, 0], [1, 0], [1, 1], [2, 1], [2, 2], [3, 2]],
  },
] as const

type Vector = readonly [number, number, number]
type Orientation = { normal: Vector; right: Vector; up: Vector }

function negate([x, y, z]: Vector): Vector {
  return [-x, -y, -z]
}

function orientationKey(vector: Vector): string {
  return vector.join(',')
}

function foldedOrientation(current: Orientation, dx: number, dy: number): Orientation {
  if (dx === 1) return { normal: current.right, right: negate(current.normal), up: current.up }
  if (dx === -1) return { normal: negate(current.right), right: current.normal, up: current.up }
  if (dy === 1) return { normal: negate(current.up), right: current.right, up: current.normal }
  return { normal: current.up, right: current.right, up: negate(current.normal) }
}

export function isValidCubeNet(cells: CubeNetDefinition['cells']): boolean {
  if (cells.length !== 6) return false
  const cellSet = new Set(cells.map(([x, y]) => `${x},${y}`))
  if (cellSet.size !== 6) return false

  const orientations = new Map<string, Orientation>()
  const first = cells[0]
  if (!first) return false
  orientations.set(`${first[0]},${first[1]}`, {
    normal: [0, 0, 1],
    right: [1, 0, 0],
    up: [0, 1, 0],
  })
  const queue = [first]

  while (queue.length > 0) {
    const [x, y] = queue.shift()!
    const current = orientations.get(`${x},${y}`)!
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const key = `${x + dx},${y + dy}`
      if (!cellSet.has(key)) continue
      const next = foldedOrientation(current, dx, dy)
      const known = orientations.get(key)
      if (known && orientationKey(known.normal) !== orientationKey(next.normal)) return false
      if (!known) {
        orientations.set(key, next)
        queue.push([x + dx, y + dy])
      }
    }
  }

  return orientations.size === 6
    && new Set([...orientations.values()].map((item) => orientationKey(item.normal))).size === 6
}

type Segment = { x1: number; y1: number; x2: number; y2: number }
type BoundaryEdge = { segment: Segment; outward: readonly [number, number] }

function segmentKey(segment: Segment): string {
  const first = `${segment.x1},${segment.y1}`
  const second = `${segment.x2},${segment.y2}`
  return first < second ? `${first}:${second}` : `${second}:${first}`
}

export function buildCubeNetSvg(netId: CubeNetId, edgeMm: number): string {
  const net = CUBE_NETS.find((item) => item.id === netId) ?? CUBE_NETS[0]!
  const size = Math.min(80, Math.max(20, Math.round(edgeMm)))
  const padding = 14
  const allEdges = new Map<string, BoundaryEdge & { count: number }>()

  for (const [cellX, cellY] of net.cells) {
    const x = padding + cellX * size
    const y = padding + cellY * size
    const edges: BoundaryEdge[] = [
      { segment: { x1: x, y1: y, x2: x + size, y2: y }, outward: [0, -1] },
      { segment: { x1: x + size, y1: y, x2: x + size, y2: y + size }, outward: [1, 0] },
      { segment: { x1: x + size, y1: y + size, x2: x, y2: y + size }, outward: [0, 1] },
      { segment: { x1: x, y1: y + size, x2: x, y2: y }, outward: [-1, 0] },
    ]
    for (const { segment, outward } of edges) {
      const key = segmentKey(segment)
      const current = allEdges.get(key)
      allEdges.set(key, { segment, outward, count: (current?.count ?? 0) + 1 })
    }
  }

  const boundary = [...allEdges.values()].filter((item) => item.count === 1)
  const folds = [...allEdges.values()].filter((item) => item.count === 2).map((item) => item.segment)
  const maxX = Math.max(...boundary.flatMap(({ segment }) => [segment.x1, segment.x2])) + padding
  const maxY = Math.max(...boundary.flatMap(({ segment }) => [segment.y1, segment.y2])) + padding
  const path = (segment: Segment) => `M ${segment.x1} ${segment.y1} L ${segment.x2} ${segment.y2}`
  const tabDepth = Math.max(5, Math.round(size * 0.16))
  const tabEdges = boundary.filter((_, index) => index % 3 === 1).slice(0, 5)
  const tabEdgeKeys = new Set(tabEdges.map(({ segment }) => segmentKey(segment)))
  const cutEdges = boundary.filter(({ segment }) => !tabEdgeKeys.has(segmentKey(segment)))
  const tabs = tabEdges.map(({ segment: edge, outward }) => {
    const horizontal = edge.y1 === edge.y2
    if (horizontal) {
      const direction = outward[1]
      return `<path d="M ${edge.x1} ${edge.y1} L ${edge.x1 + (edge.x2 - edge.x1) * 0.18} ${edge.y1 + direction * tabDepth} L ${edge.x1 + (edge.x2 - edge.x1) * 0.82} ${edge.y1 + direction * tabDepth} L ${edge.x2} ${edge.y2}" />`
    }
    const direction = outward[0]
    return `<path d="M ${edge.x1} ${edge.y1} L ${edge.x1 + direction * tabDepth} ${edge.y1 + (edge.y2 - edge.y1) * 0.18} L ${edge.x1 + direction * tabDepth} ${edge.y1 + (edge.y2 - edge.y1) * 0.82} L ${edge.x2} ${edge.y2}" />`
  }).join('')

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${maxX}mm" height="${maxY}mm" viewBox="0 0 ${maxX} ${maxY}">
  <rect width="100%" height="100%" fill="white" />
  <g fill="none" stroke="#0f3553" stroke-width="0.8" stroke-linecap="round">${cutEdges.map(({ segment }) => `<path d="${path(segment)}" />`).join('')}${tabs}</g>
  <g fill="none" stroke="#d97706" stroke-width="0.55" stroke-dasharray="3 2">${folds.map((edge) => `<path d="${path(edge)}" />`).join('')}</g>
  <g font-family="Arial, sans-serif" font-size="4" fill="#24445d">
    <text x="${padding}" y="${maxY - 5}">Cạnh ${size} mm · nét liền: cắt · nét đứt: gấp</text>
  </g>
</svg>`
}

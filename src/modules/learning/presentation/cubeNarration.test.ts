import { existsSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { GeometryEngine } from '@/lib/geo-ai/geometry-engine'
import {
  CUBE_NARRATIONS,
  CUBE_NARRATION_REVISION,
  displayCubeLabel,
  getCubeNarration,
  missingCubeNarrations,
} from './cubeNarration'

const cube = GeometryEngine.build({
  shape: 'cube',
  vertices: [],
  params: { a: 3, unit: 'cm' },
  conditions: [],
})

describe('cube narration contract', () => {
  it('covers all eight vertices, twelve edges, four diagonals and six faces', () => {
    expect(CUBE_NARRATIONS).toHaveLength(30)
    expect(CUBE_NARRATIONS.filter((entry) => entry.type === 'vertex')).toHaveLength(8)
    expect(CUBE_NARRATIONS.filter((entry) => entry.type === 'edge')).toHaveLength(16)
    expect(CUBE_NARRATIONS.filter((entry) => entry.type === 'face')).toHaveLength(6)
    expect(missingCubeNarrations(cube)).toEqual([])
  })

  it('keeps internal A1 identifiers while displaying prime notation', () => {
    expect(displayCubeLabel('A1B1C1D1')).toBe('A′B′C′D′')
    expect(getCubeNarration('A1', 'vertex')?.displayLabel).toBe('A′')
    expect(getCubeNarration('A1', 'vertex')?.speechText).toContain('A phẩy')
  })

  it('uses unique static audio paths with clips for the four diagonals', () => {
    const paths = CUBE_NARRATIONS.map((entry) => entry.audioSrc)
    expect(new Set(paths).size).toBe(paths.length)
    expect(paths.every((audioPath) => audioPath.startsWith(`/audio/cube/v${CUBE_NARRATION_REVISION}/`) || audioPath.startsWith('/audio/cube/system-voice/'))).toBe(true)
    expect(['AC1', 'BD1', 'CA1', 'DB1'].map((id) => getCubeNarration(id, 'edge')?.audioSrc)).toEqual([
      '/audio/cube/system-voice/edge-ac1.mp3',
      '/audio/cube/system-voice/edge-bd1.mp3',
      '/audio/cube/system-voice/edge-ca1.mp3',
      '/audio/cube/system-voice/edge-db1.mp3',
    ])
    expect(paths.every((audioPath) => existsSync(path.join(process.cwd(), 'public', audioPath)))).toBe(true)
  })

  it('does not read model measurements during free exploration', () => {
    expect(CUBE_NARRATIONS.every((entry) => !entry.speechText.includes('xen-ti-mét'))).toBe(true)
    expect(CUBE_NARRATIONS.every((entry) => !entry.speechText.includes('đơn vị'))).toBe(true)
  })
})

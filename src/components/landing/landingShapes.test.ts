import { describe, expect, it } from 'vitest'
import { getRandomLandingShapeIndex, LANDING_SHAPES } from './landingShapes'

describe('landingShapes', () => {
  it('keeps topology metrics aligned with every rendered net', () => {
    expect(LANDING_SHAPES.map((shape) => ({
      key: shape.key,
      metrics: [shape.faces, shape.edges, shape.vertices],
      renderedFaces: shape.netFaces.length,
      renderedVertices: shape.vertexPoints.length,
    }))).toEqual([
      { key: 'cube', metrics: [6, 12, 8], renderedFaces: 6, renderedVertices: 8 },
      { key: 'rectangular-prism', metrics: [6, 12, 8], renderedFaces: 6, renderedVertices: 8 },
      { key: 'triangular-prism', metrics: [5, 9, 6], renderedFaces: 5, renderedVertices: 6 },
      { key: 'square-pyramid', metrics: [5, 8, 5], renderedFaces: 5, renderedVertices: 5 },
    ])
  })

  it('never immediately repeats the excluded shape', () => {
    for (let excludedIndex = 0; excludedIndex < LANDING_SHAPES.length; excludedIndex += 1) {
      for (const randomValue of [0, 0.24, 0.5, 0.76, 0.999999]) {
        expect(getRandomLandingShapeIndex(excludedIndex, randomValue)).not.toBe(excludedIndex)
      }
    }
  })
})

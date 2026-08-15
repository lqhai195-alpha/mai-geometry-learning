import type { GeometryModel } from '@/types/geo-ai'

export type GeometryTargetType = 'vertex' | 'edge' | 'face'

export interface GeometrySelection {
  id: string
  type: GeometryTargetType
}

export interface AccessibleGeometryState {
  shape: string
  vertices: string[]
  edges: string[]
  faces: string[]
  specialPoints: string[]
  auxiliaryEdges: string[]
  selected: GeometrySelection | null
}

export interface GeometryViewerAdapter {
  load(model: GeometryModel): Promise<void>
  highlight(selection: GeometrySelection | null): void
  reset(): void
  describeState(): AccessibleGeometryState
  subscribe(listener: (selection: GeometrySelection | null) => void): () => void
}

export function describeGeometry(
  model: GeometryModel,
  selected: GeometrySelection | null,
): AccessibleGeometryState {
  const faceVertexIds = new Set(model.faces.flatMap((face) => face.vertices))
  const structuralEdges = model.edges.filter((edge) => edge.type === 'base' || edge.type === 'lateral')
  return {
    shape: model.spec.shape,
    vertices: Object.values(model.vertices)
      .filter((vertex) => vertex.label && faceVertexIds.has(vertex.id))
      .map((vertex) => vertex.id),
    edges: structuralEdges.map((edge) => edge.id),
    faces: model.faces.map((face) => face.id),
    specialPoints: model.specialPoints.map((point) => point.id),
    auxiliaryEdges: model.edges
      .filter((edge) => edge.type !== 'base' && edge.type !== 'lateral')
      .map((edge) => edge.id),
    selected,
  }
}

export function createGeometryViewerAdapter(
  model: GeometryModel,
  initialSelection: GeometrySelection | null = null,
): GeometryViewerAdapter {
  let currentModel = model
  let selected = initialSelection
  const listeners = new Set<(selection: GeometrySelection | null) => void>()

  function emit() {
    for (const listener of listeners) listener(selected)
  }

  return {
    async load(nextModel) {
      currentModel = nextModel
      selected = null
      emit()
    },
    highlight(selection) {
      selected = selection
      emit()
    },
    reset() {
      selected = null
      emit()
    },
    describeState() {
      return describeGeometry(currentModel, selected)
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
}

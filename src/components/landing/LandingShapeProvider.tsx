'use client'

import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import {
  getRandomLandingShapeIndex,
  LANDING_SHAPES,
  type LandingShapeDefinition,
} from './landingShapes'

const SHAPE_CYCLE_MS = 10_000
const SHAPE_TRANSITION_MS = 720
const PREVIOUS_SHAPE_RETENTION_MS = 1_650

interface LandingShapeContextValue {
  shape: LandingShapeDefinition
  previousShape: LandingShapeDefinition | null
  reducedMotion: boolean
  transitionMs: number
  shapeRevision: number
}

const LandingShapeContext = createContext<LandingShapeContextValue | null>(null)

export function LandingShapeProvider({ children }: { children: React.ReactNode }) {
  const [shapeState, setShapeState] = useState({ currentIndex: 0, previousIndex: null as number | null })
  const [shapeRevision, setShapeRevision] = useState(0)
  const [initialized, setInitialized] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(false)

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    const syncMotionPreference = () => setReducedMotion(mediaQuery.matches)

    syncMotionPreference()
    mediaQuery.addEventListener('change', syncMotionPreference)
    setShapeState({ currentIndex: getRandomLandingShapeIndex(), previousIndex: null })
    setShapeRevision(0)
    setInitialized(true)

    return () => mediaQuery.removeEventListener('change', syncMotionPreference)
  }, [])

  useEffect(() => {
    if (!initialized || reducedMotion) return

    let cycleTimer: ReturnType<typeof setTimeout> | null = null

    const scheduleNextShape = () => {
      if (document.visibilityState !== 'visible') return
      cycleTimer = setTimeout(() => {
        setShapeState(({ currentIndex }) => ({
          currentIndex: getRandomLandingShapeIndex(currentIndex),
          previousIndex: currentIndex,
        }))
        setShapeRevision((revision) => revision + 1)
        scheduleNextShape()
      }, SHAPE_CYCLE_MS)
    }

    const handleVisibilityChange = () => {
      if (cycleTimer) clearTimeout(cycleTimer)
      cycleTimer = null
      scheduleNextShape()
    }

    scheduleNextShape()
    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      if (cycleTimer) clearTimeout(cycleTimer)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [initialized, reducedMotion])

  useEffect(() => {
    if (shapeState.previousIndex === null) return
    if (reducedMotion) {
      setShapeState((state) => ({ ...state, previousIndex: null }))
      return
    }

    const transitionTimer = setTimeout(() => {
      setShapeState((state) => ({ ...state, previousIndex: null }))
    }, PREVIOUS_SHAPE_RETENTION_MS)

    return () => clearTimeout(transitionTimer)
  }, [reducedMotion, shapeState.previousIndex])

  const value = useMemo<LandingShapeContextValue>(() => ({
    shape: LANDING_SHAPES[shapeState.currentIndex] ?? LANDING_SHAPES[0],
    previousShape: shapeState.previousIndex === null
      ? null
      : (LANDING_SHAPES[shapeState.previousIndex] ?? null),
    reducedMotion,
    shapeRevision,
    transitionMs: SHAPE_TRANSITION_MS,
  }), [reducedMotion, shapeRevision, shapeState.currentIndex, shapeState.previousIndex])

  return <LandingShapeContext.Provider value={value}>{children}</LandingShapeContext.Provider>
}

export function useLandingShape(): LandingShapeContextValue {
  const context = useContext(LandingShapeContext)
  if (!context) throw new Error('useLandingShape must be used inside LandingShapeProvider')
  return context
}

'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { StaticNarrationPlayer } from './StaticNarrationPlayer'

const AUDIO_PREFERENCE_KEY = 'mai-geometry:selection-audio'
const AUDIO_PREFERENCE_EVENT = 'mai-geometry:selection-audio-change'

export type NarrationPlaybackState = 'idle' | 'loading' | 'playing' | 'unavailable'

export function useStaticNarration() {
  const playerRef = useRef<StaticNarrationPlayer | null>(null)
  const requestRef = useRef(0)
  const [enabled, setEnabled] = useState(true)
  const [playbackState, setPlaybackState] = useState<NarrationPlaybackState>('idle')

  if (!playerRef.current && typeof window !== 'undefined') {
    playerRef.current = new StaticNarrationPlayer()
  }

  useEffect(() => {
    const stored = window.localStorage.getItem(AUDIO_PREFERENCE_KEY)
    if (stored === 'off') setEnabled(false)

    const syncPreference = (event: Event) => {
      setEnabled((event as CustomEvent<boolean>).detail)
    }
    const syncStorage = (event: StorageEvent) => {
      if (event.key === AUDIO_PREFERENCE_KEY) setEnabled(event.newValue !== 'off')
    }
    window.addEventListener(AUDIO_PREFERENCE_EVENT, syncPreference)
    window.addEventListener('storage', syncStorage)
    return () => {
      window.removeEventListener(AUDIO_PREFERENCE_EVENT, syncPreference)
      window.removeEventListener('storage', syncStorage)
    }
  }, [])

  const stop = useCallback(() => {
    requestRef.current += 1
    playerRef.current?.stop()
    setPlaybackState('idle')
  }, [])

  useEffect(() => stop, [stop])

  const startPlayback = useCallback(async (audioSrc: string) => {
    const player = playerRef.current
    if (!player) return

    player.unlockWithGesture()
    const requestId = ++requestRef.current
    setPlaybackState('loading')
    const started = await player.playUrl(audioSrc, () => {
      if (requestId === requestRef.current) setPlaybackState('idle')
    })
    if (requestId !== requestRef.current) return
    setPlaybackState(started ? 'playing' : 'unavailable')
  }, [])

  const play = useCallback(async (audioSrc: string) => {
    if (!enabled) return
    await startPlayback(audioSrc)
  }, [enabled, startPlayback])

  const setPreference = useCallback((next: boolean) => {
    setEnabled(next)
    window.localStorage.setItem(AUDIO_PREFERENCE_KEY, next ? 'on' : 'off')
    window.dispatchEvent(new CustomEvent<boolean>(AUDIO_PREFERENCE_EVENT, { detail: next }))
  }, [])

  const playOnDemand = useCallback(async (audioSrc: string) => {
    // An explicit "Nghe công thức" action always enables narration first.
    setPreference(true)
    await startPlayback(audioSrc)
  }, [setPreference, startPlayback])

  const toggle = useCallback((audioSrc?: string) => {
    const next = !enabled
    setPreference(next)
    if (!next) {
      stop()
      return
    }
    if (audioSrc) void startPlayback(audioSrc)
  }, [enabled, setPreference, startPlayback, stop])

  return { enabled, playbackState, play, playOnDemand, stop, toggle }
}

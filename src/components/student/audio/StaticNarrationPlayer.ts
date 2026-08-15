'use client'

/**
 * Plays reviewed static narration clips through one AudioContext. A generation
 * token prevents a slow, older request from starting after a newer selection.
 */
export class StaticNarrationPlayer {
  private context: AudioContext | null = null
  private source: AudioBufferSourceNode | null = null
  private keepAlive: OscillatorNode | null = null
  private generation = 0
  private readonly cache = new Map<string, AudioBuffer>()

  unlockWithGesture(): void {
    if (typeof window === 'undefined') return
    try {
      const context = this.getContext()
      if (context.state === 'suspended') {
        void context.resume().then(() => this.startKeepAlive(context))
      } else {
        this.startKeepAlive(context)
      }
    } catch {
      // Text and highlighting remain available when audio is unsupported.
    }
  }

  async playUrl(url: string, onEnded?: () => void): Promise<boolean> {
    const requestGeneration = ++this.generation
    this.stopCurrentSource()

    try {
      const context = this.getContext()
      if (context.state === 'suspended') await context.resume()
      if (requestGeneration !== this.generation) return false

      let buffer = this.cache.get(url)
      if (!buffer) {
        const response = await fetch(url)
        if (!response.ok) return false
        const bytes = await response.arrayBuffer()
        if (requestGeneration !== this.generation) return false
        buffer = await context.decodeAudioData(bytes)
        this.cache.set(url, buffer)
      }

      if (requestGeneration !== this.generation) return false
      const source = context.createBufferSource()
      source.buffer = buffer
      source.connect(context.destination)
      this.source = source
      source.addEventListener('ended', () => {
        if (requestGeneration !== this.generation) return
        if (this.source === source) this.source = null
        onEnded?.()
      }, { once: true })
      source.start(context.currentTime)
      return true
    } catch {
      return false
    }
  }

  stop(): void {
    this.generation += 1
    this.stopCurrentSource()
  }

  private getContext(): AudioContext {
    if (typeof window === 'undefined') {
      throw new Error('AudioContext requires a browser environment')
    }
    const AudioContextConstructor = window.AudioContext
      ?? (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioContextConstructor) throw new Error('AudioContext is unavailable')
    if (!this.context || this.context.state === 'closed') {
      this.context = new AudioContextConstructor()
    }
    return this.context
  }

  private stopCurrentSource(): void {
    if (!this.source) return
    try {
      this.source.stop()
      this.source.disconnect()
    } catch {
      // The source may already have ended.
    }
    this.source = null
  }

  private startKeepAlive(context: AudioContext): void {
    if (this.keepAlive) return
    try {
      const gain = context.createGain()
      gain.gain.value = 0.00001
      const oscillator = context.createOscillator()
      oscillator.frequency.value = 1
      oscillator.connect(gain)
      gain.connect(context.destination)
      oscillator.start()
      this.keepAlive = oscillator
    } catch {
      // Best effort; later user gestures can still resume the context.
    }
  }
}

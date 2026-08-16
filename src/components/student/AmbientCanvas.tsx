'use client'

import { useEffect, useRef } from 'react'
import { useColorTheme } from '@/components/theme/ColorThemeProvider'

type Point = { x: number; y: number; vx: number; vy: number }

export function AmbientCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const { visuals } = useColorTheme()

  useEffect(() => {
    const element = canvasRef.current
    const drawingContext = element?.getContext('2d')
    if (!element || !drawingContext) return
    const canvas = element
    const context = drawingContext

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let width = 0
    let height = 0
    let frame = 0
    let lastDraw = 0
    let running = !reducedMotion.matches && document.visibilityState === 'visible'
    let points: Point[] = []

    function resize() {
      width = window.innerWidth
      height = window.innerHeight
      const dpr = Math.min(window.devicePixelRatio || 1, width < 768 ? 1.35 : 1.75)
      canvas.width = Math.max(1, Math.floor(width * dpr))
      canvas.height = Math.max(1, Math.floor(height * dpr))
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      context.setTransform(dpr, 0, 0, dpr, 0, 0)

      const count = Math.max(8, Math.min(width < 768 ? 12 : 20, Math.floor(width / 70)))
      points = Array.from({ length: count }, (_, index) => ({
        x: (width / count) * (index + 0.5),
        y: height * (0.12 + ((index * 37) % 76) / 100),
        vx: index % 2 === 0 ? 0.04 : -0.035,
        vy: index % 3 === 0 ? 0.025 : -0.02,
      }))
      draw(false)
    }

    function draw(animate: boolean) {
      context.clearRect(0, 0, width, height)
      context.lineWidth = 1
      context.strokeStyle = visuals.ambientStroke
      context.fillStyle = visuals.ambientFill

      for (let index = 0; index < points.length; index++) {
        const point = points[index]!
        if (animate) {
          point.x += point.vx
          point.y += point.vy
          if (point.x < -20 || point.x > width + 20) point.vx *= -1
          if (point.y < -20 || point.y > height + 20) point.vy *= -1
        }

        context.beginPath()
        context.arc(point.x, point.y, 2.2, 0, Math.PI * 2)
        context.fill()

        const next = points[(index + 1) % points.length]
        if (!next) continue
        context.beginPath()
        context.moveTo(point.x, point.y)
        context.lineTo(next.x, next.y)
        context.stroke()
      }
    }

    function tick(time: number) {
      if (!running) return
      if (time - lastDraw > 40) {
        draw(true)
        lastDraw = time
      }
      frame = window.requestAnimationFrame(tick)
    }

    function syncMotion() {
      running = !reducedMotion.matches && document.visibilityState === 'visible'
      window.cancelAnimationFrame(frame)
      if (running) frame = window.requestAnimationFrame(tick)
      else draw(false)
    }

    resize()
    window.addEventListener('resize', resize)
    document.addEventListener('visibilitychange', syncMotion)
    reducedMotion.addEventListener('change', syncMotion)
    syncMotion()

    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener('resize', resize)
      document.removeEventListener('visibilitychange', syncMotion)
      reducedMotion.removeEventListener('change', syncMotion)
    }
  }, [visuals])

  return <canvas ref={canvasRef} className="student-ambient-canvas" aria-hidden="true" />
}

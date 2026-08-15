'use client'

import { useEffect, useRef } from 'react'

type Node = { x: number; y: number; vx: number; vy: number }

export function LandingAmbientCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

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
    let running = false
    let nodes: Node[] = []

    function resize() {
      width = window.innerWidth
      height = window.innerHeight
      const dpr = Math.min(window.devicePixelRatio || 1, width < 768 ? 1.25 : 1.5)
      canvas.width = Math.max(1, Math.floor(width * dpr))
      canvas.height = Math.max(1, Math.floor(height * dpr))
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      context.setTransform(dpr, 0, 0, dpr, 0, 0)
      const count = Math.max(9, Math.min(width < 768 ? 12 : 19, Math.floor(width / 86)))
      nodes = Array.from({ length: count }, (_, index) => ({
        x: width * (0.05 + ((index * 47) % 90) / 100),
        y: height * (0.08 + ((index * 31) % 84) / 100),
        vx: index % 2 ? -0.022 : 0.026,
        vy: index % 3 ? 0.014 : -0.018,
      }))
      draw(false)
    }

    function draw(animate: boolean) {
      context.clearRect(0, 0, width, height)
      context.lineWidth = 1
      for (const node of nodes) {
        if (animate) {
          node.x += node.vx
          node.y += node.vy
          if (node.x < -10 || node.x > width + 10) node.vx *= -1
          if (node.y < -10 || node.y > height + 10) node.vy *= -1
        }
      }

      for (let index = 0; index < nodes.length; index++) {
        const node = nodes[index]!
        for (let otherIndex = index + 1; otherIndex < nodes.length; otherIndex++) {
          const other = nodes[otherIndex]!
          const distance = Math.hypot(node.x - other.x, node.y - other.y)
          if (distance > 190) continue
          context.strokeStyle = `rgba(21, 90, 146, ${0.055 * (1 - distance / 190)})`
          context.beginPath()
          context.moveTo(node.x, node.y)
          context.lineTo(other.x, other.y)
          context.stroke()
        }
        context.fillStyle = 'rgba(21, 90, 146, 0.12)'
        context.beginPath()
        context.arc(node.x, node.y, 1.8, 0, Math.PI * 2)
        context.fill()
      }
    }

    function tick(time: number) {
      if (!running) return
      if (time - lastDraw > 48) {
        draw(true)
        lastDraw = time
      }
      frame = window.requestAnimationFrame(tick)
    }

    function sync() {
      running = !reducedMotion.matches && document.visibilityState === 'visible'
      window.cancelAnimationFrame(frame)
      if (running) frame = window.requestAnimationFrame(tick)
      else draw(false)
    }

    resize()
    sync()
    window.addEventListener('resize', resize)
    document.addEventListener('visibilitychange', sync)
    reducedMotion.addEventListener('change', sync)
    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener('resize', resize)
      document.removeEventListener('visibilitychange', sync)
      reducedMotion.removeEventListener('change', sync)
    }
  }, [])

  return <canvas ref={canvasRef} className="landing-ambient-canvas" aria-hidden="true" />
}

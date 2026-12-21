import { useEffect, useRef } from 'react'

// Light snowfall over the whole site, drawn on one fixed canvas.
export default function Snowfall() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!ctx) return undefined
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    let width = 0
    let height = 0
    let flakes = []
    let frame = 0
    let last = performance.now()

    const make = (anywhere) => ({
      x: Math.random() * width,
      y: anywhere ? Math.random() * height : -10,
      r: 1 + Math.random() * 2.6,
      speed: 22 + Math.random() * 38,
      drift: Math.random() * Math.PI * 2,
      alpha: 0.45 + Math.random() * 0.5,
    })
    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      width = window.innerWidth
      height = window.innerHeight
      canvas.width = width * ratio
      canvas.height = height * ratio
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      // resizing the canvas resets its state, so styles are set here
      ctx.fillStyle = '#ffffff'
      ctx.strokeStyle = 'rgba(110, 140, 170, 0.45)'
      ctx.lineWidth = 0.6
      const count = Math.round(Math.min(140, (width * height) / 9000) * (reduced ? 0.3 : 1))
      flakes = Array.from({ length: count }, () => make(true))
    }
    const draw = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      ctx.clearRect(0, 0, width, height)
      for (const f of flakes) {
        f.drift += dt * 0.8
        f.y += f.speed * dt * (reduced ? 0.3 : 1)
        f.x += Math.sin(f.drift) * 14 * dt
        if (f.y > height + 10) Object.assign(f, make(false))
        ctx.globalAlpha = f.alpha
        ctx.beginPath()
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2)
        ctx.fill()
        ctx.stroke()
      }
      frame = requestAnimationFrame(draw)
    }
    resize()
    window.addEventListener('resize', resize)
    frame = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', resize)
    }
  }, [])

  return <canvas ref={canvasRef} className="snowfall" aria-hidden="true" />
}

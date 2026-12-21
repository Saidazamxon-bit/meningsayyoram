import { useEffect, useRef } from 'react'

// Soft snowfall over the whole site, drawn on one fixed canvas.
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

    // one flake drawn once: white core, feathered edge and a faint cool
    // shadow so it stays visible on the light page
    const sprite = document.createElement('canvas')
    sprite.width = sprite.height = 32
    const sctx = sprite.getContext('2d')
    const shadow = sctx.createRadialGradient(16, 17, 0, 16, 17, 16)
    shadow.addColorStop(0, 'rgba(60, 95, 135, 0.4)')
    shadow.addColorStop(1, 'rgba(60, 95, 135, 0)')
    sctx.fillStyle = shadow
    sctx.fillRect(0, 0, 32, 32)
    const core = sctx.createRadialGradient(16, 16, 0, 16, 16, 9)
    core.addColorStop(0, 'rgba(255, 255, 255, 1)')
    core.addColorStop(0.6, 'rgba(255, 255, 255, 0.95)')
    core.addColorStop(1, 'rgba(255, 255, 255, 0)')
    sctx.fillStyle = core
    sctx.fillRect(0, 0, 32, 32)

    const make = (anywhere) => ({
      x: Math.random() * width,
      y: anywhere ? Math.random() * height : -12,
      size: 7 + Math.random() * 12,
      speed: 24 + Math.random() * 40,
      drift: Math.random() * Math.PI * 2,
      alpha: 0.7 + Math.random() * 0.3,
    })
    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      width = window.innerWidth
      height = window.innerHeight
      canvas.width = width * ratio
      canvas.height = height * ratio
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      const count = Math.round(Math.min(200, (width * height) / 4500) * (reduced ? 0.3 : 1))
      flakes = Array.from({ length: count }, () => make(true))
    }
    const draw = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      ctx.clearRect(0, 0, width, height)
      for (const f of flakes) {
        f.drift += dt * 0.8
        f.y += f.speed * dt * (reduced ? 0.3 : 1)
        f.x += Math.sin(f.drift) * 16 * dt
        if (f.y > height + 12) Object.assign(f, make(false))
        ctx.globalAlpha = f.alpha
        ctx.drawImage(sprite, f.x - f.size / 2, f.y - f.size / 2, f.size, f.size)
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

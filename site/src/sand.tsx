import { useEffect, useRef } from 'react'

type Grain = {
  x: number
  y: number
  vx: number
  vy: number
  age: number
  life: number
  r: number
  angle: number
  spin: number
}

export function Sand({ mouseOnly = false } = {}) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const fine = matchMedia('(any-pointer: fine)')
    let grains: Grain[] = []
    let last = 0,
      frame = 0,
      prev: { x: number; y: number; t: number } | undefined
    const resize = () => {
      if (motion.matches || (mouseOnly && !fine.matches)) {
        cancelAnimationFrame(frame)
        frame = 0
        grains = []
        prev = undefined
        canvas.width = canvas.height = 0
        return
      }
      const dpr = Math.min(devicePixelRatio, 2)
      canvas.width = innerWidth * dpr
      canvas.height = innerHeight * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.fillStyle =
        getComputedStyle(canvas).getPropertyValue('--color-cream').trim() ||
        '#f0ece7'
      // Тонкая кромка сохраняет контраст на белом без размытия каждой частицы.
      ctx.strokeStyle = 'rgba(98, 80, 62, 0.4)'
      ctx.lineWidth = 0.65
      ctx.lineJoin = 'round'
      prev = undefined
    }
    const draw = (t: number) => {
      const dt = Math.max(0, Math.min((t - last) / 1000, 0.05))
      last = t
      ctx.clearRect(0, 0, innerWidth, innerHeight)
      grains = grains.filter((g) => g.age < g.life)
      for (const g of grains) {
        g.age += dt
        g.vy += 370 * dt
        g.x += g.vx * dt
        g.y += g.vy * dt
        ctx.globalAlpha = Math.max(0, 1 - (g.age / g.life) ** 2)
        ctx.beginPath()
        if (g.r < 1) {
          ctx.arc(g.x, g.y, g.r, 0, Math.PI * 2)
        } else {
          const angle = g.angle + g.spin * g.age
          const u = g.r * Math.cos(angle)
          const v = g.r * Math.sin(angle)
          ctx.moveTo(g.x + u, g.y + v)
          ctx.lineTo(g.x - v * 0.75, g.y + u * 0.75)
          ctx.lineTo(g.x - u, g.y - v)
          ctx.lineTo(g.x + v * 0.45, g.y - u * 0.45)
        }
        ctx.closePath()
        ctx.stroke()
        ctx.fill()
      }
      frame = grains.length ? requestAnimationFrame(draw) : 0
    }
    function scatter(e: PointerEvent) {
      if (!canvas.width || (mouseOnly && e.pointerType !== 'mouse')) return
      const x = e.clientX,
        y = e.clientY,
        t = e.timeStamp
      const from = prev && t - prev.t < 100 ? prev : { x, y }
      prev = { x, y, t }
      const dx = x - from.x,
        dy = y - from.y
      const count =
        e.type === 'pointerdown'
          ? 32
          : Math.min(32, Math.ceil(Math.hypot(dx, dy) * 0.55) + 1)
      for (let i = 0; i < count; i++) {
        const u = Math.random()
        grains.push({
          x: from.x + dx * u + (Math.random() - 0.5) * 6,
          y: from.y + dy * u + (Math.random() - 0.5) * 6,
          vx: (Math.random() - 0.5) * 58,
          vy: Math.random() * 68 - 38,
          age: 0,
          life: 0.27 + Math.random() * 0.57,
          r: 0.45 + Math.random() ** 2 * 1.95,
          angle: Math.random() * Math.PI * 2,
          spin: (Math.random() - 0.5) * 8,
        })
      }
      if (grains.length > 520) grains.splice(0, grains.length - 520)
      if (!frame) {
        last = performance.now()
        frame = requestAnimationFrame(draw)
      }
    }
    resize()
    motion.addEventListener('change', resize)
    fine.addEventListener('change', resize)
    window.addEventListener('resize', resize)
    window.addEventListener('pointermove', scatter)
    window.addEventListener('pointerdown', scatter)
    return () => {
      cancelAnimationFrame(frame)
      motion.removeEventListener('change', resize)
      fine.removeEventListener('change', resize)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', scatter)
      window.removeEventListener('pointerdown', scatter)
    }
  }, [mouseOnly])
  return <canvas className="marble-trail" aria-hidden="true" ref={ref} />
}

import { paintRelief } from './paintRelief'

// Начало, контрольная точка и конец каждого прохода в долях ширины и высоты.
const paths = [
  [0.19, 0.84, 0.96, 0.74, 0.72, 0.19],
  [0.12, 0.35, 0.35, 0.02, 0.85, 0.64],
  [0.52, 0.16, 0.02, 0.58, 0.43, 0.89],
  [0.87, 0.72, 0.8, 0.05, 0.21, 0.24],
  [0.12, 0.58, 0.57, 1.02, 0.86, 0.32],
  [0.74, 0.13, 0.08, 0.32, 0.27, 0.82],
]

const interval = 2600
const overlap = 850
const duration = interval + overlap

// Каждая точка хвоста проходит тот же путь с задержкой до 1,65 с.
const passTrail = Array.from({ length: 19 }, (_, i) => {
  const progress = i / 18
  return {
    delay: progress * 1650,
    scale: 1 - 0.8 * progress,
    opacity: i === 0 ? 1 : 0.72 * (1 - progress * 0.96),
  }
})

function ease(value: number) {
  const t = Math.min(1, Math.max(0, value))
  return t * t * (3 - 2 * t)
}

// Только мягкая маска рисуется в пониженном разрешении.
// Детали рельефа и обе заливки собираются один раз при смене размера.
export function createPasses(canvas: HTMLCanvasElement) {
  const output = canvas.getContext('2d')!
  const relief = document.createElement('canvas').getContext('2d')!
  const mask = document.createElement('canvas').getContext('2d')!
  const dot = document.createElement('canvas').getContext('2d')!
  dot.canvas.width = dot.canvas.height = 192
  const gradient = dot.createRadialGradient(96, 96, 0, 96, 96, 96)
  gradient.addColorStop(0.58, 'white')
  gradient.addColorStop(1, 'transparent')
  dot.fillStyle = gradient
  dot.fillRect(0, 0, 192, 192)
  let radius = 0
  let ready = false

  function prepare(
    width: number,
    height: number,
    size: number,
    photo: HTMLImageElement | ImageBitmap,
    grain?: HTMLImageElement,
  ) {
    canvas.width = relief.canvas.width = width
    canvas.height = relief.canvas.height = height
    mask.canvas.width = Math.round(canvas.clientWidth / 2)
    mask.canvas.height = Math.round(canvas.clientHeight / 2)
    radius = size / 2
    if (grain)
      paintRelief(
        relief,
        photo,
        grain,
        canvas.clientWidth / canvas.clientHeight,
      )
    else relief.drawImage(photo, 0, 0)
    ready = true
  }

  function drawAuto(time: number) {
    if (!ready) return
    const { width, height } = mask.canvas
    const current = Math.floor(time / interval)
    output.clearRect(0, 0, canvas.width, canvas.height)
    for (const index of [current, current - 1]) {
      const age = time - index * interval
      if (index < 0 || age >= duration) continue
      const [x0, y0, x1, y1, x2, y2] = paths[index % paths.length]
      mask.clearRect(0, 0, width, height)
      for (const { delay, scale, opacity } of passTrail) {
        if (age < delay) break
        const t = (age - delay) / duration
        const u = 1 - t
        const x = width * (u * u * x0 + 2 * u * t * x1 + t * t * x2)
        const y = height * (u * u * y0 + 2 * u * t * y1 + t * t * y2)
        const r = radius * scale
        mask.globalAlpha = opacity * ease((age - delay) / 180)
        mask.drawImage(dot.canvas, x - r, y - r, 2 * r, 2 * r)
      }
      output.globalAlpha = ease(Math.min(age, duration - age) / overlap)
      output.drawImage(mask.canvas, 0, 0, canvas.width, canvas.height)
    }
    composite()
  }

  function composite() {
    output.globalAlpha = 1
    output.globalCompositeOperation = 'source-in'
    output.drawImage(relief.canvas, 0, 0)
    output.globalCompositeOperation = 'source-over'
  }

  type Point = { x: number; y: number }
  const trail: (Point & { time: number })[] = []
  let previous: Point | undefined

  function drawCursor(now: number, point?: Point, reduced = false) {
    if (!ready) return false
    const { width, height } = mask.canvas
    mask.clearRect(0, 0, width, height)
    function stamp(x: number, y: number, scale: number, opacity: number) {
      const r = radius * scale
      mask.globalAlpha = opacity
      mask.drawImage(dot.canvas, x / 2 - r, y / 2 - r, 2 * r, 2 * r)
    }
    if (!point || reduced) previous = undefined
    else if (!previous) previous = { ...point }
    else {
      const dx = point.x - previous.x
      const dy = point.y - previous.y
      const distance = Math.hypot(dx, dy)
      const step = Math.max(12, radius * 0.36, distance / 24)
      const count = Math.floor(distance / step)
      if (count) {
        for (let i = 0; i < count; i++) {
          const f = (i * step) / distance
          trail.push({
            x: previous.x + dx * f,
            y: previous.y + dy * f,
            time: now,
          })
        }
        previous.x += (dx * count * step) / distance
        previous.y += (dy * count * step) / distance
      }
    }
    while (trail.length && now - trail[0].time >= 1350) trail.shift()
    for (const dot of trail) {
      const t = (now - dot.time) / 1350
      stamp(
        dot.x,
        dot.y,
        1 - 0.88 * t,
        0.75 * Math.min(t / 0.045, (1 - t) / 0.955),
      )
    }
    if (point) stamp(point.x, point.y, 1, 1)
    output.clearRect(0, 0, canvas.width, canvas.height)
    output.drawImage(mask.canvas, 0, 0, canvas.width, canvas.height)
    composite()
    return trail.length > 0
  }

  function reset() {
    previous = undefined
    trail.length = 0
    output.clearRect(0, 0, canvas.width, canvas.height)
  }

  function clear() {
    reset()
    ready = false
    canvas.width = relief.canvas.width = mask.canvas.width = 1
  }
  return { prepare, drawAuto, drawCursor, reset, clear }
}

export type PointerEffect = 'follow' | 'depth' | 'rotate' | 'magnet'

const clamp = (value: number) => Math.max(-1, Math.min(1, value))

export function bindIntroPointer(block: HTMLElement, effect: PointerEffect) {
  const enabled = matchMedia(
    '(min-width: 64rem) and (any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)',
  )
  const stones = Array.from(
    block.querySelectorAll<HTMLElement>('.intro__stone'),
  )
  const targets = effect === 'magnet' ? stones : [block]
  let frame = 0
  let idle = 0
  let x = 0
  let y = 0

  function reset() {
    cancelAnimationFrame(frame)
    frame = 0
    clearTimeout(idle)
    for (const target of targets) {
      target.style.removeProperty('--pointer-x')
      target.style.removeProperty('--pointer-y')
    }
  }

  function update() {
    frame = 0
    const bounds = block.getBoundingClientRect()
    const radius = Math.min(bounds.width, bounds.height) * 0.38
    const rects = targets.map((target) => target.getBoundingClientRect())
    targets.forEach((target, i) => {
      const rect = rects[i]
      const dx = x - rect.left - rect.width / 2
      const dy = y - rect.top - rect.height / 2
      let horizontal = clamp((2 * dx) / rect.width)
      let vertical = clamp((2 * dy) / rect.height)
      if (effect === 'magnet') {
        // Притяжение плавно затухает у границы и в центре камня.
        const distance = Math.hypot(dx, dy)
        const force = (Math.max(0, 1 - distance / radius) ** 2 * 6.75) / radius
        horizontal = dx * force
        vertical = dy * force
      }
      target.style.setProperty('--pointer-x', String(horizontal))
      target.style.setProperty('--pointer-y', String(vertical))
    })
    clearTimeout(idle)
    idle = window.setTimeout(reset, 450)
  }

  function move(event: PointerEvent) {
    if (!enabled.matches || event.pointerType !== 'mouse') return
    x = event.clientX
    y = event.clientY
    if (!frame) frame = requestAnimationFrame(update)
  }

  block.addEventListener('pointerenter', move)
  block.addEventListener('pointermove', move)
  block.addEventListener('pointerleave', reset)
  block.addEventListener('pointercancel', reset)
  window.addEventListener('blur', reset)
  enabled.addEventListener('change', reset)
  return () => {
    reset()
    block.removeEventListener('pointerenter', move)
    block.removeEventListener('pointermove', move)
    block.removeEventListener('pointerleave', reset)
    block.removeEventListener('pointercancel', reset)
    window.removeEventListener('blur', reset)
    enabled.removeEventListener('change', reset)
  }
}

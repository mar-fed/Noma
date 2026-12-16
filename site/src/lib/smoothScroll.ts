// Прокручиваем сам документ, чтобы sticky и анимации читали одну позицию.
export function bindSmoothScroll() {
  const root = document.documentElement
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  // Каждый импульс распределяем равномерно на несколько кадров.
  const duration = 96
  const pulses: { delta: number; remaining: number }[] = []
  let frame = 0
  let position = 0
  let previousTime = 0
  let lastScroll = 0

  function stop() {
    cancelAnimationFrame(frame)
    pulses.length = 0
    frame = 0
  }

  function update(time: number) {
    frame = 0
    // Передаём управление браузеру при навигации, фокусировке и открытии меню.
    if (window.scrollY !== lastScroll || root.style.overflow === 'hidden')
      return

    // После пропуска кадров не пытаемся наверстать весь путь за один кадр.
    const dt = Math.min(32, Math.max(0, time - previousTime))
    previousTime = time
    let step = 0
    for (const pulse of pulses) {
      const elapsed = Math.min(dt, pulse.remaining)
      step += (pulse.delta * elapsed) / duration
      pulse.remaining -= elapsed
    }
    while (pulses[0]?.remaining === 0) pulses.shift()

    // Единый предел для сильных жестов по всей странице.
    const maxStep = (window.innerHeight * 1.3 * dt) / 1000
    const limit = Math.max(0, root.scrollHeight - root.clientHeight)
    position += Math.max(-maxStep, Math.min(maxStep, step))
    position = Math.max(0, Math.min(limit, position))
    window.scrollTo({ top: position, behavior: 'instant' })
    lastScroll = window.scrollY
    if (pulses.length && (dt === 0 || (position > 0 && position < limit)))
      frame = requestAnimationFrame(update)
  }

  function wheel(event: WheelEvent) {
    if (
      reduced.matches ||
      event.defaultPrevented ||
      !event.cancelable ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      event.altKey ||
      !event.deltaY ||
      Math.abs(event.deltaX) >= Math.abs(event.deltaY) ||
      root.style.overflow === 'hidden'
    ) {
      stop()
      return
    }

    const units =
      event.deltaMode === WheelEvent.DOM_DELTA_LINE
        ? parseFloat(getComputedStyle(root).lineHeight) || 16
        : event.deltaMode === WheelEvent.DOM_DELTA_PAGE
          ? window.innerHeight
          : 1
    const delta = event.deltaY * units
    const current = window.scrollY
    // При смене направления сразу сбрасываем предыдущие импульсы.
    if (!frame || lastScroll !== current || pulses[0].delta * delta < 0) {
      pulses.length = 0
      position = current
      lastScroll = current
    }
    pulses.push({ delta, remaining: duration })
    event.preventDefault()
    if (!frame) {
      previousTime = performance.now()
      frame = requestAnimationFrame(update)
    }
  }

  window.addEventListener('wheel', wheel, { passive: false })
  window.addEventListener('pointerdown', stop, true)
  window.addEventListener('keydown', stop, true)
  window.addEventListener('resize', stop)
  reduced.addEventListener('change', stop)
  return () => {
    stop()
    window.removeEventListener('wheel', wheel)
    window.removeEventListener('pointerdown', stop, true)
    window.removeEventListener('keydown', stop, true)
    window.removeEventListener('resize', stop)
    reduced.removeEventListener('change', stop)
  }
}

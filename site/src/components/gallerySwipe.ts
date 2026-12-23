// Хранить цель отдельно от видимого кадра, чтобы следующий короткий
// свайп во время перехода отсчитывался от уже выбранной работы.
export function bindGallerySwipe(
  root: HTMLElement,
  step: number,
  last: number,
  reduced: MediaQueryList,
  signal: AbortSignal,
) {
  const travel = last * step
  const passive = { signal, passive: true }
  let entry: number | undefined
  let baseY = 0
  let target: number | undefined
  let frame = 0
  let origin = 0
  let startX = 0
  let startY = 0
  let inside = false
  let used = false
  const enabled = () =>
    !reduced.matches && document.documentElement.style.overflow !== 'hidden'

  function reset() {
    cancelAnimationFrame(frame)
    frame = 0
    entry = target = undefined
    inside = false
  }
  function go(index: number, local: number) {
    cancelAnimationFrame(frame)
    target = index
    const base = scrollY - local
    const start = performance.now()
    function tick(now: number) {
      if (!enabled() || document.hidden) return reset()
      const t = Math.min(1, Math.max(0, (now - start) / 520))
      const progress = t * t * (3 - 2 * t)
      window.scrollTo({
        top: base + local + (index * step - local) * progress,
        behavior: 'instant',
      })
      if (t < 1) frame = requestAnimationFrame(tick)
      else target = undefined
    }
    frame = requestAnimationFrame(tick)
  }

  function begin(event: TouchEvent) {
    entry = undefined
    inside = used = false
    if (!enabled() || event.touches.length !== 1) return reset()
    const local = -root.getBoundingClientRect().top
    if (local < -2 || local > travel + 2) {
      // Вход с инерцией завершаем на крайней работе. Следующее касание
      // снимает ограничение, в том числе при смене направления.
      baseY = scrollY - local
      entry = local < 0 ? 0 : travel
      return
    }
    origin = local
    inside = true
    startX = event.touches[0].clientX
    startY = event.touches[0].clientY
  }
  function move(event: TouchEvent) {
    if (!inside || event.touches.length !== 1 || !enabled()) return
    if (used) {
      if (event.cancelable) event.preventDefault()
      return
    }
    const { clientX, clientY } = event.touches[0]
    const dy = startY - clientY
    if (
      target === undefined &&
      ((dy < 0 && origin <= 2) || (dy > 0 && origin >= travel - 2))
    ) {
      inside = false
      return
    }
    if (event.cancelable) event.preventDefault()
    if (Math.abs(dy) < 12 || Math.abs(dy) <= Math.abs(startX - clientX)) return
    used = true
    // После прерванного движения или клавиатуры выбираем ближайшую
    // остановку по направлению жеста, даже если между слайдами меньше полушага.
    const from =
      dy > 0 ? Math.floor((origin + 2) / step) : Math.ceil((origin - 2) / step)
    const next = (target ?? from) + Math.sign(dy)
    if (next >= 0 && next <= last) go(next, -root.getBoundingClientRect().top)
  }

  function limitEntry() {
    if (entry === undefined || !enabled()) return
    const edge = baseY + entry
    if (entry === 0 ? scrollY > edge + 1 : scrollY < edge - 1)
      window.scrollTo({ top: Math.round(edge), behavior: 'instant' })
  }
  window.addEventListener('touchstart', begin, passive)
  root.addEventListener('touchmove', move, { signal, passive: false })
  window.addEventListener('scroll', limitEntry, passive)
  for (const name of ['keydown', 'wheel', 'hashchange', 'click', 'pagehide'])
    window.addEventListener(name, reset, passive)
  reduced.addEventListener('change', reset, passive)
  signal.addEventListener('abort', reset, { once: true })
  return reset
}

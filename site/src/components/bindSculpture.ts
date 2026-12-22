export function bindSculpture(root: HTMLElement, onHalfVisible?: () => void) {
  const sculpture = root.querySelector('img')!
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let frame = 0
  let visible = false
  let full = false
  let width = root.clientWidth
  let alignFrame = 0

  function update() {
    frame = 0
    const { top, height } = root.getBoundingClientRect()
    const offset = reduced.matches ? 0 : Math.max(-1, Math.min(1, top / height))
    sculpture.style.setProperty('--offset', String(offset))
  }

  function schedule() {
    if (!frame && !document.hidden && visible && !reduced.matches)
      frame = requestAnimationFrame(update)
  }

  const observer = new IntersectionObserver(
    ([entry]) => {
      full = entry.intersectionRatio >= 0.995
      visible = entry.isIntersecting
      root.toggleAttribute('data-visible', visible)
      if (visible) {
        if (entry.intersectionRatio >= 0.5) onHalfVisible?.()
        schedule()
      }
    },
    { threshold: onHalfVisible ? [0, 0.5, 0.995] : [0, 0.995] },
  )
  observer.observe(root)

  // В WebKit после поворота меняется высота предыдущих секций.
  // Сохраняем только полностью открытый блок, пока нет нового жеста.
  function cancelAlign() {
    cancelAnimationFrame(alignFrame)
  }
  const size = new ResizeObserver(() => {
    if (
      full &&
      width !== root.clientWidth &&
      matchMedia('(pointer: coarse)').matches
    ) {
      cancelAlign()
      alignFrame = requestAnimationFrame(() => {
        alignFrame = requestAnimationFrame(() => {
          root.scrollIntoView({ behavior: 'instant', block: 'start' })
        })
      })
    }
    width = root.clientWidth
    schedule()
  })
  size.observe(root)
  const controller = new AbortController()
  const { signal } = controller
  window.addEventListener('scroll', schedule, { passive: true, signal })
  window.addEventListener('touchmove', cancelAlign, { passive: true, signal })
  window.addEventListener('wheel', cancelAlign, { passive: true, signal })
  window.addEventListener('keydown', cancelAlign, { signal })
  document.addEventListener('visibilitychange', schedule, { signal })
  reduced.addEventListener('change', update, { signal })
  return () => {
    controller.abort()
    cancelAnimationFrame(frame)
    cancelAlign()
    size.disconnect()
    observer.disconnect()
  }
}

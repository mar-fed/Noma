import { nearbyScroll } from '../lib/nearbyScroll'

// Зазор от видимого нижнего края вазы до верхней строки Marmorino.
const gap = 150

export function bindMarmorinoTransition(
  block: HTMLElement,
  title: HTMLElement,
) {
  const flow = block.closest<HTMLElement>('.marmorino-stage') ?? block
  const about = document.getElementById('about')!
  const scene = about.querySelector<HTMLElement>('.about')!
  const vase = scene.querySelector<HTMLElement>('.about__vase')!
  const tabletLayout = matchMedia(
    '(width < 64rem), (aspect-ratio <= 6/5), (pointer: coarse) and (width <= 85.375rem)',
  )
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let overlap = 0
  let before = 0
  let after = 0
  let lastShift = 0

  function update() {
    if (!overlap || reduced.matches) return
    // Ноль соответствует моменту, когда ваза снимается с фиксации.
    const distance = scene.offsetHeight - about.getBoundingClientRect().bottom
    const t = Math.max(0, Math.min(1, (distance + before) / (before + after)))
    const shift = (overlap * (1 + Math.cos(Math.PI * t))) / 2
    if (shift === lastShift) return
    block.style.setProperty('--approach', shift + 'px')
    lastShift = shift
  }

  function clear() {
    overlap = lastShift = 0
    flow.style.removeProperty('margin-top')
    block.style.removeProperty('--approach')
  }

  function measure() {
    if (!tabletLayout.matches) return clear()
    const height = scene.offsetHeight
    // В PNG около 6% прозрачного поля снизу. При отключённой анимации
    // абзац остаётся под вазой, поэтому отсчитываем от него.
    const bottom = reduced.matches
      ? Math.max(
          ...Array.from(
            scene.querySelectorAll('p'),
            (row) => row.offsetTop + row.offsetHeight,
          ),
        )
      : vase.offsetTop + vase.offsetHeight * 0.94
    // На очень вытянутом экране оставляем место для полного выхода About.
    const available = height + block.offsetHeight - innerHeight
    overlap = Math.max(
      0,
      Math.min(height + title.offsetTop - bottom - gap, available - 2),
    )
    if (!overlap) return clear()
    before = Math.min(about.offsetHeight - height, height * 0.48)
    // Даже у последней секции движение должно завершиться до конца прокрутки.
    after = Math.min(height * 0.44, available - overlap - 1)
    flow.style.marginTop = -overlap + 'px'
    if (reduced.matches) {
      block.style.removeProperty('--approach')
      lastShift = 0
    } else update()
  }

  // Изменения высоты и отступов меняют размеры родительских секций.
  // Выносим их из текущего цикла ResizeObserver.
  let measureFrame = 0
  const observer = new ResizeObserver(() => {
    if (!measureFrame)
      measureFrame = requestAnimationFrame(() => {
        measureFrame = 0
        measure()
      })
  })
  for (const el of [about, scene, vase, block, title]) observer.observe(el)
  tabletLayout.addEventListener('change', measure)
  reduced.addEventListener('change', measure)
  const stopScroll = nearbyScroll(about, update)
  measure()
  return () => {
    observer.disconnect()
    cancelAnimationFrame(measureFrame)
    tabletLayout.removeEventListener('change', measure)
    reduced.removeEventListener('change', measure)
    stopScroll()
    clear()
  }
}

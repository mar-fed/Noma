// При обычном жесте оставляем исходные 1200 мс. Ускоряем текст
// плавно, в зависимости от фактического пути страницы за секунду.
function durationFor(speed: number) {
  const t = Math.min(1, Math.max(0, (speed - 600) / 1800))
  return Math.round(1200 - 950 * t * t * (3 - 2 * t))
}

export function watchTitles(
  gallery: HTMLElement,
  showDuration?: (ms: number) => void,
) {
  // Скорость камеры при свайпе не должна срезать выезд строк на телефоне.
  const phone = matchMedia(
    '(pointer: coarse) and (max-width: 47.999rem), (pointer: coarse) and (max-height: 30rem)',
  )
  const timing = (speed: number) =>
    Math.max(phone.matches ? 1100 : 0, durationFor(speed))
  let y = scrollY,
    time = performance.now(),
    speed = 0
  let duration = 1200
  let running: Animation[] = []
  function accelerate(ms: number) {
    duration = ms
    for (const animation of running) animation.updatePlaybackRate(1200 / ms)
    showDuration?.(ms)
  }
  function sample() {
    const now = performance.now()
    const dt = now - time
    const distance = Math.abs(scrollY - y)
    if (dt < 1 || !distance) return
    const elapsed = dt > 100 ? 16.67 : dt
    const weight = 1 - Math.exp(-elapsed / 52)
    speed =
      (dt > 100 ? 0 : speed) * (1 - weight) +
      ((distance * 1000) / elapsed) * weight
    time = now
    y = scrollY
    // Уже начатый выезд можно ускорить, но не затягивать при остановке.
    running = running.filter((a) => a.playState === 'running')
    const ms = timing(speed)
    if (running.length && ms < duration) accelerate(ms)
  }
  function sync() {
    const slide = gallery.querySelector<HTMLElement>('[data-active]')
    if (!slide) return
    running = slide
      .getAnimations({ subtree: true })
      .filter(
        (a) =>
          a instanceof CSSAnimation &&
          a.animationName === 'depth-rise' &&
          a.playState !== 'finished',
      )
    accelerate(timing(performance.now() - time < 100 ? speed : 0))
  }
  const observer = new MutationObserver(sync)
  observer.observe(gallery, {
    subtree: true,
    attributes: true,
    attributeFilter: ['data-active'],
  })
  // Переход к #gallery из меню не должен считаться быстрым жестом.
  const visibility = new IntersectionObserver(([entry]) => {
    window.removeEventListener('scroll', sample)
    speed = 0
    if (entry.isIntersecting) {
      time = performance.now()
      y = scrollY
      window.addEventListener('scroll', sample, { passive: true })
    }
  })
  visibility.observe(gallery)
  sync()
  return () => {
    observer.disconnect()
    visibility.disconnect()
    window.removeEventListener('scroll', sample)
    for (const animation of gallery.getAnimations({ subtree: true })) {
      if (
        animation instanceof CSSAnimation &&
        animation.animationName === 'depth-rise'
      )
        animation.updatePlaybackRate(1)
    }
  }
}

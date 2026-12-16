const clamp = (x: number) => Math.max(0, Math.min(1, x))
function smooth(x: number) {
  const t = clamp(x)
  // На границах перехода скорость и ускорение равны нулю.
  return t ** 3 * (10 + t * (6 * t - 15))
}

// У краёв даём тексту время разойтись и собраться, не задевая вазу.
// В середине один пиксель прокрутки по-прежнему даёт пиксель подъёма.
function verticalLift(distance: number, travel: number, lead: number) {
  if (!lead) return 0
  const remaining = travel - distance
  if (distance < 2 * lead) return distance ** 2 / (4 * lead)
  if (remaining < 2 * lead)
    return travel - 2 * lead - remaining ** 2 / (4 * lead)
  return distance - lead
}

export function bindAboutMotion(section: HTMLElement) {
  const scene = section.querySelector<HTMLElement>('.about')!
  const vase = scene.querySelector<HTMLImageElement>('.about__vase')!
  const title = scene.querySelector<HTMLElement>('h2')!
  const mobile = scene.querySelector<HTMLElement>('.about__copy--mobile')!
  const lines = [title, ...scene.querySelectorAll<HTMLElement>('.about__row')]
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let frame = 0
  let previousTime = 0
  let lead = 0
  let position = 0
  let travel = 0
  let titleTop = 0
  let draw: ((distance: number) => void)[] = []

  function update(time: number) {
    const scheduled = frame !== 0
    frame = 0
    const top = section.getBoundingClientRect().top
    if (reduced.matches || top + titleTop <= window.innerHeight) {
      if (!section.hasAttribute('data-revealed'))
        section.setAttribute('data-revealed', '')
    }

    const target = Math.min(travel, Math.max(0, -top))
    if (scheduled && target === position) return
    const dt = previousTime ? time - previousTime : 16
    previousTime = time
    // За 0,3 с закрываем более 99% расстояния независимо от частоты кадров.
    position += (target - position) * (1 - Math.exp(-dt / 50))
    if (Math.abs(target - position) < 0.25) position = target
    else schedule()
    const lift = verticalLift(position, travel, lead)
    scene.style.setProperty('--lift', -lift + 'px')
    for (const move of draw) move(position)
    if (!frame) previousTime = 0
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(update)
  }

  function measure() {
    scene.style.removeProperty('--lift')
    for (const line of lines) {
      for (const child of line.children)
        (child as HTMLElement).style.removeProperty('transform')
    }
    const bounds = scene.getBoundingClientRect()
    const image = vase.getBoundingClientRect()
    const heading = title.getBoundingClientRect()
    titleTop = heading.top - bounds.top
    const phone = mobile.offsetHeight > 0
    const visible = phone ? [title] : lines
    const last = phone ? mobile : lines[lines.length - 1]
    const gap = image.height * 0.034
    const lastBottom = last.getBoundingClientRect().bottom
    lead = reduced.matches ? 0 : image.height * 0.24
    const spread = image.height * 0.32
    travel = reduced.matches ? 0 : lastBottom - image.top + gap + 2 * lead

    const center = bounds.left + bounds.width / 2
    const half = bounds.width / 2
    const guide = Math.min(
      (image.width * 250) / 316,
      Math.max(image.width / 2 + 12, half - 284),
    )
    draw = visible.map((line) => {
      const [left, right] = line.querySelectorAll<HTMLElement>('.about__mask')
      const a = left.getBoundingClientRect()
      const b = right.getBoundingClientRect()
      const dxLeft = center - guide - a.right
      const dxRight = center + guide - b.left
      const scale = Math.min(
        1,
        (half - guide - 12) / Math.max(a.width, b.width),
      )
      // Строки вступают по очереди и сходятся в том же порядке.
      const entryDelay = (a.top - heading.top) * 0.65
      // На телефоне абзац проходит за вазой. Схождение заголовка
      // привязываем к верхнему краю вазы, независимо от высоты абзаца.
      const advance = line === title ? image.height * 0.12 : 0
      const exitDelay = (lastBottom - a.bottom) * 0.65 + advance
      const closeAt = phone
        ? lead + a.bottom - image.top - image.height * 0.05 - spread / 2
        : travel - exitDelay - spread
      return (distance: number) => {
        const entry = smooth((distance - entryDelay) / spread)
        const exit = smooth((closeAt + spread - distance) / spread)
        const amount = entry * exit
        const size = 1 - amount * (1 - scale)
        left.style.transform = `translateX(${dxLeft * amount}px) scale(${size})`
        right.style.transform = `translateX(${dxRight * amount}px) scale(${size})`
      }
    })
    section.style.setProperty('--travel', travel + 'px')
    position = Math.min(
      travel,
      Math.max(0, -section.getBoundingClientRect().top),
    )
    cancelAnimationFrame(frame)
    frame = 0
    update(performance.now())
  }

  const observer = new ResizeObserver(measure)
  for (const element of [scene, vase, title, mobile, ...lines.slice(1)])
    observer.observe(element)
  window.addEventListener('scroll', schedule, { passive: true })
  reduced.addEventListener('change', measure)
  measure()
  return () => {
    cancelAnimationFrame(frame)
    observer.disconnect()
    window.removeEventListener('scroll', schedule)
    reduced.removeEventListener('change', measure)
  }
}

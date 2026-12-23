import { nearbyScroll } from '../lib/nearbyScroll'

const clamp = (x: number) => Math.max(0, Math.min(1, x))
// Плавно набираем и сбрасываем скорость, середину проходим равномерно.
export function horizontalProgress(x: number) {
  const t = clamp(x)
  const ramp = 0.32
  const edge = Math.min(t, 1 - t)
  const u = edge / ramp
  // Интеграл smoothstep даёт непрерывные скорость и ускорение на стыках.
  const distance = edge < ramp ? ramp * u ** 3 * (1 - u / 2) : edge - ramp / 2
  const progress = distance / (1 - ramp)
  return t < 0.5 ? progress : 1 - progress
}

// У краёв даём тексту время разойтись и собраться, не задевая вазу.
// В середине один пиксель прокрутки по-прежнему даёт пиксель подъёма.
export function verticalLift(distance: number, travel: number, lead: number) {
  if (!lead) return 0
  const remaining = travel - distance
  if (distance < 2 * lead) return distance ** 2 / (4 * lead)
  if (remaining < 2 * lead)
    return travel - 2 * lead - remaining ** 2 / (4 * lead)
  return distance - lead
}

// Инерция и общий предел для подъёма текста и движения обеих половин.
export function advanceAbout(
  current: number,
  target: number,
  height: number,
  elapsed: number,
) {
  const dt = Math.min(40, Math.max(0, elapsed))
  const delta = target - current
  const ease = 1 - Math.exp(-dt / 165)
  const cap = (Math.max(1, height) * dt) / 1000
  const next =
    current + Math.sign(delta) * Math.min(Math.abs(delta) * ease, cap)
  return Math.abs(target - next) < 0.25 ? target : next
}

export function bindAboutMotion(section: HTMLElement) {
  const scene = section.querySelector<HTMLElement>('.about')!
  const vase = scene.querySelector<HTMLImageElement>('.about__vase')!
  const title = scene.querySelector<HTMLElement>('h2')!
  const mobile = scene.querySelector<HTMLElement>('.about__copy--mobile')!
  const copy = scene.querySelector<HTMLElement>('.about__copy--split')!
  let paragraph = mobile
  let vaseHeight = 0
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
    const { top, bottom } = section.getBoundingClientRect()
    if (reduced.matches || top + titleTop <= window.innerHeight) {
      if (!section.hasAttribute('data-revealed'))
        section.setAttribute('data-revealed', '')
    }

    const target = Math.min(travel, Math.max(0, -top))
    const outside = top >= innerHeight || bottom <= 0
    if (scheduled && target === position) {
      previousTime = 0
      return
    }
    const dt = previousTime ? time - previousTime : 16
    previousTime = time
    position = outside ? target : advanceAbout(position, target, vaseHeight, dt)
    if (position !== target) schedule()
    const lift = verticalLift(position, travel, lead)
    // Не инвалидируем наследуемые стили всех строк на каждом кадре.
    title.style.transform =
      paragraph.style.transform = `translate3d(0,${-lift}px,0)`
    for (const move of draw) move(position)
    if (!frame) previousTime = 0
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(update)
  }

  function measure() {
    title.style.removeProperty('transform')
    paragraph.style.removeProperty('transform')
    for (const line of lines) {
      for (const child of line.children)
        (child as HTMLElement).style.removeProperty('transform')
    }
    const bounds = scene.getBoundingClientRect()
    const image = vase.getBoundingClientRect()
    const heading = title.getBoundingClientRect()
    titleTop = heading.top - bounds.top
    const phone = mobile.offsetHeight > 0
    paragraph = phone ? mobile : copy
    vaseHeight = image.height
    const visible = phone ? [title] : lines
    const last = phone ? mobile : lines[lines.length - 1]
    const gap = image.height * 0.034
    const lastBottom = last.getBoundingClientRect().bottom
    lead = reduced.matches ? 0 : image.height * 0.24
    const spread = image.height * 0.44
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
      // Сохраняем середину схождения заголовка при более длинном переходе.
      const advance = line === title ? image.height * 0.06 : 0
      const exitDelay = (lastBottom - a.bottom) * 0.65 + advance
      const closeAt = phone
        ? lead + a.bottom - image.top - image.height * 0.05 - spread / 2
        : travel - exitDelay - spread
      let lastAmount = -1
      return (distance: number) => {
        const entry = horizontalProgress((distance - entryDelay) / spread)
        const exit = horizontalProgress((closeAt + spread - distance) / spread)
        const amount = entry * exit
        if (lastAmount === amount) return
        lastAmount = amount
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
    previousTime = 0
    frame = 0
    update(performance.now())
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
  for (const element of [scene, vase, title, mobile, ...lines.slice(1)])
    observer.observe(element)
  const stopScroll = nearbyScroll(section, schedule)
  reduced.addEventListener('change', measure)
  measure()
  return () => {
    cancelAnimationFrame(frame)
    observer.disconnect()
    cancelAnimationFrame(measureFrame)
    stopScroll()
    reduced.removeEventListener('change', measure)
  }
}

import Lenis from 'lenis'
import { advanceAbout, horizontalProgress, verticalLift } from './aboutMotion'

const clamp = (value: number, max: number) => Math.min(max, Math.max(0, value))

// Нулевые скорость и ускорение по краям. Аргумент зависит только от скролла.
function smootherStep(progress: number) {
  const t = clamp(progress, 1)
  return t * t * t * (10 + t * (6 * t - 15))
}

function scenePath(height: number, gap: number, copy: number) {
  const lead = height * 0.24
  const lift = height + gap * 2 + copy
  const travel = lift + lead * 2
  return { lead, lift, travel }
}

export function bindLiquidScenes(root: HTMLElement) {
  const pin = root.querySelector<HTMLElement>('.liquid-pin')!
  const mask = root.querySelector<HTMLElement>('.liquid-window')!
  const strip = root.querySelector<HTMLElement>('.liquid-strip')!
  const captions = [...root.querySelectorAll<HTMLElement>('.liquid-caption')]
  const first = strip.querySelector('img')!
  const touch = matchMedia('(pointer: coarse)')
  let nearby = false
  let direct = false
  let entered = false
  function openPhoto() {
    if (!entered || mask.hasAttribute('data-photo') || !first.naturalWidth)
      return
    const skipped = reduced.matches || position >= stops[1]
    mask.dataset.photo = skipped ? 'shown' : 'opening'
  }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let frame = 0,
    resizeFrame = 0,
    position = 0,
    total = 0,
    height = 0
  let screenHeight = 0
  let lastScroll = 0
  let lastTime = 0
  let direction = 0
  let anchor = 0
  let offset = 0
  let width = 0
  let stops: number[] = []
  let saved: { segment: number; fraction: number } | undefined
  let alignFrame = 0
  function cancelAlign() {
    cancelAnimationFrame(alignFrame)
    alignFrame = 0
  }
  const input = new AbortController()
  for (const name of [
    'wheel',
    'touchstart',
    'touchmove',
    'keydown',
    'pointerdown',
  ])
    window.addEventListener(name, cancelAlign, {
      passive: true,
      signal: input.signal,
    })

  const timers: number[] = []
  let draw: ((distance: number, top: number) => number)[] = []

  function schedule() {
    if (!frame && !reduced.matches && !document.hidden)
      frame = requestAnimationFrame(update)
  }
  function update(time?: number) {
    frame = 0
    if (reduced.matches || width !== pin.clientWidth || alignFrame) return
    const { top, bottom } = root.getBoundingClientRect()
    const target = clamp(-top, total)
    const delta = target - lastScroll
    const lenis = Lenis.get(document.documentElement)
    const scrolling =
      lenis?.isScrolling === 'smooth' &&
      (lenis.targetScroll - lenis.animatedScroll) * direction > 0.5
    // На тач-экране инерцией управляет браузер. Второй ограничитель
    // скорости оставлял ленту позади sticky-секции при быстром свайпе.
    if (
      touch.matches ||
      direct ||
      !time ||
      top >= window.innerHeight ||
      bottom <= 0
    ) {
      position = target
      lastTime = direction = offset = anchor = 0
    } else if (delta || (scrolling && target !== position)) {
      // На развороте отсчитываем новый жест от видимого положения,
      // чтобы инерция предыдущего не тянула текст в обратную сторону.
      const sign = Math.sign(delta) || direction
      if (direction && sign !== direction) {
        anchor = lastScroll
        offset = position - anchor
        lastTime = 0
      }
      direction = sign
      const dt = lastTime && time - lastTime < 80 ? time - lastTime : 16
      const remaining = sign > 0 ? total - target : target
      const span = sign > 0 ? total - anchor : anchor
      const goal = target + offset * clamp(remaining / Math.max(1, span), 1)
      // Один предел скорости на всей ленте, без скачка при входе в маску.
      position = advanceAbout(position, goal, height, dt)
      // На резком импульсе даже с мышью вся последняя сцена должна
      // успеть пройти до снятия фиксации. Сужаем отставание у края.
      const lag = Math.min(height * 0.45, remaining * 0.5)
      position = Math.min(target + lag, Math.max(target - lag, position))
      // У Lenis есть кадры между соседними целыми координатами страницы.
      if (scrolling && position !== goal) schedule()
      lastTime = time
    }
    lastScroll = target
    // Единая координата для текста и фотографий. После остановки страницы
    // не запускаем дополнительные кадры, чтобы догнать цель.
    const segment = stops.findIndex((end) => end >= position)
    saved =
      top <= 0 && -top <= total && segment > 0
        ? {
            segment,
            fraction:
              (position - stops[segment - 1]) /
              (stops[segment] - stops[segment - 1]),
          }
        : undefined
    render(top)
  }

  function softenEntrance(top: number) {
    // Смягчаем только вход от скульптуры. После закрепления фото и Resume
    // должны уходить вместе в обычном потоке без относительного смещения.
    const edgeRange = screenHeight * 0.8
    if (top > 0 && top < edgeRange) {
      const t = top / edgeRange
      pin.style.translate = `0 ${-top * (1 - t) ** 2}px`
    } else if (pin.style.translate) {
      pin.style.removeProperty('translate')
    }
  }

  // Lenis меняет scrollY в своём кадре. Обычное событие scroll приходит
  // позже, когда sticky уже мог остановиться.
  let scrollEngine: Lenis | undefined
  let unsubscribe: (() => void) | undefined
  function syncEdge() {
    if (!nearby || reduced.matches || document.hidden || !screenHeight) return
    if (direct) {
      cancelAnimationFrame(frame)
      update()
      return
    }
    softenEntrance(root.getBoundingClientRect().top)
  }
  function handleScroll() {
    if (!nearby || reduced.matches) return
    if (touch.matches) {
      cancelAnimationFrame(frame)
      update()
      return
    }
    const engine = Lenis.get(document.documentElement)
    if (engine !== scrollEngine) {
      unsubscribe?.()
      scrollEngine = engine
      unsubscribe = engine?.on('scroll', syncEdge)
    }
    if (direct || !engine || engine.isScrolling !== 'smooth') syncEdge()
    if (!direct) schedule()
  }

  // В варианте B перекрываем края соседних движений внутри прежней дистанции.
  function photoProgress(t: number) {
    return direct ? smootherStep((t + 0.2) / 1.4) : horizontalProgress(t)
  }

  function render(top: number) {
    softenEntrance(top)
    let slides = 0
    for (const paint of draw) slides += paint(position, top)
    // На дробной координате окна WebKit показывает край второго снимка
    // до начала движения ленты, даже пока первая маска закрыта.
    strip.toggleAttribute('data-shifted', slides > 0)
    const transform = 'translateY(' + -100 * slides + '%)'
    if (strip.style.transform !== transform) strip.style.transform = transform
  }

  function measure() {
    cancelAnimationFrame(frame)
    frame = 0
    pin.style.removeProperty('translate')
    strip.style.removeProperty('transform')
    for (const caption of captions) {
      caption.style.removeProperty('transform')
      for (const item of caption.querySelectorAll<HTMLElement>('.liquid-mask'))
        item.style.removeProperty('transform')
    }
    if (reduced.matches) {
      mask.dataset.photo = 'shown'
      cancelAlign()
      saved = undefined
      root.style.removeProperty('--travel')
      return
    }
    const restore =
      width !== pin.clientWidth && matchMedia('(pointer: coarse)').matches
        ? saved
        : undefined
    width = pin.clientWidth
    stops = [0]
    const bounds = pin.getBoundingClientRect()
    screenHeight = bounds.height
    const image = mask.getBoundingClientRect()
    height = image.height
    const center = bounds.left + bounds.width / 2
    // Как в About, сначала сокращаем зазор до фото, затем масштабируем пары строк.
    const widest = Math.max(
      0,
      ...[
        ...pin.querySelectorAll<HTMLElement>('.liquid-wide .liquid-mask'),
      ].map((part) => part.getBoundingClientRect().width),
    )
    const guide = Math.min(
      Math.max(image.width / 2 + 12, bounds.width / 2 - widest - 12),
      bounds.width * 0.32,
      parseFloat(getComputedStyle(pin, '::before').width),
    )
    const available = bounds.width / 2 - guide - 12
    const spread = height * 0.44
    total = 0
    draw = captions.map((caption, index) => {
      const rect = caption.getBoundingClientRect()
      const gap = rect.top - image.bottom
      const { lead, lift, travel } = scenePath(height, gap, rect.height)
      const start = total + (index ? height : 0)
      // На телефоне растягиваем только расхождение и схождение заголовка.
      // Смена фотографий сохраняет исходную дистанцию в одну высоту кадра.
      const extra = !direct && touch.matches && width < 768 ? spread * 0.8 : 0
      const end = start + travel + 2 * extra
      if (index) stops.push(start)
      stops.push(end)
      total = end
      const heading = caption.querySelector('h3')!
      const rows = [
        ...caption.querySelectorAll<HTMLElement>('.liquid-wide > span'),
      ]
      const split = rows[0].offsetWidth > 0
      const closeStart =
        lead +
        heading.getBoundingClientRect().bottom -
        image.top -
        height * 0.05 -
        spread / 2
      const lines = split ? [heading, ...rows] : [heading]
      const moves = lines.map((line) => {
        const [left, right] = line.querySelectorAll<HTMLElement>('.liquid-mask')
        const a = left.getBoundingClientRect(),
          b = right.getBoundingClientRect()
        // Ширина загруженного шрифта в CSS-пикселях уже учитывает устройство.
        const leftScale = Math.min(1, available / a.width)
        const rightScale = Math.min(1, available / b.width)
        let lastAmount = -1
        const dxLeft = center - guide - a.right,
          dxRight = center + guide - b.left
        const entry = (a.top - rect.top) * 0.65
        const close = split
          ? travel -
            spread -
            (rect.bottom - a.bottom) * 0.65 -
            (line === heading ? height * 0.06 : 0)
          : closeStart
        const before = index ? height * 0.14 : 0
        const after = index < captions.length - 1 ? height * 0.14 : 0
        return (d: number) => {
          // Начинаем разводить строки при подходе фото и заканчиваем
          // собирать при уходе. У самой маски сохраняем полный зазор.
          const amount = direct
            ? smootherStep((d - entry + before) / (spread + before)) *
              smootherStep((close + spread - d + after) / (spread + after))
            : horizontalProgress((d - entry) / spread) *
              horizontalProgress((close + spread - d) / spread)
          if (amount === lastAmount) return
          lastAmount = amount
          left.style.transform = `translateX(${dxLeft * amount}px) scale(${1 - amount * (1 - leftScale)})`
          right.style.transform = `translateX(${dxRight * amount}px) scale(${1 - amount * (1 - rightScale)})`
        }
      })
      const initial = rect.top - bounds.top
      const enter = bounds.height - initial + 1
      const leave = initial + rect.height - lift + 1
      let lastOffset = NaN
      return (distance: number, top: number) => {
        const local = distance - start
        const d = extra
          ? clamp(
              local -
                extra *
                  (clamp(local / (spread + extra), 1) +
                    clamp((local - closeStart - extra) / (spread + extra), 1)),
              travel,
            )
          : clamp(local, travel)
        // Фото и подписи разгоняются от нуля и плавно останавливаются вместе.
        const incoming = index
          ? photoProgress(1 + (distance - start) / height)
          : 1
        const outgoing =
          index === captions.length - 1
            ? 0
            : photoProgress((distance - end) / height)
        if (
          !caption.hasAttribute('data-revealed') &&
          incoming > 0 &&
          top + initial <= window.innerHeight
        ) {
          caption.setAttribute('data-revealed', '')
          // После входа смена адаптива не должна снова запускать маски.
          timers.push(
            window.setTimeout(
              () => caption.setAttribute('data-finished', ''),
              1700,
            ),
          )
        }
        const offset =
          (1 - incoming) * enter -
          verticalLift(d, travel, lead) -
          outgoing * leave
        for (const move of moves) move(direct ? distance - start : d)
        if (lastOffset === offset) return outgoing
        lastOffset = offset
        caption.style.transform = 'translateY(' + offset + 'px)'
        return outgoing
      }
    })
    root.style.setProperty('--travel', total + 'px')
    if (restore) {
      // Предыдущие блоки также меняют высоту после поворота.
      cancelAlign()
      const { segment, fraction } = restore
      const from = stops[segment - 1]
      position = from + (stops[segment] - from) * fraction
      render(-position)
      alignFrame = requestAnimationFrame(() => {
        alignFrame = 0
        const y = window.scrollY + root.getBoundingClientRect().top + position
        const lenis = Lenis.get(document.documentElement)
        if (lenis) {
          lenis.resize()
          lenis.scrollTo(y, { immediate: true })
        } else window.scrollTo({ top: y, behavior: 'instant' })
        update()
      })
      return
    }
    update()
  }

  const observer = new ResizeObserver(() => {
    if (!resizeFrame)
      resizeFrame = requestAnimationFrame(() => {
        resizeFrame = 0
        measure()
      })
  })
  for (const item of [
    pin,
    mask,
    ...captions,
    ...pin.querySelectorAll('.liquid-mask'),
  ])
    observer.observe(item)
  // Внутри overflow:hidden браузер может отложить загрузку последнего фото до самой смены.
  const preload = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return
      preload.disconnect()
      for (const img of strip.querySelectorAll('img')) {
        img.loading = 'eager'
        void img.decode().catch(() => {})
      }
    },
    { rootMargin: '100% 0px' },
  )
  preload.observe(root)

  // Следим за самой рамкой с учётом её смещения при входе от скульптуры.
  const revealAt = 0.1
  const reveal = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.intersectionRatio >= revealAt)) return
      reveal.disconnect()
      entered = true
      openPhoto()
    },
    { threshold: revealAt },
  )
  reveal.observe(mask)

  const visibility = new IntersectionObserver(
    ([entry]) => {
      nearby = entry.isIntersecting
      cancelAnimationFrame(frame)
      update()
    },
    { rootMargin: '50% 0px' },
  )
  visibility.observe(root)

  first.addEventListener('load', openPhoto, { signal: input.signal })
  mask.addEventListener(
    'animationend',
    (event) => {
      if (
        event.animationName === 'fish-grow' &&
        (event.target as Element).matches('circle:last-child')
      )
        mask.dataset.photo = 'shown'
    },
    { signal: input.signal },
  )
  window.addEventListener('scroll', handleScroll, { passive: true })
  document.addEventListener('visibilitychange', schedule)
  reduced.addEventListener('change', measure)
  measure()
  function destroy() {
    timers.forEach((id) => window.clearTimeout(id))
    input.abort()
    cancelAlign()
    observer.disconnect()
    preload.disconnect()
    reveal.disconnect()
    visibility.disconnect()
    cancelAnimationFrame(frame)
    cancelAnimationFrame(resizeFrame)
    unsubscribe?.()
    window.removeEventListener('scroll', handleScroll)
    document.removeEventListener('visibilitychange', schedule)
    reduced.removeEventListener('change', measure)
  }

  function setDirect(value: boolean) {
    if (direct === value) return
    direct = value
    if (!reduced.matches) measure()
  }
  return { destroy, setDirect }
}

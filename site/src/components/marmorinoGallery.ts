import Lenis from 'lenis'

const duration = 1200

export function bindGallery(root: HTMLElement, pin: HTMLElement) {
  const gallery = pin.querySelector<HTMLElement>('.marmorino-gallery')!
  const slides = Array.from(
    gallery.querySelectorAll<HTMLElement>('.application'),
  )
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let current = 0
  let offset = 0
  let step = 1
  let frame = 0
  let transition: Animation[] = []
  let target = 0
  let pendingImage: HTMLImageElement | undefined
  let pinned = false
  let previousDistance = -Infinity
  let lastWheel = -Infinity
  let lastDelta = 0
  let peak = 0
  let used = false
  let accumulated = 0
  let startY = 0
  let startX = 0
  let touchUsed = false
  let touchInside = false
  let approaching = false
  let restoreSlide = false

  function distance() {
    return offset - root.getBoundingClientRect().top
  }

  function align(index: number) {
    const y = window.scrollY - distance() + step * (index + 1)
    pinned = true
    previousDistance = step * (index + 1)
    const lenis = Lenis.get(document.documentElement)
    if (lenis) lenis.scrollTo(y, { immediate: true })
    // Нативная инерция на телефоне может двигать страницу и при том же
    // targetScroll у Lenis.
    if (Math.abs(window.scrollY - y) > 1)
      window.scrollTo({ top: y, behavior: 'instant' })
  }

  let revealRequest = 0
  function reveal(slide: HTMLElement) {
    const request = ++revealRequest
    const img = slide.querySelector('img')!
    const start = () => {
      if (request === revealRequest && slides[current] === slide)
        slide.setAttribute('data-shown', '')
    }
    // Готовность фото и движение кадра не зависят друг от друга.
    void img.decode().then(start, start)
  }

  function show(index: number, animate: boolean) {
    ++revealRequest
    pendingImage = undefined
    if (!animate) {
      target = index
      for (const animation of transition) animation.cancel()
      transition = []
    }
    const outgoing = slides[current]
    const incoming = slides[index]
    const backwards = index < current
    current = index
    for (const slide of slides) {
      slide.removeAttribute('data-entering')
      slide.removeAttribute('data-leaving')
      slide.toggleAttribute('inert', slide !== incoming)
      slide.toggleAttribute(
        'data-active',
        slide === incoming || (animate && slide === outgoing),
      )
      if (slide !== incoming && (!animate || slide !== outgoing))
        slide.removeAttribute('data-shown')
    }
    incoming.toggleAttribute('data-instant', backwards || !animate)
    incoming.toggleAttribute('data-shown', !animate || backwards)
    if (!animate) return
    outgoing.setAttribute('data-leaving', '')
    incoming.setAttribute('data-entering', '')
    if (!backwards) reveal(incoming)
    const timing = { duration, easing: 'cubic-bezier(.16,1,.3,1)' }
    const fade = outgoing.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration,
      easing: 'ease-out',
      fill: 'forwards',
    })
    const zoom = incoming
      .querySelector('picture')!
      .animate([{ transform: 'scale(2)' }, { transform: 'scale(1)' }], timing)
    const movement = incoming.animate(
      [
        { transform: 'translateY(' + (backwards ? -100 : 100) + '%) scale(0)' },
        { transform: 'translateY(0) scale(1)' },
      ],
      timing,
    )
    transition = [movement, fade, zoom]
    movement.onfinish = () => {
      if (transition[0] !== movement) return
      transition = []
      fade.cancel()
      outgoing.removeAttribute('data-active')
      outgoing.removeAttribute('data-shown')
      incoming.removeAttribute('data-entering')
      outgoing.removeAttribute('data-leaving')
      if (current !== target) moveToTarget()
    }
  }

  function draw() {
    frame = 0
    if (reduced.matches) return
    // При повороте scroll может прийти раньше ResizeObserver.
    if (
      pinned &&
      (gallery.offsetHeight - pin.offsetHeight !== offset ||
        Math.abs(root.offsetHeight - pin.offsetHeight - step * slides.length) >
          1)
    ) {
      measure()
      return
    }
    let d = distance()
    if (d < 0 && previousDistance < 0 && previousDistance !== -Infinity) return
    const open = d >= step - 2
    gallery.style.setProperty(
      '--opening',
      String(open ? 1 : Math.max(0, d / step)),
    )
    const before = previousDistance
    previousDistance = d
    pinned = open && Math.abs(d - step * (current + 1)) < 3
    // При входе останавливаем остаток импульса Lenis на Application.
    if (
      open &&
      (approaching ||
        (before !== -Infinity && before < step - 2 && d < step * 2))
    ) {
      used = true
      if (before < step - 2 || d > step + 1) align(0)
      d = step
    }
    const index = Math.max(
      0,
      Math.min(slides.length - 1, Math.round(d / step) - 1),
    )
    if (index !== current) {
      show(index, false)
      pinned = Math.abs(d - step * (current + 1)) < 3
    }
    if (
      open &&
      current === 0 &&
      before < step - 2 &&
      !slides[0].hasAttribute('data-shown')
    )
      reveal(slides[0])
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw)
  }

  function measure() {
    if (reduced.matches) {
      root.style.removeProperty('scroll-margin-top')
      restoreSlide ||= pinned
      pinned = false
      approaching = false
      previousDistance = -Infinity
      show(current, false)
      for (const slide of slides) slide.removeAttribute('inert')
      return
    }
    offset = gallery.offsetHeight - pin.offsetHeight
    pin.style.top = offset + 'px'
    // На высоком телефоне закрепление начинается до верхнего края секции.
    // Якорь меню должен остановиться до раскрытия маски.
    root.style.scrollMarginTop = Math.max(0, offset) + 'px'
    step = Math.max(1, (root.offsetHeight - pin.offsetHeight) / slides.length)
    if (pinned || restoreSlide) {
      restoreSlide = false
      Lenis.get(document.documentElement)?.resize()
      align(current)
    }
    for (const slide of slides)
      slide.toggleAttribute('inert', slide !== slides[current])
    schedule()
  }

  function captures(delta: number) {
    if (
      !delta ||
      reduced.matches ||
      document.documentElement.style.overflow === 'hidden'
    )
      return false
    const d = distance()
    if (d < step - 2 || d > step * slides.length + 2) return false
    return delta > 0 ? target < slides.length - 1 : target > 0
  }

  // Не сбрасываем transform посреди кадра. При следующем жесте
  // доводим текущий переход до конца и идём только к соседнему слайду.
  function moveToTarget() {
    if (transition.length) {
      const elapsed = Number(transition[0].currentTime)
      // В начале кадр ещё мал. Ускоряем сильнее только пологий
      // участок кривой, когда он уже закрывает большую часть экрана.
      const active = transition
      const rate = Math.max(1, (duration - elapsed) / 105)
      for (const animation of active)
        animation.updatePlaybackRate(elapsed < 180 ? 3 : rate)
      if (elapsed < 180) {
        const accelerate = () => {
          if (active !== transition) return
          if (Number(active[0].currentTime) < 180) {
            requestAnimationFrame(accelerate)
            return
          }
          for (const animation of active) animation.updatePlaybackRate(rate)
        }
        requestAnimationFrame(accelerate)
      }
      return
    }
    if (pendingImage || current === target) return
    const index = current + Math.sign(target - current)
    const image = slides[index].querySelector('img')!
    // Пока фото грузится, оставляем предыдущий кадр целиком. За это время
    // пользователь может отменить переход обратным жестом.
    if (!image.complete || !image.naturalWidth) {
      pendingImage = image
      void image.decode().then(
        () => {
          if (pendingImage !== image) return
          pendingImage = undefined
          moveToTarget()
        },
        () => {
          if (pendingImage !== image) return
          pendingImage = undefined
          target = current
        },
      )
      return
    }
    show(index, true)
    align(index)
  }

  function advance(delta: number) {
    const index = target + Math.sign(delta)
    if (!slides[index]) return
    target = index
    moveToTarget()
  }

  function wheel(event: WheelEvent) {
    if (
      event.ctrlKey ||
      !event.deltaY ||
      reduced.matches ||
      document.documentElement.style.overflow === 'hidden'
    )
      return
    approaching = false
    if (Math.abs(event.deltaY) < Math.abs(event.deltaX)) {
      // Не передаём Lenis вертикальную часть диагонального жеста на слайде.
      if (pinned) event.preventDefault()
      return
    }
    const now = event.timeStamp
    const delta = event.deltaY * (event.deltaMode === 0 ? 1 : 16)
    const strength = Math.abs(delta)
    const gap = now - lastWheel
    const pause = gap > (strength < lastDelta || strength < 10 ? 320 : 180)
    const opposite = delta * accumulated < 0
    // Небольшой отскок в конце жеста не меняет его направление.
    if (used && !pause && opposite && strength < 5) {
      if (pinned) event.preventDefault()
      return
    }
    const renewed =
      lastDelta < peak * 0.55 &&
      strength >= Math.max(18, Math.min(45, peak * 0.35), lastDelta * 1.6 + 4)
    if (pause || opposite || renewed) {
      used = false
      accumulated = 0
      peak = 0
    }
    lastWheel = now
    lastDelta = strength
    peak = Math.max(peak, strength)
    accumulated += delta
    if (!captures(event.deltaY)) {
      // Хвост того же жеста не должен закрывать маску сразу после возврата.
      if (pinned && (used || current !== target)) event.preventDefault()
      return
    }
    event.preventDefault()
    if (used || Math.abs(accumulated) < 10) return
    used = true
    advance(event.deltaY)
  }

  function touchStart(event: TouchEvent) {
    approaching =
      !reduced.matches &&
      document.documentElement.style.overflow !== 'hidden' &&
      distance() < step - 2
    touchUsed = false
    touchInside = captures(1) || captures(-1)
    startY = event.touches[0].clientY
    startX = event.touches[0].clientX
  }
  function touchMove(event: TouchEvent) {
    if (event.touches.length !== 1) return
    if (approaching && pinned && event.cancelable) event.preventDefault()
    if (!touchInside) return
    const delta = startY - event.touches[0].clientY
    if (
      !touchUsed &&
      (Math.abs(delta) < Math.abs(startX - event.touches[0].clientX) ||
        !captures(delta))
    )
      return
    if (event.cancelable) event.preventDefault()
    if (touchUsed || Math.abs(delta) < 24) return
    touchUsed = true
    advance(delta)
  }
  function keyboard(event: KeyboardEvent) {
    if (
      event.altKey ||
      event.metaKey ||
      event.ctrlKey ||
      event.defaultPrevented ||
      (event.target instanceof Element &&
        event.target.closest('button,input,textarea,select,[contenteditable]'))
    )
      return
    approaching = false
    const delta = ['ArrowDown', 'PageDown'].includes(event.key)
      ? 1
      : ['ArrowUp', 'PageUp'].includes(event.key)
        ? -1
        : event.key === ' '
          ? event.shiftKey
            ? -1
            : 1
          : 0
    if (!captures(delta)) return
    event.preventDefault()
    if (!event.repeat) advance(delta)
  }

  slides[0].setAttribute('data-active', '')
  const observer = new ResizeObserver(measure)
  for (const el of [root, pin, gallery]) observer.observe(el)
  const controller = new AbortController()
  const { signal } = controller
  window.addEventListener('wheel', wheel, {
    capture: true,
    passive: false,
    signal,
  })
  window.addEventListener(
    // scrollend бывает и посреди свайпа при выравнивании через scrollTo.
    // Старую инерцию отпускаем только с началом следующего ввода.
    'pointerdown',
    () => {
      approaching = false
    },
    { signal },
  )
  window.addEventListener('touchstart', touchStart, { passive: true, signal })
  window.addEventListener('touchmove', touchMove, {
    capture: true,
    passive: false,
    signal,
  })
  window.addEventListener('keydown', keyboard, { signal })
  window.addEventListener('resize', measure, { signal })
  window.addEventListener('scroll', schedule, { passive: true, signal })
  reduced.addEventListener('change', measure, { signal })
  measure()
  return () => {
    ++revealRequest
    pendingImage = undefined
    controller.abort()
    observer.disconnect()
    cancelAnimationFrame(frame)
    for (const animation of transition) animation.cancel()
    transition = []
  }
}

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
  let pendingImage: HTMLImageElement | undefined
  let pinned = false
  let previousDistance = -Infinity
  let lastWheel = -Infinity
  let lastDirection = 0
  let lastDelta = 0
  let peak = 0
  let used = false
  let accumulated = 0
  let startY = 0
  let startX = 0
  let touchUsed = false
  let touchInside = false
  let approaching = false
  let returning: 'touch' | 'wheel' | undefined
  let restoreSlide = false
  let alignFrame = 0

  function cancelAlignment() {
    if (!alignFrame) return
    cancelAnimationFrame(alignFrame)
    alignFrame = 0
    schedule()
  }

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

  function loadPhotos() {
    if (gallery.hasAttribute('data-prepared')) return
    for (const slide of slides) {
      const source = slide.querySelector('source')!
      const image = slide.querySelector('img')!
      const thumbnail = slide.querySelector('image')!
      source.srcset = source.dataset.src!
      image.src = image.dataset.src!
      thumbnail.setAttribute('href', thumbnail.dataset.src!)
    }
    gallery.setAttribute('data-prepared', '')
    prepareNeighbors()
  }

  // WebKit может освободить декодированное фото скрытого слайда.
  function prepareNeighbors() {
    for (const index of [current - 1, current + 1]) {
      const img = slides[index]?.querySelector('img')
      if (img) void img.decode().catch(() => {})
    }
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
    incoming.setAttribute('data-shown', '')
    if (!animate) return
    outgoing.setAttribute('data-leaving', '')
    incoming.setAttribute('data-entering', '')
    const timing = { duration, easing: 'cubic-bezier(.16,1,.3,1)' }
    const fade = outgoing.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration,
      easing: 'ease-out',
      fill: 'forwards',
    })
    // При возврате WebKit перерисовывает большое фото и слайд в конце
    // анимации. Завершаем внутренний зум чуть раньше движения слайда.
    const zoom = incoming
      .querySelector('picture')!
      .animate(
        [{ transform: 'scale(2)' }, { transform: 'scale(1)' }],
        backwards ? { ...timing, duration: duration - 100 } : timing,
      )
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
      prepareNeighbors()
    }
  }

  function draw() {
    frame = 0
    if (reduced.matches || alignFrame) return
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
    // После поворота Chrome иногда продолжает нативный скролл даже
    // при смене слайда. Не даём инерции выбрать второй слайд за тот же жест.
    if (touchInside && touchUsed && Math.abs(d - step * (current + 1)) > 1) {
      align(current)
      d = step * (current + 1)
    }
    // При возврате снизу один импульс может проскочить несколько слайдов.
    // Гасим его до вычисления индекса, не затрагивая переходы по якорям.
    const end = step * slides.length
    if (returning && d <= end + 2) {
      // Нативная прокрутка может продолжаться после первого выравнивания
      // до конца свайпа. Следующее касание снимает ограничение.
      if (returning === 'touch') touchUsed = true
      else {
        returning = undefined
        used = true
      }
      if (!pinned || Math.abs(d - end) > 1) align(slides.length - 1)
      d = end
    }
    // За пределами маски не переписываем --opening на каждом кадре.
    if (d > end + 2 && previousDistance > end + 2 && !approaching) return
    if (d >= 0) loadPhotos()
    if (d < 0 && previousDistance < 0 && previousDistance !== -Infinity) return
    const open = d >= step - 2
    // Ушли из галереи, пока загружалось следующее фото.
    if (!open) pendingImage = undefined
    gallery.toggleAttribute('data-open', open)
    gallery.style.setProperty(
      '--opening',
      String(open ? 1 : Math.max(0, d / step)),
    )
    const before = previousDistance
    previousDistance = d
    pinned = open && Math.abs(d - step * (current + 1)) < 3
    // Останавливаем на Application только жесты и клавиши. Переход из
    // меню к Scagliola должен свободно пройти через всю галерею.
    if (open && approaching) {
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
    returning = undefined
    if (reduced.matches) {
      cancelAlignment()
      gallery.removeAttribute('data-open')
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
      // About и переход к Marmorino меняют высоту и отступ в следующем
      // кадре. До их пересчёта позиция прокрутки не определяет слайд.
      cancelAnimationFrame(alignFrame)
      alignFrame = requestAnimationFrame(() => {
        alignFrame = requestAnimationFrame(() => {
          alignFrame = 0
          Lenis.get(document.documentElement)?.resize()
          align(current)
          schedule()
        })
      })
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
    // До конца перехода блокируем и выход за границы галереи.
    return (
      transition.length > 0 ||
      !!pendingImage ||
      (delta > 0 ? current < slides.length - 1 : current > 0)
    )
  }

  // Как в демо №7: переход идёт целиком, без ускорения и очереди.
  function advance(delta: number) {
    if (transition.length) return
    const index = current + Math.sign(delta)
    const image = slides[index]?.querySelector('img')
    if (pendingImage) {
      // Пока фото грузится, обратным жестом ещё можно отменить переход.
      if (pendingImage !== image) pendingImage = undefined
      return
    }
    if (!image) return
    pendingImage = image
    // Если оригинал недоступен, остаётся фон с лёгкой версией фото.
    // Ошибка сети не должна запирать посетителя в галерее.
    const enter = () => {
      if (pendingImage !== image) return
      show(index, true)
      align(index)
    }
    void image.decode().then(enter, enter)
  }

  function wheel(event: WheelEvent) {
    if (
      event.ctrlKey ||
      !event.deltaY ||
      reduced.matches ||
      document.documentElement.style.overflow === 'hidden'
    )
      return
    cancelAlignment()
    touchInside = false
    approaching = event.deltaY > 0 && distance() < step - 2
    if (Math.abs(event.deltaY) < Math.abs(event.deltaX)) {
      // Не передаём Lenis вертикальную часть диагонального жеста на слайде.
      if (pinned) event.preventDefault()
      return
    }
    const now = event.timeStamp
    const delta = event.deltaY * (event.deltaMode === 0 ? 1 : 16)
    const strength = Math.abs(delta)
    const gap = now - lastWheel
    // Пауза или новый импульс после затухания отделяет жест от инерции.
    const renewed = lastDelta < peak * 0.6 && strength > lastDelta * 1.5 + 4
    const direction = Math.sign(delta)
    const reversed = direction !== lastDirection && strength >= 4
    if (gap > 200 || renewed || reversed) {
      used = false
      accumulated = 0
      peak = 0
    }
    lastDirection = direction
    lastWheel = now
    lastDelta = strength
    peak = Math.max(peak, strength)
    accumulated += delta
    if (returning === 'touch' || delta > 0) returning = undefined
    const remaining = distance() - step * slides.length
    if (delta < 0 && remaining > 2) {
      returning = 'wheel'
      const lenis = Lenis.get(document.documentElement)
      if (!lenis || lenis.isStopped || lenis.isLocked) return
      // Учитываем уже накопленную инерцию. Если цель пересекает Polishing,
      // тормозим до границы, не дожидаясь перелёта и коррекции через align.
      const end = Math.round(window.scrollY - remaining)
      const travel =
        window.scrollY -
        lenis.targetScroll -
        delta * lenis.options.wheelMultiplier
      if (lenis.isScrolling === 'smooth' && lenis.userData.galleryReturn) {
        event.preventDefault()
        return
      }
      if (travel < remaining - 1) return
      event.preventDefault()
      // Для резкого одиночного импульса с места смягчаем и первый кадр.
      // Если страница уже движется, сохраняем скорость в начале торможения.
      const fromRest = Math.abs(lenis.velocity) < 1 && remaining > step / 2
      const seconds = (2 * remaining) / (travel * 60 * lenis.options.lerp)
      lenis.scrollTo(end, {
        duration: fromRest ? 0.32 : Math.min(0.32, Math.max(0.12, seconds)),
        easing: fromRest ? (t) => t * t * (3 - 2 * t) : (t) => t * (2 - t),
        userData: { galleryReturn: true },
      })
      return
    }
    // Между событием scroll и draw может прийти ещё один wheel.
    if (returning) {
      event.preventDefault()
      schedule()
      return
    }
    if (!captures(event.deltaY)) {
      // Хвост того же жеста не должен закрывать маску сразу после возврата.
      if (pinned && used) event.preventDefault()
      return
    }
    event.preventDefault()
    if (used || Math.abs(accumulated) < 10) return
    accumulated = 0
    if (transition.length) return
    used = true
    advance(event.deltaY)
  }

  function touchStart(event: TouchEvent) {
    cancelAlignment()
    const enabled =
      !reduced.matches && document.documentElement.style.overflow !== 'hidden'
    const d = distance()
    approaching = enabled && d < step - 2
    returning = enabled && d > step * slides.length + 2 ? 'touch' : undefined
    touchUsed = false
    touchInside = captures(1) || captures(-1)
    startY = event.touches[0].clientY
    startX = event.touches[0].clientX
  }
  function touchMove(event: TouchEvent) {
    if (event.touches.length !== 1) return
    if ((approaching || touchUsed) && pinned && event.cancelable)
      event.preventDefault()
    if (!touchInside) return
    const delta = startY - event.touches[0].clientY
    // Боковой свайп не должен сдвигать страницу между слайдами.
    if (
      !touchUsed &&
      Math.abs(delta) < Math.abs(startX - event.touches[0].clientX)
    ) {
      if (event.cancelable) event.preventDefault()
      return
    }
    if (!touchUsed && !captures(delta)) return
    if (event.cancelable) event.preventDefault()
    if (touchUsed || transition.length || Math.abs(delta) < 10) return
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
        (event.target.closest('input,textarea,select,[contenteditable]') ||
          (event.key === ' ' && event.target.closest('button'))))
    )
      return
    cancelAlignment()
    touchInside = false
    returning = undefined
    const delta = ['ArrowDown', 'PageDown'].includes(event.key)
      ? 1
      : ['ArrowUp', 'PageUp'].includes(event.key)
        ? -1
        : event.key === ' '
          ? event.shiftKey
            ? -1
            : 1
          : 0
    approaching =
      delta > 0 &&
      distance() < step - 2 &&
      document.documentElement.style.overflow !== 'hidden'
    // На границе для выхода нужно новое нажатие, а не автоповтор.
    if (
      delta &&
      event.repeat &&
      pinned &&
      document.documentElement.style.overflow !== 'hidden'
    ) {
      event.preventDefault()
      return
    }
    if (!captures(delta)) return
    event.preventDefault()
    if (!event.repeat) advance(delta)
  }

  slides[0].setAttribute('data-active', '')
  // Подготовить выбранные через picture версии до первого жеста.
  const prepare = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return
      loadPhotos()
      prepare.disconnect()
    },
    { rootMargin: '100% 0px' },
  )
  prepare.observe(root)
  // Скрытие адресной строки без изменения геометрии не требует align().
  const observer = new ResizeObserver(measure)
  for (const el of [root, pin, gallery]) observer.observe(el)
  const controller = new AbortController()
  const { signal } = controller
  window.addEventListener('wheel', wheel, {
    capture: true,
    passive: false,
    signal,
  })
  // scrollend бывает и посреди свайпа при выравнивании через scrollTo.
  function resetGesture() {
    approaching = false
    touchInside = false
    returning = undefined
  }
  window.addEventListener('pointerdown', resetGesture, { signal })
  // После pointerdown приходит touchstart. При переходе по ссылке это
  // касание не должно возвращать страницу на последний слайд Polishing.
  window.addEventListener(
    'click',
    (event) => {
      if (
        event.target instanceof Element &&
        event.target.closest('a[href^="#"]')
      )
        resetGesture()
    },
    { signal },
  )
  window.addEventListener('touchstart', touchStart, { passive: true, signal })
  root.addEventListener('touchmove', touchMove, {
    capture: true,
    passive: false,
    signal,
  })
  window.addEventListener('keydown', keyboard, { signal })
  window.addEventListener('scroll', schedule, { passive: true, signal })
  reduced.addEventListener('change', measure, { signal })
  measure()
  return () => {
    ++revealRequest
    pendingImage = undefined
    controller.abort()
    prepare.disconnect()
    observer.disconnect()
    cancelAnimationFrame(frame)
    cancelAnimationFrame(alignFrame)
    for (const animation of transition) animation.cancel()
    transition = []
  }
}

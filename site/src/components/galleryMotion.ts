import Lenis from 'lenis'
import { bindGallerySwipe } from './gallerySwipe'

// Depth Gallery, Scroll.js и Gallery.js: 5 единиц глубины при 0.01 на пиксель.
// Камера движется вместе со страницей. Сглаживание ввода выполняется один раз.
const step = 500
const clamp = (x: number, max = 1) => Math.min(max, Math.max(0, x))
const mix = (a: number, b: number, amount: number) =>
  Math.abs(a - b) < 0.0001 ? b : a + (b - a) * amount

export function bindDepthGallery(root: HTMLElement) {
  const pin = root.querySelector<HTMLElement>('.depth-pin')!
  const slides = [...root.querySelectorAll<HTMLElement>('.depth-slide')].map(
    (el) => ({
      el,
      frame: el.querySelector<HTMLElement>('.depth-frame')!,
      bg: el.querySelector<HTMLElement>('.depth-backdrop')!,
      width: 0,
      height: 0,
      x: 0,
      y: 0,
      opacity: 0,
      reset: 0,
    }),
  )
  const first = slides[0].frame.querySelector('img')!
  const last = slides.length - 1
  const travel = last * step
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const controller = new AbortController()
  const { signal } = controller
  const passive = { signal, passive: true }
  let active = -1,
    visible = false,
    frame = 0,
    previous = 0,
    lastY = 0
  let width = 0,
    height = 0
  let px = 0,
    py = 0,
    mx = 0,
    my = 0,
    velocity = 0,
    tilt = 0,
    drift = 0
  root.style.setProperty('--travel', travel + 'px')

  let scene:
    ReturnType<typeof import('./galleryScene').createGalleryScene> | undefined
  let nearby = false,
    loading = false
  async function prepare() {
    if (!nearby || loading || scene || reduced.matches) return
    loading = true
    try {
      const { createGalleryScene } = await import('./galleryScene')
      if (signal.aborted || reduced.matches) return
      scene = createGalleryScene(root, slides, schedule)
      scene.resize(width, height)
      schedule()
    } catch (error) {
      console.warn('Gallery: WebGL unavailable, using image layers.', error)
    } finally {
      loading = false
    }
  }
  function schedule() {
    if (!frame && visible && !document.hidden && !reduced.matches)
      frame = requestAnimationFrame(draw)
  }
  function open() {
    if (root.dataset.photo || !first.naturalWidth) return
    root.dataset.photo = active === 0 ? 'opening' : 'shown'
  }
  let savedDistance: number | undefined
  function draw(time: number) {
    frame = 0
    if (alignFrame || pin.clientWidth !== Math.round(width)) return
    const top = root.getBoundingClientRect().top
    const distance = top >= -1 ? 0 : top <= 1 - travel ? travel : -top
    savedDistance = top <= 1 && top >= -travel - 1 ? distance : undefined
    pin.toggleAttribute('data-between', distance > 2 && distance < travel - 2)
    const pos = distance / step
    const initial = !previous
    const ticks = initial ? 1 : clamp((time - previous) * 0.06, 4)
    previous = time
    const smooth = (factor: number) => 1 - (1 - factor) ** ticks
    const delta = initial ? 0 : (distance - lastY) / Math.max(ticks, 0.1)
    lastY = distance
    velocity = Math.max(-1.5, Math.min(1.5, mix(velocity, delta, smooth(0.12))))
    const amount = velocity / 1.5
    tilt = mix(tilt, clamp(Math.abs(amount) * 1.1), smooth(0.14))
    drift = mix(drift, amount, smooth(0.05))
    px = mix(px, mx, smooth(0.08))
    py = mix(py, my, smooth(0.08))
    let moving = !!(velocity || tilt || drift || px !== mx || py !== my)
    if (top <= innerHeight - height * 0.6) {
      const next = Math.round(pos)
      if (next !== active) {
        active = next
        // Не сбрасываем незавершённый выезд, пока строка ещё видна.
        // При быстром развороте продолжаем с того же положения.
        slides.forEach((slide, i) => {
          const { el } = slide
          if (i === active) {
            clearTimeout(slide.reset)
            el.setAttribute('data-entered', '')
            el.setAttribute('data-active', '')
          } else if (el.hasAttribute('data-active')) {
            el.removeAttribute('data-active')
            slide.reset = window.setTimeout(
              () => el.removeAttribute('data-entered'),
              250,
            )
          }
        })
      }
      open()
    }
    for (const [i, s] of slides.entries()) {
      const target = clamp(1 - Math.abs(i - pos))
      s.opacity = initial ? target : mix(s.opacity, target, smooth(0.14))
      if (s.opacity !== target) moving = true
    }
    const rendered = scene?.render(pos, px, py, tilt, drift) ?? false
    root.toggleAttribute('data-webgl', rendered)
    if (!rendered) {
      // До готовности WebGL и при потере контекста остаётся смена фото.
      for (const [i, s] of slides.entries()) {
        if (i) s.bg.style.opacity = String(clamp(pos - i + 1))
        s.frame.style.opacity = String(s.opacity)
      }
    }
    if (rendered && root.dataset.photo === 'opening') moving = true
    if (moving) schedule()
  }
  let alignFrame = 0
  function cancelAlign() {
    cancelAnimationFrame(alignFrame)
    alignFrame = 0
  }
  const resetSwipe = bindGallerySwipe(root, step, last, reduced, signal)
  function measure() {
    resetSwipe()
    const restore =
      savedDistance !== undefined &&
      (alignFrame ||
        (width &&
          Math.round(width) !== pin.clientWidth &&
          matchMedia('(pointer: coarse)').matches))
    cancelAlign()
    cancelAnimationFrame(frame)
    previous = frame = 0
    if (reduced.matches) {
      savedDistance = undefined
      scene?.dispose()
      scene = undefined
      root.dataset.photo = 'shown'
      for (const s of slides) {
        s.bg.style.removeProperty('opacity')
        s.frame.style.removeProperty('opacity')
      }
      return
    }
    const box = pin.getBoundingClientRect()
    width = box.width
    height = box.height
    for (const s of slides) {
      const r = s.frame.getBoundingClientRect()
      s.width = r.width
      s.height = r.height
      s.x = r.left + r.width / 2 - box.left - width / 2
      s.y = r.top + r.height / 2 - box.top - height / 2
    }
    scene?.resize(width, height)
    void prepare()
    if (restore) {
      // При повороте меняется высота предыдущих секций, шаг галереи постоянный.
      const distance = savedDistance!
      alignFrame = requestAnimationFrame(() => {
        alignFrame = requestAnimationFrame(() => {
          alignFrame = 0
          const y = scrollY + root.getBoundingClientRect().top + distance
          const engine = Lenis.get(document.documentElement)
          if (engine) {
            engine.resize()
            engine.scrollTo(y, { immediate: true })
          } else window.scrollTo({ top: y, behavior: 'instant' })
          schedule()
        })
      })
    } else schedule()
  }
  const observer = new ResizeObserver(measure)
  observer.observe(pin)
  slides.forEach((s) => observer.observe(s.frame))
  // На телефоне готовим Three.js в паузе между жестами, до Resume.
  // При прямом переходе по ссылке стартуем сразу.
  const touch = matchMedia('(pointer: coarse)')
  let warmTimer = 0
  function warm() {
    clearTimeout(warmTimer)
    window.removeEventListener('scroll', deferWarm)
    if (nearby || signal.aborted) return
    nearby = true
    void prepare()
    for (const img of root.querySelectorAll('img')) img.loading = 'eager'
  }
  function deferWarm() {
    clearTimeout(warmTimer)
    warmTimer = window.setTimeout(warm, 160)
  }
  const near = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return
      near.disconnect()
      if (!touch.matches || visible) warm()
      else {
        window.addEventListener('scroll', deferWarm, passive)
        deferWarm()
      }
    },
    { rootMargin: touch.matches ? '450% 0px' : '150% 0px' },
  )
  near.observe(root)
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (visible && !nearby) warm()
    if (!visible) {
      if (!alignFrame && pin.clientWidth === Math.round(width))
        savedDistance = undefined
      cancelAnimationFrame(frame)
      frame = previous = 0
      px = py = mx = my = velocity = tilt = drift = 0
    }
    schedule()
  })
  visibility.observe(root)
  for (const img of root.querySelectorAll('img'))
    img.addEventListener('load', schedule, passive)
  first.addEventListener(
    'animationend',
    (event) => {
      if (event.animationName === 'fish-unmask') {
        root.dataset.photo = 'shown'
        schedule()
      }
    },
    passive,
  )
  pin.addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerType === 'touch') return
      mx = (event.clientX / width) * 2 - 1
      my = (event.clientY / height) * 2 - 1
      schedule()
    },
    passive,
  )
  pin.addEventListener(
    'pointerleave',
    () => {
      mx = my = 0
      schedule()
    },
    passive,
  )

  // Lenis использует экспоненту с учётом времени кадра. Внутри галереи
  // получаем 0.08 на 60 Гц без второго фильтра после прокрутки.
  const lerp = -Math.log(1 - 0.08)

  function move(event: WheelEvent, delta: number) {
    if (
      !visible ||
      !delta ||
      reduced.matches ||
      !event.cancelable ||
      event.defaultPrevented ||
      event.ctrlKey
    )
      return
    const engine = Lenis.get(document.documentElement)
    if (
      !engine ||
      engine.isStopped ||
      document.documentElement.style.overflow === 'hidden'
    )
      return
    const local = -root.getBoundingClientRect().top
    if (
      local < -1 ||
      local > travel + 1 ||
      (local <= 1 && delta < 0) ||
      (local >= travel - 1 && delta > 0)
    )
      return
    event.preventDefault()
    const start = scrollY - local
    const target = clamp(engine.targetScroll - start + delta, travel)
    engine.scrollTo(start + target, { programmatic: false, lerp })
  }
  for (const name of ['touchstart', 'wheel', 'pointerdown', 'keydown'])
    window.addEventListener(name, cancelAlign, passive)
  const capture = { signal, capture: true, passive: false }
  window.addEventListener(
    'wheel',
    (event) => {
      if (Math.abs(event.deltaY) < Math.abs(event.deltaX)) return
      move(
        event,
        event.deltaY *
          (event.deltaMode === 1
            ? 16
            : event.deltaMode === 2
              ? innerHeight
              : 1),
      )
    },
    capture,
  )
  window.addEventListener('scroll', schedule, passive)
  document.addEventListener('visibilitychange', schedule, passive)
  reduced.addEventListener('change', measure, passive)
  measure()
  return () => {
    cancelAlign()
    controller.abort()
    clearTimeout(warmTimer)
    slides.forEach((s) => clearTimeout(s.reset))
    scene?.dispose()
    observer.disconnect()
    near.disconnect()
    visibility.disconnect()
    cancelAnimationFrame(frame)
  }
}

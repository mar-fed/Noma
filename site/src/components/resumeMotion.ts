import base from '../assets/resume/base.webp'
import { createPasses } from './resumePasses'

// Один общий фон для трёх секций. Оставляем ссылку на декодированное
// изображение, чтобы WebKit не начинал с 4K WebP в первом видимом кадре.
let background: HTMLImageElement | undefined
function prepareBackground() {
  if (!background) {
    background = new Image()
    background.src = base
  }
  void background.decode().catch(() => {})
}

type Sources = {
  relief: string
  mobileRelief: string
  grain: string
  tabletAnchor: number
}

export function bindRelief(root: HTMLElement, sources: Sources) {
  const canvas = root.querySelector('canvas')!
  const radius = root.querySelector<HTMLElement>('.resume-radius')!
  const mouse = matchMedia('(any-hover: hover) and (any-pointer: fine)')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const phone = matchMedia('(aspect-ratio <= 3/5)')
  const controller = new AbortController()
  const { signal } = controller
  let active = false
  let frame = 0
  let elapsed = 0
  let lastTick = 0
  let pointer: { x: number; y: number } | undefined
  let cursor: typeof pointer
  let width = root.clientWidth
  let height = root.clientHeight
  let passes: ReturnType<typeof createPasses> | undefined
  let prepared = ''
  let preparing = ''
  let prepareFrame = 0

  function schedule() {
    if (active && passes && !document.hidden && !frame)
      frame = requestAnimationFrame(render)
  }

  function render(now: number) {
    frame = 0
    if (!active || !passes || document.hidden) return
    const dt = lastTick ? Math.min(40, Math.max(0, now - lastTick)) : 0
    lastTick = now
    if (!mouse.matches) {
      if (reduced.matches) {
        passes.drawCursor(now, { x: width * 0.57, y: height * 0.7 }, true)
      } else {
        elapsed += dt
        passes.drawAuto(elapsed)
        schedule()
      }
      return
    }
    let point
    if (pointer) {
      if (!cursor || reduced.matches) cursor = { ...pointer }
      const blend = 1 - Math.exp((-8 * dt) / 1000)
      cursor.x += (pointer.x - cursor.x) * blend
      cursor.y += (pointer.y - cursor.y) * blend
      if (Math.hypot(pointer.x - cursor.x, pointer.y - cursor.y) > 0.15)
        schedule()
      else cursor = { ...pointer }
      const rect = root.getBoundingClientRect()
      point = { x: cursor.x - rect.left, y: cursor.y - rect.top }
    }
    if (passes.drawCursor(now, point, reduced.matches)) schedule()
  }

  // Подготовка не привязана к моменту входа в блок. Повторно собираем
  // рельеф только при изменении размеров, плотности экрана или исходника.
  let worker: Worker | undefined
  function prepare() {
    prepareFrame = 0
    if (!root.hasAttribute('data-preload') || document.hidden) return
    const src = phone.matches ? sources.mobileRelief : sources.relief
    const aspect = width / height
    const anchor = aspect > 0.6 && aspect <= 1.2 ? sources.tabletAnchor : 0.5
    const size = radius.getBoundingClientRect().width
    const key = [src, width, height, devicePixelRatio, size].join(':')
    if (key === preparing || !width || !height) return
    worker?.terminate()
    worker = undefined
    preparing = ''
    if (key === prepared) return
    preparing = key
    const ratio = Math.min(devicePixelRatio, 2, 1800 / Math.max(width, height))
    const w = Math.round(width * ratio)
    const h = Math.round(height * ratio)
    function finish(
      image: ImageBitmap | HTMLImageElement,
      grain?: HTMLImageElement,
    ) {
      if (signal.aborted || preparing !== key) return
      passes ??= createPasses(canvas)
      passes.prepare(w, h, size, image, anchor, grain)
      prepared = key
      preparing = ''
      schedule()
    }
    function fallback() {
      const photo = new Image()
      const grain = new Image()
      photo.src = src
      grain.src = sources.grain
      void Promise.all([photo.decode(), grain.decode()]).then(
        () => finish(photo, grain),
        () => {
          if (preparing === key) preparing = ''
        },
      )
    }
    // В Gecko перенос ImageBitmap из worker задерживает прокрутку.
    if (
      CSS.supports('-moz-appearance', 'none') ||
      typeof OffscreenCanvas === 'undefined' ||
      typeof Worker === 'undefined'
    )
      return fallback()
    try {
      worker = new Worker(new URL('./relief.worker.ts', import.meta.url), {
        type: 'module',
      })
      worker.onmessage = ({ data }: MessageEvent<ImageBitmap | null>) => {
        worker?.terminate()
        worker = undefined
        if (!data) return fallback()
        finish(data)
        data.close()
      }
      worker.onerror = () => {
        worker?.terminate()
        worker = undefined
        fallback()
      }
      worker.postMessage({
        src: new URL(src, location.href).href,
        grain: new URL(sources.grain, location.href).href,
        w,
        h,
        anchor,
      })
    } catch {
      fallback()
    }
  }

  function resize() {
    width = root.clientWidth
    height = root.clientHeight
    if (!prepareFrame) prepareFrame = requestAnimationFrame(prepare)
  }

  const preload = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return
      preload.disconnect()
      prepareBackground()
      root.setAttribute('data-preload', '')
      resize()
    },
    { rootMargin: '300% 0px' },
  )
  preload.observe(root)

  function reset() {
    cancelAnimationFrame(frame)
    elapsed = lastTick = frame = 0
    cursor = undefined
    passes?.reset()
    root.toggleAttribute(
      'data-auto',
      active && !mouse.matches && !reduced.matches,
    )
    resize()
    schedule()
  }

  document.addEventListener(
    'visibilitychange',
    () => {
      cancelAnimationFrame(frame)
      lastTick = frame = 0
      if (!document.hidden) {
        resize()
        schedule()
      }
    },
    { signal },
  )

  const copy = root.querySelector('.resume-copy p')!
  const textVisibility = new IntersectionObserver(
    ([entry]) => {
      if (entry.intersectionRatio < 0.99) return
      root.setAttribute('data-copy-shown', '')
      textVisibility.disconnect()
    },
    { threshold: 0.99 },
  )
  textVisibility.observe(copy)

  let full = false
  let alignFrame = 0
  const revealAt = 0.95
  const visibility = new IntersectionObserver(
    ([entry]) => {
      full = entry.intersectionRatio >= 0.995
      if (entry.intersectionRatio >= revealAt && !active) {
        active = true
        root.setAttribute('data-shown', '')
        reset()
      } else if (entry.intersectionRatio < 0.01) {
        active = false
        pointer = undefined
        root.removeAttribute('data-shown')
        reset()
      }
    },
    { threshold: [0.01, revealAt, 0.995] },
  )
  visibility.observe(root)
  const cancelAlign = () => cancelAnimationFrame(alignFrame)
  window.addEventListener('touchmove', cancelAlign, { signal, passive: true })
  window.addEventListener('wheel', cancelAlign, { signal, passive: true })
  const size = new ResizeObserver(() => {
    // Поворот меняет высоту всех предыдущих секций. Сохраняем только
    // полностью открытый экран, не вмешиваясь в обычную прокрутку.
    if (
      full &&
      (root.clientWidth !== width || root.clientHeight !== height) &&
      !mouse.matches
    ) {
      cancelAnimationFrame(alignFrame)
      alignFrame = requestAnimationFrame(() => {
        alignFrame = requestAnimationFrame(() => {
          root.scrollIntoView({ block: 'start', behavior: 'instant' })
        })
      })
    }
    resize()
  })
  size.observe(root)
  mouse.addEventListener('change', reset, { signal })
  reduced.addEventListener('change', reset, { signal })
  function trackPointer(event: PointerEvent) {
    if (event.pointerType === 'touch') return
    pointer = { x: event.clientX, y: event.clientY }
    schedule()
  }

  // Курсор может уже быть над секцией к моменту появления текста.
  root.addEventListener('pointerenter', trackPointer, { signal })
  root.addEventListener('pointermove', trackPointer, { signal })
  root.addEventListener(
    'pointerleave',
    () => {
      if (!pointer) return
      pointer = undefined
      cursor = undefined
      schedule()
    },
    { signal },
  )
  window.addEventListener(
    'scroll',
    () => {
      if (pointer) schedule()
    },
    { signal, passive: true },
  )
  return () => {
    controller.abort()
    worker?.terminate()
    textVisibility.disconnect()
    visibility.disconnect()
    size.disconnect()
    cancelAnimationFrame(alignFrame)
    passes?.clear()
    cancelAnimationFrame(frame)
    preload.disconnect()
    cancelAnimationFrame(prepareFrame)
  }
}

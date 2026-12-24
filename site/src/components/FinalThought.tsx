import { useEffect, useRef } from 'react'
import './FinalThought.css'

const heading = [
  'Stone is a process of movement',
  'and transformation, in the course',
  'of which it changes how.',
]
const description = [
  'The history of marble is a story of the human desire to create, reinterpret',
  'materials, and discover new possibilities — turning what seems unchanging',
  'into the beginning of something new.',
]

function lines(rows: string[]) {
  return rows.map((line, index) => (
    <span key={line}>
      <span>
        {index > 0 && ' '}
        {line}
      </span>
    </span>
  ))
}

export default function FinalThought() {
  const section = useRef<HTMLElement>(null)
  useEffect(() => {
    const root = section.current!
    const video = root.querySelector('video')!
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    const portrait = matchMedia('(aspect-ratio <= 5/6)')
    let nearby = false
    let visible = false
    let resumeAt = 0
    let full = false
    let width = root.clientWidth
    let alignFrame = 0
    const input = new AbortController()
    function cancelAlign() {
      cancelAnimationFrame(alignFrame)
      alignFrame = 0
    }
    // В WebKit предыдущие секции пересчитывают высоту ещё один кадр
    // после поворота. Удерживаем только полностью открытый экран.
    const size = new ResizeObserver(() => {
      if (width === root.clientWidth) return
      width = root.clientWidth
      if ((!full && !alignFrame) || !matchMedia('(pointer: coarse)').matches)
        return
      cancelAlign()
      alignFrame = requestAnimationFrame(() => {
        alignFrame = requestAnimationFrame(() => {
          alignFrame = 0
          root.scrollIntoView({ behavior: 'instant', block: 'start' })
        })
      })
    })
    size.observe(root)
    for (const name of ['pointerdown', 'touchmove', 'wheel', 'keydown'])
      window.addEventListener(name, cancelAlign, {
        signal: input.signal,
        passive: true,
      })
    function restoreTime() {
      if (resumeAt) video.currentTime = resumeAt
      resumeAt = 0
    }

    function sync() {
      if (
        !nearby ||
        document.hidden ||
        document.documentElement.style.overflow === 'hidden'
      ) {
        video.pause()
        return
      }
      if (!video.poster) video.poster = '/video/final-thought.webp'
      if (reduced.matches) {
        video.pause()
        return
      }
      // Вертикальная версия содержит только центр. При повороте в альбомную
      // ориентацию открываем полный кадр с текущего времени воспроизведения.
      const tall = '/video/final-thought-portrait.mp4'
      if (
        !video.src ||
        (!portrait.matches && video.getAttribute('src') === tall)
      ) {
        resumeAt = video.currentTime
        video.src = portrait.matches ? tall : '/video/final-thought.mp4'
      }
      if (!visible) video.pause()
      else if (video.paused) void video.play().catch(() => {})
    }

    const preload = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        nearby = true
        preload.disconnect()
        sync()
      },
      { rootMargin: '120% 0px' },
    )
    const visibility = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1]
        visible = entry.intersectionRatio >= 0.01
        if (visible) nearby = true
        full = entry.intersectionRatio >= 0.99
        sync()
      },
      { threshold: [0.01, 0.99] },
    )
    // Верхняя граница каждого текста совпадает с первой строкой.
    // Наблюдаем неподвижные контейнеры, пока строки внутри них смещены.
    const reveal = new IntersectionObserver((entries, observer) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        entry.target.setAttribute('data-shown', '')
        observer.unobserve(entry.target)
      }
    })
    root.querySelectorAll('h2, p').forEach((text) => reveal.observe(text))
    const menu = new MutationObserver(sync)
    menu.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['style'],
    })
    video.addEventListener('loadedmetadata', restoreTime)
    portrait.addEventListener('change', sync)
    preload.observe(root)
    visibility.observe(root)
    document.addEventListener('visibilitychange', sync)
    reduced.addEventListener('change', sync)
    return () => {
      video.removeEventListener('loadedmetadata', restoreTime)
      portrait.removeEventListener('change', sync)
      input.abort()
      size.disconnect()
      cancelAlign()
      menu.disconnect()
      preload.disconnect()
      visibility.disconnect()
      reveal.disconnect()
      document.removeEventListener('visibilitychange', sync)
      reduced.removeEventListener('change', sync)
      video.pause()
    }
  }, [])
  return (
    <section
      ref={section}
      className="final-thought"
      id="final-thought"
      aria-labelledby="final-thought-title"
    >
      <video muted playsInline loop preload="auto" aria-hidden="true" />
      <h2 id="final-thought-title">{lines(heading)}</h2>
      <p>{lines(description)}</p>
    </section>
  )
}

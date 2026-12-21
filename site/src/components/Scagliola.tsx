import { useLayoutEffect, useRef } from 'react'
import small from '../assets/scagliola-690.webp'
import large from '../assets/scagliola-1150.webp'
import './Scagliola.css'

// Пробелы и переносы заданы отдельно в каждом из трёх макетов.
const layouts = {
  desktop: [
    'Scagliola.  Create stone.  Preparing the material',
    'and    color.   Revealing   the   material’s   pattern.',
    'Creating  the  stone  pattern.  Scagliola.  Create',
    'stone.     Preparing    the      material     and   color.',
    'Revealing  the  material’s  pattern.  Creating  the',
    'stone      pattern.      Scagliola.      Create      stone.',
    'Preparing   the   material    and color.     Scagliola.',
  ],
  tablet: [
    'Scagliola.         Create          stone.',
    'Preparing   the       material    and',
    'color.    Revealing the   material’s',
    'pattern.        Creating the    stone',
    'pattern.      Scagliola.         Create',
    'stone.   Preparing the     material',
    'and         color. Revealing         the',
    'material’s pattern. Creating  the',
    'stone pattern. Scagliola. Create',
    'stone.   Preparing the     material',
    'and       color.                   Scagliola.',
  ],
  mobile: [
    'Scagliola.     Create        stone.',
    'Preparing  the  material   and',
    'color.            Revealing          the',
    'material’s pattern.    Creating',
    'the stone pattern.  Scagliola.',
    'Create stone.   Preparing the',
    'material and color. Revealing',
    'the         material’s        pattern.',
    'Creating the stone    pattern.',
    'Scagliola.       Create      stone.',
    'Preparing the     material and',
    'color.                              Scagliola.',
  ],
}

export default function Scagliola() {
  const section = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    const root = section.current!
    const title = root.querySelector('h2')!
    const sculpture = root.querySelector('img')!
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    let visible = false
    let full = false
    let width = root.clientWidth
    let alignFrame = 0

    function update() {
      frame = 0
      const { top, height } = root.getBoundingClientRect()
      const offset = reduced.matches
        ? 0
        : Math.max(-1, Math.min(1, top / height))
      sculpture.style.setProperty('--offset', String(offset))
    }

    function schedule() {
      if (!frame && !document.hidden && visible && !reduced.matches)
        frame = requestAnimationFrame(update)
    }

    // Ждём, пока вторая строка текущей раскладки целиком войдёт в экран.
    const reveal = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.intersectionRatio >= 0.999)) return
        title.setAttribute('data-revealed', '')
        reveal.disconnect()
      },
      { threshold: 0.999 },
    )
    for (const row of title.querySelectorAll('.scagliola__line:nth-child(2)'))
      reveal.observe(row)

    const observer = new IntersectionObserver(
      ([entry]) => {
        full = entry.intersectionRatio >= 0.995
        visible = entry.isIntersecting
        root.toggleAttribute('data-visible', visible)
        if (visible) schedule()
      },
      { threshold: [0, 0.995] },
    )
    observer.observe(root)

    // В WebKit после поворота меняется высота предыдущих секций.
    // Сохраняем только полностью открытый блок, пока нет нового жеста.
    function cancelAlign() {
      cancelAnimationFrame(alignFrame)
    }
    const size = new ResizeObserver(() => {
      if (
        full &&
        width !== root.clientWidth &&
        matchMedia('(pointer: coarse)').matches
      ) {
        cancelAlign()
        alignFrame = requestAnimationFrame(() => {
          alignFrame = requestAnimationFrame(() => {
            root.scrollIntoView({ behavior: 'instant', block: 'start' })
          })
        })
      }
      width = root.clientWidth
      schedule()
    })
    size.observe(root)
    const controller = new AbortController()
    const { signal } = controller
    window.addEventListener('scroll', schedule, { passive: true, signal })
    window.addEventListener('touchmove', cancelAlign, { passive: true, signal })
    window.addEventListener('wheel', cancelAlign, { passive: true, signal })
    window.addEventListener('keydown', cancelAlign, { signal })
    document.addEventListener('visibilitychange', schedule, { signal })
    reduced.addEventListener('change', update, { signal })
    return () => {
      controller.abort()
      cancelAnimationFrame(frame)
      cancelAlign()
      size.disconnect()
      observer.disconnect()
      reveal.disconnect()
    }
  }, [])

  return (
    <section
      ref={section}
      id="scagliola"
      className="scagliola"
      aria-labelledby="scagliola-title"
    >
      <h2 id="scagliola-title" aria-label="Scagliola. Create stone.">
        {Object.entries(layouts).map(([name, lines]) => (
          <span
            key={name}
            className={'scagliola__copy scagliola__copy--' + name}
            aria-hidden="true"
          >
            {lines.map((line, i) => {
              const end = i === 0 ? line.indexOf('stone.') + 6 : 0
              return (
                <span key={i} className="scagliola__line">
                  <span style={{ transitionDelay: i * 80 + 'ms' }}>
                    {end > 0 && <span>{line.slice(0, end)}</span>}
                    {line.slice(end)}
                  </span>
                </span>
              )
            })}
          </span>
        ))}
      </h2>
      <p className="sr-only">
        Preparing the material and color. Revealing the material’s pattern.
        Creating the stone pattern.
      </p>
      <img
        className="scagliola__sculpture"
        loading="lazy"
        fetchPriority="high"
        decoding="async"
        alt=""
        src={large}
        srcSet={small + ' 690w, ' + large + ' 1150w'}
        sizes="(max-width: 575px) 89vw, (max-width: 1023px) 62vw, 575px"
      />
    </section>
  )
}

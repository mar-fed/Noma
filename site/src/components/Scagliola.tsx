import { bindSculpture } from './bindSculpture'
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

    const stop = bindSculpture(root)
    return () => {
      stop()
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

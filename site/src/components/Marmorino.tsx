import { useLayoutEffect, useRef } from 'react'
import bird from '../assets/marmorino-bird.webp'
import { bindMarmorinoTransition } from './marmorinoTransition'
import './Marmorino.css'

export default function Marmorino({
  approach = false,
}: {
  approach?: boolean
}) {
  const section = useRef<HTMLElement>(null)
  const title = useRef<HTMLHeadingElement>(null)

  useLayoutEffect(() => {
    const unbind = approach
      ? bindMarmorinoTransition(section.current!, title.current!)
      : undefined
    const rows = title.current!.querySelectorAll<HTMLElement>('.marmorino__row')
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    let next = 0
    let nextStart = 0

    function stop() {
      window.removeEventListener('scroll', reveal)
      window.removeEventListener('resize', reveal)
      reduced.removeEventListener('change', reveal)
    }

    function reveal() {
      const now = performance.now()
      while (next < rows.length) {
        const row = rows[next]
        if (
          !reduced.matches &&
          row.getBoundingClientRect().bottom > window.innerHeight
        )
          break
        const start = Math.max(now, nextStart)
        row.style.setProperty('--delay', start - now + 'ms')
        row.setAttribute('data-revealed', '')
        nextStart = start + 100
        next++
      }
      if (next === rows.length) stop()
    }

    window.addEventListener('scroll', reveal, { passive: true })
    window.addEventListener('resize', reveal)
    reduced.addEventListener('change', reveal)
    reveal()
    return () => {
      stop()
      unbind?.()
    }
  }, [approach])

  return (
    <section
      ref={section}
      className="marmorino"
      id={approach ? undefined : 'marmorino'}
      aria-labelledby="marmorino-title"
    >
      <h2 ref={title} id="marmorino-title" className="marmorino__title">
        <span className="marmorino__row">
          <span>
            <span className="marmorino__name">Marmorino</span> is the creation
            of
          </span>
        </span>{' '}
        <span className="marmorino__row">
          <span>a surface. From simple lime to</span>
        </span>{' '}
        <span className="marmorino__row">
          <span>the beauty of marble .</span>
        </span>
      </h2>
      <img className="marmorino__bird" src={bird} alt="" loading="lazy" />
    </section>
  )
}

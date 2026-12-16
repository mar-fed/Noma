import { useLayoutEffect, useRef } from 'react'
import Marmorino from './Marmorino'
import desktop from '../assets/application.jpg'
import tablet from '../assets/application-tablet.png'
import fish from '../assets/application-fish.png'
import './MarmorinoStage.css'

const copy = [
  'A thin layer of lime plaster is applied by',
  'hand to the prepared surface. Inspired by',
  'the fluid movements of fish, the sculpture',
  'features graceful lines and organic forms.',
]

// Координаты в макете миниатюры 172 × 250.
const drops = [
  [85, 124, 94],
  [23, 48, 68],
  [140, 54, 76],
  [35, 212, 77],
  [147, 205, 73],
  [92, 22, 58],
]

function Thumbnail() {
  return (
    <svg
      className="application__thumb"
      viewBox="0 0 172 250"
      aria-hidden="true"
    >
      <defs>
        <filter
          id="fish-blend"
          x="-50%"
          y="-50%"
          width="200%"
          height="200%"
          colorInterpolationFilters="sRGB"
        >
          <feGaussianBlur stdDeviation="8" />
          <feColorMatrix
            type="matrix"
            values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 24 -10"
          />
        </filter>
        <mask
          id="fish-reveal"
          maskUnits="userSpaceOnUse"
          x="0"
          y="0"
          width="172"
          height="250"
        >
          <g filter="url(#fish-blend)" fill="white">
            {drops.map(([x, y, r], i) => (
              <circle
                key={x}
                cx={x}
                cy={y}
                r={r}
                style={{ animationDelay: i * 150 + 'ms' }}
              />
            ))}
          </g>
        </mask>
      </defs>
      <g className="application__photo">
        <rect width="172" height="250" fill="#a8a6a4" />
        <image href={fish} width="172" height="250" />
      </g>
    </svg>
  )
}

export default function MarmorinoStage() {
  const stage = useRef<HTMLDivElement>(null)
  const pin = useRef<HTMLDivElement>(null)
  const slide = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const root = stage.current!
    const scene = pin.current!
    const panel = slide.current!
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    let offset = 0
    let travel = 0
    let last = -1
    function draw() {
      frame = 0
      if (reduced.matches) return
      const distance = offset - root.getBoundingClientRect().top
      const progress =
        distance >= travel - 2 ? 1 : Math.max(0, distance / travel)
      if (progress === last) return
      last = progress
      panel.style.setProperty('--opening', String(progress))
      // При обратном скролле закрываем только общую маску.
      if (progress === 1) panel.setAttribute('data-shown', '')
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(draw)
    }
    function measure() {
      last = -1
      if (reduced.matches) {
        panel.setAttribute('data-shown', '')
        return
      }
      offset = panel.offsetHeight - scene.offsetHeight
      scene.style.top = offset + 'px'
      travel = Math.max(1, root.offsetHeight - scene.offsetHeight)
      schedule()
    }
    const observer = new ResizeObserver(measure)
    for (const element of [root, scene, panel]) observer.observe(element)
    window.addEventListener('scroll', schedule, { passive: true })
    reduced.addEventListener('change', measure)
    measure()
    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', schedule)
      reduced.removeEventListener('change', measure)
      cancelAnimationFrame(frame)
    }
  }, [])
  return (
    <div className="marmorino-stage" ref={stage}>
      <div className="marmorino-pin" ref={pin}>
        <Marmorino approach />
        <section
          ref={slide}
          className="application"
          aria-labelledby="application-title"
        >
          <picture>
            <source media="(3/5 < aspect-ratio <= 6/5)" srcSet={tablet} />
            <img src={desktop} alt="" loading="lazy" />
          </picture>
          <h3 id="application-title" className="application__line">
            <span>Application</span>
          </h3>
          <div className="application__detail">
            <Thumbnail />
            <p className="body-main">
              {copy.map((line, i) => (
                <span className="application__line" key={line}>
                  <span style={{ animationDelay: (i + 1) * 100 + 'ms' }}>
                    {line}
                    {i < copy.length - 1 ? ' ' : ''}
                  </span>
                </span>
              ))}
            </p>
          </div>
        </section>
      </div>
    </div>
  )
}

import { useLayoutEffect, useRef } from 'react'
import Marmorino from './Marmorino'
import desktop from '../assets/application.webp'
import tablet from '../assets/application-tablet.webp'
import fish from '../assets/application-fish.webp'
import shaping from '../assets/shaping.webp'
import shapingTablet from '../assets/shaping-tablet.webp'
import cranes from '../assets/shaping-cranes.webp'
import polishing from '../assets/polishing.webp'
import polishingTablet from '../assets/polishing-tablet.webp'
import flower from '../assets/polishing-flower.webp'
import { bindGallery } from './marmorinoGallery'
import './MarmorinoStage.css'

const slides = [
  {
    title: 'Application',
    desktop,
    tablet,
    thumbnail: fish,
    copy: [
      'A thin layer of lime plaster is applied by',
      'hand to the prepared surface. Inspired by',
      'the fluid movements of fish, the sculpture',
      'features graceful lines and organic forms.',
    ],
  },
  {
    title: 'Shaping',
    desktop: shaping,
    tablet: shapingTablet,
    thumbnail: cranes,
    copy: [
      'Inspired by the dances of cranes, this',
      'sculpture of a pair combines fluid forms with',
      'a surface reminiscent of marble—an effect',
      'achieved through the use of a special trowel.',
    ],
  },
  {
    title: 'Polishing',
    desktop: polishing,
    tablet: polishingTablet,
    thumbnail: flower,
    copy: [
      'Inspired by flowers, the sculpture is',
      'polished to achieve a smooth, soft',
      'sheen. Protective wax enhances its',
      'colors and preserves the finish.',
    ],
  },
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

function Thumbnail({ src, id }: { src: string; id: string }) {
  return (
    <svg
      className="application__thumb"
      viewBox="0 0 172 250"
      aria-hidden="true"
    >
      <defs>
        <filter
          id={id + '-blend'}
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
          id={id + '-reveal'}
          maskUnits="userSpaceOnUse"
          x="0"
          y="0"
          width="172"
          height="250"
        >
          <g filter={`url(#${id}-blend)`} fill="white">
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
      <g
        className="application__photo"
        style={{ '--reveal': `url(#${id}-reveal)` } as React.CSSProperties}
      >
        <rect width="172" height="250" fill="#a8a6a4" />
        <image
          data-src={src}
          preserveAspectRatio={src === fish ? 'xMidYMid meet' : 'none'}
          width="172"
          height="250"
        />
      </g>
    </svg>
  )
}

export default function MarmorinoStage() {
  const stage = useRef<HTMLDivElement>(null)
  const pin = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => bindGallery(stage.current!, pin.current!), [])
  return (
    <div id="marmorino" className="marmorino-stage" ref={stage}>
      <div className="marmorino-pin" ref={pin}>
        <Marmorino approach />
        <div className="marmorino-gallery">
          {slides.map(({ title, desktop, tablet, thumbnail, copy }, i) => {
            const id = title.toLowerCase()
            return (
              <section
                key={id}
                className={`application application--${id}`}
                aria-labelledby={id + '-title'}
              >
                <picture>
                  <source
                    media={
                      i === 0
                        ? '(3/5 < aspect-ratio <= 6/5)'
                        : '(aspect-ratio <= 6/5)'
                    }
                    data-src={tablet}
                  />
                  <img
                    data-src={desktop}
                    alt=""
                    fetchPriority={i === 0 ? 'high' : 'low'}
                  />
                </picture>
                <h3 id={id + '-title'} className="application__line">
                  <span>{title}</span>
                </h3>
                <div className="application__detail">
                  <Thumbnail src={thumbnail} id={id} />
                  <p className="body-main">
                    {copy.map((line, i) => (
                      <span className="application__line" key={line}>
                        <span style={{ animationDelay: i * 100 + 'ms' }}>
                          {line}
                          {i < copy.length - 1 ? ' ' : ''}
                        </span>
                      </span>
                    ))}
                  </p>
                </div>
              </section>
            )
          })}
        </div>
      </div>
    </div>
  )
}

import { nearbyScroll } from '../lib/nearbyScroll'
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ImgHTMLAttributes,
} from 'react'
import mix from '../assets/scagliola-process/mix.webp'
import mixSmall from '../assets/scagliola-process/mix-small.webp'
import pigment from '../assets/scagliola-process/pigment.webp'
import shape from '../assets/scagliola-process/shape.webp'
import shapeSmall from '../assets/scagliola-process/shape-small.webp'
import detail from '../assets/scagliola-process/detail.webp'
import polish from '../assets/scagliola-process/polish.webp'
import polishSmall from '../assets/scagliola-process/polish-small.webp'
import bear from '../assets/scagliola-process/bear.webp'
import interior from '../assets/scagliola-process/interior.webp'
import interiorMedium from '../assets/scagliola-process/interior-medium.webp'
import interiorSmall from '../assets/scagliola-process/interior-small.webp'
import PhotoMask from './PhotoMask'
import './ScagliolaProcess.css'

// Порядок значений во всех размерах — 390, 768 и 1920.
function size(phone: number, tablet: number, desktop: number) {
  return `calc(${phone} * var(--mobile) + ${tablet} * var(--tablet) + ${desktop} * var(--desktop))`
}

const steps = [
  {
    name: 'mix',
    height: size(480, 614, 1080),
    title: 'Gypsum is mixed with|water, an adhesive binder,|and pigments.',
    copy: 'To recreate the shades and veins of natural|marble, mixtures in different colors are prepared.|Their combination determines the pattern|of the artificial stone.',
    text: { left: size(16, 89, 352), top: size(206, 203.5, 391) },
    indent: size(0, 114, 228),
    photos: [
      {
        src: mix,
        srcSet: `${mixSmall} 520w, ${mix} 1040w`,
        sizes: '(max-width: 575px) 36vw, 28vw',
        alt: 'Colored gypsum mixtures and mineral pigments',
        style: {
          right: 'var(--edge)',
          top: 'var(--edge)',
          width: size(140, 214, 520),
          height: size(150, 230, 559),
        },
      },
      {
        src: pigment,
        alt: '',
        style: {
          left: 'var(--edge)',
          bottom: 'var(--edge)',
          width: size(65, 119, 200),
          height: size(85, 156, 262),
        },
      },
    ],
  },
  {
    name: 'shape',
    height: size(490, 487, 1080),
    title: 'Layered colors|create veins and subtle|transitions.',
    copy: 'Depending on the object, the material|is applied to a base or shaped into a blank.|This is where the pattern emerges, later|revealing the look of natural marble.',
    wideCopy:
      'Depending on the object, the material is applied|to a base or shaped into a blank. This is where|the pattern emerges, later revealing the look|of natural marble.',
    text: { left: size(116, 365, 981), top: size(114, 161, 444) },
    indent: size(0, 65, 228),
    photos: [
      {
        src: shape,
        srcSet: `${shapeSmall} 560w, ${shape} 1280w`,
        sizes: '39vw',
        alt: 'Applying colored layers to the bear sculpture',
        style: {
          left: 'var(--edge)',
          bottom: size(16, 20, 40.5),
          width: size(150, 279, 640),
          height: size(187, 447, 999),
        },
      },
      {
        src: detail,
        alt: '',
        style: {
          right: 'var(--edge)',
          top: 'var(--edge)',
          width: size(114, 145, 357),
          height: size(58, 73, 180),
        },
      },
    ],
  },
  {
    name: 'polish',
    height: size(529, 487, 1080),
    title: 'Once hardened, the|surface is sanded, leveled,|and polished.',
    copy: 'Removing the top layer reveals colored veins|and inner patterns, while polishing brings out|the depth and richness of marble.',
    wideCopy:
      'Removing the top layer reveals colored veins|and inner patterns, while polishing brings out the|depth and richness of marble.',
    text: { left: size(16, 44, 247), top: size(243, 149, 400) },
    indent: size(0, 114, 228),
    photos: [
      {
        src: polish,
        srcSet: `${polishSmall} 560w, ${polish} 1370w`,
        sizes: '(max-width: 575px) 39vw, 36vw',
        alt: 'Polishing the surface to reveal the colored veins',
        style: {
          right: size(16, 14, 40),
          top: 'var(--edge)',
          width: size(150, 279, 685),
          height: size(187, 447, 1000),
        },
      },
      {
        src: bear,
        alt: '',
        style: {
          left: 'var(--edge)',
          bottom: 'var(--edge)',
          width: size(76, 82, 172),
          height: size(110, 119, 250),
        },
      },
    ],
  },
  {
    name: 'interior',
    height: size(250, 500, 1080),
    photos: [
      {
        src: interior,
        srcSet: `${interiorSmall} 960w, ${interiorMedium} 1920w, ${interior} 3680w`,
        sizes: '96vw',
        alt: 'Finished Scagliola bear on a wooden shelf beside books',
        style: {
          left: 'var(--edge)',
          top: 'var(--edge)',
          width: size(358, 728, 1840),
          height: size(218, 460, 1000),
        },
      },
    ],
  },
]

function lines(text: string, start = 0) {
  return text.split('|').map((row, i) => (
    <span key={row} className="process-line">
      <span style={{ animationDelay: (start + i) * 100 + 'ms' }}>
        {i > 0 && ' '}
        {row}
      </span>
    </span>
  ))
}

function ProcessPhoto({
  id,
  photo,
}: {
  id: string
  photo: ImgHTMLAttributes<HTMLImageElement>
}) {
  const image = useRef<HTMLImageElement>(null)
  const [aspect, setAspect] = useState(1)
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      if (width && height) setAspect(width / height)
    })
    observer.observe(image.current!)
    return () => observer.disconnect()
  }, [])
  return (
    <>
      <svg width="0" height="0" aria-hidden="true">
        <PhotoMask id={id} aspect={aspect} />
      </svg>
      <img
        {...photo}
        ref={image}
        loading="lazy"
        decoding="async"
        style={
          { ...photo.style, '--reveal': `url(#${id}-reveal)` } as CSSProperties
        }
      />
    </>
  )
}

// В WebKit после поворота телефона меняется высота предыдущих секций.
// Сохраняем место чтения между началом блока и нижним краем последнего фото.
function preservePosition(root: HTMLElement) {
  let width = root.clientWidth
  let progress: number | undefined
  let frame = 0
  const controller = new AbortController()
  const { signal } = controller
  function remember() {
    if (frame || width !== innerWidth) return
    const { top, height } = root.getBoundingClientRect()
    const travel = height - innerHeight
    progress =
      top <= 0 && travel > 0 && -top <= travel + 3
        ? Math.min(1, -top / travel)
        : undefined
  }
  function cancel() {
    cancelAnimationFrame(frame)
    frame = 0
  }
  const size = new ResizeObserver(() => {
    if (width === root.clientWidth) return
    width = root.clientWidth
    const saved = progress
    if (saved === undefined) return
    cancel()
    frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        frame = 0
        const { top, height } = root.getBoundingClientRect()
        const delta = top + Math.max(0, height - innerHeight) * saved
        if (Math.abs(delta) > 1)
          window.scrollBy({ top: delta, behavior: 'instant' })
      })
    })
  })
  size.observe(root)
  const stopScroll = nearbyScroll(root, remember)
  for (const type of [
    'touchstart',
    'touchmove',
    'wheel',
    'keydown',
    'pointerdown',
  ])
    window.addEventListener(type, cancel, { passive: true, signal })
  return () => {
    stopScroll()
    controller.abort()
    size.disconnect()
    cancel()
  }
}

export default function ScagliolaProcess() {
  const section = useRef<HTMLElement>(null)
  useEffect(() => {
    const root = section.current!
    const stopTracking = preservePosition(root)
    // Когда предыдущая скульптура вышла из кадра, линии всё ещё видны.
    const visibility = new IntersectionObserver(([entry]) => {
      root.toggleAttribute('data-visible', entry.isIntersecting)
    })
    visibility.observe(root)
    const observer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue
        observer.unobserve(target)
        const step = target.closest('.process-step')!
        step.querySelector('.process-text')?.setAttribute('data-text', '')
        // Оригиналы могут быть ещё в пути. Открываем обе рамки одновременно
        // с заголовком, подставляя лёгкие версии до события load.
        for (const image of step.querySelectorAll('img'))
          image.loading = 'eager'
        step.setAttribute('data-photos', 'opening')
      }
    })
    // У пар отслеживаем заголовок, у финального фото — середину.
    // Метка работает и в низком окне, где половина фото не помещается.
    for (const target of root.querySelectorAll(
      '.process-text, .process-midpoint',
    ))
      observer.observe(target)
    return () => {
      stopTracking()
      visibility.disconnect()
      observer.disconnect()
    }
  }, [])
  return (
    <section
      ref={section}
      id="about-scagliola"
      className="scagliola-process"
      aria-label="Making Scagliola"
    >
      {steps.map((step) => {
        const id = 'process-' + step.name
        return (
          <div
            className={'process-step process-step--' + step.name}
            key={id}
            onAnimationEnd={(event) => {
              if (
                event.animationName === 'fish-grow' &&
                (event.target as Element).matches('circle:last-child')
              )
                event.currentTarget.dataset.photos = 'shown'
            }}
            style={{ height: step.height }}
          >
            {step.photos.map((photo, i) => (
              <ProcessPhoto key={photo.src} id={id + '-' + i} photo={photo} />
            ))}
            {step.name === 'interior' && (
              <span className="process-midpoint" aria-hidden="true" />
            )}
            {step.title && (
              <div className="process-text" style={step.text}>
                <h3>{lines(step.title)}</h3>
                <p
                  className="body-main"
                  style={{ marginLeft: step.indent }}
                  onAnimationEnd={(event) => {
                    // При смене раскладки вторая версия абзаца не должна
                    // запускать появление заново.
                    if (
                      (event.target as Element).matches(
                        '.process-line:last-child > span',
                      )
                    )
                      event.currentTarget.setAttribute('data-finished', '')
                  }}
                >
                  {step.wideCopy ? (
                    <>
                      <span className="process-compact">
                        {lines(step.copy, 3)}
                      </span>
                      <span className="process-wide">
                        {lines(step.wideCopy, 3)}
                      </span>
                    </>
                  ) : (
                    lines(step.copy, 3)
                  )}
                </p>
              </div>
            )}
          </div>
        )
      })}
    </section>
  )
}

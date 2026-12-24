import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Sand } from './sand'
import logo from './assets/menu-logo.svg'
import quiet from './assets/gallery/quiet-1472.webp'
import energy from './assets/gallery/energy-1472.webp'
import wild from './assets/gallery/wild-1472.webp'
import rhythm from './assets/gallery/rhythm-1472.webp'
import './cursors.css'

const works = [
  [quiet, 'Quiet Leap', 'Liquid Marble'],
  [energy, 'Energy of life', 'Marmorino'],
  [wild, 'Wild Poise', 'Scagliola'],
  [rhythm, 'One Rhythm', 'Marmorino'],
]

const modes = [
  [
    'Sand',
    'За осколком кремового мрамора тянется тонкий след. Остановитесь, и мраморная крошка осыплется вниз.',
  ],
  [
    'Orbit',
    'Тонкое кольцо следует за точкой. При движении маленький спутник меняет положение на орбите.',
  ],
  [
    'Lens',
    'Линза увеличивает камень вдвое. Проведите по скульптуре, чтобы рассмотреть прожилки и фактуру.',
  ],
]

function SymbolMark({ index }: { index: number }) {
  return (
    <svg
      width="34"
      height="34"
      viewBox="0 0 34 34"
      fill="none"
      stroke="currentColor"
      aria-hidden="true"
    >
      {index === 1 && (
        <>
          <circle cx="17" cy="17" r="11" />
          <circle cx="17" cy="17" r="2" fill="currentColor" />
          <circle cx="25" cy="9.5" r="2.3" fill="currentColor" />
        </>
      )}
      {index === 0 && (
        <g fill="currentColor" stroke="none">
          <path d="M18 3 30 9 21 15Z" />
          {[
            [18, 14, 2],
            [11, 14, 1],
            [14, 19, 1.6],
            [7, 19, 1],
            [19, 21, 1],
            [10, 24, 1.2],
            [6, 28, 0.8],
            [15, 27, 0.8],
            [23, 16, 0.8],
          ].map(([x, y, r]) => (
            <circle key={x} cx={x} cy={y} r={r} />
          ))}
        </g>
      )}
      {index === 2 && (
        <>
          <circle cx="15" cy="15" r="9.5" />
          <path d="m22 22 7 7M11 15h8m-4-4v8" />
        </>
      )}
    </svg>
  )
}

function Pointer({ mode, src }: { mode: number; src: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const root = ref.current!
    const art = document.querySelector<HTMLElement>('.specimen')!
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const [point, halo, moon, lens] = Array.from(root.children) as HTMLElement[]
    const detail = lens.querySelector('img')!
    let box = art.getBoundingClientRect()
    let x = box.left + box.width * 0.46,
      y = box.top + box.height * 0.44
    let ax = x,
      ay = y,
      angle = -0.78,
      frame = 0
    function place(el: HTMLElement, left: number, top: number, extra = '') {
      el.style.transform =
        'translate3d(' +
        left +
        'px,' +
        top +
        'px,0) translate(-50%,-50%) ' +
        extra
    }
    function draw() {
      frame = 0
      const dx = x - ax,
        dy = y - ay
      const speed = Math.hypot(dx, dy)
      const ease = motion.matches || root.dataset.mode !== 'Orbit' ? 1 : 0.22
      ax += dx * ease
      ay += dy * ease

      if (speed > 1 && !motion.matches) angle += Math.min(speed * 0.0018, 0.12)
      place(point, x, y)
      place(halo, ax, ay)
      place(moon, ax, ay, 'rotate(' + angle + 'rad) translateX(var(--radius))')

      place(lens, x, y)
      detail.style.transform =
        'translate(-50%, -50%) translate(' +
        (box.left + box.width / 2 - x) * 2 +
        'px,' +
        (box.top + box.height / 2 - y) * 2 +
        'px)'
      root.classList.toggle(
        'over-art',
        x >= box.left && x <= box.right && y >= box.top && y <= box.bottom,
      )
      if (root.dataset.mode === 'Orbit' && Math.hypot(x - ax, y - ay) > 0.1)
        frame = requestAnimationFrame(draw)
    }
    function move(e: PointerEvent) {
      if (
        e.pointerType === 'touch' &&
        !(e.target instanceof Element && e.target.closest('.specimen'))
      )
        return
      root.hidden = false
      root.classList.toggle(
        'over-link',
        e.target instanceof Element && !!e.target.closest('a,button'),
      )
      x = e.clientX
      y = e.clientY
      if (!frame) frame = requestAnimationFrame(draw)
    }
    function leave(e: PointerEvent) {
      if (e.pointerType !== 'touch') root.hidden = true
    }
    function resize() {
      box = art.getBoundingClientRect()
      detail.style.width = box.width * 2 + 'px'
      detail.style.height = box.height * 2 + 'px'
      if (!frame) frame = requestAnimationFrame(draw)
    }
    const observer = new ResizeObserver(resize)
    observer.observe(art)
    resize()
    document.addEventListener('pointermove', move)
    document.addEventListener('pointerdown', move)
    document.documentElement.addEventListener('pointerleave', leave)
    window.addEventListener('resize', resize)
    window.addEventListener('scroll', resize)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      document.removeEventListener('pointermove', move)
      document.removeEventListener('pointerdown', move)
      document.documentElement.removeEventListener('pointerleave', leave)
      window.removeEventListener('resize', resize)
      window.removeEventListener('scroll', resize)
    }
  }, [])
  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="pointer"
      data-mode={modes[mode][0]}
    >
      <i className="point" />
      <i className="halo" />
      <i className="moon" />
      <div className="lens">
        <img src={src} alt="" />
      </div>
    </div>
  )
}

export default function Study() {
  const [mode, select] = useState(() => {
    const name = new URLSearchParams(location.search).get('cursor')
    return Math.max(
      0,
      modes.findIndex(([label]) => label.toLowerCase() === name),
    )
  })
  const [work, setWork] = useState(0)
  const [src, title, material] = works[work]
  const [name, description] = modes[mode]
  function step(dir: number) {
    setWork((i) => (i + dir + works.length) % works.length)
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.altKey || e.metaKey || e.ctrlKey) return
      if (['1', '2', '3'].includes(e.key)) select(Number(e.key) - 1)
      if (e.key === 'ArrowRight') step(1)
      if (e.key === 'ArrowLeft') step(-1)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])
  return (
    <main>
      <header>
        <a href="/" aria-label="Noma">
          <img src={logo} alt="Noma" />
        </a>
        <a href="/#gallery">
          В галерею <span>↗</span>
        </a>
      </header>
      <div className="stage">
        <section>
          <div className="counter">
            Курсор <b>0{mode + 1}</b> / 03
          </div>
          <div aria-live="polite">
            <h1>{name}</h1>
            <p>{description}</p>
          </div>
          <div className="options" role="group" aria-label="Выберите курсор">
            {modes.map(([label], i) => (
              <button
                type="button"
                key={label}
                aria-pressed={i === mode}
                onClick={() => select(i)}
              >
                <span>
                  <SymbolMark index={i} />
                </span>
                {label}
              </button>
            ))}
          </div>
        </section>
        <div className="specimen">
          <img src={src} draggable={false} alt={title} />
        </div>
      </div>
      <footer>
        <div className="hint">
          <span className="keys">
            <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> Сменить курсор
          </span>
          <span className="touch">Проведите пальцем по скульптуре</span>
        </div>
        <div className="work" aria-live="polite">
          <strong>{title}</strong>
          <span>{material}</span>
        </div>
        {[-1, 1].map((dir) => (
          <button
            type="button"
            key={dir}
            aria-label={dir === 1 ? 'Следующая работа' : 'Предыдущая работа'}
            onClick={() => step(dir)}
          >
            <svg
              width="23"
              height="18"
              viewBox="0 0 23 18"
              fill="none"
              stroke="currentColor"
              style={{ transform: dir < 0 ? 'rotate(180deg)' : undefined }}
            >
              <path d="M1 9h20m-7-7 7 7-7 7" />
            </svg>
          </button>
        ))}
      </footer>
      {mode === 0 && <Sand />}
      <Pointer mode={mode} src={src} />
    </main>
  )
}

createRoot(document.getElementById('root')!).render(<Study />)

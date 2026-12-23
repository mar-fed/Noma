import heron408 from '../assets/liquid-marble/heron-408.webp'
import heron816 from '../assets/liquid-marble/heron-816.webp'
import heron1224 from '../assets/liquid-marble/heron-1224.webp'
import blue408 from '../assets/liquid-marble/blue-408.webp'
import blue816 from '../assets/liquid-marble/blue-816.webp'
import blue1224 from '../assets/liquid-marble/blue-1224.webp'
import elephant408 from '../assets/liquid-marble/elephant-408.webp'
import elephant816 from '../assets/liquid-marble/elephant-816.webp'
import elephant1224 from '../assets/liquid-marble/elephant-1224.webp'
import { useLayoutEffect, useRef } from 'react'
import PhotoMask from './PhotoMask'
import { bindLiquidScenes } from './liquidScenesMotion'
import './LiquidScenes.css'

const scenes = [
  {
    photo: [heron408, heron816, heron1224],
    title: ['from color', 'to stone'],
    rows: [
      [
        'Liquid resin or mineral composites are',
        'mixed with pigments to create natural',
      ],
      [
        'marble-like veins and swirls. The colors',
        'blend through controlled movements,',
      ],
      [
        'forming unpredictable patterns. The mixture',
        'is poured into a mold, allowing the',
      ],
      [
        'veining to run throughout the',
        'sculpture, not just across its surface.',
      ],
    ],
    mobile: [10, 19, 25, 37],
  },
  {
    photo: [blue408, blue816, blue1224],
    title: ['from flow', 'to form'],
    rows: [
      [
        'The material hardens, preserving the',
        'patterns created in motion. The sculpture',
      ],
      [
        'is then sanded and polished to reveal',
        'the veins’ depth and achieve a smooth,',
      ],
      ['marble-like sheen. A protective', 'coating may be applied if needed.'],
    ],
    mobile: [9, 20, 29],
  },
  {
    photo: [elephant408, elephant816, elephant1224],
    title: ['capturing', 'the flow'],
    rows: [
      [
        'While fluid, the mixture is guided by',
        'hand to create marble-like swirls, waves,',
      ],
      [
        'and veins. As it hardens, the flowing',
        'patterns become fixed within the',
      ],
      ['material. Once cured, the sculpture', 'is removed from the mold.'],
    ],
    mobile: [11, 20, 30],
  },
]

function Mask({ text }: { text: string }) {
  return (
    <span className="liquid-mask">
      <span>{text}</span>
    </span>
  )
}

export default function LiquidScenes({ direct = false }: { direct?: boolean }) {
  const root = useRef<HTMLElement>(null)
  const motion = useRef<ReturnType<typeof bindLiquidScenes> | null>(null)
  useLayoutEffect(() => {
    const controller = bindLiquidScenes(root.current!)
    motion.current = controller
    return controller.destroy
  }, [])
  useLayoutEffect(() => motion.current?.setDirect(direct), [direct])
  return (
    <section
      id="liquid-marble-mask"
      className="liquid-scenes"
      ref={root}
      aria-label="Liquid Marble process"
    >
      <div className="liquid-pin">
        <div className="liquid-window">
          <svg width="0" height="0" aria-hidden="true">
            <PhotoMask id="liquid-heron" aspect={408 / 486} />
          </svg>
          <div className="liquid-strip">
            {scenes.map(({ photo }) => (
              <img
                key={photo[0]}
                alt=""
                loading="lazy"
                decoding="async"
                src={photo[0]}
                srcSet={photo
                  .map((url, i) => url + ' ' + 408 * (i + 1) + 'w')
                  .join(', ')}
                sizes="(max-width: 767px) 33vw, (max-width: 1023px) 250px, 21.25vw"
              />
            ))}
          </div>
        </div>
        {scenes.map(({ title, rows, mobile }) => {
          const words = rows.flat().join(' ').split(' ')
          return (
            <article key={title[0]} className="liquid-caption">
              <h3 aria-label={title.join(' ')}>
                <Mask text={title[0]} /> <Mask text={title[1]} />
              </h3>
              <p className="liquid-wide" aria-label={words.join(' ')}>
                {rows.map(([left, right]) => (
                  <span key={left}>
                    <Mask text={left} /> <Mask text={right} />
                  </span>
                ))}
              </p>
              <p className="liquid-phone" aria-label={words.join(' ')}>
                {[...mobile, words.length].map((end, i) => (
                  <Mask
                    key={end}
                    text={words.slice(mobile[i - 1] ?? 0, end).join(' ')}
                  />
                ))}
              </p>
            </article>
          )
        })}
      </div>
    </section>
  )
}

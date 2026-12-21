import { useLayoutEffect, useRef } from 'react'
import { bindAboutMotion } from './aboutMotion'
import vase from '../assets/about-vase.webp'
import smallVase from '../assets/about-vase-540.webp'
import './About.css'

const rows = [
  [
    'For centuries, people have sought to',
    'recreate the strength and beauty of natural',
  ],
  [
    'stone, transforming liquid mixtures',
    'into surfaces, objects, and architectural',
  ],
  [
    'forms. The Path to Stone traces this',
    'evolution from traditional scagliola and',
  ],
  ['to create, reinterpret,', 'and transform materials.'],
]

const mobileRows = [
  'For centuries, people have sought to recreate the strength and',
  'beauty of natural stone, transforming liquid mixtures  into surfaces,',
  'objects, and architectural forms. The Path to Stone traces this',
  'evolution from traditional scagliola and to create, reinterpret, and',
  'transform materials.',
]

function Mask({ children }: { children: string }) {
  return (
    <span className="about__mask">
      <span>{children}</span>
    </span>
  )
}

export default function About({
  bindMotion = bindAboutMotion,
}: {
  bindMotion?: typeof bindAboutMotion
}) {
  const section = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const root = section.current!
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        const image = root.querySelector('img')!
        image.srcset = smallVase + ' 540w, ' + vase + ' 948w'
        image.src = vase
        observer.disconnect()
      },
      { rootMargin: '95% 0px' },
    )
    observer.observe(root)
    return () => observer.disconnect()
  }, [])
  useLayoutEffect(() => bindMotion(section.current!), [bindMotion])

  return (
    <section ref={section} id="about" aria-labelledby="about-title">
      <div className="about">
        <img
          className="about__vase"
          alt=""
          sizes="(max-width: 767px) 180px, 320px"
          fetchPriority="high"
        />
        <h2 id="about-title" className="about__title">
          <Mask>the path</Mask> <Mask>to stone</Mask>
        </h2>
        <p className="about__copy about__copy--split">
          {rows.map(([left, right]) => (
            <span className="about__row" key={left}>
              <Mask>{left}</Mask> <Mask>{right}</Mask>
            </span>
          ))}
        </p>
        <p className="about__copy about__copy--mobile">
          {mobileRows.map((line) => (
            <Mask key={line}>{line}</Mask>
          ))}
        </p>
      </div>
    </section>
  )
}

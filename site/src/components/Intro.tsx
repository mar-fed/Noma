import { nearbyScroll } from '../lib/nearbyScroll'
import { useLayoutEffect, useRef } from 'react'
import orange from '../assets/intro/stone-1.webp'
import grey from '../assets/intro/stone-2.webp'
import sand from '../assets/intro/stone-3.webp'
import cream from '../assets/intro/stone-4.webp'
import white from '../assets/intro/stone-5.webp'
import { bindIntroPointer, type PointerEffect } from './introPointer'
import './Intro.css'

export default function Intro({
  effect = 'depth',
}: {
  effect?: PointerEffect
}) {
  const section = useRef<HTMLElement>(null)
  const title = useRef<HTMLHeadingElement>(null)

  useLayoutEffect(() => bindIntroPointer(section.current!, effect), [effect])

  useLayoutEffect(() => {
    const block = section.current!
    const heading = title.current!
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    const desktop = matchMedia('(min-width: 64rem)')
    let frame = 0
    let previous = 0

    function update() {
      frame = 0
      const { top, height } = block.getBoundingClientRect()
      if (!height) return

      // Intro занимает один экран. При совпадении верхних краёв смещение равно нулю.
      const offset = reduced.matches
        ? 0
        : Math.max(-1, Math.min(1, top / height))
      const revealInset = desktop.matches ? 225 : 0
      if (
        !heading.hasAttribute('data-revealed') &&
        (reduced.matches ||
          heading.getBoundingClientRect().top <= height - revealInset)
      ) {
        heading.setAttribute('data-revealed', '')
      }
      if (offset !== previous) {
        block.style.setProperty('--parallax', String(offset))
        previous = offset
      }
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(update)
    }

    update()
    const stopScroll = nearbyScroll(block, schedule)
    window.addEventListener('resize', schedule)
    reduced.addEventListener('change', schedule)
    const observer = new ResizeObserver(schedule)
    observer.observe(block)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      stopScroll()
      window.removeEventListener('resize', schedule)
      reduced.removeEventListener('change', schedule)
    }
  }, [])

  return (
    <section
      ref={section}
      id="intro"
      data-effect={effect}
      className="intro"
      aria-labelledby="intro-title"
    >
      <div className="intro__composition">
        <h2 ref={title} id="intro-title" className="intro__title">
          {['Stone', 'becomes', 'art'].map((word) => (
            <span className="intro__line" key={word}>
              <span>{word}</span>
            </span>
          ))}
        </h2>
        <img
          className="intro__stone intro__stone--orange"
          src={orange}
          alt=""
        />
        <img className="intro__stone intro__stone--grey" src={grey} alt="" />
        <img className="intro__stone intro__stone--sand" src={sand} alt="" />
        <img className="intro__stone intro__stone--cream" src={cream} alt="" />
        <img className="intro__stone intro__stone--white" src={white} alt="" />
      </div>
    </section>
  )
}

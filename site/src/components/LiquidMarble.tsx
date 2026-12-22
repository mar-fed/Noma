import { useLayoutEffect, useRef } from 'react'
import desktop from '../assets/liquid-marble/desktop.webp'
import tablet from '../assets/liquid-marble/tablet.webp'
import mobile from '../assets/liquid-marble/mobile.webp'
import { bindSculpture } from './bindSculpture'
import './LiquidMarble.css'

export default function LiquidMarble() {
  const section = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    const root = section.current!
    return bindSculpture(root, () => {
      if (!root.hasAttribute('data-entered'))
        root.setAttribute('data-entered', '')
    })
  }, [])

  return (
    <section
      id="liquid-marble"
      ref={section}
      className="liquid-marble"
      aria-labelledby="liquid-marble-title"
    >
      <picture>
        <source media="(width < 36rem)" srcSet={mobile} />
        <source
          media="(width >= 64rem) and (aspect-ratio > 6/5) and ((pointer: fine) or (pointer: none) or (width > 85.375rem))"
          srcSet={desktop}
        />
        <img src={tablet} alt="" loading="lazy" decoding="async" />
      </picture>
      <div className="liquid-copy">
        <div className="liquid-left">
          <div className="liquid-row">
            <span>
              Create
              <br />a movement
            </span>
            <span>Movement</span>
            <span>
              The
              <br />
              stone
              <br />
              began to move
            </span>
          </div>
          <h2 id="liquid-marble-title">Liquid Marble</h2>
        </div>
        <div className="liquid-right">
          <span>Beauty</span>
          <div className="liquid-row">
            <span>
              Frozen flow
              <br />
              Movement in matter
            </span>
            <span>Freeze</span>
            <span>
              The captured
              <br />
              motion
              <br />
              of a stone
            </span>
          </div>
        </div>
      </div>
    </section>
  )
}

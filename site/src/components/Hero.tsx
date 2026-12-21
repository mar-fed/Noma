import { useState, type Ref } from 'react'
import Menu from './Menu'
import './Hero.css'

const fallback = '/video/Hero-compact.mp4'

function selectHeroVideo() {
  // Та же граница десктопного макета, что и в index.css.
  const desktop = matchMedia(
    '(width >= 64rem) and (aspect-ratio > 6/5) and ((pointer: fine) or (pointer: none) or (width > 85.375rem))',
  )
  if (desktop.matches) return '/video/Hero-desktop-14.mp4'
  const av1 = document
    .createElement('video')
    .canPlayType('video/mp4; codecs="av01.0.08M.08"')
  return av1 ? '/video/Hero-mobile-av1.mp4' : fallback
}

type HeroProps = {
  showMenu?: boolean
  videoRef?: Ref<HTMLVideoElement>
  onEntered?: () => void
}

export default function Hero({ videoRef, onEntered, showMenu }: HeroProps) {
  // Выбираем один раз, чтобы поворот устройства не прерывал воспроизведение.
  const [source, setSource] = useState(selectHeroVideo)

  return (
    <section id="hero" className="hero" aria-labelledby="hero-title">
      <video
        ref={videoRef}
        className="hero__video"
        poster="/video/Hero.jpg"
        src={source}
        onError={() => setSource(fallback)}
        autoPlay
        muted
        loop
        playsInline
        aria-hidden="true"
      />
      {showMenu && <Menu onEntered={onEntered} />}
      <h1 id="hero-title" className="hero__title">
        <span>What if a stone</span> <span>starts moving?</span>
      </h1>
      <p className="hero__description">
        <span>The moment when the stone came</span>
        <br />
        <span>to a stop and took on a new form.</span>
      </p>
    </section>
  )
}

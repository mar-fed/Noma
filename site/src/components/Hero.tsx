import type { Ref } from 'react'
import Menu from './Menu'
import './Hero.css'

type HeroProps = {
  showMenu?: boolean
  videoRef?: Ref<HTMLVideoElement>
  onEntered?: () => void
}

export default function Hero({ videoRef, onEntered, showMenu }: HeroProps) {
  return (
    <section id="hero" className="hero" aria-labelledby="hero-title">
      <video
        ref={videoRef}
        className="hero__video"
        poster="/video/Hero.jpg"
        src="/video/Hero-compact.mp4"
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

import { useEffect, useRef, type RefObject } from 'react'
import Lenis from 'lenis'
import marmorino from '../assets/menu/marmorino.webp'
import scagliola from '../assets/menu/scagliola.webp'
import liquidMarble from '../assets/menu/liquid-marble.webp'
import './Footer.css'

const materials = [
  { id: 'marmorino', name: 'Marmorino', image: marmorino },
  { id: 'scagliola', name: 'Scagliola', image: scagliola },
  { id: 'liquid-marble', name: 'Liquid Marble', image: liquidMarble },
]

// Оставляем браузеру переход по якорю, фокус и историю навигации.
function stopInertia() {
  Lenis.get(document.documentElement)?.reset()
}

type FooterProps = { hero: RefObject<HTMLVideoElement | null> }

export default function Footer({ hero }: FooterProps) {
  const footer = useRef<HTMLElement>(null)
  const player = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const video = player.current!
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    let visible = false
    let nearby = false

    function sync() {
      if (!nearby) return
      if (!video.poster) video.poster = '/video/Hero.jpg'
      const source = hero.current?.currentSrc || hero.current?.src
      if (!reduced.matches && !video.src && source) video.src = source
      if (
        !visible ||
        reduced.matches ||
        document.hidden ||
        document.documentElement.style.overflow === 'hidden'
      ) {
        video.pause()
      } else if (video.paused) {
        void video.play().catch(() => {})
      }
    }

    const preload = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        nearby = true
        preload.disconnect()
        sync()
      },
      { rootMargin: '100% 0px' },
    )
    const playback = new IntersectionObserver((entries) => {
      visible = entries[entries.length - 1].isIntersecting
      if (visible) nearby = true
      sync()
    })
    const reveal = new IntersectionObserver((entries, observer) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        entry.target.setAttribute('data-shown', '')
        observer.unobserve(entry.target)
      }
    })
    footer
      .current!.querySelectorAll('.footer__item, .footer__caption')
      .forEach((item) => reveal.observe(item))
    preload.observe(video)
    playback.observe(video)
    const menu = new MutationObserver(sync)
    menu.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['style'],
    })
    document.addEventListener('visibilitychange', sync)
    reduced.addEventListener('change', sync)
    return () => {
      reveal.disconnect()
      preload.disconnect()
      playback.disconnect()
      menu.disconnect()
      document.removeEventListener('visibilitychange', sync)
      reduced.removeEventListener('change', sync)
      video.pause()
    }
  }, [hero])

  return (
    <footer className="footer" id="footer" ref={footer}>
      <nav aria-label="Materials">
        {materials.map(({ id, image, name }) => (
          <a
            key={id}
            className="footer__item"
            onClick={stopInertia}
            href={'#' + id}
          >
            <span className="footer__art">
              <img loading="lazy" decoding="async" src={image} alt="" />
            </span>
            <span className="footer__caption">
              <span>{name}</span>
            </span>
          </a>
        ))}
      </nav>
      <a
        className="footer__logo"
        onClick={stopInertia}
        href="#hero"
        aria-label="Noma — back to top"
      >
        <video
          ref={player}
          preload="auto"
          playsInline
          muted
          loop
          aria-hidden="true"
        />
      </a>
      <div className="footer__credits">
        <span>© 2026 Beyond the stone</span>
        <span>Designed by Maria Fedotova and Uprock studio</span>
      </div>
    </footer>
  )
}

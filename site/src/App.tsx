import { useEffect, useRef, useState } from 'react'
import About from './components/About'
import FinalThought from './components/FinalThought'
import Footer from './components/Footer'
import Gallery from './components/Gallery'
import Hero from './components/Hero'
import Intro from './components/Intro'
import LiquidMarble from './components/LiquidMarble'
import LiquidScenes from './components/LiquidScenes'
import MaterialResume from './components/MaterialResume'
import MarmorinoStage from './components/MarmorinoStage'
import PageBackground from './components/PageBackground'
import Preloader from './components/Preloader'
import ScagliolaProcess from './components/ScagliolaProcess'
import Scagliola from './components/Scagliola'
import { bindSmoothScroll } from './lib/smoothScroll'
import {
  rememberIntro,
  shouldShowIntro,
  trackHero,
} from './components/heroLoading'

// При временном сбое повторяем запрос без перезагрузки страницы.
// Сохраняем picture/srcset, чтобы браузер сам выбрал версию для экрана.
function retryImage({ target }: React.SyntheticEvent) {
  if (!(target instanceof HTMLImageElement) || !target.src) return
  const attempt = Number(target.dataset.retry ?? 0)
  if (attempt >= 2) return
  target.dataset.retry = String(attempt + 1)
  window.setTimeout(
    () => {
      if (target.isConnected && target.complete && !target.naturalWidth)
        target.setAttribute('src', target.src)
    },
    attempt ? 2000 : 400,
  )
}

type Phase = 'loading' | 'opening' | 'entering' | 'ready'

function App({ replay = false }: { replay?: boolean }) {
  const video = useRef<HTMLVideoElement>(null)
  const [phase, setPhase] = useState<Phase>(() =>
    shouldShowIntro(replay) ? 'loading' : 'ready',
  )
  const [progress, setProgress] = useState(0)
  const canScroll = !replay && (phase === 'entering' || phase === 'ready')

  useEffect(() => {
    const player = video.current!
    const main = player.closest('main')!
    // В WebKit у границы Intro иногда остаётся полоса видео меньше пикселя.
    const minVisible = 0.01
    let visible = true
    function sync() {
      main.toggleAttribute('data-hidden', document.hidden)
      if (document.hidden || !visible) player.pause()
      else if (player.paused)
        void player.play().catch(() => {
          // При запрете автовоспроизведения остаётся постер.
        })
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.intersectionRatio >= minVisible
        main.toggleAttribute(
          'data-hero-covered',
          entry.intersectionRatio >= 0.999,
        )
        sync()
      },
      { threshold: [minVisible, 0.999] },
    )
    observer.observe(player)
    document.addEventListener('visibilitychange', sync)
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', sync)
    }
  }, [])

  useEffect(() => {
    if (canScroll) return bindSmoothScroll()
  }, [canScroll])

  useEffect(() => {
    if (replay || phase !== 'ready') return
    const id = location.hash.slice(1)
    if (
      id !== 'scagliola' &&
      id !== 'about-scagliola' &&
      id !== 'scagliola-resume' &&
      id !== 'liquid-marble' &&
      id !== 'liquid-marble-resume' &&
      id !== 'gallery' &&
      id !== 'final-thought' &&
      id !== 'footer'
    )
      return
    const frame = requestAnimationFrame(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'instant' })
    })
    return () => cancelAnimationFrame(frame)
  }, [phase, replay])

  useEffect(() => {
    if (phase !== 'loading' || !video.current) return
    return trackHero(video.current, setProgress, () => {
      if (!replay) rememberIntro()
      setPhase(
        matchMedia('(prefers-reduced-motion: reduce)').matches
          ? 'ready'
          : 'opening',
      )
    })
  }, [phase, replay])

  useEffect(() => {
    if (phase !== 'opening' && phase !== 'entering') return
    // Animation events can be cancelled by a resize or a change in motion settings.
    const timeout = window.setTimeout(() => setPhase('ready'), 1800)
    return () => window.clearTimeout(timeout)
  }, [phase])

  return (
    <main
      data-intro={phase}
      onErrorCapture={retryImage}
      onLoadCapture={({ target }) => {
        if (target instanceof HTMLImageElement) {
          target.dataset.loaded = ''
          delete target.dataset.retry
        }
      }}
    >
      {!replay && <PageBackground />}
      <Hero showMenu videoRef={video} onEntered={() => setPhase('ready')} />
      {!replay && <Intro />}
      {!replay && <About />}
      {!replay && <MarmorinoStage />}
      {!replay && <MaterialResume material="marmorino" />}
      {!replay && <Scagliola />}
      {!replay && <ScagliolaProcess />}
      {!replay && <MaterialResume material="scagliola" />}
      {!replay && <LiquidMarble />}
      {!replay && <LiquidScenes />}
      {!replay && <MaterialResume material="liquid-marble" />}
      {!replay && <Gallery />}
      {!replay && <FinalThought />}
      {!replay && <Footer hero={video} />}
      {(phase === 'loading' || phase === 'opening') && (
        <Preloader progress={progress} onOpened={() => setPhase('entering')} />
      )}
    </main>
  )
}

export default App

import { useEffect, useRef, useState } from 'react'
import About from './components/About'
import Hero from './components/Hero'
import Intro from './components/Intro'
import MarmorinoStage from './components/MarmorinoStage'
import PageBackground from './components/PageBackground'
import Preloader from './components/Preloader'
import { bindSmoothScroll } from './lib/smoothScroll'
import {
  rememberIntro,
  shouldShowIntro,
  trackHero,
} from './components/heroLoading'

type Phase = 'loading' | 'opening' | 'entering' | 'ready'

function App({ replay = false }: { replay?: boolean }) {
  const video = useRef<HTMLVideoElement>(null)
  const [phase, setPhase] = useState<Phase>(() =>
    shouldShowIntro(replay) ? 'loading' : 'ready',
  )
  const [progress, setProgress] = useState(0)
  const canScroll = !replay && (phase === 'entering' || phase === 'ready')

  useEffect(() => {
    if (canScroll) return bindSmoothScroll()
  }, [canScroll])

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
    <main data-intro={phase}>
      {!replay && <PageBackground />}
      <Hero showMenu videoRef={video} onEntered={() => setPhase('ready')} />
      {!replay && <Intro />}
      {!replay && <About />}
      {!replay && <MarmorinoStage />}
      {(phase === 'loading' || phase === 'opening') && (
        <Preloader progress={progress} onOpened={() => setPhase('entering')} />
      )}
    </main>
  )
}

export default App

const sessionKey = 'noma:hero-intro'

export function shouldShowIntro(replay = false) {
  if (replay) return true
  try {
    return sessionStorage.getItem(sessionKey) !== 'seen'
  } catch {
    return true
  }
}

export function rememberIntro() {
  try {
    sessionStorage.setItem(sessionKey, 'seen')
  } catch {
    // Storage may be disabled in private browsing.
  }
}

export function bufferedFraction(video: HTMLVideoElement) {
  if (!Number.isFinite(video.duration) || video.duration <= 0) return 0
  const ranges = video.buffered
  let seconds = 0
  for (let i = 0; i < ranges.length; i++) {
    seconds += ranges.end(i) - ranges.start(i)
  }
  return Math.min(1, seconds / video.duration)
}

// One shared player loads and displays the movie. The displayed number may
// trail a fast load but never advances beyond the observed readiness.
export function trackHero(
  video: HTMLVideoElement,
  update: (value: number) => void,
  done: () => void,
) {
  const poster = new Image()
  poster.src = video.poster
  const graphics = [
    poster,
    ...document.querySelectorAll<HTMLImageElement>(
      '.hero__menu img, .preloader__mask, .intro__stone',
    ),
  ]
  let fontsReady = false
  let graphicsReady = false
  void document.fonts.load('400 1em "Sk-Modernist"').then(
    () => {
      fontsReady = true
    },
    () => {
      fontsReady = true
    },
  )
  void Promise.allSettled(graphics.map((image) => image.decode())).then(() => {
    graphicsReady = true
  })

  const duration = 2000
  const zeroHold = 280
  const start = performance.now()
  let last = start
  let displayed = 0
  let readyAt = 0
  let frame = 0
  let stopped = false

  function stop() {
    stopped = true
    cancelAnimationFrame(frame)
  }
  function finish() {
    stop()
    // Под прелоадером видео может догнать край буфера. Начинаем показ
    // с уже загруженного начала, пока браузер докачивает остаток.
    if (
      !video.error &&
      video.currentTime > 0 &&
      video.buffered.length &&
      video.buffered.start(0) < 0.05 &&
      bufferedFraction(video) < 0.999
    )
      video.currentTime = 0
    done()
  }

  function tick(now: number) {
    if (stopped) return
    const elapsed = now - start
    const hasFrame = video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA
    const playable = video.readyState >= HTMLMediaElement.HAVE_ENOUGH_DATA
    if (!playable) readyAt = 0
    else if (!readyAt) readyAt = now
    const buffered = bufferedFraction(video)
    // Some engines stop prefetching once they can play through without stalling.
    const movieReady =
      hasFrame && (buffered >= 0.999 || (playable && now - readyAt >= 1000))
    const assets =
      Number(fontsReady) +
      Number(graphicsReady) +
      Number(document.readyState === 'complete')
    const target =
      movieReady && assets === 3
        ? 100
        : Math.min(99, assets * 5 + 85 * buffered)
    const dt = Math.max(0, Math.min(100, now - last))
    last = now
    // Keep 0 visible while it fades in. The opening begins on the first
    // frame at 2 s, provided the actual resources are ready.
    const fraction = Math.max(
      0,
      Math.min(1, (elapsed - zeroHold) / (duration - zeroHold)),
    )
    const paced = fraction === 1 ? 100 : 100 * fraction * (1.4 - 0.4 * fraction)
    const next = Math.min(target, paced, displayed + dt * 0.2)
    if (Math.floor(next) > Math.floor(displayed)) update(Math.floor(next))
    displayed = Math.max(displayed, next)
    if (elapsed >= duration && displayed >= 100) {
      finish()
    } else if ((video.error && elapsed >= duration) || elapsed >= 20000) {
      // A blocked video must not trap the visitor behind the mask.
      finish()
    } else {
      frame = requestAnimationFrame(tick)
    }
  }
  frame = requestAnimationFrame(tick)
  return stop
}

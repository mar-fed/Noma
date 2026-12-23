import Lenis from 'lenis'
import 'lenis/dist/lenis.css'

export const scrollDefaults = { lerp: 0.07, wheelMultiplier: 1 }

export function bindSmoothScroll(settings = scrollDefaults) {
  const root = document.documentElement
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const touch = matchMedia('(pointer: coarse)')
  let lenis: Lenis | undefined

  function syncMenu() {
    if (document.hidden || root.style.overflow === 'hidden') lenis?.stop()
    else lenis?.start()
  }

  function syncMotion() {
    lenis?.destroy()
    lenis = undefined
    // Даже при syncTouch: false Lenis ставит блокирующий touchmove на окно.
    if (reduced.matches || touch.matches) return

    lenis = new Lenis({
      autoRaf: true,
      virtualScroll: ({ event }) => !event.defaultPrevented,
      ...settings,
      syncTouch: false,
      // В открытом меню оставляем собственную прокрутку панели.
      prevent: (node) =>
        root.style.overflow === 'hidden' &&
        node.classList.contains('hero__menu'),
    })
    syncMenu()
  }

  const observer = new MutationObserver(syncMenu)
  observer.observe(root, { attributes: true, attributeFilter: ['style'] })
  touch.addEventListener('change', syncMotion)
  reduced.addEventListener('change', syncMotion)
  document.addEventListener('visibilitychange', syncMenu)
  syncMotion()
  return () => {
    observer.disconnect()
    document.removeEventListener('visibilitychange', syncMenu)
    touch.removeEventListener('change', syncMotion)
    reduced.removeEventListener('change', syncMotion)
    lenis?.destroy()
  }
}

export function jumpToSection(section: HTMLElement) {
  const lenis = Lenis.get(document.documentElement)
  if (lenis) lenis.scrollTo(section, { immediate: true })
  else section.scrollIntoView({ behavior: 'instant' })
}

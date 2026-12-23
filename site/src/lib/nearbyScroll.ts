// Подключаем расчёты чуть раньше появления секции. При выходе делаем
// последний замер, чтобы сохранить верное состояние при обратном скролле.
export function nearbyScroll(section: HTMLElement, update: () => void) {
  const observer = new IntersectionObserver(
    (entries) => {
      if (entries[entries.length - 1].isIntersecting)
        window.addEventListener('scroll', update, { passive: true })
      else window.removeEventListener('scroll', update)
      update()
    },
    { rootMargin: '75% 0px' },
  )
  observer.observe(section)
  return () => {
    observer.disconnect()
    window.removeEventListener('scroll', update)
  }
}

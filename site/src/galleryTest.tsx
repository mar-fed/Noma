import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import Gallery from './components/Gallery'
import { bindSmoothScroll, jumpToSection } from './lib/smoothScroll'
import './galleryTest.css'

export default function GalleryTest() {
  const [adaptive, setAdaptive] = useState(true)
  const [duration, setDuration] = useState(1200)
  useEffect(() => bindSmoothScroll(), [])
  return (
    <>
      <div
        className="gallery-test-controls"
        role="group"
        aria-label="Скорость появления текста"
      >
        <button aria-pressed={!adaptive} onClick={() => setAdaptive(false)}>
          Обычная
        </button>
        <button aria-pressed={adaptive} onClick={() => setAdaptive(true)}>
          Адаптивная
        </button>
        <span title="Длительность выезда текста">
          {((adaptive ? duration : 1200) / 1000).toFixed(2).replace('.', ',')} с
        </span>
        <button
          aria-label="К первой работе"
          title="К первой работе"
          onClick={() => jumpToSection(document.getElementById('gallery')!)}
        >
          ↑
        </button>
      </div>
      <main lang="en">
        <Gallery adaptive={adaptive} onDuration={setDuration} />
      </main>
    </>
  )
}
createRoot(document.getElementById('root')!).render(<GalleryTest />)

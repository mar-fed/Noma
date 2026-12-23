import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './components/About.css'
import PageBackground from './components/PageBackground'
import LiquidMarble from './components/LiquidMarble'
import LiquidScenes from './components/LiquidScenes'
import { bindSmoothScroll, jumpToSection } from './lib/smoothScroll'

export default function Comparison() {
  const [direct, setDirect] = useState(location.search === '?direct')
  useEffect(() => bindSmoothScroll(), [])

  return (
    <>
      <div id="compare" role="group" aria-label="Прокрутка Liquid Marble">
        <button aria-pressed={!direct} onClick={() => setDirect(false)}>
          A · Текущий
        </button>
        <button aria-pressed={direct} onClick={() => setDirect(true)}>
          B · Новый
        </button>
        <button
          onClick={() =>
            jumpToSection(document.getElementById('liquid-marble')!)
          }
        >
          В начало ↑
        </button>
      </div>
      <main data-intro="ready" lang="en">
        <PageBackground />
        <LiquidMarble />
        <LiquidScenes direct={direct} />
      </main>
    </>
  )
}

createRoot(document.getElementById('root')!).render(<Comparison />)

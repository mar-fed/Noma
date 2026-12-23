import { useEffect, useRef } from 'react'
import relief from '../assets/resume/relief.webp'
import mobileRelief from '../assets/resume/relief-mobile.webp'
import scagliola from '../assets/resume/scagliola-desktop.webp'
import scagliolaMobile from '../assets/resume/scagliola-mobile.webp'
import liquidMarble from '../assets/resume/liquid-marble-desktop.webp'
import liquidMarbleMobile from '../assets/resume/liquid-marble-mobile.webp'
import grain from '../assets/resume/grain.webp'
import { bindRelief } from './resumeMotion'
import './MaterialResume.css'

const materials = {
  marmorino: {
    title: 'Marmorino',
    lines: [
      'Reveals the form of the sculpture',
      'using thin layers of plaster',
    ],
    number: '01',
    sources: { relief, mobileRelief, grain, tabletAnchor: 0.54875 },
  },
  scagliola: {
    title: 'Scagliola',
    lines: ['Shapes volume and marble veins', 'from within.'],
    number: '02',
    sources: {
      relief: scagliola,
      mobileRelief: scagliolaMobile,
      grain,
      tabletAnchor: 0.5,
    },
  },
  'liquid-marble': {
    title: 'Liquid Marble',
    lines: [
      'A new material where movement takes',
      'shape and every pattern is unique.',
    ],
    number: '03',
    sources: {
      relief: liquidMarble,
      mobileRelief: liquidMarbleMobile,
      grain,
      tabletAnchor: 0.5,
    },
  },
}

function Line({ children }: { children: string }) {
  return (
    <span className="resume-line">
      <span>{children}</span>
    </span>
  )
}

export default function MaterialResume({
  material,
}: {
  material: keyof typeof materials
}) {
  const { title, lines, number, sources } = materials[material]
  const section = useRef<HTMLElement>(null)
  useEffect(() => bindRelief(section.current!, sources), [sources])

  return (
    <section
      ref={section}
      id={`${material}-resume`}
      className={`material-resume ${material}-resume`}
      aria-label={title}
    >
      <span className="resume-radius" aria-hidden="true" />
      <canvas aria-hidden="true" />
      <div className="resume-copy">
        <Line>{title}</Line>
        <p>
          <Line>{lines[0]}</Line> <Line>{lines[1]}</Line>
        </p>
        <Line>{number}</Line>
      </div>
    </section>
  )
}

import { useEffect, useRef } from 'react'
import relief from '../assets/resume/relief.webp'
import mobileRelief from '../assets/resume/relief-mobile.webp'
import grain from '../assets/resume/grain.webp'
import { bindRelief } from './resumeMotion'
import './MarmorinoResume.css'

function Line({ children }: { children: string }) {
  return (
    <span className="resume-line">
      <span>{children}</span>
    </span>
  )
}

export default function MarmorinoResume() {
  const section = useRef<HTMLElement>(null)
  useEffect(
    () => bindRelief(section.current!, { relief, mobileRelief, grain }),
    [],
  )

  return (
    <section ref={section} className="marmorino-resume" aria-label="Marmorino">
      <span className="resume-radius" aria-hidden="true" />
      <canvas aria-hidden="true" />
      <div className="resume-copy">
        <Line>Marmorino</Line>
        <p>
          <Line>Reveals the form of the sculpture</Line>{' '}
          <Line>using thin layers of plaster</Line>
        </p>
        <Line>01</Line>
      </div>
    </section>
  )
}

import contours from '../assets/background/contours.json'
import './PageBackground.css'

// На телефоне оставляем концы линий за пределами видимой области.
const layouts = [
  {
    name: 'mobile',
    viewBox: '0 0 390 660',
    transform: 'translate(-35 692) rotate(-90)',
    width: 0.412341,
  },
  {
    name: 'tablet',
    viewBox: '0 0 768 1024',
    transform: 'translate(-41.365 1633.188) rotate(-90)',
    width: 0.729673,
  },
  {
    name: 'desktop',
    viewBox: '0 0 1920 1080',
    transform: 'translate(-45.5 -42.5)',
    width: 1,
  },
] as const

// По четыре линии на период. Сдвиг в четверть цикла не даёт всей группе исчезнуть.
const timings = [
  [9, 0],
  [9.4, 0.06],
  [8.6, 0.12],
  [9, 0.25],
  [9.4, 0.31],
  [8.6, 0.37],
  [9, 0.5],
  [9.4, 0.56],
  [8.6, 0.62],
  [9, 0.75],
  [9.4, 0.81],
  [8.6, 0.87],
]

// На узких экранах контуры 0/1, 5/6 и 10/11 проходят через одни и те же
// края. Сдвиг на полцикла сохраняет там рисунок при стирании соседней линии.
const portraitTimings = [
  [9, 0],
  [9, 0.5],
  [8.6, 0.12],
  [9, 0.25],
  [9.4, 0.31],
  [9.4, 0.06],
  [9.4, 0.56],
  [9.4, 0.81],
  [8.6, 0.62],
  [9, 0.75],
  [8.6, 0.37],
  [8.6, 0.87],
]

function animationStyles(values: number[][]) {
  return values.map(([duration, phase]) => ({
    animationDuration: `${duration}s`,
    animationDelay: `${-duration * phase}s`,
  }))
}

const desktopMotion = animationStyles(timings)
const portraitMotion = animationStyles(portraitTimings)

export default function PageBackground() {
  return (
    <div className="page-background" aria-hidden="true">
      {layouts.map(({ name, viewBox, transform, width }) => (
        <svg
          key={name}
          className={`page-background__${name}`}
          viewBox={viewBox}
          preserveAspectRatio="none"
        >
          <g transform={transform} strokeWidth={width}>
            {contours[name].map((d, index) => (
              <path
                key={d}
                d={d}
                pathLength={1}
                style={
                  name === 'desktop'
                    ? desktopMotion[index]
                    : portraitMotion[index]
                }
              />
            ))}
          </g>
        </svg>
      ))}
    </div>
  )
}

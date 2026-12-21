import './PhotoMask.css'

// Координаты в макете миниатюры 172 × 250.
const drops = [
  [85, 124, 94],
  [23, 48, 68],
  [140, 54, 76],
  [35, 212, 77],
  [147, 205, 73],
  [92, 22, 58],
]

export default function PhotoMask({
  id,
  aspect,
}: {
  id: string
  aspect?: number
}) {
  // В маске HTML-изображения единицы по X и Y зависят от сторон рамки.
  // Длинная сторона всегда 250, короткая пропорциональна фотографии.
  // На горизонтальных снимках поворачиваем расположение пятен.
  const landscape = aspect !== undefined && aspect > 1
  const short = aspect === undefined ? 172 : 250 * Math.min(aspect, 1 / aspect)
  const width = landscape ? 250 : short
  const height = landscape ? short : 250
  const radiusScale = Math.max(1, short / 172)
  const relative = aspect !== undefined
  return (
    <defs>
      {/* По 3 радиуса размытия с краёв. Не растягиваем буфер фильтра
          до двойной ширины всех пятен на полноэкранной фотографии. */}
      <filter
        id={id + '-blend'}
        filterUnits="userSpaceOnUse"
        x="-24"
        y="-24"
        width={width + 48}
        height={height + 48}
        colorInterpolationFilters="sRGB"
      >
        <feGaussianBlur stdDeviation="8" />
        <feColorMatrix
          type="matrix"
          values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 24 -10"
        />
      </filter>
      <mask
        id={id + '-reveal'}
        maskUnits={relative ? 'objectBoundingBox' : 'userSpaceOnUse'}
        maskContentUnits={relative ? 'objectBoundingBox' : 'userSpaceOnUse'}
        x="0"
        y="0"
        width={relative ? 1 : 172}
        height={relative ? 1 : 250}
      >
        <g
          transform={
            relative ? 'scale(' + 1 / width + ' ' + 1 / height + ')' : undefined
          }
        >
          <g filter={`url(#${id}-blend)`} fill="white">
            {drops.map(([x, y, r], i) => (
              <circle
                key={x}
                cx={landscape ? y : (x * short) / 172}
                cy={landscape ? ((172 - x) * short) / 172 : y}
                r={r * radiusScale}
                style={{ animationDelay: i * 150 + 'ms' }}
              />
            ))}
          </g>
        </g>
      </mask>
    </defs>
  )
}

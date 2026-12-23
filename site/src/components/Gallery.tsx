import { useLayoutEffect, useRef } from 'react'
import PhotoMask from './PhotoMask'
import { bindDepthGallery } from './galleryMotion'
import { watchTitles } from './galleryTitles'
import './Gallery.css'

const assets = import.meta.glob('../assets/gallery/*.webp', {
  eager: true,
  import: 'default',
}) as Record<string, string>

const works = [
  ['quiet', 'Quiet Leap', 'liquid marble', 300],
  ['energy', 'Energy of life', 'marmorino', 327],
  ['wild', 'Wild Poise', 'scagliola', 273],
  ['rhythm', 'One Rhythm', 'marmorino', 341],
] as const

export default function Gallery({
  adaptive = true,
  onDuration,
}: {
  adaptive?: boolean
  onDuration?: (ms: number) => void
}) {
  const root = useRef<HTMLElement>(null)
  useLayoutEffect(() => bindDepthGallery(root.current!), [])
  useLayoutEffect(() => {
    if (adaptive) return watchTitles(root.current!, onDuration)
  }, [adaptive, onDuration])
  return (
    <section
      id="gallery"
      className="depth-gallery"
      aria-label="Gallery"
      ref={root}
    >
      <div className="depth-pin">
        <canvas aria-hidden="true" />
        <svg width="0" height="0" aria-hidden="true">
          <PhotoMask id="gallery-first" aspect={666 / 826} />
        </svg>
        {works.map(([key, title, technique, titleWidth]) => {
          const file = (suffix: string | number) =>
            assets[`../assets/gallery/${key}-${suffix}.webp`]
          return (
            <article key={key} className="depth-slide">
              <picture className="depth-backdrop">
                <source
                  media="(width < 48rem) and (orientation: portrait)"
                  srcSet={file('bg-mobile')}
                />
                <source
                  media="(width < 64rem), (aspect-ratio <= 6/5), (pointer: coarse) and (max-width: 85.375rem)"
                  srcSet={file('bg-tablet')}
                />
                <img loading="lazy" decoding="async" alt="" src={file('bg')} />
              </picture>
              <div className="depth-work">
                <h3 style={{ width: `${titleWidth / 68}em` }}>
                  <span>{title}</span>
                </h3>
                <div className="depth-frame">
                  <img
                    className="depth-photo"
                    alt=""
                    src={file(900)}
                    srcSet={`${file(540)} 540w, ${file(900)} 900w, ${file(1472)} 1472w`}
                    sizes="(max-width: 767px) 65vw, (max-width: 1023px) 48vw, 35vw"
                    loading="lazy"
                    decoding="async"
                  />
                </div>
              </div>
              <dl>
                {[
                  ['technique', technique],
                  ['creation date', '21st century'],
                  ['collection', 'private collection'],
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt>
                      <span>{label}</span>
                    </dt>
                    <dd>
                      <span>{value}</span>
                    </dd>
                  </div>
                ))}
              </dl>
            </article>
          )
        })}
      </div>
    </section>
  )
}

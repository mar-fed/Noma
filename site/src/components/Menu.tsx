import { useEffect, useRef, useState } from 'react'
import logo from '../assets/menu-logo.svg'
import marmorino from '../assets/menu/marmorino.webp'
import scagliola from '../assets/menu/scagliola.webp'
import liquidMarble from '../assets/menu/liquid-marble.webp'
import gallery from '../assets/menu/gallery.webp'
import MenuIcon from './MenuIcon'
import './Menu.css'

const sections = [
  { id: 'marmorino', label: 'Marmorino', image: marmorino },
  { id: 'scagliola', label: 'Scagliola', image: scagliola },
  { id: 'liquid-marble', label: 'Liquid Marble', image: liquidMarble },
  { id: 'gallery', label: 'Gallery', image: gallery },
]
type Section = (typeof sections)[number]

function currentSection() {
  const middle = window.innerHeight / 2
  for (const [id, material] of [
    ['about-scagliola', 'scagliola'],
    ['scagliola-resume', 'scagliola'],
    ['liquid-marble-mask', 'liquid-marble'],
    ['liquid-marble-resume', 'liquid-marble'],
    ['final-thought', 'gallery'],
  ]) {
    const process = document.getElementById(id)?.getBoundingClientRect()
    if (process && process.top <= middle && process.bottom > middle)
      return sections.find((section) => section.id === material)!
  }
  return (
    sections.find(({ id }) => {
      const bounds = document.getElementById(id)?.getBoundingClientRect()
      return bounds && bounds.top <= middle && bounds.bottom > middle
    }) ?? sections[0]
  )
}

function canHover() {
  return matchMedia('(min-width: 64rem) and (hover: hover) and (pointer: fine)')
    .matches
}

export default function Menu({ onEntered }: { onEntered?: () => void }) {
  const panel = useRef<HTMLElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  const resetTimer = useRef<number | undefined>(undefined)
  const [active, setActive] = useState<Section | null>(null)
  const [preview, setPreview] = useState<Section | null>(null)
  const [pending, setPending] = useState<Section | null>(null)
  const [open, setOpen] = useState(false)
  const displayed = pending ?? preview ?? active

  function showPreview(section: Section) {
    window.clearTimeout(resetTimer.current)
    setPreview(section)
  }

  function resetPreview() {
    // Allow the pointer to cross the gaps between staggered links.
    window.clearTimeout(resetTimer.current)
    resetTimer.current = window.setTimeout(() => setPreview(null), 120)
  }

  function close() {
    window.clearTimeout(resetTimer.current)
    setOpen(false)
  }

  function toggleMenu() {
    if (open) {
      close()
    } else {
      setPreview(null)
      setPending(null)
      setActive(currentSection())
      setOpen(true)
    }
  }

  function navigate(id: string) {
    close()
    toggle.current?.focus({ preventScroll: true })
    document.getElementById(id)?.scrollIntoView({
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'instant'
        : 'smooth',
    })
  }

  useEffect(() => {
    if (!open || !pending) return
    const timer = window.setTimeout(() => navigate(pending.id), 320)
    return () => window.clearTimeout(timer)
  }, [open, pending])

  useEffect(() => {
    if (!open) return
    const root = document.documentElement
    const overflow = root.style.overflow
    root.style.overflow = 'hidden'
    function outside(event: PointerEvent) {
      if (!panel.current?.contains(event.target as Node)) close()
    }
    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        close()
        toggle.current?.focus()
      }
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => {
      window.clearTimeout(resetTimer.current)
      root.style.overflow = overflow
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [open])

  return (
    <header
      ref={panel}
      className="hero__menu"
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget) onEntered?.()
      }}
      onBlur={(event) => {
        if (
          event.relatedTarget &&
          !event.currentTarget.contains(event.relatedTarget)
        )
          close()
      }}
    >
      <div className="menu-bar">
        <a
          href="#hero"
          onClick={(event) => {
            event.preventDefault()
            navigate('hero')
          }}
        >
          <img src={logo} alt="Noma" width="97" height="20" />
        </a>
        <button
          ref={toggle}
          type="button"
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          aria-controls="main-navigation"
          onClick={toggleMenu}
        >
          <MenuIcon />
        </button>
      </div>
      <div
        className="menu-reveal"
        data-open={open}
        onTransitionEnd={(event) => {
          if (event.target !== event.currentTarget || open) return
          setActive(null)
          setPreview(null)
          setPending(null)
        }}
      >
        <nav id="main-navigation" inert={!open} aria-label="Main">
          {displayed && (
            <>
              <div className="menu-links">
                {sections.map((section) => (
                  <a
                    key={section.id}
                    href={'#' + section.id}
                    onPointerEnter={(event) => {
                      if (event.pointerType === 'mouse' && canHover())
                        showPreview(section)
                    }}
                    onPointerLeave={resetPreview}
                    onFocus={(event) => {
                      if (event.target.matches(':focus-visible') && canHover())
                        showPreview(section)
                    }}
                    onBlur={() => {
                      if (open) setPreview(null)
                    }}
                    onClick={(event) => {
                      event.preventDefault()
                      if (
                        canHover() &&
                        !(
                          event.nativeEvent instanceof PointerEvent &&
                          event.nativeEvent.pointerType === 'touch'
                        )
                      )
                        navigate(section.id)
                      else setPending(section)
                    }}
                  >
                    {section.label}
                  </a>
                ))}
              </div>
              <a
                className="menu-art"
                href={'#' + displayed.id}
                aria-label={displayed.label}
                onClick={(event) => {
                  event.preventDefault()
                  navigate(displayed.id)
                }}
              >
                <span className="menu-art__slide">
                  {sections.map((section) => (
                    <span
                      key={section.id}
                      data-visible={section === displayed}
                      data-art={section.id}
                    >
                      <img src={section.image} alt="" />
                    </span>
                  ))}
                </span>
              </a>
            </>
          )}
        </nav>
      </div>
    </header>
  )
}

import { useEffect, useRef } from 'react'
import { HIGHLIGHTS } from '../data/building'
import { EXPLORE_STOPS } from '../data/project'
import { useStore } from '../lib/store'
import { scrollToShot } from '../lib/story'

/** Drawing-style leader lines; the camera rig positions them every frame. */
export function Leaders() {
  return (
    <svg aria-hidden className="pointer-events-none fixed inset-0 z-[2] h-full w-full">
      {Object.keys(HIGHLIGHTS).map((id) => (
        <g key={id} id={`leader-${id}`} style={{ opacity: 0 }}>
          <polyline fill="none" stroke="#fdf8ec" strokeWidth="1.5" style={{ filter: 'drop-shadow(0 0 2px rgb(0 0 0 / .55))' }} />
          <circle r="4" fill="#8c6a43" stroke="#fdf8ec" strokeWidth="1.5" />
          <circle r="11" fill="none" stroke="#fdf8ec" strokeWidth="1" />
        </g>
      ))}
    </svg>
  )
}

/** Shows where on the building the tour currently is, from the top down. */
export function LevelGauge() {
  const active = useStore((s) => s.activeShot)
  if (!active.startsWith('ex-')) return null
  return (
    <div className="glass fixed bottom-5 left-1/2 z-10 hidden -translate-x-1/2 items-center gap-4 px-4 py-3 md:flex">
      <ol className="flex flex-col-reverse gap-[3px]" aria-label="Tour stops, bottom to top">
        {EXPLORE_STOPS.map((s) => (
          <li key={s.id}>
            <button onClick={() => scrollToShot(s.id)} aria-label={s.title} aria-current={s.id === active ? 'step' : undefined} className="group block py-[1px]">
              <span className="block h-[6px] w-12 bg-oak/20 group-hover:bg-oak/45 group-aria-[current]:bg-bronze" />
            </button>
          </li>
        ))}
      </ol>
      <p className="text-xs leading-snug">
        <strong className="block font-semibold text-oak">{EXPLORE_STOPS.find((s) => s.id === active)?.where}</strong>
        <span className="text-stone">Illustrative massing</span>
      </p>
    </div>
  )
}

export function HoverTip() {
  const floor = useStore((s) => s.hoverFloor)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const last = { x: -999, y: -999 }
    const place = () => ref.current && (ref.current.style.transform = `translate(${last.x + 16}px, ${last.y + 18}px)`)
    const move = (e: PointerEvent) => {
      last.x = e.clientX
      last.y = e.clientY
      place()
    }
    window.addEventListener('pointermove', move, { passive: true })
    return () => window.removeEventListener('pointermove', move)
  }, [])
  useEffect(() => {
    document.body.style.cursor = floor ? 'pointer' : ''
  }, [floor])
  return (
    <div ref={ref} className="pointer-events-none fixed top-0 left-0 z-30">
      {floor && <div className="tag"><strong>Look inside</strong><span>Select this level</span></div>}
    </div>
  )
}

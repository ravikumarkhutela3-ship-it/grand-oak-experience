import { Menu, Pause, Play, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useStore } from '../lib/store'
import { scrollToShot } from '../lib/story'

const NAV = [
  { label: 'Building', shot: 'ex-entrance', match: 'ex-' },
  { label: 'Apartment', shot: 'apt-living', match: 'apt-' },
  { label: 'Lifestyle', shot: 'am-landscape', match: 'am-' },
  { label: 'Overview', shot: 'overview', match: 'overview' },
  { label: 'Floor plans', shot: 'plans', match: 'plans' },
  { label: 'Location', shot: 'location', match: 'location' },
]

export function Header() {
  const active = useStore((s) => s.activeShot)
  const reduced = useStore((s) => s.reducedMotion)
  const [open, setOpen] = useState(false)
  const solid = active !== 'hero' || open

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [])

  const go = (shot: string) => {
    setOpen(false)
    scrollToShot(shot)
  }

  return (
    <header className={`fixed inset-x-0 top-0 z-20 transition-colors duration-300 ${solid ? 'bg-limewash/85 shadow-[0_1px_0_rgb(36_39_42/.09)] backdrop-blur-xl' : ''}`}>
      <div className="shell flex h-16 items-center gap-3">
        <button onClick={() => go('hero')} className="mr-auto text-left leading-none">
          <span className="font-display block text-[1.35rem] text-oak">Grand Oak</span>
          <span className="mt-1 block text-[0.68rem] text-charcoal/75">Concept prototype</span>
        </button>
        <nav aria-label="Sections" className="hidden items-center lg:flex">
          {NAV.map((n) => (
            <button key={n.shot} onClick={() => go(n.shot)} aria-current={active.startsWith(n.match) ? 'true' : undefined} className="border-b border-transparent px-2.5 py-2 text-[0.86rem] hover:border-bronze/50 aria-[current]:border-bronze aria-[current]:text-oak xl:px-3.5">
              {n.label}
            </button>
          ))}
        </nav>
        <button
          onClick={() => useStore.getState().set({ reducedMotion: !reduced })}
          className="grid size-11 place-items-center rounded-full hover:bg-white/50"
          aria-label={reduced ? 'Turn motion on' : 'Reduce motion'}
          title={reduced ? 'Turn motion on' : 'Reduce motion'}
        >
          {reduced ? <Play size={17} /> : <Pause size={17} />}
        </button>
        <button className="btn btn-solid !min-h-10" onClick={() => go('enquire')}>Enquire</button>
        <button className="grid size-11 place-items-center lg:hidden" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Menu">
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>
      {open && (
        <nav aria-label="Sections" className="shell grid grid-cols-2 gap-1 pb-4 lg:hidden">
          {NAV.map((n) => (
            <button key={n.shot} onClick={() => go(n.shot)} className="min-h-12 border-t border-charcoal/10 text-left font-display text-xl text-oak">
              {n.label}
            </button>
          ))}
        </nav>
      )}
    </header>
  )
}

import { DoorOpen } from 'lucide-react'
import { EXPLORE_STOPS } from '../data/project'
import { useStore } from '../lib/store'
import { scrollToShot } from '../lib/story'

export function Explore() {
  const webgl = useStore((s) => s.webgl)
  return (
    <section aria-label="Explore the building">
      {EXPLORE_STOPS.map((s, i) => (
        <div key={s.id} data-shot={s.id} className={`shell flex h-[115svh] items-center max-md:items-end max-md:pb-[calc(7.5svh+1rem)] ${s.side === 'right' ? 'md:justify-end' : ''}`}>
          <article data-card={s.id} className="glass w-full max-w-[25rem] border-t-2 !border-t-bronze p-5 md:p-8">
            {i === 0 && <p className="note mb-3">A tour in six stops. The titles are concept themes, not project specifications.</p>}
            <h2 className="text-[clamp(1.85rem,3.2vw,2.9rem)] leading-[1.05] text-oak">{s.title}</h2>
            <p className="mt-3 text-[0.97rem] leading-relaxed">{s.body}</p>
            <div className="mt-4 flex items-center justify-between gap-3 border-t border-charcoal/12 pt-3">
              <span className="note">{s.where}<br />Concept label</span>
              {s.id === 'ex-balcony' ? (
                <button className="btn btn-solid" onClick={() => scrollToShot('apt-living')}><DoorOpen size={17} /> Step inside</button>
              ) : (
                webgl && s.id !== 'ex-cars' && <span className="note hidden max-w-[10rem] text-right md:block">Select any level of the building to look inside</span>
              )}
            </div>
          </article>
        </div>
      ))}
    </section>
  )
}

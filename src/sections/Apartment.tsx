import { ArrowDown, ArrowUp, Building2, Info, LayoutGrid, Sofa } from 'lucide-react'
import { FloorPlanSVG } from '../components/FloorPlanSVG'
import { B } from '../data/building'
import { APARTMENT_ROOMS, LAYOUTS } from '../data/layouts'
import { useStore, type ApartmentView } from '../lib/store'
import { scrollToShot } from '../lib/story'

const VIEWS: { id: ApartmentView; label: string; icon: typeof Sofa }[] = [
  { id: 'exterior', label: 'Exterior', icon: Building2 },
  { id: 'interior', label: 'Interior', icon: Sofa },
  { id: 'plan', label: 'Floor plan', icon: LayoutGrid },
]

function Panel() {
  const active = useStore((s) => s.activeShot)
  const view = useStore((s) => s.aptView)
  const roomId = useStore((s) => s.aptRoom)
  const floor = useStore((s) => s.floor)
  const hotspot = useStore((s) => s.hotspot)
  const webgl = useStore((s) => s.webgl)
  const set = useStore((s) => s.set)
  const approach = active === 'apt-approach'
  const room = APARTMENT_ROOMS.find((r) => r.id === roomId)!
  const info = LAYOUTS.a.hotspots.find((h) => h.id === hotspot)

  const choose = (v: ApartmentView) => {
    if (approach) scrollToShot('apt-living')
    set({ aptView: v, hotspot: null })
  }

  const title = approach ? 'Come inside' : view === 'exterior' ? 'Where this home sits' : view === 'plan' ? 'Seen from above' : room.title
  const body = approach
    ? 'The tour now moves through the balcony glass and into a sample apartment.'
    : view === 'exterior'
      ? 'The glowing section marks the sample home on the illustrative building. Move it to another level.'
      : view === 'plan'
        ? 'The same sample apartment as a cut-away plan, with every room named.'
        : room.body

  return (
    <div className="glass w-full max-w-[25rem] p-4 md:p-7">
      <div className="seg" role="group" aria-label="Apartment view">
        {VIEWS.map((v) => (
          <button key={v.id} aria-pressed={!approach && view === v.id} onClick={() => choose(v.id)} disabled={!webgl && v.id === 'exterior'}>
            <v.icon size={15} /> {v.label}
          </button>
        ))}
      </div>
      <h2 className="mt-3 text-[clamp(1.6rem,3.2vw,2.9rem)] leading-[1.05] text-oak md:mt-6">{title}</h2>
      <p className="mt-2 text-sm leading-relaxed md:mt-3 md:text-[0.97rem]">{body}</p>

      {!approach && view === 'interior' && (
        <>
          <div className="no-scrollbar -mx-1 mt-3 flex gap-1.5 overflow-x-auto px-1 py-1 md:mt-5 md:flex-wrap" role="group" aria-label="Rooms">
            {APARTMENT_ROOMS.map((r) => (
              <button key={r.id} aria-pressed={r.id === roomId} onClick={() => { scrollToShot(`apt-${r.id}`); set({ aptRoom: r.id, hotspot: null }) }} className="btn btn-line !min-h-10 shrink-0 !border-oak/30 !px-3 !text-[0.82rem]">
                {r.title}
              </button>
            ))}
          </div>
          {webgl && (
            <div className="mt-2 flex gap-2.5 border-t border-charcoal/12 pt-2.5 md:mt-4 md:min-h-[5.2rem] md:pt-4" aria-live="polite">
              <Info size={17} className="mt-0.5 shrink-0 text-bronze-deep" />
              {info ? (
                <p className="text-sm leading-snug"><strong className="block text-oak">{info.title}</strong>{info.body}</p>
              ) : (
                <p className="note">Hover or tap a round marker in the room to read about it. Drag sideways to turn the view.</p>
              )}
            </div>
          )}
        </>
      )}

      {!approach && view === 'exterior' && (
        <div className="mt-4 flex gap-2">
          <button className="btn btn-line flex-1" disabled={floor >= B.floors} onClick={() => set({ floor: floor + 1 })}><ArrowUp size={16} /> Level up</button>
          <button className="btn btn-line flex-1" disabled={floor <= 1} onClick={() => set({ floor: floor - 1 })}><ArrowDown size={16} /> Level down</button>
        </div>
      )}
      <p className="note mt-2 md:mt-4">Illustrative apartment. Approved plans, finishes and renders are still to be supplied.</p>
    </div>
  )
}

export function ApartmentSection() {
  const webgl = useStore((s) => s.webgl)
  const roomIds = ['approach', ...APARTMENT_ROOMS.map((r) => r.id)]
  return (
    <section id="apartment" aria-label="Apartment interior" className="relative">
      <div className="shell sticky top-0 z-10 flex h-[100svh] items-end gap-8 pb-3 md:items-center md:pt-16 md:pb-0">
        <Panel />
        {!webgl && (
          <div className="glass absolute inset-x-4 top-20 p-3 md:static md:flex-1">
            <FloorPlanSVG layout={LAYOUTS.a} className="max-h-[32svh] w-full md:max-h-[70svh]" />
          </div>
        )}
      </div>
      <div className="-mt-[100svh]">
        {roomIds.map((id) => <div key={id} data-shot={`apt-${id}`} className="h-[100svh]" />)}
      </div>
    </section>
  )
}

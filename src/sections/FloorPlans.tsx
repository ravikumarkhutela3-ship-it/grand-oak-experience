import { Box, Square } from 'lucide-react'
import { FloorPlanSVG } from '../components/FloorPlanSVG'
import { LAYOUT_IDS, LAYOUTS } from '../data/layouts'
import { useStore } from '../lib/store'

export function FloorPlans() {
  const id = useStore((s) => s.planLayout)
  const mode = useStore((s) => s.planMode)
  const roomId = useStore((s) => s.planRoom)
  const hotspot = useStore((s) => s.hotspot)
  const webgl = useStore((s) => s.webgl)
  const set = useStore((s) => s.set)
  const layout = LAYOUTS[id]
  const room = layout.rooms.find((r) => r.id === roomId)
  const info = layout.hotspots.find((h) => h.id === hotspot)
  const select = (r: string) => set({ planRoom: r === roomId ? null : r, hotspot: null })

  return (
    <section data-shot="plans" aria-label="Floor plans" className="shell flex min-h-[135svh] items-center py-20">
      <div className="flex w-full flex-col gap-4 md:flex-row-reverse md:items-stretch md:gap-8">
        <div className="relative h-[46svh] min-h-[300px] md:h-[76svh] md:flex-1">
          <div
            className="glass absolute inset-0 !bg-[#fbf8f0] p-2 transition-[opacity,visibility] duration-700 md:p-8"
            style={{ opacity: mode === '2d' ? 1 : 0, visibility: mode === '2d' ? 'visible' : 'hidden' }}
          >
            <FloorPlanSVG layout={layout} selected={roomId} onSelect={select} className="h-full w-full" />
          </div>
          {mode === '3d' && <p className="note absolute bottom-0 left-1/2 -translate-x-1/2 rounded-sm bg-limewash/90 px-3 py-1.5 text-center max-md:w-full">Illustrative 3D sample. Drag sideways to turn.</p>}
        </div>

        <div className="glass !bg-limewash/90 p-5 md:w-[23rem] md:shrink-0 md:self-center md:p-7">
          <h2 className="text-[clamp(1.9rem,3.2vw,2.9rem)] leading-[1.05] text-oak">Floor plans</h2>
          <p className="mt-2 border-l-2 border-bronze pl-3 text-sm leading-snug">Sample layouts for illustration. They are not approved Grand Oak plans.</p>
          <div className="seg mt-4" role="group" aria-label="Sample layout">
            {LAYOUT_IDS.map((l) => (
              <button key={l} aria-pressed={l === id} onClick={() => set({ planLayout: l, planRoom: null, hotspot: null })}>{LAYOUTS[l].name}</button>
            ))}
          </div>
          <div className="seg mt-2" role="group" aria-label="Drawing or model">
            <button aria-pressed={mode === '2d'} onClick={() => set({ planMode: '2d', hotspot: null })}><Square size={15} /> 2D plan</button>
            <button aria-pressed={mode === '3d'} disabled={!webgl} onClick={() => set({ planMode: '3d' })}><Box size={15} /> 3D apartment</button>
          </div>
          <p className="mt-4 text-sm leading-relaxed">{layout.summary}</p>
          <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="Rooms in this layout">
            {layout.rooms.map((r) => (
              <button key={r.id} aria-pressed={r.id === roomId} onClick={() => select(r.id)} className="btn btn-line !min-h-10 !border-oak/30 !px-3 !text-[0.8rem]">{r.name}</button>
            ))}
          </div>
          <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 border-t border-charcoal/12 pt-3 text-sm" aria-live="polite">
            <dt className="text-stone">Selected</dt>
            <dd className="m-0 font-medium">{room?.name ?? 'Whole home'}</dd>
            <dt className="text-stone">Area</dt>
            <dd className="m-0">Shown once verified</dd>
          </dl>
          {mode === '3d' && info && <p className="mt-3 text-sm leading-snug"><strong className="block text-oak">{info.title}</strong>{info.body}</p>}
          {!webgl && <p className="note mt-3">3D is unavailable on this device, so plans are shown in 2D.</p>}
        </div>
      </div>
    </section>
  )
}

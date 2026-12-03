import { Car, Check, Flower2, ShieldCheck, Trophy, Users } from 'lucide-react'
import { AMENITIES } from '../data/project'
import { useStore } from '../lib/store'
import { scrollToShot } from '../lib/story'

const ICONS = [Flower2, Users, Car, ShieldCheck, Trophy]

function Panel() {
  const index = useStore((s) => s.amenity)
  const item = AMENITIES[Math.max(0, index)]
  const choose = (i: number) => {
    scrollToShot(`am-${AMENITIES[i].id}`)
    useStore.getState().set({ amenity: i })
  }
  return (
    <div className="glass w-full max-w-[27rem] p-4 md:p-7">
      <h2 className="text-[clamp(1.6rem,3.2vw,2.9rem)] leading-[1.05] text-oak">Life around the building</h2>
      <p className="mt-2 border-l-2 border-bronze pl-3 text-[0.8rem] leading-snug md:mt-4 md:text-sm">
        Placeholder ideas only. None of these is a confirmed amenity at Grand Oak.
      </p>
      <ul className="no-scrollbar mt-3 flex gap-1.5 overflow-x-auto py-1 md:mt-5 md:block md:overflow-visible md:py-0">
        {AMENITIES.map((a, i) => {
          const Icon = ICONS[i]
          return (
            <li key={a.id} className="shrink-0 md:border-t md:border-charcoal/12">
              <button aria-pressed={i === index} onClick={() => choose(i)} className="flex min-h-11 w-full items-center gap-3 rounded-sm px-3 text-left text-sm font-medium aria-pressed:bg-oak aria-pressed:text-limewash max-md:border max-md:border-oak/30 md:min-h-12 md:text-[0.95rem] md:hover:bg-white/55 md:aria-pressed:hover:bg-oak">
                <Icon size={17} /> {a.title}
              </button>
            </li>
          )
        })}
      </ul>
      <div className="mt-3 md:mt-4 md:min-h-[8.5rem]" aria-live="polite">
        <p className="text-sm leading-relaxed">{item.body}</p>
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[0.8rem] text-stone md:mt-3">
          {item.items.map((t) => <li key={t} className="flex items-center gap-1.5"><Check size={13} className="text-bronze" />{t}</li>)}
        </ul>
      </div>
    </div>
  )
}

export function AmenitiesSection() {
  return (
    <section aria-label="Amenities and lifestyle" className="relative">
      <div className="shell sticky top-0 z-10 flex h-[100svh] items-end pb-3 md:items-center md:pt-16 md:pb-0">
        <Panel />
      </div>
      <div className="-mt-[100svh]">
        {AMENITIES.map((a) => <div key={a.id} data-shot={`am-${a.id}`} className="h-[100svh]" />)}
      </div>
    </section>
  )
}

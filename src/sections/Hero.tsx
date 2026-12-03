import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { MapPin } from 'lucide-react'
import { useRef } from 'react'
import { useStore } from '../lib/store'
import { scrollToShot } from '../lib/story'

export function Hero() {
  const root = useRef<HTMLElement>(null)
  const ready = useStore((s) => s.ready)
  const reduced = useStore((s) => s.reducedMotion)

  useGSAP(
    () => {
      if (reduced) {
        gsap.set('[data-rise]', { clearProps: 'all' })
        return
      }
      if (!ready) {
        gsap.set('[data-rise]', { autoAlpha: 0 })
        return
      }
      gsap.fromTo('[data-rise]', { autoAlpha: 0, y: 28 }, { autoAlpha: 1, y: 0, duration: 1.6, ease: 'power3.out', stagger: 0.28, delay: 0.7 })
      gsap.to('[data-hero]', {
        autoAlpha: 0,
        y: -90,
        ease: 'none',
        scrollTrigger: { trigger: root.current, start: 'top top', end: '55% top', scrub: true },
      })
    },
    { scope: root, dependencies: [ready, reduced], revertOnUpdate: true },
  )

  return (
    <section ref={root} data-shot="hero" className="relative flex h-[100svh] min-h-[560px] flex-col">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[52%] bg-gradient-to-b from-limewash/65 to-transparent" />
      <div data-hero className="shell relative pt-[clamp(4.8rem,10svh,7.5rem)] text-center">
        <h1 data-rise className="text-oak uppercase leading-[0.92] tracking-[0.045em] [font-size:clamp(3.1rem,min(12vw,17svh),11.5rem)]">
          Grand Oak
        </h1>
        <p data-rise className="font-display mt-2 text-[clamp(1.25rem,2.5vw,2.15rem)]">A Place to Call Home.</p>
        <p data-rise className="mt-2 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-sm text-charcoal">
          <span className="flex items-center gap-1.5"><MapPin size={15} className="text-bronze-deep" /> Sector 8, Palwal, Haryana</span>
          <span>by RPS Rudrom</span>
        </p>
      </div>
      <div data-hero className="shell relative mt-auto flex items-end justify-between gap-4 pb-6">
        <div data-rise className="note hidden max-w-[17rem] rounded-sm bg-limewash/85 px-3 py-2 sm:block">
          The building and landscape are an illustrative concept, not approved project renders.
        </div>
        <button data-rise onClick={() => scrollToShot('ex-entrance')} className="pointer-events-auto mx-auto flex items-center gap-3 rounded-sm bg-limewash/85 py-2.5 pr-4 pl-3.5 text-sm font-medium text-oak sm:mx-0">
          <span className="relative block h-8 w-px overflow-hidden bg-oak/25">
            <span className="absolute inset-x-0 top-0 h-1/2 bg-oak" style={{ animation: 'drop 2s ease-in-out infinite' }} />
          </span>
          Scroll to explore
        </button>
      </div>
    </section>
  )
}

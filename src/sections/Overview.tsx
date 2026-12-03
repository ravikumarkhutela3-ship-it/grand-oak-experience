import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { ExternalLink } from 'lucide-react'
import { useRef } from 'react'
import { KNOWN_FACTS, PENDING_FACTS, RERA_PORTAL } from '../data/project'
import { useStore } from '../lib/store'

export function Overview() {
  const root = useRef<HTMLElement>(null)
  const reduced = useStore((s) => s.reducedMotion)

  useGSAP(
    () => {
      if (reduced) return
      gsap.utils.toArray<HTMLElement>('[data-count]').forEach((el) => {
        const end = Number(el.dataset.count)
        const n = { v: 0 }
        gsap.to(n, { v: end, duration: 1.5, ease: 'power2.out', onUpdate: () => void (el.textContent = String(Math.round(n.v))), scrollTrigger: { trigger: el, start: 'top 88%' } })
      })
      gsap.fromTo('[data-rule]', { scaleX: 0 }, { scaleX: 1, transformOrigin: 'left', ease: 'none', stagger: 0.12, scrollTrigger: { trigger: root.current, start: 'top 80%', end: 'top 5%', scrub: true } })
    },
    { scope: root, dependencies: [reduced], revertOnUpdate: true },
  )

  return (
    <section ref={root} data-shot="overview" aria-label="Project overview" className="shell flex min-h-[130svh] items-center py-24 max-md:items-end max-md:pt-[52svh] max-md:pb-6">
      <div className="glass w-full max-w-[39rem] !bg-limewash/90 p-5 md:p-10">
        <h2 className="title">Project overview</h2>
        <dl className="mt-6">
          {KNOWN_FACTS.map((f) => (
            <div key={f.label} className="relative grid gap-x-4 py-3 sm:grid-cols-[10rem_1fr] sm:items-baseline">
              <span data-rule className="absolute inset-x-0 top-0 h-px bg-oak/35" />
              <dt className="text-[0.82rem] text-stone">{f.label}</dt>
              <dd className="font-display m-0 text-[1.35rem] leading-snug text-oak [overflow-wrap:anywhere]">{f.value}</dd>
            </div>
          ))}
        </dl>
        <a href={RERA_PORTAL} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-bronze-deep underline underline-offset-4">
          Check the registration on the Haryana RERA portal <ExternalLink size={14} />
        </a>

        <div className="mt-6 grid grid-cols-2 gap-px bg-oak/20">
          {[[KNOWN_FACTS.length, 'details taken from the project brief'], [PENDING_FACTS.length, 'details awaiting official documents']].map(([n, label]) => (
            <p key={label} className="bg-sand/80 p-4">
              <span data-count={n} className="font-display block text-6xl leading-none text-oak tabular-nums">{n}</span>
              <span className="mt-2 block text-[0.82rem] leading-snug">{label}</span>
            </p>
          ))}
        </div>

        <h3 className="mt-8 text-2xl text-oak">Still to be confirmed</h3>
        <ul className="mt-3 grid gap-x-6 sm:grid-cols-2">
          {PENDING_FACTS.map((p) => (
            <li key={p} className="flex items-baseline justify-between gap-3 border-b border-dashed border-charcoal/25 py-2.5 text-sm">
              {p}
              <span className="text-[0.74rem] text-stone">Awaiting data</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

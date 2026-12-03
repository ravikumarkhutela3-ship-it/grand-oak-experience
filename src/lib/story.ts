import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { AMENITIES } from '../data/project'
import type { ApartmentRoomId } from '../data/layouts'
import { useStore } from './store'

gsap.registerPlugin(ScrollTrigger)

/** Mutable scroll state, read by the render loop without causing React renders. */
export const story = {
  from: 'hero',
  to: 'hero',
  t: 0,
  progress: 0,
}

type Key = { id: string; start: number; end: number }
let keys: Key[] = []

const smooth = (t: number) => t * t * (3 - 2 * t)
const clamp01 = (v: number) => Math.min(1, Math.max(0, v))

function measure() {
  const vh = window.innerHeight
  keys = Array.from(document.querySelectorAll<HTMLElement>('[data-shot]')).map((el) => {
    const rect = el.getBoundingClientRect()
    const top = rect.top + window.scrollY
    const mid = top + rect.height / 2
    // Elements taller than the viewport hold their shot while you read them.
    const slack = Math.max(0, (rect.height - vh) / 2)
    return { id: el.dataset.shot!, start: mid - slack, end: mid + slack }
  })
}

function update() {
  if (!keys.length) return
  const c = window.scrollY + window.innerHeight / 2
  let from = keys[0]
  let to = keys[0]
  let t = 0
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i]
    const next = keys[i + 1]
    if (c <= k.end || !next) {
      from = to = k
      break
    }
    if (c < next.start) {
      from = k
      to = next
      // A short hold at each end keeps every stop readable.
      t = smooth(clamp01(((c - k.end) / (next.start - k.end) - 0.14) / 0.72))
      break
    }
  }
  story.from = from.id
  story.to = to.id
  story.t = t
  const max = document.documentElement.scrollHeight - window.innerHeight
  story.progress = max > 0 ? window.scrollY / max : 0

  const active = t < 0.5 ? from.id : to.id
  const s = useStore.getState()
  if (active !== s.activeShot) {
    const patch: Parameters<typeof s.set>[0] = { activeShot: active, hotspot: null, hoverFloor: null }
    if (active.startsWith('apt-') && active !== 'apt-approach') patch.aptRoom = active.slice(4) as ApartmentRoomId
    if (active.startsWith('am-')) patch.amenity = AMENITIES.findIndex((a) => `am-${a.id}` === active)
    // Leaving the apartment chapter returns it to its default view.
    if (!active.startsWith('apt-') && s.activeShot.startsWith('apt-')) patch.aptView = 'interior'
    s.set(patch)
  }
}

export function initStory() {
  const trigger = ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate: update,
    onRefresh: () => {
      measure()
      update()
    },
  })
  const ro = new ResizeObserver(() => {
    measure()
    update()
  })
  ro.observe(document.body)
  measure()
  update()
  return () => {
    trigger.kill()
    ro.disconnect()
  }
}

export function scrollToShot(id: string) {
  const el = document.querySelector<HTMLElement>(`[data-shot="${id}"]`)
  if (!el) return
  const rect = el.getBoundingClientRect()
  const vh = window.innerHeight
  // Tall reading sections start at their top; stage-like ones are centred.
  const top = rect.top + window.scrollY + (rect.height > vh && id !== 'plans' && !id.startsWith('ex-') ? 0 : (rect.height - vh) / 2)
  const far = Math.abs(top - window.scrollY) > vh * 2.5
  const instant = useStore.getState().reducedMotion || far
  window.scrollTo({ top, behavior: instant ? 'instant' : 'smooth' })
}

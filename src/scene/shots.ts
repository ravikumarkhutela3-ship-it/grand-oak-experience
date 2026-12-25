import { floorBase } from '../data/building'
import { LAYOUTS, type Layout } from '../data/layouts'
import { AMENITIES } from '../data/project'
import type { useStore } from '../lib/store'
import { ZONES } from './zones'

export type Shot = {
  scene: 'ext' | 'int'
  target: [number, number, number]
  az: number
  el: number
  dist: number
  fov: number
  /** screen offset of the subject, as a fraction of the viewport */
  sx: number
  sy: number
  mood: number
  clay: number
  zones: number
  pin: number
  wall: number
  /** poses used on the far side of an exterior/interior transition */
  exit?: Partial<Shot>
  entry?: Partial<Shot>
}

const base: Shot = {
  scene: 'ext', target: [0, 14, 0], az: 0.5, el: 0.1, dist: 90, fov: 32,
  sx: 0, sy: 0, mood: 0.1, clay: 0, zones: 0, pin: 0, wall: 1,
}
const shot = (p: Partial<Shot>): Shot => ({ ...base, ...p })

type S = ReturnType<typeof useStore.getState>

function interiorShot(room: string, layout: Layout): Shot {
  const find = (id: string) => layout.rooms.find((r) => r.id === id)!
  const centre = (id: string, y = 0.7): [number, number, number] => {
    const r = find(id)
    return [r.x + r.w / 2, y, r.z + r.d / 2]
  }
  const common = { scene: 'int' as const, fov: 32, sx: 0.13, mood: 0.25 }
  switch (room) {
    case 'living':
      return shot({ ...common, target: centre('living'), az: 0.42, el: 0.7, dist: 12.5 })
    case 'bedroom':
      return shot({ ...common, target: centre('bedroom'), az: -0.5, el: 0.78, dist: 11.5 })
    case 'kitchen':
      return shot({ ...common, target: centre('kitchen'), az: 0.72, el: 0.82, dist: 10.5 })
    case 'balcony':
      return shot({ ...common, target: centre('balcony', 0.8), az: -0.38, el: 0.4, dist: 12.5, mood: 0.55 })
    default:
      return shot({ ...common, target: [0, 0, 0.6], az: 0.62, el: 0.92, dist: 27, sx: 0.12 })
  }
}

export function resolveShot(id: string, s: S): Shot {
  const f = floorBase(s.floor)
  switch (id) {
    case 'hero':
      return shot({ target: [0, 14, 0], az: 0.52, el: 0.085, dist: 112, sy: 0.205, mood: 0.12 })
    case 'ex-entrance':
      return shot({ target: [2.2, 3.4, 7], az: -0.3, el: 0.085, dist: 41, sx: 0.15, mood: 0.1 })
    case 'ex-cars':
      // Portrait screens step back along the drive so all three cars fit.
      return window.innerWidth < window.innerHeight
        ? shot({ target: [7.9, 0.75, 12.6], az: -0.58, el: 0.14, dist: 12, fov: 42, mood: 0.12 })
        : shot({ target: [7.4, 0.75, 12.6], az: -0.83, el: 0.13, dist: 9.6, fov: 42, sx: -0.14, mood: 0.12 })
    case 'ex-residential':
      return shot({ target: [0, 15.5, 0], az: 0.56, el: 0.08, dist: 78, sx: -0.14, mood: 0.14 })
    case 'ex-layouts':
      return shot({ target: [-7, floorBase(5) + 1.2, 5], az: -0.5, el: 0.24, dist: 41, sx: 0.15, mood: 0.2 })
    case 'ex-light':
      return shot({ target: [11, 17.5, 0], az: 1.2, el: 0.09, dist: 64, sx: -0.15, mood: 0.34 })
    case 'ex-balcony':
      return shot({ target: [5.2, floorBase(7) + 1.2, 6.5], az: 0.34, el: 0.13, dist: 27, sx: 0.15, mood: 0.3 })
    case 'apt-approach':
      return shot({
        target: [6.5, f + 1.5, 6], az: 0.1, el: 0.05, dist: 20, sx: 0.12, mood: 0.3,
        exit: { dist: 5, el: 0, az: 0, sx: 0, target: [5.25, f + 1.4, 6] },
      })
    case 'overview':
      return shot({ target: [0, 13, 0], az: -0.7, el: 0.42, dist: 112, fov: 28, sx: 0.24, clay: 1, mood: 0.05 })
    case 'location':
      return shot({ target: [0, 8, 0], az: 0.2, el: 0.98, dist: 175, sx: -0.2, pin: 1, mood: 0.22 })
    case 'enquire':
      return shot({ target: [0, 13.5, 0], az: -0.3, el: 0.04, dist: 84, sx: -0.23, sy: 0.02, mood: 1 })
    case 'plans': {
      const flat = s.planMode === '2d'
      const room = s.planRoom ? LAYOUTS[s.planLayout].rooms.find((r) => r.id === s.planRoom) : null
      return shot({
        scene: 'int',
        target: room && !flat ? [room.x + room.w / 2, 0.4, room.z + room.d / 2] : [0, 0, 0.7],
        az: flat ? 0 : 0.6,
        el: flat ? 1.5 : 0.88,
        dist: flat ? 30 : room ? 15 : 29,
        sx: 0.16,
        wall: flat ? 0.06 : 1,
        mood: 0.2,
        entry: { el: 1.5, az: 0, wall: 0.06 },
      })
    }
  }
  if (id.startsWith('am-')) {
    const i = AMENITIES.findIndex((a) => `am-${a.id}` === id)
    // Clicking or scrolling both drive the same selection.
    const idx = id === s.activeShot ? s.amenity : i
    const z = ZONES[idx]
    return shot({ target: [z.x * 0.82, 2, z.z * 0.82], az: z.az, el: 0.62, dist: z.dist, sx: 0.17, zones: 1, mood: idx === 3 ? 0.62 : 0.2 })
  }
  if (id.startsWith('apt-')) {
    if (s.aptView === 'exterior') {
      return shot({ target: [6.8, f + 1.5, 4], az: 0.52, el: 0.16, dist: 36, sx: 0.12, mood: 0.45 })
    }
    if (s.aptView === 'plan') {
      return shot({ scene: 'int', target: [0, 0, 0.7], az: 0, el: 1.5, dist: 29, sx: 0.12, wall: 0.45, mood: 0.2 })
    }
    const room = id === s.activeShot ? s.aptRoom : id.slice(4)
    const out = interiorShot(room, LAYOUTS.a)
    out.entry = { dist: out.dist * 1.9, el: 1.15, az: 0.05, sx: 0 }
    return out
  }
  return base
}

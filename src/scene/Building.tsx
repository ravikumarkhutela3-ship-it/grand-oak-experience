import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { B, floorBase, ROOF } from '../data/building'
import { Instanced, rng, type Item } from './Instanced'
import { flora, type CarModel } from './assets'
import { Cars } from './Cars'
import { shrubMaterial } from './foliage'
import { M, type MatKey } from './materials'

type Face = 'front' | 'back' | 'left' | 'right'
/** An opening in a wall: centre along the wall, sill height above the floor, width, height. */
type Hole = { u: number; sill: number; w: number; h: number }

const THICK = 0.3
const REVEAL = 0.2
/** Wall planes of the stepped plan, in metres. */
const P = { bay: 6, core: 6.5, living: 6.45, corner: 6.2, recess: 4.8, side: 12, shaft: 11, back: -6, notch: -4.2, edge: 7.3 }

/** Builds the illustrative apartment block from walls, openings and fittings. */
function compose() {
  const parts = Object.fromEntries(Object.keys(M).map((k) => [k, []])) as unknown as Record<MatKey, Item[]>
  const pipes: Item[] = []
  const tanks: Item[] = []
  const fansZ: Item[] = []
  const fansX: Item[] = []
  const solar: Item[] = []
  const cars: Item[] = []
  const shrubs: Item[] = []
  const rand = rng(41)
  const add = (m: MatKey, x: number, y: number, z: number, w: number, h: number, d: number, c?: string) =>
    parts[m].push({ p: [x, y, z], s: [w, h, d], c })
  /** Box given by its extents, which reads better for walls and slabs. */
  const span = (m: MatKey, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, c?: string) =>
    add(m, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, c)
  const greens = ['#9caf74', '#8a9f68', '#adb37d', '#819a6e']
  const shrub = (x: number, y: number, z: number, w: number, h: number) =>
    shrubs.push({ p: [x, y, z], s: [w, h, w * 0.85], r: rand() * 6.28, c: greens[Math.floor(rand() * 4)] })
  const pane = () => (rand() > 0.55 ? 'glassWarm' : 'glass') as MatKey

  /** Places a box relative to a wall: `u` along it, `out` along its outward normal. */
  const put = (m: MatKey, face: Face, plane: number, u: number, y: number, out: number, w: number, h: number, d: number, c?: string) => {
    const dir = face === 'front' || face === 'right' ? 1 : -1
    if (face === 'front' || face === 'back') add(m, u, y, plane + out * dir, w, h, d, c)
    else add(m, plane + out * dir, y, u, d, h, w, c)
  }
  const wall = (m: MatKey, face: Face, plane: number, u0: number, u1: number, y0: number, y1: number, holes: Hole[] = []) => {
    const piece = (a: number, b: number, lo: number, hi: number) => {
      if (b - a > 0.01 && hi - lo > 0.01) put(m, face, plane, (a + b) / 2, (lo + hi) / 2, -THICK / 2, b - a, hi - lo, THICK)
    }
    let at = u0
    for (const o of [...holes].sort((a, b) => a.u - b.u)) {
      piece(at, o.u - o.w / 2, y0, y1)
      piece(o.u - o.w / 2, o.u + o.w / 2, y0, y0 + o.sill)
      piece(o.u - o.w / 2, o.u + o.w / 2, y0 + o.sill + o.h, y1)
      at = o.u + o.w / 2
    }
    piece(at, u1, y0, y1)
    // Exposed slab edge
    put('slab', face, plane, (u0 + u1) / 2, y0 + 0.02, 0.0, u1 - u0 + 0.02, 0.26, 0.07)
  }

  /** Aluminium sliding window or door, set back into the wall. */
  const fit = (face: Face, plane: number, y: number, o: Hole, opt: { sashes?: number; shade?: boolean; grille?: boolean } = {}) => {
    const cy = y + o.sill + o.h / 2
    const { sashes = 2, shade = true, grille = false } = opt
    put(pane(), face, plane, o.u, cy, -REVEAL - 0.02, o.w, o.h, 0.04)
    const bar = 0.055
    for (const s of [-1, 1]) {
      put('frame', face, plane, o.u + s * (o.w / 2 - bar / 2), cy, -REVEAL + 0.03, bar, o.h, 0.09)
      put('frame', face, plane, o.u, cy + s * (o.h / 2 - bar / 2), -REVEAL + 0.03, o.w, bar, 0.09)
    }
    for (let i = 1; i < sashes; i++)
      put('frame', face, plane, o.u - o.w / 2 + (o.w * i) / sashes, cy, -REVEAL + (i % 2 ? 0.02 : 0.045), 0.065, o.h, 0.05)
    if (o.sill > 0.3) put('granite', face, plane, o.u, y + o.sill - 0.02, -0.06, o.w + 0.16, 0.05, 0.36)
    if (shade) put('slab', face, plane, o.u, y + o.sill + o.h + 0.16, 0.24, o.w + 0.44, 0.09, 0.5)
    if (grille) {
      const n = Math.round(o.w / 0.13)
      for (let i = 1; i < n; i++) put('frame', face, plane, o.u - o.w / 2 + (o.w * i) / n, cy, -0.07, 0.016, o.h, 0.016)
      for (const k of [-0.28, 0.28]) put('frame', face, plane, o.u, cy + k * o.h, -0.07, o.w, 0.028, 0.012)
    }
  }
  const aircon = (face: Face, plane: number, u: number, y: number) => {
    put('white', face, plane, u, y + 0.3, 0.24, 0.82, 0.56, 0.3)
    const dir = face === 'front' || face === 'right' ? 1 : -1
    const n = plane + dir * 0.395
    if (face === 'front' || face === 'back') fansZ.push({ p: [u - 0.13, y + 0.3, n], s: [0.44, 0.44, 0.02] })
    else fansX.push({ p: [n, y + 0.3, u - 0.13], s: [0.02, 0.44, 0.44] })
    for (let k = -2; k <= 2; k++) put('white', face, plane, u - 0.13, y + 0.3 + k * 0.085, 0.412, 0.46, 0.014, 0.012)
    put('white', face, plane, u - 0.13, y + 0.3, 0.414, 0.12, 0.12, 0.012)
    for (const s of [-0.3, 0.3]) put('frame', face, plane, u + s, y, 0.22, 0.035, 0.04, 0.44)
    put('white', face, plane, u + 0.5, y + 0.7, 0.03, 0.035, 1.1, 0.035)
  }
  const pipe = (x: number, z: number, r: number, y0: number, y1: number, c = '#d9d6cc') =>
    pipes.push({ p: [x, (y0 + y1) / 2, z], s: [r * 2, y1 - y0, r * 2], c })

  const base1 = floorBase(1)

  // ---- Stilt level: parking either side of a glazed lobby ----
  span('stone', -12.5, 12.5, 0, 0.12, -6.6, 6.7)
  span('stone', -6.5, 2.5, 0, B.plinth, -5.6, 7)
  for (let i = 0; i < 3; i++) add('granite', -2, 0.5 - i * 0.18, 7.1 + i * 0.36, 7.4 + i * 0.4, 0.18, 0.4)
  span('slab', -12.05, 12.05, base1 - 0.34, base1 - 0.02, -6.05, 6.5)
  for (const z of [5.7, 0.2, -5.7])
    for (const x of [-11.65, -9, -6.35, 2.35, 5.45, 8.55, 11.65]) {
      const lobby = Math.abs(x + 2) < 4.5
      span('render', x - 0.24, x + 0.24, 0.1, base1 - 0.3, z - 0.3, z + 0.3)
      if (lobby) continue
      // Painted guard bands, as on any stilt parking column
      for (let k = 0; k < 5; k++) span('paint', x - 0.25, x + 0.25, 0.2 + k * 0.2, 0.4 + k * 0.2, z - 0.31, z + 0.31, k % 2 ? '#26282a' : '#d9a92f')
    }
  for (const [x, z, c] of [
    [-10.35, 3, '#e9e8e4'], [-7.7, 2.8, '#6d7378'], [3.95, 3, '#8c2f2a'], [7, 2.9, '#f0efeb'], [10.1, 3.1, '#3b4a5c'],
    [-7.6, -3.1, '#cfd1d1'], [7, -3, '#2f3236'], [10.1, -3.1, '#d8d5cc'],
  ] as [number, number, string][]) cars.push({ p: [x, 0.12, z], s: [1, 1, 1], c })
  for (const x of [-9, 5.45, 9.4]) for (const z of [-2.8, 2.8]) span('lamp', x - 0.6, x + 0.6, base1 - 0.42, base1 - 0.35, z - 0.05, z + 0.05)

  const lz = 5.1
  wall('warm', 'left', -6.1, -5.4, lz, B.plinth, base1 - 0.3)
  wall('warm', 'right', 2.1, -5.4, lz, B.plinth, base1 - 0.3)
  wall('warm', 'back', -5.4, -6.1, 2.1, B.plinth, base1 - 0.3)
  const doors: Hole = { u: -2, sill: 0, w: 5.2, h: 2.9 }
  wall('stone', 'front', lz, -6.1, 2.1, B.plinth, base1 - 0.3, [doors])
  put('glassWarm', 'front', lz, -2, B.plinth + 1.45, -0.18, 5.2, 2.9, 0.04)
  for (let i = 0; i <= 4; i++) put('bronze', 'front', lz, -4.6 + i * 1.3, B.plinth + 1.45, -0.12, 0.07, 2.9, 0.1)
  put('bronze', 'front', lz, -2, B.plinth + 2.3, -0.12, 5.2, 0.07, 0.1)
  for (const x of [-2.14, -1.86]) put('bronze', 'front', lz, x, B.plinth + 1.1, 0, 0.035, 0.9, 0.05)
  for (const x of [-5.4, 1.4]) put('lamp', 'front', lz, x, B.plinth + 2.2, 0.07, 0.12, 0.42, 0.12)

  // Entrance canopy: a plain concrete slab on clad piers
  const cy = B.plinth + 3.5
  span('slab', -6.3, 2.3, cy, cy + 0.2, 5.1, 9.3)
  span('bronze', -6.36, 2.36, cy - 0.12, cy + 0.42, 9.24, 9.36)
  for (const x of [-6.33, 2.33]) span('bronze', x - 0.05, x + 0.05, cy - 0.12, cy + 0.42, 6.5, 9.3)
  for (let x = -6; x <= 2.1; x += 0.2) add('wood', x, cy - 0.05, 7.2, 0.13, 0.05, 3.9)
  for (const x of [-5.7, 1.7]) span('stone', x - 0.26, x + 0.26, 0, cy - 0.06, 8.4, 8.95)
  for (const x of [-4.4, -2, 0.4]) add('lamp', x, cy - 0.09, 7.4, 0.2, 0.03, 0.2)
  for (const [x0, x1] of [[-7.7, -6.7], [2.7, 3.7]]) {
    span('stone', x0, x1, 0, 0.5, 7.1, 9.2)
    for (let z = 7.4; z < 9.1; z += 0.5) shrub((x0 + x1) / 2, 0.42, z, 1.05, 0.9 + rand() * 0.4)
  }
  for (const x of [-13.2, 13.2]) {
    span('stone', x - 0.4, x + 0.4, 0, 0.4, -5.8, 5.6)
    for (let z = -5.4; z < 5.4; z += 0.6) shrub(x, 0.34, z, 1.05 + rand() * 0.3, 0.9 + rand() * 0.7)
  }

  /** A balcony cut into the plan, with a steel railing and whatever its owners left out. */
  const balcony = (x0: number, x1: number, i: number, y: number, open: 'left' | 'none') => {
    const cx = (x0 + x1) / 2
    const w = x1 - x0
    const top = y + 0.1
    span('slab', x0, x1, y - 0.12, top - 0.02, P.recess - 0.1, P.edge)
    span('stone', x0 + 0.04, x1 - 0.04, top - 0.02, top, P.recess, P.edge - 0.1)
    span('render', x0, x1, y - 0.2, y + 0.26, P.edge - 0.04, P.edge + 0.08)
    const rail = (ax: 'x' | 'z', a: number, b: number, k: number) => {
      const n = Math.max(1, Math.round((b - a) / 0.13))
      const place = (t: number, yy: number, s: number, h: number, d: number, m: MatKey = 'frame') =>
        ax === 'x' ? add(m, t, yy, k, s, h, d) : add(m, k, yy, t, d, h, s)
      for (let j = 0; j <= n; j++) {
        const post = j % 8 === 0 || j === n
        place(a + ((b - a) * j) / n, y + 0.68, post ? 0.045 : 0.02, 0.86, post ? 0.045 : 0.02)
      }
      place((a + b) / 2, y + 1.13, b - a + 0.06, 0.055, 0.075, 'bronze')
      place((a + b) / 2, y + 0.34, b - a, 0.03, 0.03)
    }
    rail('x', x0 + 0.04, x1 - 0.04, P.edge + 0.02)
    if (open === 'left') {
      rail('z', P.recess, P.edge, x0 + 0.04)
      rail('z', P.bay, P.edge, x1 - 0.04)
      span('render', x0 - 0.04, x0 + 0.06, y - 0.2, y + 0.26, P.recess, P.edge)
      span('render', x1 - 0.06, x1 + 0.04, y - 0.2, y + 0.26, P.bay, P.edge)
    } else for (const [x, z] of [[x0 + 0.04, P.living], [x1 - 0.04, P.corner]]) rail('z', z, P.edge, x)

    // Back wall: sliding doors and a kitchen window, in a warmer paint
    const door: Hole = { u: cx - 0.65, sill: 0.1, w: 2.6, h: 2.3 }
    const kitchen: Hole = { u: x1 - 0.75, sill: 1.15, w: 0.8, h: 1.15 }
    wall('warm', 'front', P.recess, x0, x1, y, y + B.floorH, [door, kitchen])
    fit('front', P.recess, y, door, { sashes: 3, shade: false })
    fit('front', P.recess, y, kitchen, { shade: false })
    add('lamp', cx + 0.4, y + B.floorH - 0.15, 6, 0.2, 0.05, 0.2)
    pipe(x1 - 0.12, P.recess + 0.1, 0.05, y, y + B.floorH)
    // The outdoor unit sits on the balcony floor
    if (rand() > 0.35) {
      add('white', x1 - 0.6, top + 0.34, P.recess + 0.32, 0.82, 0.56, 0.3)
      fansZ.push({ p: [x1 - 0.72, top + 0.34, P.recess + 0.48], s: [0.44, 0.44, 0.02] })
      for (let k = -2; k <= 2; k++) add('white', x1 - 0.72, top + 0.34 + k * 0.085, P.recess + 0.497, 0.46, 0.014, 0.012)
    }

    const habit = rand()
    if (habit < 0.5) {
      // Potted plants along the railing
      const n = 2 + Math.floor(rand() * 3)
      for (let k = 0; k < n; k++) {
        const px = x0 + 0.45 + k * (0.42 + rand() * 0.2)
        const r = 0.13 + rand() * 0.05
        pipes.push({ p: [px, top + 0.15, P.edge - 0.32], s: [r * 2, 0.3, r * 2], c: rand() > 0.3 ? '#a8623f' : '#e6e1d4' })
        shrub(px, top + 0.22, P.edge - 0.32, 0.5 + rand() * 0.25, 0.5 + rand() * 0.7)
      }
    }
    if (habit > 0.32 && habit < 0.72) {
      // Two chairs and a small table
      const bx = cx + 0.5 * (rand() - 0.5)
      add('wood', bx, top + 0.5, 6.3, 0.5, 0.04, 0.5)
      add('frame', bx, top + 0.25, 6.3, 0.05, 0.5, 0.05)
      for (const s of [-1, 1]) {
        add('wood', bx + s * 0.62, top + 0.42, 6.3, 0.44, 0.05, 0.46)
        add('wood', bx + s * 0.83, top + 0.68, 6.3, 0.04, 0.46, 0.46)
        for (const dx of [-0.19, 0.19]) for (const dz of [-0.2, 0.2]) add('frame', bx + s * 0.62 + dx, top + 0.2, 6.3 + dz, 0.03, 0.42, 0.03)
      }
    }
    if (habit > 0.93) {
      // Washing on a line
      const tones = ['#dedad0', '#8496a5', '#b89a7c', '#d3cab8', '#8a6660', '#a3ac98']
      add('frame', cx, y + 2.12, 6.75, w - 0.3, 0.012, 0.012)
      for (let u = x0 + 0.5; u < x1 - 0.9; ) {
        const cw = 0.34 + rand() * 0.42
        const ch = 0.5 + rand() * 0.55
        if (rand() > 0.25) add('cloth', u + cw / 2, y + 2.12 - ch / 2, 6.75, cw, ch, 0.02, tones[Math.floor(rand() * 6)])
        u += cw + 0.08
      }
    }
    // A few owners hang a cane blind
    if (rand() > 0.9) {
      const drop = 0.7 + rand() * 0.8
      add('cane', cx - w * 0.22, y + B.floorH - 0.22 - drop / 2, P.edge - 0.12, w * 0.5, drop, 0.03)
    }
  }

  // ---- Typical floors ----
  span('warm', -10.65, 10.65, base1, ROOF, -3.85, 4.45)
  for (let i = 1; i <= B.floors; i++) {
    const y = floorBase(i)
    const y1 = y + B.floorH

    // Bedroom bay beside the stair, in brick
    const bed: Hole = { u: -5.55, sill: 0.9, w: 1.9, h: 1.45 }
    wall('brick', 'front', P.bay, -7.5, -3.6, y, y1, [bed])
    fit('front', P.bay, y, bed, { sashes: 3, grille: i < 3 || rand() > 0.75 })
    wall('brick', 'left', -7.5, P.recess, P.bay, y, y1)
    if (rand() > 0.3) aircon('front', P.bay, -4.15, y + 0.75)

    // Stair tower behind a jaali screen
    wall('green', 'front', P.core, -3.6, -3.05, y, y1)
    wall('green', 'front', P.core, -1.65, -1.1, y, y1)
    wall('green', 'left', -3.6, P.bay, P.core, y, y1)
    put(rand() > 0.3 ? 'glassWarm' : 'glass', 'front', 5.6, -2.35, y + B.floorH / 2, 0, 1.4, B.floorH - 0.3, 0.04)
    span('slab', -3.05, -1.65, y - 0.1, y + 0.12, 5.5, P.core)
    for (let k = 1; k < 8; k++) add('slab', -3.05 + k * 0.175, y + B.floorH / 2, P.core - 0.12, 0.045, B.floorH - 0.2, 0.1)
    for (let k = 1; k < 12; k++) add('slab', -2.35, y + k * 0.258, P.core - 0.12, 1.4, 0.045, 0.1)

    // Living bay with a wide window and an AC ledge
    const living: Hole = { u: 0.55, sill: 0.6, w: 2.3, h: 1.75 }
    wall('render', 'front', P.living, -1.1, 3, y, y1, [living])
    fit('front', P.living, y, living, { sashes: 3, grille: i === 1 })
    wall('render', 'right', 3, P.recess, P.living, y, y1)
    if (rand() > 0.25) aircon('front', P.living, 2.4, y + 0.35)

    // Corner bedroom, brick wrapping onto the side
    const corner: Hole = { u: 9.35, sill: 0.75, w: 2.1, h: 1.6 }
    const bath: Hole = { u: 11.3, sill: 1.4, w: 0.55, h: 0.75 }
    wall('brick', 'front', P.corner, 7.5, P.side, y, y1, [corner, bath])
    fit('front', P.corner, y, corner, { sashes: 3, grille: i < 3 })
    fit('front', P.corner, y, bath, { sashes: 1 })
    wall('brick', 'left', 7.5, P.recess, P.corner, y, y1)

    balcony(-12, -7.5, i, y, 'left')
    balcony(3, 7.5, i, y, 'none')

    // Side elevations: two bedrooms with a service shaft between them
    const tall: Hole = { u: 3.85, sill: 0.45, w: 1.8, h: 2 }
    const tallBack: Hole = { u: -3.75, sill: 0.45, w: 1.8, h: 2 }
    wall('brick', 'right', P.side, 1.5, P.corner, y, y1, [tall])
    wall('render', 'right', P.side, P.back, -1.5, y, y1, [tallBack])
    const small: Hole = { u: 2.9, sill: 0.75, w: 1.5, h: 1.5 }
    const smallBack: Hole = { u: -3.75, sill: 0.75, w: 1.7, h: 1.5 }
    wall('render', 'left', -P.side, 1.5, P.recess, y, y1, [small])
    wall('brick', 'left', -P.side, P.back, -1.5, y, y1, [smallBack])
    fit('right', P.side, y, tall)
    fit('right', P.side, y, tallBack)
    fit('left', -P.side, y, small, { grille: i < 3 })
    fit('left', -P.side, y, smallBack)
    for (const [face, s] of [['right', 1], ['left', -1]] as [Face, number][]) {
      const vents: Hole[] = [-0.75, 0.75].map((u) => ({ u, sill: 1.55, w: 0.55, h: 0.7 }))
      wall('warm', face, s * P.shaft, -1.5, 1.5, y, y1, vents)
      for (const v of vents) fit(face, s * P.shaft, y, v, { sashes: 1, shade: false })
      // Returns stop short of the outer wall, so brick and plaster never share a face
      const inner = P.side - THICK
      wall('warm', 'back', 1.5, s > 0 ? P.shaft : -inner, s > 0 ? inner : -P.shaft, y, y1)
      wall('warm', 'front', -1.5, s > 0 ? P.shaft : -inner, s > 0 ? inner : -P.shaft, y, y1)
      // Condenser ledge behind slim fins
      span('slab', s > 0 ? P.shaft : -P.side + 0.05, s > 0 ? P.side - 0.05 : -P.shaft, y - 0.05, y + 0.1, -1.5, 1.5)
      for (const u of [-0.7, 0.55]) if (rand() > 0.25) aircon(face, s * P.shaft, u, y + 0.14)
      for (let z = -1.4; z <= 1.41; z += 0.2) add('bronze', s * (P.side - 0.03), y + 0.62, z, 0.09, 1.16, 0.035)
      for (const dy of [0.08, 1.18]) add('bronze', s * (P.side - 0.03), y + dy, 0, 0.06, 0.05, 2.96)
    }
    // Vertical fins shading the tall side windows
    for (const u of [2.72, 4.98, -4.88, -2.62]) add('bronze', P.side + 0.17, y + B.floorH / 2, u, 0.32, B.floorH, 0.05)

    // Rear: bedrooms, kitchens and the main plumbing shaft
    for (const [a, b, m] of [[-12, -2.2, 'render'], [2.2, 12, 'render']] as [number, number, MatKey][]) {
      const c = (a + b) / 2
      const holes: Hole[] = [
        { u: c - 2.9, sill: 0.9, w: 1.8, h: 1.4 }, { u: c + 2.9, sill: 0.9, w: 1.8, h: 1.4 }, { u: c, sill: 1.5, w: 0.6, h: 0.75 },
      ]
      wall(m, 'back', P.back, a, b, y, y1, holes)
      holes.forEach((o, k) => fit('back', P.back, y, o, { sashes: k === 2 ? 1 : 2, grille: i < 3 && k < 2 }))
      for (const u of [c - 1.35, c + 1.35]) if (rand() > 0.35) aircon('back', P.back, u, y + 0.5)
    }
    const kit: Hole[] = [-1.2, 1.2].map((u) => ({ u, sill: 1.1, w: 0.9, h: 1.1 }))
    wall('warm', 'back', P.notch, -2.2, 2.2, y, y1, kit)
    for (const k of kit) fit('back', P.notch, y, k, { shade: false })
    wall('render', 'right', -2.2, P.back, P.notch, y, y1)
    wall('render', 'left', 2.2, P.back, P.notch, y, y1)
  }

  // Plumbing stacks run the full height
  for (const x of [-2, -1.8, 0, 0.2, 1.95]) pipe(x, P.notch - 0.12, x === 0.2 ? 0.035 : 0.06, 0.4, ROOF + 1.6, x === 0.2 ? '#d3a53a' : '#d9d6cc')
  for (const x of [-7.6, 6.3]) pipe(x, P.back - 0.09, 0.055, 0.4, ROOF + 0.4)
  for (const s of [-1, 1]) for (const z of [-1.32, -0.05, 1.32]) pipe(s * (P.shaft + 0.1), z, 0.055, 0.4, ROOF + 0.5)

  // ---- Roof ----
  span('slab', -12.2, 12.2, ROOF - 0.1, ROOF + 0.12, -6.2, 6.68)
  for (const [x0, x1] of [[-12.1, -7.4], [2.95, 7.55]]) span('slab', x0, x1, ROOF - 0.1, ROOF + 0.06, 6.6, 7.5)
  const deck = ROOF + 0.12
  for (const [x0, x1, z0, z1] of [[-12, 12, 6.1, 6.28], [-12, 12, -6, -5.82], [-12, -11.82, -6, 6.28], [11.82, 12, -6, 6.28]]) {
    span('render', x0, x1, deck, deck + 1, z0, z1)
    span('slab', x0 - 0.05, x1 + 0.05, deck + 1, deck + 1.07, z0 - 0.05, z1 + 0.05)
  }
  // Stair head and lift machine room
  span('green', -4.3, -0.5, deck, deck + 2.7, 0.6, P.core)
  span('slab', -4.6, -0.2, deck + 2.7, deck + 2.86, 0.3, P.core + 0.3)
  span('render', -3.9, -0.9, deck + 2.86, deck + 4.5, 1.2, 4.4)
  span('slab', -4.1, -0.7, deck + 4.5, deck + 4.62, 1, 4.6)
  for (let k = 0; k < 7; k++) add('frame', -2.4, deck + 3.3 + k * 0.12, 4.42, 1.3, 0.05, 0.06)
  add('frame', -0.47, deck + 1.05, 2.2, 0.06, 2.1, 0.95)
  // Lightning mast and a dish or two
  pipe(-1.4, 1.8, 0.025, deck + 4.6, deck + 5.9)
  // Water tanks on a concrete frame
  span('slab', -10.9, -5.7, deck + 1.5, deck + 1.68, -4.7, -0.7)
  for (const x of [-10.6, -8.3, -6]) for (const z of [-4.4, -1]) span('render', x - 0.15, x + 0.15, deck, deck + 1.5, z - 0.15, z + 0.15)
  for (const x of [-9.85, -8.3, -6.75]) for (const z of [-3.7, -1.75]) {
    tanks.push({ p: [x, deck + 2.38, z], s: [1.4, 1.4, 1.4] }, { p: [x, deck + 3.16, z], s: [1.1, 0.16, 1.1] }, { p: [x, deck + 3.3, z], s: [0.45, 0.14, 0.45] })
    for (const dy of [-0.45, -0.15, 0.15, 0.45]) tanks.push({ p: [x, deck + 2.38 + dy, z], s: [1.45, 0.06, 1.45] })
    pipe(x + 0.76, z, 0.025, deck, deck + 2)
  }
  for (const z of [-4.5, -4.1]) add('frame', -5.55, deck + 0.9, z, 0.04, 1.8, 0.04)
  for (let k = 1; k < 7; k++) add('frame', -5.55, deck + k * 0.26, -4.3, 0.03, 0.03, 0.4)
  // Solar panels
  for (const z of [-4.6, -2.9, -1.2])
    for (let x = 3.2; x < 11; x += 1.12) {
      solar.push({ p: [x, deck + 0.72, z], s: [1, 1, 1] })
      add('frame', x, deck + 0.44, z - 0.5, 0.04, 0.9, 0.04)
      add('frame', x, deck + 0.2, z + 0.5, 0.04, 0.4, 0.04)
    }
  // Shaded sit-out for residents
  for (const x of [4.2, 7.2, 10.2]) for (const z of [1.7, 5.2]) span('bronze', x - 0.06, x + 0.06, deck, deck + 2.5, z - 0.06, z + 0.06)
  for (const z of [1.7, 5.2]) span('bronze', 3.9, 10.5, deck + 2.5, deck + 2.64, z - 0.05, z + 0.05)
  for (let x = 4; x <= 10.5; x += 0.36) span('wood', x - 0.04, x + 0.04, deck + 2.64, deck + 2.78, 1.3, 5.6)
  for (const z of [2.6, 4.4]) {
    add('wood', 7.2, deck + 0.45, z, 2.6, 0.06, 0.45)
    for (const x of [6.2, 8.2]) add('granite', x, deck + 0.21, z, 0.12, 0.42, 0.4)
  }
  for (const [x0, x1] of [[3.6, 11.4], [-11.4, -5]]) {
    span('stone', x0, x1, deck, deck + 0.45, 5.1, 5.85)
    for (let x = x0 + 0.4; x < x1; x += 0.62) shrub(x, deck + 0.36, 5.45, 0.78, 0.8 + rand() * 0.8)
  }

  return { parts, shrubs, pipes, tanks, fansZ, fansX, solar, cars }
}

const cylinder = new THREE.CylinderGeometry(0.5, 0.5, 1, 20)
const fanZ = new THREE.CylinderGeometry(0.5, 0.5, 1, 20).rotateX(Math.PI / 2)
const fanX = new THREE.CylinderGeometry(0.5, 0.5, 1, 20).rotateZ(Math.PI / 2)
const panel = new THREE.BoxGeometry(1.06, 0.04, 1.4).rotateX(0.38)

/** Visitors' cars drawn up beside the entrance. */
const FORECOURT: { model: CarModel; items: Item[] }[] = [
  { model: 'saloon', items: [{ p: [4.9, 0.03, 13.0], s: [1, 1, 1], r: -0.28, c: '#b9bec4' }] },
  { model: 'wedge', items: [{ p: [8.1, 0.03, 12.7], s: [1, 1, 1], r: -0.28, c: '#e8a90c' }] },
  { model: 'supercar', items: [{ p: [11.3, 0.03, 12.4], s: [1, 1, 1], r: -0.28, c: '#c00d10' }] },
]

/** Project name on the canopy fascia, drawn in the site's display face. */
function Sign() {
  const map = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = 1024
    c.height = 128
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 8
    return t
  }, [])
  useEffect(() => {
    let live = true
    document.fonts.load('96px Marcellus').finally(() => {
      if (!live) return
      const ctx = (map.image as HTMLCanvasElement).getContext('2d')!
      ctx.clearRect(0, 0, 1024, 128)
      ctx.font = '96px Marcellus, serif'
      ctx.letterSpacing = '14px'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = '#fff'
      ctx.fillText('GRAND OAK', 512, 68)
      map.needsUpdate = true
    })
    return () => {
      live = false
    }
  }, [map])
  return (
    <mesh position={[-2, B.plinth + 3.65, 9.375]}>
      <planeGeometry args={[4.4, 0.55]} />
      <primitive object={M.sign} attach="material" map={map} />
    </mesh>
  )
}

export function Building() {
  const { parts, shrubs, pipes, tanks, fansZ, fansX, solar, cars } = useMemo(compose, [])
  return (
    <group>
      {(Object.keys(parts) as MatKey[]).map((k) => parts[k].length > 0 && (
        <Instanced key={k} items={parts[k]} material={M[k]} castShadow={k !== 'lamp'} />
      ))}
      <Instanced items={shrubs} geometry={flora.shrub} material={shrubMaterial} />
      <Instanced items={pipes} geometry={cylinder} material={M.paint} />
      <Instanced items={tanks} geometry={cylinder} material={M.tank} />
      <Instanced items={fansZ} geometry={fanZ} material={M.tank} castShadow={false} />
      <Instanced items={fansX} geometry={fanX} material={M.tank} castShadow={false} />
      <Instanced items={solar} geometry={panel} material={M.solar} />
      <Cars items={cars} />
      {FORECOURT.map(({ model, items }) => <Cars key={model} model={model} items={items} />)}
      <Sign />
    </group>
  )
}

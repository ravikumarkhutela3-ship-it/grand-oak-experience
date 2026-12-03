import { useMemo } from 'react'
import { B, floorBase, ROOF } from '../data/building'
import { Instanced, rng, type Item } from './Instanced'
import { M, type MatKey } from './materials'

/** Generates the illustrative residential block from a handful of rules. */
function compose() {
  const parts: Record<MatKey, Item[]> = {
    render: [], slab: [], stone: [], green: [], bronze: [], frame: [], wood: [],
    curtain: [], planter: [], glass: [], glassWarm: [], rail: [],
  }
  const rand = rng(41)
  const add = (m: MatKey, x: number, y: number, z: number, w: number, h: number, d: number, r = 0) =>
    parts[m].push({ p: [x, y, z], s: [w, h, d], r })
  const pane = () => (rand() > 0.52 ? 'glassWarm' : 'glass') as MatKey

  const hw = B.width / 2
  const hd = B.depth / 2

  /** A framed window on a wall facing `face`. */
  const window_ = (face: 'front' | 'back' | 'left' | 'right', u: number, y: number, w: number, h: number) => {
    const side = face === 'left' || face === 'right'
    const dir = face === 'front' || face === 'right' ? 1 : -1
    const wall = side ? hw * dir : hd * dir
    const put = (m: MatKey, du: number, dy: number, out: number, bw: number, bh: number, bd: number) => {
      if (side) add(m, wall + out * dir, y + dy, u + du, bd, bh, bw)
      else add(m, u + du, y + dy, wall + out * dir, bw, bh, bd)
    }
    put(pane(), 0, 0, 0.03, w, h, 0.06)
    put('frame', 0, h / 2 + 0.05, 0.08, w + 0.2, 0.1, 0.16)
    put('slab', 0, -h / 2 - 0.08, 0.12, w + 0.3, 0.14, 0.28)
    put('frame', -w / 2 - 0.05, 0, 0.08, 0.1, h, 0.16)
    put('frame', w / 2 + 0.05, 0, 0.08, 0.1, h, 0.16)
    put('frame', 0, 0, 0.08, 0.06, h, 0.08)
    if (rand() > 0.5) {
      const cw = w * (0.18 + rand() * 0.2)
      put('curtain', (rand() > 0.5 ? 1 : -1) * (w / 2 - cw / 2 - 0.08), 0, 0.062, cw, h - 0.1, 0.012)
    }
  }

  // Plinth and entrance steps
  add('stone', 0, B.plinth / 2, 0, B.width + 1.6, B.plinth, B.depth + 1.6)
  for (let i = 0; i < 3; i++) add('stone', -2, 0.5 - i * 0.18, hd + 1 + i * 0.4, 8.4 + i * 0.5, 0.18, 0.5)

  // Ground floor: recessed lobby, columns and canopy
  const gy = B.plinth + B.ground / 2
  add('render', 0, gy, -0.5, B.width - 0.5, B.ground, B.depth - 1.2)
  for (let x = -10.6; x <= 10.7; x += 2.65) {
    if (x > -6 && x < 2) continue
    add(pane(), x, gy - 0.25, hd - 1.08, 2.2, 2.9, 0.08)
    add('frame', x, gy - 0.25, hd - 1.02, 0.07, 2.9, 0.08)
    add('frame', x, gy + 1.25, hd - 1.02, 2.34, 0.1, 0.1)
  }
  for (const x of [-11.7, -8.9, -6.1, 2.1, 4.9, 7.7, 11.7]) add('stone', x, gy, hd - 0.25, 0.42, B.ground, 0.5)
  add('green', -2, gy, hd - 1, 8, B.ground, 0.12)
  for (const x of [-3.9, -2.65, -1.35, -0.1]) {
    add('glassWarm', x, gy - 0.35, hd - 0.9, 1.18, 3, 0.06)
    add('bronze', x + 0.62, gy - 0.35, hd - 0.84, 0.07, 3, 0.09)
  }
  add('bronze', -4.55, gy - 0.35, hd - 0.84, 0.1, 3, 0.12)
  for (let x = -5.6; x <= 1.7; x += 0.45) add('wood', x, B.plinth + 3.52, hd + 0.9, 0.16, 0.2, 4)
  add('bronze', -2, B.plinth + 3.72, hd + 0.95, 8.2, 0.2, 4.1)
  for (const x of [-5.75, 1.75]) add('bronze', x, B.plinth + 1.8, hd + 2.75, 0.14, 3.6, 0.14)

  // Typical floors
  for (let i = 1; i <= B.floors; i++) {
    const y = floorBase(i)
    const mid = y + B.floorH / 2
    add('render', 0, mid, 0, B.width, B.floorH, B.depth)
    add('slab', 0, y + 0.1, 0, B.width + 0.5, 0.22, B.depth + 0.5)

    // Central core in forest green with slot windows
    add('green', -2.35, mid, hd + 0.28, 2.5, B.floorH, 0.56)
    add(pane(), -2.9, mid + 0.1, hd + 0.58, 0.34, 2.1, 0.06)
    add('bronze', -2.45, mid, hd + 0.62, 0.08, B.floorH, 0.14)

    // Balcony bays
    for (const [x0, x1] of [[-12, -7.5], [3, 7.5]]) {
      const cx = (x0 + x1) / 2
      const bw = x1 - x0 - 0.5
      const reach = i % 2 === 0 ? 1.75 : 1.45
      add(pane(), cx, y + 1.45, hd + 0.04, bw - 0.7, 2.45, 0.06)
      for (const dx of [-(bw - 0.7) / 2, 0, (bw - 0.7) / 2]) add('frame', cx + dx, y + 1.45, hd + 0.1, 0.08, 2.5, 0.1)
      add('frame', cx, y + 2.72, hd + 0.1, bw - 0.6, 0.1, 0.12)
      add('slab', cx, y + 0.12, hd + reach / 2, bw + 0.3, 0.24, reach)
      add('wood', cx, y - 0.02, hd + reach / 2, bw + 0.1, 0.05, reach - 0.2)
      add('rail', cx, y + 0.72, hd + reach - 0.06, bw + 0.2, 0.96, 0.04)
      add('bronze', cx, y + 1.24, hd + reach - 0.06, bw + 0.3, 0.07, 0.09)
      for (const sx of [-1, 1]) {
        add('rail', cx + sx * (bw / 2 + 0.1), y + 0.72, hd + reach / 2, 0.04, 0.96, reach - 0.1)
        add('bronze', cx + sx * (bw / 2 + 0.1), y + 1.24, hd + reach / 2, 0.07, 0.07, reach)
      }
      if (rand() > 0.35) {
        const px = cx + (rand() - 0.5) * (bw - 1.4)
        add('stone', px, y + 0.42, hd + reach - 0.38, 0.9, 0.36, 0.36)
        add('planter', px, y + 0.75, hd + reach - 0.38, 0.82, 0.34, 0.32, rand() * 0.4)
      }
    }

    // Window bays
    add('slab', 1, mid + 0.08, hd + 0.22, 3.5, B.floorH - 0.35, 0.44)
    add(pane(), 1, mid + 0.1, hd + 0.46, 2.6, 1.95, 0.06)
    add('frame', 1, mid + 0.1, hd + 0.5, 0.08, 1.95, 0.06)
    add('frame', 1, mid + 1.12, hd + 0.5, 2.8, 0.1, 0.1)
    add('frame', 1, mid - 0.92, hd + 0.5, 2.8, 0.1, 0.1)
    window_('front', -5.55, mid + 0.1, 2.4, 1.85)
    window_('front', 9.55, mid + 0.1, 2.5, 2.05)
    for (const fx of [7.7, 8.0, 11.25, 11.55, 11.85]) add('bronze', fx, mid, hd + 0.42, 0.09, B.floorH, 0.8)

    // Side and rear elevations
    for (const z of [-3.5, 0, 3.5]) {
      window_('right', z, mid + 0.1, 1.7, 2.1)
      window_('left', z, mid + 0.1, 1.5, 1.65)
    }
    for (const z of [-4.62, -2.38, 1.15, 4.65]) add('bronze', hw + 0.34, mid, z, 0.68, B.floorH, 0.08)
    add('green', -hw - 0.09, mid, 1.75, 0.18, B.floorH, 1.2)
    for (const x of [-9.4, -5.4, -1, 3.4, 7.2, 10]) window_('back', x, mid + 0.1, 1.7, 1.6)
  }

  // Fins framing the balcony stacks
  const stackH = ROOF - floorBase(1)
  for (const x of [-12.05, -7.45, 3.05, 7.45]) add('render', x, floorBase(1) + stackH / 2, hd + 0.95, 0.28, stackH, 1.9)

  // Roofline
  add('slab', 0, ROOF + 0.16, 0, B.width + 0.8, 0.34, B.depth + 0.8)
  for (const z of [-hd, hd]) add('render', 0, ROOF + 0.75, z, B.width + 0.2, 0.86, 0.3)
  for (const x of [-hw, hw]) add('render', x, ROOF + 0.75, 0, 0.3, 0.86, B.depth)
  add('slab', 0, ROOF + 1.22, hd, B.width + 0.4, 0.1, 0.45)
  add('green', -2.35, ROOF + 1.7, 3.9, 3.1, 3.2, 5)
  add('slab', -2.35, ROOF + 3.4, 3.9, 3.5, 0.22, 5.4)
  for (let x = 2.4; x <= 11.2; x += 0.55) add('wood', x, ROOF + 3.05, 1.2, 0.14, 0.18, 7.6)
  for (const z of [-2.4, 4.8]) add('bronze', 6.8, ROOF + 2.88, z, 9.2, 0.16, 0.16)
  for (const x of [2.4, 6.8, 11.2]) for (const z of [-2.4, 4.8]) add('bronze', x, ROOF + 1.6, z, 0.14, 2.6, 0.14)
  add('stone', -8, ROOF + 0.9, -1, 4.6, 1.1, 3.4)
  for (let x = -11; x <= -5; x += 1.2) add('planter', x, ROOF + 0.7, 4.7, 0.9, 0.7, 0.8, x)

  return parts
}

export function Building() {
  const parts = useMemo(compose, [])
  return (
    <group>
      {(Object.keys(parts) as MatKey[]).map((k) => (
        <Instanced key={k} items={parts[k]} material={M[k]} castShadow={k !== 'rail' && k !== 'curtain'} />
      ))}
    </group>
  )
}

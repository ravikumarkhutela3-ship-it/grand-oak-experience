import { Html, RoundedBox } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { LAYOUTS, type Furniture, type Layout, type Room, type Wall } from '../data/layouts'
import { live } from '../lib/live'
import { useStore } from '../lib/store'
import { flora } from './assets'
import { shrubMaterial } from './foliage'
import { Instanced } from './Instanced'
import { surface } from './surface'

const H = 2.7
const std = (color: string, roughness = 0.85, metalness = 0, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra })

const m = {
  plaster: surface(std('#ece4d4', 0.94), 'plaster', { scale: 0.6, tone: 0.45, bump: 0.35 }),
  accent: surface(std('#365642', 0.9), 'plaster', { scale: 0.6, tone: 0.6, bump: 0.35 }),
  cut: std('#34373a', 0.9),
  frame: std('#3a3d3f', 0.4, 0.6),
  glass: std('#bcd8d6', 0.05, 0.3, { transparent: true, opacity: 0.22, depthWrite: false }),
  bronze: std('#9a7448', 0.32, 0.8),
  oak: surface(std('#b98d60', 0.55), 'wood', { scale: 0.8, tone: 0.8, bump: 0.3, joinery: true }),
  walnut: surface(std('#7a573b', 0.5), 'wood', { scale: 0.8, tone: 0.8, bump: 0.3, joinery: true }),
  linen: surface(std('#e0d6c3', 0.97), 'fabric', { scale: 1.6, tone: 0.7, bump: 0.7 }),
  white: std('#f6f2ea', 0.5),
  forest: surface(std('#34553f', 0.92), 'fabric', { scale: 1.6, tone: 0.7, bump: 0.7 }),
  clay: surface(std('#bd9a72', 0.9), 'fabric', { scale: 1.6, tone: 0.7, bump: 0.7 }),
  stoneTop: std('#d8d3c8', 0.25, 0.1),
  charcoal: std('#2f3133', 0.55, 0.2),
  screen: std('#14181b', 0.12, 0.5),
  glow: std('#fff0d2', 0.6, 0, { emissive: new THREE.Color('#ffc57a'), emissiveIntensity: 3.2 }),
}
/** Walls get a dark top face so a view from above reads like a section drawing. */
const wallFaces = (side: THREE.Material) => [side, side, m.cut, side, side, side]

type V = [number, number, number]
function Soft({ p, s, mat, r = 0.05 }: { p: V; s: V; mat: THREE.Material; r?: number }) {
  return <RoundedBox args={s} radius={Math.min(r, Math.min(...s) / 2.2)} smoothness={3} position={p} material={mat} castShadow receiveShadow />
}
function Hard({ p, s, mat }: { p: V; s: V; mat: THREE.Material | THREE.Material[] }) {
  return (
    <mesh position={p} material={mat} castShadow receiveShadow>
      <boxGeometry args={s} />
    </mesh>
  )
}
function Cyl({ p, r, h, mat, r2 }: { p: V; r: number; h: number; mat: THREE.Material; r2?: number }) {
  return (
    <mesh position={p} material={mat} castShadow receiveShadow>
      <cylinderGeometry args={[r, r2 ?? r, h, 24]} />
    </mesh>
  )
}

/** Each piece is modelled facing +z, then rotated into place. */
function Piece({ f }: { f: Furniture }) {
  const { w, d } = f
  let body: React.ReactNode
  switch (f.kind) {
    case 'sofa':
    case 'armchair': {
      const fabric = f.kind === 'sofa' ? m.linen : m.clay
      const seats = f.kind === 'sofa' ? 3 : 1
      body = (
        <>
          <Soft p={[0, 0.25, 0]} s={[w, 0.24, d]} mat={fabric} r={0.1} />
          <Soft p={[0, 0.62, -d / 2 + 0.12]} s={[w, 0.52, 0.22]} mat={fabric} r={0.1} />
          {[-1, 1].map((s) => <Soft key={s} p={[s * (w / 2 - 0.09), 0.48, 0]} s={[0.18, 0.34, d]} mat={fabric} r={0.08} />)}
          {Array.from({ length: seats }, (_, i) => {
            const cw = (w - 0.38) / seats
            return <Soft key={i} p={[-(w - 0.38) / 2 + cw * (i + 0.5), 0.44, 0.08]} s={[cw - 0.03, 0.17, d - 0.28]} mat={fabric} r={0.08} />
          })}
          {f.kind === 'sofa' && <Soft p={[-w / 2 + 0.5, 0.66, -0.12]} s={[0.46, 0.34, 0.18]} mat={m.forest} r={0.09} />}
          {[-1, 1].map((x) => [-1, 1].map((z) => <Cyl key={`${x}${z}`} p={[x * (w / 2 - 0.12), 0.07, z * (d / 2 - 0.12)]} r={0.03} h={0.14} mat={m.walnut} />))}
        </>
      )
      break
    }
    case 'coffee':
      body = (
        <>
          <Soft p={[0, 0.38, 0]} s={[w, 0.07, d]} mat={m.walnut} />
          <Hard p={[0, 0.19, 0]} s={[w * 0.6, 0.34, d * 0.6]} mat={m.charcoal} />
          <Cyl p={[0, 0.5, 0.12]} r={0.09} r2={0.06} h={0.17} mat={m.white} />
        </>
      )
      break
    case 'tv':
      body = (
        <>
          <Soft p={[0, 0.28, 0]} s={[w, 0.4, d]} mat={m.oak} />
          <Hard p={[0, 1.22, -d / 2 + 0.07]} s={[w * 0.8, 0.86, 0.06]} mat={m.screen} />
          <Cyl p={[w * 0.36, 0.62, 0]} r={0.07} h={0.28} mat={m.bronze} />
        </>
      )
      break
    case 'bed':
      body = (
        <>
          <Soft p={[0, 0.2, 0]} s={[w, 0.26, d]} mat={m.walnut} />
          <Soft p={[0, 0.45, 0.04]} s={[w - 0.1, 0.26, d - 0.18]} mat={m.white} r={0.09} />
          <Soft p={[0, 0.58, 0.45]} s={[w - 0.04, 0.09, d - 1.05]} mat={m.forest} r={0.04} />
          <Soft p={[0, 0.8, -d / 2 + 0.05]} s={[w + 0.12, 1.05, 0.12]} mat={m.clay} r={0.05} />
          {[-1, 1].map((s) => <Soft key={s} p={[s * w * 0.23, 0.66, -d / 2 + 0.42]} s={[w * 0.4, 0.14, 0.4]} mat={m.linen} r={0.07} />)}
          {[-1, 1].map((s) => (
            <group key={s} position={[s * (w / 2 + 0.32), 0, -d / 2 + 0.3]}>
              <Soft p={[0, 0.25, 0]} s={[0.46, 0.44, 0.42]} mat={m.oak} />
              <Cyl p={[0, 0.55, 0]} r={0.02} h={0.16} mat={m.bronze} />
              <Cyl p={[0, 0.7, 0]} r={0.09} r2={0.13} h={0.17} mat={m.glow} />
            </group>
          ))}
        </>
      )
      break
    case 'wardrobe':
      body = (
        <>
          <Hard p={[0, 1.13, 0]} s={[w, 2.2, d]} mat={m.oak} />
          {[-0.25, 0, 0.25].map((k) => <Hard key={k} p={[k * w, 1.13, d / 2 + 0.006]} s={[0.014, 2.12, 0.01]} mat={m.walnut} />)}
          {[-0.28, -0.22, 0.22, 0.28].map((k) => <Hard key={k} p={[k * w, 1.15, d / 2 + 0.025]} s={[0.02, 0.34, 0.025]} mat={m.bronze} />)}
        </>
      )
      break
    case 'counter':
      body = (
        <>
          <Hard p={[0, 0.45, 0]} s={[w, 0.86, d - 0.06]} mat={m.forest} />
          <Hard p={[0, 0.91, 0]} s={[w + 0.02, 0.06, d]} mat={m.stoneTop} />
          {Array.from({ length: Math.round(w / 0.65) }, (_, i) => (
            <Hard key={i} p={[-w / 2 + (i + 0.5) * (w / Math.round(w / 0.65)), 0.74, d / 2 - 0.015]} s={[0.26, 0.022, 0.025]} mat={m.bronze} />
          ))}
          <Hard p={[w * 0.18, 0.95, 0]} s={[0.62, 0.015, 0.44]} mat={m.screen} />
          <Hard p={[-w * 0.24, 0.945, 0.02]} s={[0.52, 0.012, 0.38]} mat={m.frame} />
          <Cyl p={[-w * 0.24, 1.09, -0.23]} r={0.018} h={0.3} mat={m.bronze} />
          <Cyl p={[w * 0.38, 1.05, -0.12]} r={0.09} h={0.2} mat={m.white} />
        </>
      )
      break
    case 'fridge':
      body = (
        <>
          <Soft p={[0, 0.95, 0]} s={[w, 1.86, d]} mat={m.stoneTop} />
          <Hard p={[0, 1.18, d / 2 + 0.004]} s={[w, 0.012, 0.008]} mat={m.frame} />
          <Hard p={[-w * 0.32, 1.45, d / 2 + 0.03]} s={[0.025, 0.36, 0.025]} mat={m.frame} />
        </>
      )
      break
    case 'dining':
      body = (
        <>
          <Cyl p={[0, 0.75, 0]} r={w / 2} h={0.06} mat={m.oak} />
          <Cyl p={[0, 0.37, 0]} r={0.07} r2={0.22} h={0.72} mat={m.charcoal} />
          {[0, 1, 2, 3].map((i) => (
            <group key={i} rotation-y={(i * Math.PI) / 2}>
              <Soft p={[0, 0.45, w / 2 + 0.18]} s={[0.42, 0.07, 0.4]} mat={m.walnut} />
              <Soft p={[0, 0.7, w / 2 + 0.36]} s={[0.4, 0.4, 0.05]} mat={m.walnut} />
              <Hard p={[0, 0.22, w / 2 + 0.18]} s={[0.05, 0.43, 0.05]} mat={m.charcoal} />
            </group>
          ))}
          <Cyl p={[0, 0.86, 0]} r={0.1} r2={0.07} h={0.15} mat={m.white} />
        </>
      )
      break
    case 'plant':
      body = (
        <>
          <Cyl p={[0, 0.24, 0]} r={w * 0.38} r2={w * 0.28} h={0.46} mat={m.clay} />
          <Instanced items={[0, 2.1, 4.2].map((r, i) => ({ p: [0, 0.4 + i * 0.16, 0], s: [w * (1.5 - i * 0.25), w * (1.9 + i * 0.35), w * (1.5 - i * 0.25)], r, c: ['#94a870', '#a3b07a', '#879c68'][i] }))} geometry={flora.shrub} material={shrubMaterial} />
        </>
      )
      break
    case 'rug':
      body = (
        <>
          <Hard p={[0, 0.025, 0]} s={[w, 0.02, d]} mat={m.linen} />
          <Hard p={[0, 0.038, 0]} s={[w - 0.3, 0.008, d - 0.3]} mat={m.clay} />
        </>
      )
      break
    case 'basin':
      body = (
        <>
          <Hard p={[0, 0.5, 0]} s={[w, 0.4, d]} mat={m.oak} />
          <Soft p={[0, 0.77, 0]} s={[w * 0.6, 0.14, d * 0.75]} mat={m.white} r={0.06} />
          <Hard p={[0, 1.5, -d / 2 + 0.03]} s={[w * 0.8, 0.8, 0.03]} mat={m.screen} />
        </>
      )
      break
    case 'wc':
      body = (
        <>
          <Soft p={[0, 0.25, 0.08]} s={[w * 0.8, 0.38, d * 0.7]} mat={m.white} r={0.16} />
          <Soft p={[0, 0.56, -d / 2 + 0.1]} s={[w, 0.5, 0.18]} mat={m.white} />
        </>
      )
      break
    case 'shower':
      body = (
        <>
          <Hard p={[0, 0.05, 0]} s={[w, 0.07, d]} mat={m.stoneTop} />
          <Hard p={[0, 0.95, d / 2]} s={[w * 0.6, 1.75, 0.02]} mat={m.glass} />
          <Cyl p={[w * 0.3, 1.95, -d * 0.2]} r={0.1} h={0.03} mat={m.bronze} />
        </>
      )
      break
    case 'desk':
      body = (
        <>
          <Soft p={[0, 0.75, 0]} s={[w, 0.06, d]} mat={m.oak} />
          {[-1, 1].map((s) => <Hard key={s} p={[s * (w / 2 - 0.08), 0.37, 0]} s={[0.05, 0.72, d - 0.1]} mat={m.charcoal} />)}
          <Hard p={[0, 1.04, -0.14]} s={[0.62, 0.38, 0.035]} mat={m.screen} />
          <Cyl p={[-w * 0.35, 0.93, 0]} r={0.07} r2={0.1} h={0.12} mat={m.glow} />
        </>
      )
      break
    case 'bench':
      body = (
        <>
          <Soft p={[0, 0.4, 0]} s={[w, 0.14, d]} mat={m.forest} />
          {[-1, 1].map((s) => <Hard key={s} p={[s * (w / 2 - 0.12), 0.17, 0]} s={[0.06, 0.33, d - 0.08]} mat={m.bronze} />)}
        </>
      )
      break
    case 'lamp':
      body = (
        <>
          <Cyl p={[0, 0.03, 0]} r={0.18} h={0.05} mat={m.charcoal} />
          <Cyl p={[0, 0.8, 0]} r={0.018} h={1.55} mat={m.bronze} />
          <Cyl p={[0, 1.62, 0]} r={0.15} r2={0.24} h={0.28} mat={m.glow} />
        </>
      )
      break
  }
  return (
    <group position={[f.x, 0, f.z]} rotation-y={((f.rot ?? 0) * Math.PI) / 180}>
      {body}
    </group>
  )
}

function WallPiece({ wall }: { wall: Wall }) {
  const ref = useRef<THREE.Group>(null)
  const dx = wall.x2 - wall.x1
  const dz = wall.z2 - wall.z1
  const len = Math.hypot(dx, dz)
  const cx = (wall.x1 + wall.x2) / 2
  const cz = (wall.z1 + wall.z2) / 2
  const rot = -Math.atan2(dz, dx)
  const accent = wall.x1 === wall.x2 && wall.kind === 'wall' && wall.x1 < -4 && cz > -0.5

  useFrame((_, dt) => {
    let target = 1
    if (wall.kind !== 'rail' && !live.topDown) {
      // Cut down any wall standing between the camera and the room being viewed.
      const vx = live.camX - live.tx
      const vz = live.camZ - live.tz
      const n = Math.hypot(vx, vz) || 1
      const px = Math.min(Math.max(live.tx, Math.min(wall.x1, wall.x2)), Math.max(wall.x1, wall.x2))
      const pz = Math.min(Math.max(live.tz, Math.min(wall.z1, wall.z2)), Math.max(wall.z1, wall.z2))
      if (((px - live.tx) * vx + (pz - live.tz) * vz) / n > 0.9) target = 0.2
    }
    const g = ref.current!
    const goal = Math.max(0.03, target * live.wall)
    g.scale.y = useStore.getState().reducedMotion ? goal : THREE.MathUtils.damp(g.scale.y, goal, 6, dt)
  })

  const t = 0.16
  let body: React.ReactNode
  if (wall.kind === 'wall') body = <Hard p={[0, H / 2, 0]} s={[len + t * 0.9, H, t]} mat={wallFaces(accent ? m.accent : m.plaster)} />
  else if (wall.kind === 'window')
    body = (
      <>
        <Hard p={[0, 0.45, 0]} s={[len + 0.02, 0.9, t]} mat={wallFaces(m.plaster)} />
        <Hard p={[0, 2.5, 0]} s={[len + 0.02, 0.4, t]} mat={wallFaces(m.plaster)} />
        <Hard p={[0, 1.6, 0]} s={[len, 1.4, 0.03]} mat={m.glass} />
        {[-0.5, 0, 0.5].map((k) => <Hard key={k} p={[k * (len - 0.05), 1.6, 0]} s={[0.055, 1.4, 0.09]} mat={m.frame} />)}
        <Hard p={[0, 0.93, 0]} s={[len, 0.07, 0.24]} mat={m.white} />
      </>
    )
  else if (wall.kind === 'slider')
    body = (
      <>
        <Hard p={[0, 2.53, 0]} s={[len, 0.34, t]} mat={wallFaces(m.plaster)} />
        <Hard p={[0, 0.03, 0]} s={[len, 0.05, 0.16]} mat={m.frame} />
        <Hard p={[-len * 0.25, 1.2, -0.03]} s={[len * 0.5, 2.32, 0.025]} mat={m.glass} />
        <Hard p={[len * 0.12, 1.2, 0.04]} s={[len * 0.5, 2.32, 0.025]} mat={m.glass} />
        {[-0.5, -0.13, 0, 0.37, 0.5].map((k) => <Hard key={k} p={[k * (len - 0.05), 1.2, k === -0.13 || k === 0.37 ? 0.04 : -0.03]} s={[0.055, 2.34, 0.05]} mat={m.frame} />)}
      </>
    )
  else
    body = (
      <>
        <Hard p={[0, 0.55, 0]} s={[len, 0.9, 0.025]} mat={m.glass} />
        <Hard p={[0, 1.05, 0]} s={[len + 0.07, 0.07, 0.1]} mat={m.bronze} />
        {Array.from({ length: Math.ceil(len / 1.4) + 1 }, (_, i) => (
          <Hard key={i} p={[-len / 2 + i * (len / Math.ceil(len / 1.4)), 0.52, 0]} s={[0.045, 1.04, 0.045]} mat={m.frame} />
        ))}
      </>
    )
  return (
    <group position={[cx, 0, cz]} rotation-y={rot}>
      <group ref={ref}>{body}</group>
    </group>
  )
}

const floors = {
  wood: surface(std('#c0966a', 0.5), 'wood', { scale: 0.42, tone: 0.9, bump: 0.35 }),
  tile: surface(std('#ddd6c8', 0.34), 'paver', { scale: 0.34, tone: 0.6, bump: 0.5 }),
  stone: surface(std('#c4b89f', 0.7), 'stone', { scale: 0.6, tone: 0.9, bump: 0.8 }),
}
function RoomFloor({ room }: { room: Room }) {
  const key = room.type === 'bath' || room.type === 'kitchen' ? 'tile' : room.type === 'balcony' ? 'stone' : 'wood'
  return (
    <mesh rotation-x={-Math.PI / 2} position={[room.x + room.w / 2, 0.012, room.z + room.d / 2]} material={floors[key]} receiveShadow>
      <planeGeometry args={[room.w, room.d]} />
    </mesh>
  )
}

function Model({ layout }: { layout: Layout }) {
  const bounds = useMemo(() => {
    const xs = layout.rooms.flatMap((r) => [r.x, r.x + r.w])
    const zs = layout.rooms.flatMap((r) => [r.z, r.z + r.d])
    const [a, b, c, d] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]
    return { w: b - a, d: d - c, x: (a + b) / 2, z: (c + d) / 2 }
  }, [layout])
  const living = layout.rooms.find((r) => r.id === 'living')!
  return (
    <group>
      <Soft p={[bounds.x, -0.26, bounds.z]} s={[bounds.w + 0.5, 0.5, bounds.d + 0.5]} mat={m.plaster} r={0.04} />
      <Hard p={[bounds.x, -0.9, bounds.z]} s={[bounds.w - 0.6, 0.8, bounds.d - 0.6]} mat={m.forest} />
      {layout.rooms.map((r) => <RoomFloor key={r.id} room={r} />)}
      {layout.walls.map((w, i) => <WallPiece key={i} wall={w} />)}
      {layout.furniture.map((f, i) => <Piece key={i} f={f} />)}
      <pointLight position={[living.x + living.w / 2, 2.2, living.z + living.d / 2]} color="#ffd3a0" intensity={6} distance={9} decay={1.6} />
    </group>
  )
}

export function Apartment() {
  const group = useRef<THREE.Group>(null)
  const model = useRef<THREE.Group>(null)
  const active = useStore((s) => s.activeShot)
  const aptView = useStore((s) => s.aptView)
  const aptRoom = useStore((s) => s.aptRoom)
  const planLayout = useStore((s) => s.planLayout)
  const planMode = useStore((s) => s.planMode)
  const planRoom = useStore((s) => s.planRoom)
  const hotspot = useStore((s) => s.hotspot)
  const [shown, setShown] = useState(false)
  const inPlans = active === 'plans'
  const layout = LAYOUTS[inPlans ? planLayout : 'a']

  useFrame(() => {
    const v = live.scene === 'int'
    group.current!.visible = v
    if (v !== shown) setShown(v)
    const s = useStore.getState()
    // The 2D drawing stands alone; the model appears when the 3D apartment is chosen.
    model.current!.visible = !(s.activeShot === 'plans' && s.planMode === '2d')
  })

  const labels = shown && ((inPlans && planMode === '3d') || (!inPlans && (aptView === 'plan' || aptRoom === 'layout')))
  const dots =
    shown && !inPlans && aptView === 'interior' && active !== 'apt-approach'
      ? layout.hotspots.filter((h) => aptRoom === 'layout' || h.room === aptRoom)
      : shown && inPlans && planMode === '3d'
        ? layout.hotspots.filter((h) => !planRoom || h.room === planRoom)
        : []

  return (
    <group ref={group} visible={false}>
      <mesh rotation-x={-Math.PI / 2} position-y={-1.31} receiveShadow>
        <circleGeometry args={[60, 64]} />
        <meshStandardMaterial color="#d9d0bd" roughness={1} />
      </mesh>
      <group ref={model}>
        <Model key={layout.id} layout={layout} />
      </group>
      {labels &&
        layout.rooms.map((r) => (
          <Html key={`${layout.id}-${r.id}`} position={[r.x + r.w / 2, 0.3, r.z + r.d / 2]} center zIndexRange={[4, 0]} style={{ pointerEvents: 'none' }}>
            <div className="room-label">{r.name}</div>
          </Html>
        ))}
      {dots.map((h) => (
        <Html key={`${layout.id}-${h.id}`} position={[h.x, h.y, h.z]} center zIndexRange={[6, 0]}>
          <button
            className="hotspot"
            data-on={hotspot === h.id}
            aria-label={`Details: ${h.title}`}
            aria-pressed={hotspot === h.id}
            onPointerEnter={(e) => e.pointerType === 'mouse' && useStore.getState().set({ hotspot: h.id })}
            onClick={() => useStore.getState().set({ hotspot: h.id })}
          />
        </Html>
      ))}
    </group>
  )
}

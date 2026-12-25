import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { live } from '../lib/live'
import { useStore } from '../lib/store'
import { flora } from './assets'
import { grassMaterial, leafMaterial, shrubMaterial, wind } from './foliage'
import { Instanced, rng, type Item } from './Instanced'
import { fbm, groundHeight, noise2 } from './noise'
import { finish, surface } from './surface'
import { ZONES } from './zones'

const std = (color: string, roughness = 0.9, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness })
const G = {
  lawn: surface(std('#a3ad70', 1), 'lawn', { scale: 0.42, tone: 1, bump: 0.7, terrain: true }),
  court: surface(std('#d3c6ae', 0.85), 'paver', { scale: 0.5, tone: 1, bump: 0.8 }),
  path: surface(std('#c9baa0', 0.85), 'paver', { scale: 0.62, tone: 1, bump: 0.8 }),
  walk: surface(std('#b9ad98', 0.9), 'paver', { scale: 0.7, tone: 1, bump: 0.7 }),
  road: surface(std('#6a6865', 0.95), 'asphalt', { scale: 0.45, tone: 1, bump: 0.7 }),
  paint: surface(std('#e4dcc8', 0.8), 'asphalt', { scale: 0.45, tone: 0.8, bump: 0.4 }),
  kerb: surface(std('#d8cfbd', 0.85), 'plaster', { scale: 0.8, tone: 0.8, bump: 0.5, edge: true }),
  wall: surface(std('#e2d6c0', 0.92), 'plaster', { scale: 0.5, tone: 0.9, bump: 0.5, weather: true, edge: true }),
  cap: surface(std('#c2b093', 0.9), 'stone', { scale: 0.5, tone: 1, bump: 0.8, edge: true }),
  rock: surface(std('#9c917f', 0.95), 'plaster', { scale: 0.5, tone: 1, bump: 1.4, weather: true }),
  bark: surface(std('#8a6f55', 1), 'bark', { scale: 0.55, tone: 1, bump: 1.4, uv: true }),
  metal: std('#3f3a33', 0.4, 0.7),
}

/** Ground mesh with dense rings near the site and noise-displaced fields beyond it. */
function terrainGeometry(rings: number, segments: number) {
  const pos: number[] = [0, 0, 0]
  const index: number[] = []
  for (let i = 1; i <= rings; i++) {
    const r = 480 * Math.pow(i / rings, 1.7)
    for (let j = 0; j < segments; j++) {
      const a = (j / segments) * Math.PI * 2
      const x = Math.cos(a) * r
      const z = Math.sin(a) * r
      pos.push(x, groundHeight(x, z), z)
      const n = (j + 1) % segments
      const o = 1 + (i - 1) * segments
      if (i === 1) index.push(0, 1 + n, 1 + j)
      else index.push(o + j - segments, o + n - segments, o + n, o + j - segments, o + n, o + j)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

const inZone = (x: number, z: number, pad = 0) =>
  ZONES.some((q) => Math.abs(x - q.x) < q.w / 2 + pad && Math.abs(z - q.z) < q.d / 2 + pad)
const blocked = (x: number, z: number) => {
  if (Math.abs(x) < 19 && z > -14 && z < 13) return true
  if (Math.abs(x) < 17 && z >= 13 && z < 95) return true
  if (z > 39 && z < 56) return true
  return inZone(x, z, 2)
}
const paved = (x: number, z: number) =>
  (Math.abs(x) < 13.4 && Math.abs(z) < 8) ||
  (Math.abs(x) < 15.5 && z > 6.5 && z < 17.9) ||
  (Math.abs(x + 0.5) < 4.2 && z > 16 && z < 44) ||
  z > 40.4

const KINDS = ['a', 'b', 'c'] as const

function plantTrees(count: number) {
  const r = rng(97)
  const trees: Record<(typeof KINDS)[number], Item[]> = { a: [], b: [], c: [] }
  const under: Item[] = []
  const tones = ['#a0ad78', '#adb37d', '#879a6c', '#bbb486', '#93a474']
  const plant = (x: number, z: number, s: number) => {
    const y = groundHeight(x, z)
    const item: Item = { p: [x, y - 0.05, z], s: [s * (0.9 + r() * 0.2), s * (0.9 + r() * 0.25), s * (0.9 + r() * 0.2)], r: r() * 6.28, c: tones[Math.floor(r() * tones.length)] }
    trees[KINDS[Math.floor(r() * 3)]].push(item)
    if (Math.hypot(x, z) < 90 && r() > 0.45)
      for (let k = 0; k < 3; k++) {
        const a = r() * 6.28
        const d = 0.9 + r() * 1.6
        const w = 1.1 + r() * 1.2
        under.push({ p: [x + Math.cos(a) * d, y - 0.05, z + Math.sin(a) * d], s: [w, w * (0.7 + r() * 0.5), w], r: a, c: tones[Math.floor(r() * tones.length)] })
      }
  }
  // Avenue along the approach, set wide so the entrance stays in view
  for (let z = 23; z <= 37; z += 7) for (const x of [-21, 19]) plant(x, z, 0.95 + r() * 0.2)
  let placed = 0
  for (let tries = 0; placed < count && tries < count * 30; tries++) {
    const a = r() * Math.PI * 2
    const d = 24 + Math.pow(r(), 0.75) * 230
    const x = Math.cos(a) * d
    const z = Math.sin(a) * d * 0.9
    if (blocked(x, z) || (z > 14 && z < 39 && Math.abs(x) < 46)) continue
    // Noise gathers the trees into groves with clearings between them.
    if (fbm(x * 0.022 + 30, z * 0.022, 3) < 0.4 + r() * 0.08) continue
    plant(x, z, 0.85 + r() * 0.75 + (d > 120 ? 0.35 : 0))
    placed++
  }
  return { trees, under }
}

function plantGrass(step: number) {
  const r = rng(211)
  const open: Item[] = []
  const zoned: Item[] = []
  const tones = ['#b3ba78', '#a6b06c', '#bfc283', '#9aa866']
  for (let x = -54; x <= 54; x += step)
    for (let z = -26; z <= 42; z += step) {
      const px = x + (r() - 0.5) * step
      const pz = z + (r() - 0.5) * step
      if (paved(px, pz)) continue
      const thick = noise2(px * 0.16, pz * 0.16)
      if (thick < 0.16) continue
      const s = 0.95 + r() * 0.35
      const item: Item = { p: [px, 0, pz], s: [s, 0.7 + thick * 0.9, s], r: r() * 6.28, c: tones[Math.floor(r() * 4)] }
      ;(inZone(px, pz, 0.4) ? zoned : open).push(item)
    }
  return { open, zoned }
}

/** The signature tree, grown and leafed in Blender. */
function GrandOak() {
  const at = useMemo<Item[]>(() => [{ p: [-23, 0, 17], s: [1.22, 1.22, 1.22], r: 2.2, c: '#a9b073' }], [])
  const rocks = useMemo(() => {
    const spots: [number, number, number][] = [[-20.4, 19.2, 1.5], [-25.6, 18.4, 1.1], [-21.2, 14.4, 0.9], [-25, 14.6, 1.7], [-19.6, 18.1, 0.7]]
    const make = (k: number): Item[] => spots.filter((_, i) => i % 2 === k).map(([x, z, s], i) => ({ p: [x, s * 0.12, z], s: [s, s, s], r: i * 2.1 + k }))
    return [make(0), make(1)]
  }, [])
  return (
    <group>
      <Instanced items={at} geometry={flora.oak_wood} material={G.bark} />
      <Instanced items={at} geometry={flora.oak_leaf} material={leafMaterial} />
      <Instanced items={rocks[0]} geometry={flora.rock_a} material={G.rock} />
      <Instanced items={rocks[1]} geometry={flora.rock_b} material={G.rock} />
      <mesh rotation-x={-Math.PI / 2} position={[-23, 0.06, 17]} material={G.path} receiveShadow>
        <ringGeometry args={[2.9, 3.4, 64]} />
      </mesh>
    </group>
  )
}

function Birds() {
  const ref = useRef<THREE.Group>(null)
  const wing = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.18, 0.95, 0, -0.12, 0, 0, -0.2], 3))
    return g
  }, [])
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#3c4246', side: THREE.DoubleSide }), [])
  useFrame(({ clock }) => {
    const still = useStore.getState().reducedMotion
    ref.current!.visible = !still
    if (still) return
    const t = clock.elapsedTime
    ref.current!.children.forEach((b, i) => {
      const a = t * 0.085 + i * 0.16 + (i % 3) * 0.05
      const rad = 46 + (i % 4) * 3.4
      b.position.set(Math.cos(a) * rad, 40 + Math.sin(t * 0.5 + i) * 1.4 + (i % 3) * 2, Math.sin(a) * rad * 0.6 - 18)
      b.rotation.y = -a
      const flap = Math.sin(t * 6.5 + i * 1.7) * 0.55
      b.children[0].rotation.z = flap
      b.children[1].rotation.z = -flap
    })
  })
  return (
    <group ref={ref}>
      {Array.from({ length: 7 }, (_, i) => (
        <group key={i} scale={0.75}>
          <group><mesh geometry={wing} material={mat} /></group>
          <group><mesh geometry={wing} material={mat} scale-x={-1} /></group>
        </group>
      ))}
    </group>
  )
}

function FallingLeaves({ count }: { count: number }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const seeds = useMemo(() => {
    const r = rng(31)
    return Array.from({ length: count }, () => [r() * 18 - 9, r() * 10, r() * 16 - 8, 0.5 + r()])
  }, [count])
  const dummy = useMemo(() => new THREE.Object3D(), [])
  useFrame(({ clock }) => {
    const still = useStore.getState().reducedMotion
    ref.current!.visible = !still
    if (still) return
    const t = clock.elapsedTime
    seeds.forEach(([x, y, z, s], i) => {
      const fall = (((y - t * 0.45 * s) % 10) + 10) % 10
      dummy.position.set(-21 + x + Math.sin(t * s + i) * 1.1 + (10 - fall) * 0.35, fall + 0.1, 18 + z)
      dummy.rotation.set(t * s, i, t * 0.7)
      dummy.scale.setScalar(0.17)
      dummy.updateMatrix()
      ref.current!.setMatrixAt(i, dummy.matrix)
    })
    ref.current!.instanceMatrix.needsUpdate = true
  })
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]} frustumCulled={false}>
      <planeGeometry args={[1, 0.6]} />
      <meshStandardMaterial color="#a88f4e" side={THREE.DoubleSide} />
    </instancedMesh>
  )
}

/** Kerbs, boundary wall, lamps and road markings, all built from repeated boxes. */
function hardscape() {
  const kerbs: Item[] = []
  const walls: Item[] = []
  const caps: Item[] = []
  const metal: Item[] = []
  const lamps: Item[] = []
  const paint: Item[] = []
  for (let z = 18.2; z < 41; z += 1.02) for (const x of [-4.35, 3.35]) kerbs.push({ p: [x, 0.05, z], s: [0.18, 0.2, 1] })
  for (let x = -15; x <= 15; x += 1.02) if (x < -4.4 || x > 3.4) kerbs.push({ p: [x, 0.05, 17.6], s: [1, 0.2, 0.18] })
  for (let z = 7.4; z < 17.6; z += 1.02) for (const x of [-15.1, 15.1]) kerbs.push({ p: [x, 0.05, z], s: [0.18, 0.2, 1] })
  for (let x = -140; x <= 140; x += 2.04) for (const z of [44.75, 53.4]) kerbs.push({ p: [x, 0.05, z], s: [2, 0.22, 0.2] })
  // Low boundary wall with railings, open at the entrance
  for (let x = 12.5; x < 47; x += 4) for (const s of [-1, 1]) {
    walls.push({ p: [s * (x + 2), 0.42, 41.2], s: [3.6, 0.84, 0.24] })
    caps.push({ p: [s * x, 0.85, 41.2], s: [0.46, 1.7, 0.46] }, { p: [s * x, 1.74, 41.2], s: [0.6, 0.1, 0.6] })
    for (let k = 0; k < 12; k++) metal.push({ p: [s * (x + 0.42 + k * 0.29), 1.17, 41.2], s: [0.035, 0.66, 0.035] })
    metal.push({ p: [s * (x + 2), 1.5, 41.2], s: [3.6, 0.05, 0.06] })
  }
  for (let z = 20; z <= 40; z += 5) for (const x of [-5, 4]) {
    metal.push({ p: [x, 0.45, z], s: [0.1, 0.9, 0.1] }, { p: [x, 1.04, z], s: [0.26, 0.04, 0.26] })
    lamps.push({ p: [x, 0.95, z], s: [0.18, 0.14, 0.18] })
  }
  // Street lights
  for (let x = -100; x <= 100; x += 25) {
    metal.push({ p: [x + 6, 3.4, 44.2], s: [0.13, 6.8, 0.13] }, { p: [x + 6, 6.75, 45.1], s: [0.09, 0.09, 1.9] }, { p: [x + 6, 6.7, 46], s: [0.28, 0.09, 0.7] })
    lamps.push({ p: [x + 6, 6.63, 46], s: [0.22, 0.05, 0.6] })
  }
  for (let x = -145; x <= 145; x += 10) paint.push({ p: [x, 0.036, 49], s: [3.4, 0.01, 0.15] })
  for (const z of [45.2, 52.9]) paint.push({ p: [0, 0.036, z], s: [420, 0.01, 0.12] })
  return { kerbs, walls, caps, metal, lamps, paint }
}

export function Landscape() {
  const quality = useStore((s) => s.quality)
  const high = quality === 'high'
  const { trees, under } = useMemo(() => plantTrees(high ? 330 : 120), [high])
  const grass = useMemo(() => plantGrass(high ? 1 : 1.9), [high])
  const ground = useMemo(() => terrainGeometry(high ? 90 : 50, high ? 160 : 80), [high])
  const site = useMemo(hardscape, [])
  const zoned = useRef<THREE.Group>(null)

  const hedges = useMemo(() => {
    const r = rng(53)
    const out: Item[] = [...under]
    const row = (x0: number, x1: number, z: number) => {
      for (let x = x0; x <= x1; x += 0.62)
        out.push({ p: [x, -0.08, z + (r() - 0.5) * 0.16], s: [1.25, 1.15 + r() * 0.3, 1.2], r: r() * 6.28, c: r() > 0.5 ? '#8a9f68' : '#97a972' })
    }
    row(-17.5, -5.4, 18.4)
    row(4.4, 17.5, 18.4)
    // Flowering borders along the path
    for (let z = 20; z < 40; z += 0.8) for (const x of [-5.5, 4.5]) out.push({ p: [x, -0.05, z], s: [0.8, 0.62 + r() * 0.25, 0.8], r: r() * 6.28, c: r() > 0.62 ? '#e0a184' : r() > 0.5 ? '#ead9a0' : '#a3b47c' })
    // Planting against the boundary wall
    for (let x = 12.5; x < 47; x += 0.9) for (const s of [-1, 1]) out.push({ p: [s * x, -0.05, 40.2 + r() * 0.3], s: [1.4, 1.2 + r() * 0.6, 1.3], r: r() * 6.28, c: r() > 0.5 ? '#8a9f68' : '#a3ae7a' })
    return out
  }, [under])
  const lampMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#f5e7c8', emissive: '#ffb765', emissiveIntensity: 0.2 }), [])

  useFrame((_, dt) => {
    if (!useStore.getState().reducedMotion) wind.value += Math.min(dt, 0.05)
    lampMat.emissiveIntensity = 0.15 + finish.night.value * 9
    // Grass lies down where the lifestyle placeholders rise.
    const up = 1 - Math.min(1, live.zones * 1.6)
    zoned.current!.visible = up > 0.02
    zoned.current!.scale.y = Math.max(0.01, up)
  })

  const flat = (w: number, d: number, x: number, z: number, y: number, mat: THREE.Material) => (
    <mesh rotation-x={-Math.PI / 2} position={[x, y, z]} material={mat} receiveShadow>
      <planeGeometry args={[w, d]} />
    </mesh>
  )

  return (
    <group>
      <mesh geometry={ground} material={G.lawn} receiveShadow />
      {flat(30, 10.5, 0, 12.2, 0.03, G.court)}
      {flat(7.4, 26, -0.5, 30.2, 0.035, G.path)}
      {flat(420, 3, 0, 43.2, 0.03, G.walk)}
      {flat(420, 8.6, 0, 49, 0.025, G.road)}
      <Instanced items={site.kerbs} material={G.kerb} />
      <Instanced items={site.walls} material={G.wall} />
      <Instanced items={site.caps} material={G.cap} />
      <Instanced items={site.metal} material={G.metal} />
      <Instanced items={site.paint} material={G.paint} castShadow={false} />
      <Instanced items={site.lamps} material={lampMat} castShadow={false} />
      {KINDS.map((k) => (
        <group key={k}>
          <Instanced items={trees[k]} geometry={flora[`tree_${k}_wood`]} material={G.bark} />
          <Instanced items={trees[k]} geometry={flora[`tree_${k}_leaf`]} material={leafMaterial} />
        </group>
      ))}
      <Instanced items={hedges} geometry={flora.shrub} material={shrubMaterial} />
      <Instanced items={grass.open} geometry={flora.grass} material={grassMaterial} castShadow={false} />
      <group ref={zoned}>
        <Instanced items={grass.zoned} geometry={flora.grass} material={grassMaterial} castShadow={false} />
      </group>
      <GrandOak />
      <FallingLeaves count={high ? 46 : 18} />
      <Birds />
    </group>
  )
}

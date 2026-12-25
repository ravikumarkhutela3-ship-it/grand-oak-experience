import { Html } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { AMENITIES } from '../data/project'
import { live } from '../lib/live'
import { flora } from './assets'
import { Cars } from './Cars'
import { shrubMaterial } from './foliage'
import { Instanced, type Item } from './Instanced'
import { useStore } from '../lib/store'
import { ZONES } from './zones'

type V = [number, number, number]
function Block({ p, s, c, r = 0 }: { p: V; s: V; c: string; r?: number }) {
  return (
    <mesh position={p} rotation-y={r} castShadow receiveShadow>
      <boxGeometry args={s} />
      <meshStandardMaterial color={c} roughness={0.8} />
    </mesh>
  )
}
function Bush({ p, s = 1, c = '#93a56c' }: { p: V; s?: number; c?: string }) {
  const items = useMemo(() => [{ p: [p[0], 0.08, p[2]] as V, s: [s * 1.9, s * 1.9, s * 1.9] as V, r: p[0] * 3 + p[2], c }], [p[0], p[2], s, c])
  return <Instanced items={items} geometry={flora.shrub} material={shrubMaterial} />
}
function Disc({ r, y, c, x = 0, z = 0, inner = 0 }: { r: number; y: number; c: string; x?: number; z?: number; inner?: number }) {
  return (
    <mesh rotation-x={-Math.PI / 2} position={[x, y, z]} receiveShadow>
      <ringGeometry args={[inner, r, 48]} />
      <meshStandardMaterial color={c} roughness={0.95} />
    </mesh>
  )
}

function Garden() {
  const ring = Array.from({ length: 16 }, (_, i) => (i / 16) * Math.PI * 2)
  return (
    <>
      <Disc r={6.4} inner={5.1} y={0.09} c="#d8cdb6" />
      <Disc r={2.2} y={0.1} c="#cbbd9f" />
      {ring.map((a, i) => (
        <Bush key={i} p={[Math.cos(a) * 3.8, 0.35, Math.sin(a) * 3.8]} s={0.65 + (i % 3) * 0.16} c={['#9bab72', '#b3ba7c', '#dba488'][i % 3]} />
      ))}
      {[0.6, 2.7, 4.8].map((a) => (
        <group key={a} position={[Math.cos(a) * 7.3, 0, Math.sin(a) * 7.3]} rotation-y={-a}>
          <Block p={[0, 0.45, 0]} s={[0.6, 0.14, 2]} c="#a57c55" />
          <Block p={[0, 0.2, 0]} s={[0.4, 0.4, 1.6]} c="#8d8474" />
        </group>
      ))}
    </>
  )
}
function Pavilion() {
  return (
    <>
      <Block p={[0, 0.16, 0]} s={[11, 0.3, 8]} c="#cfc3aa" />
      {[-4.6, 0, 4.6].map((x) => [-3.1, 3.1].map((z) => <Block key={`${x}${z}`} p={[x, 1.9, z]} s={[0.24, 3.3, 0.24]} c="#8c6a43" />))}
      {Array.from({ length: 15 }, (_, i) => <Block key={i} p={[-5.2 + i * 0.74, 3.7, 0]} s={[0.22, 0.24, 7.6]} c="#a57c55" />)}
      {[-2.4, 2.4].map((x) => (
        <group key={x} position={[x, 0.3, 0]}>
          <Block p={[0, 0.8, 0]} s={[2.2, 0.14, 1.2]} c="#2b4a38" />
          <Block p={[0, 0.4, 0]} s={[0.2, 0.8, 0.2]} c="#34373a" />
          <Block p={[0, 0.45, 1.15]} s={[2, 0.16, 0.45]} c="#a57c55" />
          <Block p={[0, 0.45, -1.15]} s={[2, 0.16, 0.45]} c="#a57c55" />
        </group>
      ))}
    </>
  )
}
function Parking() {
  const parked = useMemo(() => {
    const at = (i: number, z: number, c: string): Item => ({ p: [-6.6 + i * 2.2, 0.1, z], s: [1, 1, 1], r: z > 0 ? Math.PI : 0, c })
    return {
      hatch: [at(0, -4.3, '#e9e8e4'), at(6, -4.3, '#4a5a52'), at(6, 4.3, '#c9cbc8')],
      saloon: [at(2, -4.3, '#b9bec4'), at(4, 4.3, '#1d2126')],
      wedge: [at(4, -4.3, '#e8a90c')],
      supercar: [at(1, 4.3, '#c00d10')],
    }
  }, [])
  return (
    <>
      <Block p={[0, 0.05, 0]} s={[17, 0.1, 15]} c="#77746d" />
      {Array.from({ length: 8 }, (_, i) => [-4.3, 4.3].map((z) => <Block key={`${i}${z}`} p={[-7.7 + i * 2.2, 0.12, z]} s={[0.1, 0.02, 4.4]} c="#ece5d2" />))}
      {(Object.keys(parked) as (keyof typeof parked)[]).map((model) => <Cars key={model} model={model} items={parked[model]} />)}
      {[-6, -2, 2, 6].map((x) => <Bush key={x} p={[x, 0.45, 0]} />)}
    </>
  )
}
function Gate() {
  const arm = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    const still = useStore.getState().reducedMotion
    arm.current!.rotation.z = still ? 0 : Math.max(0, Math.sin(clock.elapsedTime * 0.8)) * 1.15
  })
  return (
    <>
      <Block p={[-7, 1.4, 0]} s={[3, 2.8, 2.8]} c="#e8dfcc" />
      <Block p={[-7, 2.95, 0]} s={[3.8, 0.24, 3.6]} c="#2b4a38" />
      <Block p={[-7, 1.7, 1.42]} s={[2.1, 1.1, 0.06]} c="#4a6668" />
      <Block p={[-4.6, 0.65, 0]} s={[0.4, 1.3, 0.4]} c="#34373a" />
      <group ref={arm} position={[-4.6, 1.2, 0]}>
        <Block p={[3.9, 0, 0]} s={[7.8, 0.16, 0.14]} c="#efe9dc" />
        {[2, 4, 6].map((x) => <Block key={x} p={[x, 0, 0]} s={[0.55, 0.18, 0.16]} c="#8c6a43" />)}
      </group>
      {[-9.4, 4.6].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <Block p={[0, 1.2, 0]} s={[0.7, 2.4, 0.7]} c="#b3a58d" />
          <mesh position={[0, 2.6, 0]}>
            <sphereGeometry args={[0.26, 14, 10]} />
            <meshStandardMaterial color="#fff2d4" emissive="#ffc476" emissiveIntensity={4} />
          </mesh>
        </group>
      ))}
    </>
  )
}
function Play() {
  return (
    <>
      <Block p={[-2.5, 0.07, 0]} s={[10, 0.14, 14]} c="#5f7a68" />
      {[-6.8, 0, 6.8].map((z) => <Block key={z} p={[-2.5, 0.16, z]} s={[9.4, 0.02, 0.12]} c="#f2ecdd" />)}
      {[-7.2, 2.2].map((x) => <Block key={x} p={[x, 0.16, 0]} s={[0.12, 0.02, 13.6]} c="#f2ecdd" />)}
      <Block p={[-2.5, 0.65, 0]} s={[9.6, 0.9, 0.06]} c="#e6e0d0" />
      <Disc r={3.3} x={5.9} z={1} y={0.09} c="#c9ab7e" />
      {[4.9, 6.9].map((x) => <Block key={x} p={[x, 1.2, -0.2]} s={[0.14, 2.4, 0.14]} c="#8c6a43" />)}
      <Block p={[5.9, 2.4, -0.2]} s={[2.2, 0.14, 0.14]} c="#8c6a43" />
      <Block p={[5.9, 0.8, -0.2]} s={[0.8, 0.08, 0.4]} c="#2b4a38" />
      <Block p={[6.2, 0.7, 2.6]} s={[1.8, 0.1, 0.6]} c="#a57c55" r={0.4} />
      <Bush p={[5.4, 0.5, -4.6]} s={1.2} />
    </>
  )
}
const SCENES = [Garden, Pavilion, Parking, Gate, Play]

export function Amenities() {
  const groups = useRef<THREE.Group[]>([])
  const frames = useRef<THREE.Group[]>([])
  const active = useStore((s) => s.amenity)
  const [shown, setShown] = useState(false)
  useFrame(() => {
    const z = live.zones
    const vis = z > 0.02 && live.scene === 'ext'
    if (vis !== shown) setShown(vis)
    groups.current.forEach((g) => {
      g.visible = z > 0.02
      g.scale.y = Math.max(0.001, z)
    })
    frames.current.forEach((g, i) => g && (g.visible = i === useStore.getState().amenity && z > 0.3))
  })
  return (
    <group>
      {ZONES.map((q, i) => {
        const Scene = SCENES[i]
        return (
          <group key={i} position={[q.x, 0, q.z]}>
            <group ref={(el) => void (groups.current[i] = el!)} visible={false}>
              <Scene />
            </group>
            <group ref={(el) => void (frames.current[i] = el!)} visible={false}>
              {[[0, -q.d / 2, q.w, 0.18], [0, q.d / 2, q.w, 0.18], [-q.w / 2, 0, 0.18, q.d], [q.w / 2, 0, 0.18, q.d]].map(([x, z, wd, d], k) => (
                <mesh key={k} position={[x, 0.24, z]}>
                  <boxGeometry args={[wd, 0.12, d]} />
                  <meshBasicMaterial color="#ffd9a0" />
                </mesh>
              ))}
            </group>
            {shown && active === i && (
              <Html position={[0, i === 3 ? 5.5 : 7, 0]} center zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
                <div className="tag">
                  <strong>{AMENITIES[i].title}</strong>
                  <span>Illustrative placeholder</span>
                </div>
              </Html>
            )}
          </group>
        )
      })}
    </group>
  )
}

export function LocationPin() {
  const ref = useRef<THREE.Group>(null)
  const [shown, setShown] = useState(false)
  useFrame(({ clock }) => {
    const v = live.pin > 0.05 && live.scene === 'ext'
    if (v !== shown) setShown(live.pin > 0.6 && v)
    const g = ref.current!
    g.visible = v
    const still = useStore.getState().reducedMotion
    g.children[1].position.y = 47 + (still ? 0 : Math.sin(clock.elapsedTime * 1.6) * 0.8)
    g.children.slice(2, 5).forEach((ring, i) => {
      const p = still ? (i + 1) / 4 : (clock.elapsedTime * 0.16 + i / 3) % 1
      ring.scale.setScalar(20 + p * 55)
      ;((ring as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.75 * live.pin
    })
  })
  return (
    <group ref={ref} visible={false}>
      <mesh position-y={38}>
        <cylinderGeometry args={[0.12, 0.12, 14, 8]} />
        <meshBasicMaterial color="#8c6a43" />
      </mesh>
      <mesh position-y={47}>
        <octahedronGeometry args={[2.4, 0]} />
        <meshStandardMaterial color="#1f3d2f" roughness={0.3} metalness={0.5} />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh key={i} rotation-x={-Math.PI / 2} position-y={0.5}>
          <ringGeometry args={[0.975, 1, 96]} />
          <meshBasicMaterial color="#fff0d2" transparent depthWrite={false} />
        </mesh>
      ))}
      {shown && (
        <Html position={[0, 53, 0]} center zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
          <div className="tag">
            <strong>Sector 8, Haryana</strong>
            <span>Symbolic marker, not surveyed</span>
          </div>
        </Html>
      )}
    </group>
  )
}

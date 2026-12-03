import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { B, floorBase, HIGHLIGHTS, unitBox, type Box3 } from '../data/building'
import { live } from '../lib/live'
import { useStore } from '../lib/store'
import { scrollToShot, story } from '../lib/story'

const unit = new THREE.BoxGeometry(1, 1, 1)
const edges = new THREE.EdgesGeometry(unit)
const corner = new THREE.SphereGeometry(0.14, 10, 8)

function Glow({ box, weight }: { box: () => Box3; weight: () => number }) {
  const group = useRef<THREE.Group>(null)
  const mats = useMemo(
    () => ({
      fill: new THREE.MeshBasicMaterial({ color: '#ffa94a', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }),
      line: new THREE.LineBasicMaterial({ color: '#e8912f', transparent: true, fog: false }),
      dot: new THREE.MeshBasicMaterial({ color: '#8c6a43', transparent: true, fog: false }),
    }),
    [],
  )
  const current = useRef(0)
  const dots = useRef<THREE.Group>(null)
  useFrame(({ clock }, dt) => {
    const g = group.current!
    current.current = THREE.MathUtils.damp(current.current, weight(), 7, dt)
    const w = current.current
    g.visible = w > 0.01
    if (!g.visible) return
    const b = box()
    g.position.set((b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2, (b.min[2] + b.max[2]) / 2)
    const size: [number, number, number] = [b.max[0] - b.min[0], b.max[1] - b.min[1], b.max[2] - b.min[2]]
    g.children[0].scale.set(...size)
    g.children[1].scale.set(...size)
    const pulse = useStore.getState().reducedMotion ? 0.5 : Math.sin(clock.elapsedTime * 2.2) * 0.5 + 0.5
    mats.fill.opacity = w * (0.13 + pulse * 0.08)
    mats.line.opacity = w * 0.95
    mats.dot.opacity = w
    dots.current!.children.forEach((d, i) =>
      d.position.set(((i & 1 ? 1 : -1) * size[0]) / 2, ((i & 2 ? 1 : -1) * size[1]) / 2, ((i & 4 ? 1 : -1) * size[2]) / 2),
    )
  })
  return (
    <group ref={group} visible={false}>
      <mesh geometry={unit} material={mats.fill} />
      <lineSegments geometry={edges} material={mats.line} />
      <group ref={dots}>
        {Array.from({ length: 8 }, (_, i) => (
          <mesh key={i} geometry={corner} material={mats.dot} />
        ))}
      </group>
    </group>
  )
}

export const shotWeight = (id: string) => {
  if (story.from === story.to) return story.from === id ? 1 : 0
  if (story.from === id) return Math.max(0, 1 - story.t * 2)
  if (story.to === id) return Math.max(0, story.t * 2 - 1)
  return 0
}

export function Highlights() {
  const hover = useRef(1)
  const canPick = () => {
    const s = useStore.getState()
    return live.scene === 'ext' && (s.activeShot.startsWith('ex-') || s.activeShot === 'hero')
  }
  const over = (floor: number) => (e: ThreeEvent<PointerEvent>) => {
    if (!canPick() || e.pointerType === 'touch') return
    e.stopPropagation()
    hover.current = floor
    if (useStore.getState().hoverFloor !== floor) useStore.getState().set({ hoverFloor: floor })
  }
  const pick = (floor: number) => (e: ThreeEvent<MouseEvent>) => {
    if (!canPick() || e.delta > 6) return
    e.stopPropagation()
    useStore.getState().set({ floor, hoverFloor: null })
    scrollToShot('apt-living')
    useStore.getState().set({ aptView: 'exterior' })
  }
  return (
    <group>
      {Object.entries(HIGHLIGHTS).map(([id, h]) => (
        <Glow key={id} box={() => h.box} weight={() => shotWeight(id)} />
      ))}
      <Glow
        box={() => unitBox(useStore.getState().floor)}
        weight={() => {
          const s = useStore.getState()
          return s.activeShot.startsWith('apt-') && (s.aptView === 'exterior' || s.activeShot === 'apt-approach') ? 1 : 0
        }}
      />
      <Glow
        box={() => ({
          min: [-B.width / 2 - 0.35, floorBase(hover.current), -B.depth / 2 - 0.35],
          max: [B.width / 2 + 0.35, floorBase(hover.current + 1), B.depth / 2 + 0.35],
        })}
        weight={() => (useStore.getState().hoverFloor && canPick() ? 0.8 : 0)}
      />
      {Array.from({ length: B.floors }, (_, k) => k + 1).map((i) => (
        <mesh
          key={i}
          position={[0, floorBase(i) + B.floorH / 2, 0.8]}
          onPointerOver={over(i)}
          onPointerOut={() => useStore.getState().hoverFloor === i && useStore.getState().set({ hoverFloor: null })}
          onClick={pick(i)}
        >
          <boxGeometry args={[B.width + 0.6, B.floorH, B.depth + 2]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
        </mesh>
      ))}
    </group>
  )
}

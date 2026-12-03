import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useStore } from '../lib/store'
import { Instanced, rng, type Item } from './Instanced'
import { lawnTexture, paveTexture } from './textures'
import { ZONES } from './zones'

export const wind = { value: 0 }

/** Adds a gentle sway to foliage in the vertex shader, so it costs no CPU time. */
function swaying(params: THREE.MeshStandardMaterialParameters, amount: number) {
  const m = new THREE.MeshStandardMaterial(params)
  m.onBeforeCompile = (shader) => {
    shader.uniforms.wind = wind
    shader.vertexShader = 'uniform float wind;\n' + shader.vertexShader.replace(
      '#include <project_vertex>',
      `vec4 wp = vec4(transformed, 1.0);
       #ifdef USE_INSTANCING
         wp = instanceMatrix * wp;
       #endif
       float phase = wp.x * 0.37 + wp.z * 0.51;
       wp.x += sin(wind * 1.15 + phase + wp.y * 0.4) * ${amount.toFixed(3)};
       wp.z += cos(wind * 0.9 + phase) * ${(amount * 0.6).toFixed(3)};
       vec4 mvPosition = modelViewMatrix * wp;
       gl_Position = projectionMatrix * mvPosition;`,
    )
  }
  return m
}

/** A crown made of many small leaf blades around a darker core, so trees keep a ragged, natural edge. */
function crownGeometry(seed: number, blades: number) {
  const r = rng(Math.round(seed * 1000))
  const pos: number[] = []
  const nor: number[] = []
  const col: number[] = []
  const n = new THREE.Vector3()
  const a = new THREE.Vector3()
  const b = new THREE.Vector3()
  const c = new THREE.Vector3()
  const push = (v: THREE.Vector3, normal: THREE.Vector3, shade: number) => {
    pos.push(v.x, v.y, v.z)
    nor.push(normal.x, normal.y, normal.z)
    col.push(shade, shade, shade)
  }
  const core = new THREE.IcosahedronGeometry(0.66, 1)
  const cp = core.attributes.position
  for (let i = 0; i < cp.count; i++) {
    a.fromBufferAttribute(cp, i)
    push(a, n.copy(a).normalize(), 0.62 + a.y * 0.15)
  }
  const size = Math.sqrt(26 / blades) * 0.46
  for (let i = 0; i < blades; i++) {
    const u = r() * 2 - 1
    const th = r() * Math.PI * 2
    const q = Math.sqrt(1 - u * u)
    n.set(q * Math.cos(th), u, q * Math.sin(th))
    const lump = 1 + Math.sin(n.x * 5 + seed) * Math.sin(n.y * 4 + seed * 2) * Math.sin(n.z * 6) * 0.3
    const centre = n.clone().multiplyScalar((0.72 + r() * 0.34) * lump)
    a.set(r() - 0.5, r() - 0.5, r() - 0.5).normalize().multiplyScalar(size)
    b.crossVectors(a, n).normalize().multiplyScalar(size * 0.52)
    const shade = 0.82 + u * 0.22 + r() * 0.24
    const tip = c.copy(centre).add(a).clone()
    const tail = centre.clone().sub(a)
    const left = centre.clone().add(b)
    const right = centre.clone().sub(b)
    for (const v of [tail, left, tip, tail, tip, right]) push(v, n, shade)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  return g
}

const blocked = (x: number, z: number) => {
  if (Math.abs(x) < 19 && z > -14 && z < 13) return true
  if (Math.abs(x) < 17 && z >= 13 && z < 95) return true
  if (z > 41 && z < 55) return true
  return ZONES.some((q) => Math.abs(x - q.x) < q.w / 2 + 2 && Math.abs(z - q.z) < q.d / 2 + 2)
}

function scatter(count: number) {
  const r = rng(97)
  const trunks: Item[] = []
  const crowns: Item[][] = [[], [], []]
  const tones = ['#586f41', '#6a8049', '#47613b', '#7b8c54', '#52694a']
  const plant = (x: number, z: number, s: number) => {
    trunks.push({ p: [x, s * 0.95, z], s: [s * 0.2, s * 1.9, s * 0.2] })
    const tone = tones[Math.floor(r() * tones.length)]
    const k = Math.floor(r() * 3)
    crowns[k].push({ p: [x, s * 2.5, z], s: [s * 1.15, s * 1.2, s * 1.15], r: r() * 6, c: tone })
    crowns[(k + 1) % 3].push({ p: [x + s * 0.55, s * 2.05, z + s * 0.25], s: [s * 0.78, s * 0.72, s * 0.78], r: r() * 6, c: tone })
    crowns[(k + 2) % 3].push({ p: [x - s * 0.5, s * 2.2, z - s * 0.35], s: [s * 0.74, s * 0.8, s * 0.74], r: r() * 6, c: tone })
  }
  // Avenue along the approach, set wide so the entrance stays in view
  for (let z = 23; z <= 37; z += 7) for (const x of [-21, 19]) plant(x, z, 1.2 + r() * 0.25)
  let placed = 0
  while (placed < count) {
    const a = r() * Math.PI * 2
    const d = 22 + Math.pow(r(), 0.8) * 150
    const x = Math.cos(a) * d
    const z = Math.sin(a) * d * 0.85
    if (blocked(x, z) || (z > 14 && Math.abs(x) < 44)) continue
    plant(x, z, 1.1 + r() * 1.35)
    placed++
  }
  return { trunks, crowns }
}

/** The signature tree: a broad oak built leaf by leaf. */
function GrandOak({ leaves }: { leaves: number }) {
  const { limbs, blades } = useMemo(() => {
    const r = rng(1203)
    const limbs: { from: THREE.Vector3; to: THREE.Vector3; w: number }[] = []
    const tips: THREE.Vector3[] = []
    const root = new THREE.Vector3(0, 0, 0)
    const fork = new THREE.Vector3(0.2, 3.4, 0)
    limbs.push({ from: root, to: fork, w: 0.75 })
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + r()
      const mid = new THREE.Vector3(Math.cos(a) * (1.7 + r()), 5 + r() * 1.7, Math.sin(a) * (1.7 + r()))
      limbs.push({ from: fork, to: mid, w: 0.34 })
      for (let j = 0; j < 2; j++) {
        const tip = mid.clone().add(new THREE.Vector3(Math.cos(a + j - 0.5) * (1.3 + r() * 1.4), 0.7 + r() * 2, Math.sin(a + j - 0.5) * (1.3 + r() * 1.4)))
        limbs.push({ from: mid, to: tip, w: 0.15 })
        tips.push(tip)
      }
      tips.push(mid.clone().add(new THREE.Vector3(0, 2.4 + r(), 0)))
    }
    const tones = ['#5d7440', '#718748', '#4a6338', '#87974f', '#9a8a4a']
    const blades: Item[] = Array.from({ length: leaves }, (_, i) => {
      const t = tips[i % tips.length]
      const u = r() * 2 - 1
      const th = r() * Math.PI * 2
      const rad = 1.75 * Math.cbrt(r())
      const q = Math.sqrt(1 - u * u)
      const s = (leaves > 1500 ? 0.3 : 0.46) * (0.7 + r() * 0.6)
      return {
        p: [t.x + q * Math.cos(th) * rad, t.y + u * rad * 0.75, t.z + q * Math.sin(th) * rad],
        s: [s, s, s],
        r: r() * 6.28,
        c: tones[Math.floor(r() * (r() > 0.93 ? 5 : 4))],
      }
    })
    return { limbs, blades }
  }, [leaves])

  const leafGeo = useMemo(() => {
    const g = new THREE.OctahedronGeometry(0.7, 0)
    g.scale(1, 0.28, 0.62)
    g.rotateZ(0.5)
    return g
  }, [])
  const leafMat = useMemo(() => swaying({ color: '#ffffff', roughness: 0.8, flatShading: true }, 0.07), [])
  const bark = useMemo(() => new THREE.MeshStandardMaterial({ color: '#6b523c', roughness: 1 }), [])

  return (
    <group position={[-23, 0, 17]} scale={1.18}>
      {limbs.map((l, i) => {
        const dir = l.to.clone().sub(l.from)
        const len = dir.length()
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize())
        return (
          <mesh key={i} position={l.from.clone().lerp(l.to, 0.5)} quaternion={q} material={bark} castShadow>
            <cylinderGeometry args={[l.w * 0.6, l.w, len * 1.04, 7]} />
          </mesh>
        )
      })}
      <Instanced items={blades} geometry={leafGeo} material={leafMat} />
      <mesh rotation-x={-Math.PI / 2} position-y={0.06} receiveShadow>
        <ringGeometry args={[2.4, 2.85, 48]} />
        <meshStandardMaterial color="#c9bda4" roughness={0.9} />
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

export function Landscape() {
  const quality = useStore((s) => s.quality)
  const high = quality === 'high'
  const trees = useMemo(() => scatter(high ? 210 : 80), [high])
  const crowns = useMemo(() => [1, 2.7, 4.9].map((k) => crownGeometry(k, high ? 230 : 90)), [high])
  const trunkGeo = useMemo(() => new THREE.CylinderGeometry(0.35, 0.55, 1, 6), [])
  const crownMat = useMemo(() => swaying({ color: '#ffffff', roughness: 0.95, vertexColors: true, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide }, 0.09), [])
  const trunkMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#6d5844', roughness: 1 }), [])

  const lawn = useMemo(() => new THREE.MeshStandardMaterial({ map: lawnTexture(high ? 256 : 128), roughness: 1 }), [high])
  const pave = useMemo(() => {
    const make = (rx: number, rz: number) => {
      const t = paveTexture(256)
      t.repeat.set(rx, rz)
      return new THREE.MeshStandardMaterial({ map: t, roughness: 0.92 })
    }
    return { court: make(10, 3.5), path: make(2.2, 9), walk: make(60, 1) }
  }, [])
  const hedges = useMemo(() => {
    const r = rng(53)
    const out: Item[] = []
    const row = (x0: number, x1: number, z: number) => {
      for (let x = x0; x <= x1; x += 0.95)
        out.push({ p: [x, 0.36, z + (r() - 0.5) * 0.12], s: [0.66, 0.5 + r() * 0.14, 0.62], r: r() * 6, c: r() > 0.5 ? '#4e673c' : '#5d7645' })
    }
    row(-13.4, -7.6, 8.4)
    row(3.8, 13.4, 8.4)
    row(-17.5, -5.2, 17.6)
    row(5.2, 17.5, 17.6)
    for (let z = 20; z < 40; z += 0.95) for (const x of [-5.2, 5.2]) out.push({ p: [x, 0.28, z], s: [0.5, 0.4 + r() * 0.12, 0.58], r: r() * 6, c: '#67804b' })
    return out
  }, [])
  const posts = useMemo(() => {
    const stems: Item[] = []
    const lamps: Item[] = []
    for (let z = 20; z <= 40; z += 5) for (const x of [-4.2, 4.2]) {
      stems.push({ p: [x, 0.45, z], s: [0.1, 0.9, 0.1] })
      lamps.push({ p: [x, 0.96, z], s: [0.2, 0.14, 0.2] })
    }
    return { stems, lamps }
  }, [])
  const lampMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#f5e7c8', emissive: '#ffc476', emissiveIntensity: 0.2 }), [])
  const stemMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#4a4338', metalness: 0.6, roughness: 0.4 }), [])

  useFrame((_, dt) => {
    if (!useStore.getState().reducedMotion) wind.value += Math.min(dt, 0.05)
  })

  const flat = (w: number, d: number, x: number, z: number, y: number, mat: THREE.Material) => (
    <mesh rotation-x={-Math.PI / 2} position={[x, y, z]} material={mat} receiveShadow>
      <planeGeometry args={[w, d]} />
    </mesh>
  )

  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} material={lawn} receiveShadow>
        <circleGeometry args={[470, 64]} />
      </mesh>
      {flat(30, 10.5, 0, 12.2, 0.03, pave.court)}
      {flat(7.4, 26, -0.5, 30.2, 0.035, pave.path)}
      {flat(420, 3, 0, 43.2, 0.03, pave.walk)}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.025, 49]} receiveShadow>
        <planeGeometry args={[420, 8.6]} />
        <meshStandardMaterial color="#6f6d68" roughness={0.95} />
      </mesh>
      {Array.from({ length: 30 }, (_, i) => (
        <mesh key={i} rotation-x={-Math.PI / 2} position={[-145 + i * 10, 0.04, 49]}>
          <planeGeometry args={[3.4, 0.16]} />
          <meshStandardMaterial color="#e4dcc8" />
        </mesh>
      ))}
      <Instanced items={trees.trunks} geometry={trunkGeo} material={trunkMat} />
      {trees.crowns.map((items, i) => (
        <Instanced key={i} items={items} geometry={crowns[i]} material={crownMat} />
      ))}
      <Instanced items={hedges} geometry={crowns[1]} material={crownMat} />
      <Instanced items={posts.stems} material={stemMat} />
      <Instanced items={posts.lamps} material={lampMat} castShadow={false} />
      <GrandOak leaves={high ? 4200 : 1200} />
      <FallingLeaves count={high ? 46 : 18} />
      <Birds />
    </group>
  )
}

import { Environment, Lightformer } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { live } from '../lib/live'
import { useStore } from '../lib/store'
import { applyFinish } from './materials'

const skyVertex = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
const skyFragment = /* glsl */ `
  uniform vec3 top; uniform vec3 horizon; uniform vec3 sunColor; uniform vec3 cloudColor;
  uniform vec3 sunDir; uniform float time; uniform float clouds;
  varying vec3 vDir;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < OCTAVES; i++) { v += a * noise(p); p = p * 2.03 + 17.1; a *= 0.5; }
    return v;
  }
  void main() {
    vec3 d = normalize(vDir);
    float h = max(d.y, 0.0);
    vec3 col = mix(horizon, top, pow(smoothstep(0.0, 0.62, h), 0.75));
    float s = max(dot(d, normalize(sunDir)), 0.0);
    col += sunColor * (pow(s, 700.0) * 1.6 + pow(s, 12.0) * 0.22);
    vec2 uv = d.xz / (h + 0.16) * vec2(0.9, 1.7) + vec2(time * 0.006, 0.0);
    float c = smoothstep(0.48, 0.86, fbm(uv * 1.35 + fbm(uv * 2.1) * 0.7));
    col = mix(col, cloudColor, c * clouds * smoothstep(0.015, 0.17, h));
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`

const C = (hex: string) => new THREE.Color(hex)
type Mood = { top: THREE.Color; horizon: THREE.Color; sun: THREE.Color; cloud: THREE.Color; sunI: number; hemi: number; env: number; dir: THREE.Vector3 }
const moods: [number, Mood][] = [
  [0, { top: C('#7fa3bb'), horizon: C('#e9e6da'), sun: C('#fff0d6'), cloud: C('#fbf8f1'), sunI: 3.1, hemi: 0.85, env: 1, dir: new THREE.Vector3(0.55, 0.62, 0.55) }],
  [0.5, { top: C('#7d93ab'), horizon: C('#f0d9b8'), sun: C('#ffd29a'), cloud: C('#f8e3c8'), sunI: 2.8, hemi: 0.7, env: 0.85, dir: new THREE.Vector3(0.8, 0.36, 0.46) }],
  [1, { top: C('#1d2c41'), horizon: C('#c48b6c'), sun: C('#ff9d66'), cloud: C('#7d6671'), sunI: 0.75, hemi: 0.42, env: 0.38, dir: new THREE.Vector3(0.92, 0.13, 0.36) }],
]
const studio = { top: C('#c9c2b2'), horizon: C('#ece6d8') }

const mixed: Mood = { top: C('#000'), horizon: C('#000'), sun: C('#000'), cloud: C('#000'), sunI: 0, hemi: 0, env: 0, dir: new THREE.Vector3() }
function sample(m: number) {
  const i = m < 0.5 ? 0 : 1
  const [a, A] = moods[i]
  const [b, Bm] = moods[i + 1]
  const t = THREE.MathUtils.clamp((m - a) / (b - a), 0, 1)
  for (const k of ['top', 'horizon', 'sun', 'cloud'] as const) mixed[k].copy(A[k]).lerp(Bm[k], t)
  for (const k of ['sunI', 'hemi', 'env'] as const) mixed[k] = THREE.MathUtils.lerp(A[k], Bm[k], t)
  mixed.dir.copy(A.dir).lerp(Bm.dir, t).normalize()
  return mixed
}

export function Atmosphere() {
  const quality = useStore((s) => s.quality)
  const sun = useRef<THREE.DirectionalLight>(null)
  const hemi = useRef<THREE.HemisphereLight>(null)
  const sky = useRef<THREE.Mesh>(null)
  const { scene, gl, camera } = useThree()
  const last = useRef('')

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: skyVertex,
        fragmentShader: skyFragment,
        defines: { OCTAVES: quality === 'high' ? 5 : 3 },
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: {
          top: { value: new THREE.Color() }, horizon: { value: new THREE.Color() },
          sunColor: { value: new THREE.Color() }, cloudColor: { value: new THREE.Color() },
          sunDir: { value: new THREE.Vector3(0, 1, 0) }, time: { value: 0 }, clouds: { value: 0.85 },
        },
      }),
    [quality],
  )
  const fog = useMemo(() => new THREE.Fog('#e9e6da', 150, 430), [])

  useFrame((_, dt) => {
    const interior = live.scene === 'int'
    const m = sample(live.mood)
    const u = material.uniforms
    u.top.value.copy(m.top)
    u.horizon.value.copy(m.horizon)
    if (interior) {
      u.top.value.copy(studio.top)
      u.horizon.value.copy(studio.horizon)
    }
    u.sunColor.value.copy(m.sun).multiplyScalar(interior ? 0 : 1)
    u.cloudColor.value.copy(m.cloud)
    u.sunDir.value.copy(m.dir)
    u.clouds.value = interior ? 0 : 0.85
    if (!useStore.getState().reducedMotion) u.time.value += dt
    sky.current!.position.copy(camera.position)

    fog.color.copy(u.horizon.value)
    fog.near = 150 + live.pin * 120
    fog.far = 430 + live.pin * 150
    scene.fog = fog
    scene.environmentIntensity = interior ? 0.55 : m.env

    const s = sun.current!
    s.color.copy(m.sun)
    s.intensity = interior ? 2.3 : m.sunI
    const reach = interior ? 12 : 52
    const dir = interior ? new THREE.Vector3(0.42, 0.78, 0.46).normalize() : m.dir
    s.position.copy(dir).multiplyScalar(110)
    const cam = s.shadow.camera
    if (cam.right !== reach) {
      cam.left = cam.bottom = -reach
      cam.right = cam.top = reach
      cam.updateProjectionMatrix()
    }
    hemi.current!.intensity = interior ? 1.05 : m.hemi
    hemi.current!.color.copy(interior ? studio.horizon : m.top).lerp(C('#ffffff'), 0.4)

    applyFinish(live.clay, live.mood)

    // Shadows are only redrawn when something that casts them has changed.
    const key = `${live.scene}|${live.mood.toFixed(2)}|${live.wall.toFixed(2)}|${live.zones.toFixed(2)}|${Math.atan2(live.camX - live.tx, live.camZ - live.tz).toFixed(1)}|${useStore.getState().planLayout}`
    if (key !== last.current || live.frames < 30 || live.frames % 90 === 0) {
      gl.shadowMap.needsUpdate = true
      last.current = key
    }
  })

  const size = quality === 'high' ? 2048 : 1024
  return (
    <>
      <mesh ref={sky} material={material} renderOrder={-10} frustumCulled={false}>
        <sphereGeometry args={[480, 32, 20]} />
      </mesh>
      <hemisphereLight ref={hemi} args={['#dfe8ee', '#8a7c62', 0.8]} />
      <directionalLight ref={sun} castShadow shadow-mapSize={[size, size]} shadow-bias={-0.0004} shadow-normalBias={0.05} shadow-camera-near={30} shadow-camera-far={220} />
      <Environment resolution={quality === 'high' ? 256 : 128} frames={1}>
        <color attach="background" args={['#9fb4bd']} />
        <Lightformer intensity={1.6} position={[0, 8, 6]} scale={[22, 5, 1]} color="#fff4df" />
        <Lightformer intensity={0.9} position={[-10, 2, 3]} rotation-y={Math.PI / 2} scale={[14, 3, 1]} color="#dcebf2" />
        <Lightformer intensity={0.7} position={[10, 3, -4]} rotation-y={-Math.PI / 2} scale={[10, 6, 1]} color="#f1dcc0" />
        <Lightformer intensity={0.5} form="ring" position={[3, 10, -6]} scale={5} color="#ffffff" />
        <mesh rotation-x={-Math.PI / 2} position={[0, -6, 0]}>
          <planeGeometry args={[80, 80]} />
          <meshBasicMaterial color="#4d5540" />
        </mesh>
      </Environment>
    </>
  )
}

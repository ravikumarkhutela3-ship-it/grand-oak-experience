import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { live } from '../lib/live'
import { useStore } from '../lib/store'
import { applyFinish } from './materials'
import { noiseGLSL } from './noise'

const skyVertex = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
/** Linear HDR sky: scattering gradient, sun, sun-lit clouds and dusk stars. */
const skyFragment = /* glsl */ `
  uniform vec3 top; uniform vec3 horizon; uniform vec3 sunColor; uniform vec3 cloudLit; uniform vec3 cloudShade;
  uniform vec3 sunDir; uniform float time; uniform float clouds; uniform float disc; uniform float stars;
  varying vec3 vDir;
  ${noiseGLSL}
  float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < OCTAVES; i++) { v += a * vnoise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; a *= 0.5; }
    return v;
  }
  float cover(vec2 p) { return smoothstep(0.56, 0.86, fbm(p + fbm(p * 1.7 + time * 0.004) * 0.55)); }
  // Only the light probe sees ground right at the horizon; on screen it blends into the fog.
  float disc0() { return (1.0 - disc) * (1.0 - smoothstep(-0.1, 0.0, normalize(vDir).y)); }
  float hg(float mu, float g) { return (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * mu, 1.5); }
  void main() {
    vec3 d = normalize(vDir);
    float h = max(d.y, 0.0);
    float mu = dot(d, sunDir);
    vec3 col = mix(horizon, top, 1.0 - exp(-h * 7.5));
    col *= 0.92 + 0.12 * mu * mu;
    // Haze glows around the sun and thins with height
    col += sunColor * (hg(mu, 0.72) * 0.030 + hg(mu, 0.93) * 0.004) * exp(-h * 1.6);
    vec3 cell = floor(d * 190.0);
    float star = step(0.9975, hash21(cell.xy + cell.z * 17.0)) * (1.0 - smoothstep(0.1, 0.55, length(fract(d * 190.0) - 0.5)));
    col += star * stars * smoothstep(0.08, 0.4, h) * 1.4;
    col += sunColor * disc * smoothstep(0.99965, 0.9999, mu) * 14.0;
    if (clouds > 0.0 && d.y > 0.0) {
      vec2 uv = d.xz / (h + 0.14) * vec2(0.62, 0.95) + vec2(time * 0.005, 0.0);
      float c = cover(uv);
      // A second look toward the sun tells how much cloud shades this point
      float thick = cover(uv + sunDir.xz / (sunDir.y + 0.35) * 0.16);
      float light = exp(-thick * 1.9) * (0.75 + 0.25 * c);
      vec3 cc = mix(cloudShade, cloudLit, light) + sunColor * hg(mu, 0.6) * 0.05 * (1.0 - c * 0.7);
      col = mix(col, cc, c * clouds * smoothstep(0.02, 0.22, h));
    }
    if (d.y < 0.0) col = mix(horizon, horizon * vec3(0.30, 0.34, 0.22), clamp(1.0 - smoothstep(-0.6, -0.32, d.y) + disc0(), 0.0, 1.0));
    gl_FragColor = vec4(col, 1.0);
  }
`

const C = (hex: string, k = 1) => new THREE.Color(hex).multiplyScalar(k)
type Mood = {
  top: THREE.Color; horizon: THREE.Color; sun: THREE.Color; lit: THREE.Color; shade: THREE.Color
  sunI: number; hemi: number; env: number; stars: number; dir: THREE.Vector3
}
const moods: [number, Mood][] = [
  [0, { top: C('#1f6fc6', 0.92), horizon: C('#c9dce6', 0.82), sun: C('#ffedd0'), lit: C('#fffaf0', 1.7), shade: C('#b9cbdb', 1), sunI: 4.4, hemi: 0.4, env: 1.45, stars: 0, dir: new THREE.Vector3(0.62, 0.56, 0.55) }],
  [0.5, { top: C('#3a74b6', 0.85), horizon: C('#f0cc9a', 0.95), sun: C('#ffc27c'), lit: C('#ffe2b8', 1.3), shade: C('#b39a94', 0.85), sunI: 4.4, hemi: 0.26, env: 0.9, stars: 0, dir: new THREE.Vector3(0.84, 0.3, 0.44) }],
  [1, { top: C('#1d3c72', 0.5), horizon: C('#d79a7c', 0.42), sun: C('#ff9a62'), lit: C('#e8a088', 0.5), shade: C('#4a4d70', 0.34), sunI: 0.62, hemi: 0.2, env: 0.85, stars: 1, dir: new THREE.Vector3(0.93, 0.11, 0.34) }],
]
const studio = { top: C('#d3cbbb', 0.95), horizon: C('#efe8da', 0.95) }

const mixed: Mood = {
  top: C('#000'), horizon: C('#000'), sun: C('#000'), lit: C('#000'), shade: C('#000'),
  sunI: 0, hemi: 0, env: 0, stars: 0, dir: new THREE.Vector3(),
}
function sample(m: number) {
  const i = m < 0.5 ? 0 : 1
  const [a, A] = moods[i]
  const [b, Bm] = moods[i + 1]
  const t = THREE.MathUtils.clamp((m - a) / (b - a), 0, 1)
  for (const k of ['top', 'horizon', 'sun', 'lit', 'shade'] as const) mixed[k].copy(A[k]).lerp(Bm[k], t)
  for (const k of ['sunI', 'hemi', 'env', 'stars'] as const) mixed[k] = THREE.MathUtils.lerp(A[k], Bm[k], t)
  mixed.dir.copy(A.dir).lerp(Bm.dir, t).normalize()
  return mixed
}

/** Soft boxes for the apartment model, like a photo studio. */
function studioScene() {
  const s = new THREE.Scene()
  s.background = new THREE.Color('#a9a79c')
  const panel = (color: string, k: number, p: [number, number, number], w: number, h: number) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: C(color, k), side: THREE.DoubleSide }))
    mesh.position.set(...p)
    mesh.lookAt(0, 0, 0)
    s.add(mesh)
  }
  panel('#fff4df', 5, [0, 9, 5], 16, 6)
  panel('#dcebf2', 2.4, [-10, 3, 3], 12, 5)
  panel('#f1dcc0', 2, [10, 3, -4], 10, 6)
  return s
}

const interiorDir = new THREE.Vector3(0.5, 0.72, 0.5).normalize()
const right = new THREE.Vector3()
const up = new THREE.Vector3()
const centre = new THREE.Vector3()

export function Atmosphere() {
  const quality = useStore((s) => s.quality)
  const high = quality === 'high'
  const sun = useRef<THREE.DirectionalLight>(null)
  const hemi = useRef<THREE.HemisphereLight>(null)
  const sky = useRef<THREE.Mesh>(null)
  const { scene, gl, camera } = useThree()
  const last = useRef('')
  const env = useRef<{ mood: number; age: number; target: THREE.WebGLRenderTarget | null }>({ mood: -1, age: 0, target: null })

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: skyVertex,
        fragmentShader: skyFragment,
        defines: { OCTAVES: high ? 5 : 3 },
        side: THREE.BackSide,
        depthWrite: false,
        toneMapped: false,
        uniforms: {
          top: { value: new THREE.Color() }, horizon: { value: new THREE.Color() }, sunColor: { value: new THREE.Color() },
          cloudLit: { value: new THREE.Color() }, cloudShade: { value: new THREE.Color() },
          sunDir: { value: new THREE.Vector3(0, 1, 0) }, time: { value: 40 }, clouds: { value: 0.9 }, disc: { value: 1 }, stars: { value: 0 },
        },
      }),
    [high],
  )
  const fog = useMemo(() => new THREE.Fog('#e9e6da', 120, 470), [])

  // The real sky lights the building, so reflections and shade follow the time of day.
  const probe = useMemo(() => {
    const pmrem = new THREE.PMREMGenerator(gl)
    const world = new THREE.Scene()
    world.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 20), material))
    return { pmrem, world, studio: pmrem.fromScene(studioScene(), 0.03).texture }
  }, [gl, material])
  useEffect(() => {
    env.current.mood = -1
    scene.fog = fog
    return () => {
      scene.fog = null
      scene.environment = null
    }
  }, [scene, fog, probe])

  useFrame((_, dt) => {
    const interior = live.scene === 'int'
    const m = sample(live.mood)
    const u = material.uniforms
    u.top.value.copy(interior ? studio.top : m.top)
    u.horizon.value.copy(interior ? studio.horizon : m.horizon)
    u.sunColor.value.copy(m.sun).multiplyScalar(interior ? 0 : 0.35 + m.sunI * 0.28)
    u.cloudLit.value.copy(m.lit)
    u.cloudShade.value.copy(m.shade)
    u.sunDir.value.copy(m.dir)
    u.clouds.value = interior ? 0 : 0.9
    u.stars.value = interior ? 0 : m.stars
    if (!useStore.getState().reducedMotion) u.time.value += dt
    sky.current!.position.copy(camera.position)

    fog.color.copy(u.horizon.value)
    fog.near = 165 + live.pin * 150
    fog.far = 620 + live.pin * 170

    const e = env.current
    e.age += dt
    if (!interior && (e.target === null || e.mood < 0 || (Math.abs(live.mood - e.mood) > 0.05 && e.age > 0.12))) {
      u.disc.value = 0
      const next = probe.pmrem.fromScene(probe.world, 0.01)
      u.disc.value = 1
      e.target?.dispose()
      e.target = next
      e.mood = live.mood
      e.age = 0
    }
    scene.environment = interior ? probe.studio : (e.target?.texture ?? probe.studio)
    scene.environmentIntensity = interior ? 0.62 : m.env

    const s = sun.current!
    live.sun = s
    s.color.copy(m.sun)
    if (interior) s.color.set('#fff0d8')
    s.intensity = interior ? 2.7 : m.sunI

    // Fit the shadow map to what the camera is looking at. Steps are coarse so it is rarely redrawn.
    const dir = interior ? interiorDir : m.dir
    const reach = interior ? 11 : live.dist < 34 ? 24 : live.dist < 66 ? 42 : 68
    const cam = s.shadow.camera
    if (cam.right !== reach) {
      cam.left = cam.bottom = -reach
      cam.right = cam.top = reach
      cam.updateProjectionMatrix()
    }
    const grid = reach / 4
    centre.set(interior ? 0 : live.tx, interior ? 0 : Math.min(live.ty, 16), interior ? 0 : live.tz).divideScalar(grid).round().multiplyScalar(grid)
    // Snap to whole texels in light space, which stops edges from crawling.
    const texel = (reach * 2) / s.shadow.mapSize.x
    right.set(0, 1, 0).cross(dir).normalize()
    up.crossVectors(dir, right)
    const a = centre.dot(right)
    const b = centre.dot(up)
    centre.addScaledVector(right, Math.round(a / texel) * texel - a).addScaledVector(up, Math.round(b / texel) * texel - b)
    s.target.position.copy(centre)
    s.target.updateMatrixWorld()
    s.position.copy(centre).addScaledVector(dir, 130)
    s.shadow.normalBias = 0.018 + texel * 0.9
    hemi.current!.intensity = interior ? 0.5 : m.hemi

    applyFinish(live.clay, live.mood)

    // Shadows are only redrawn when something that casts them has changed.
    const cut = interior ? Math.atan2(live.camX - live.tx, live.camZ - live.tz).toFixed(1) : ''
    const key = `${live.scene}|${reach}|${centre.x.toFixed(1)}|${centre.y.toFixed(1)}|${centre.z.toFixed(1)}|${live.mood.toFixed(2)}|${live.wall.toFixed(2)}|${live.zones.toFixed(2)}|${cut}|${useStore.getState().planLayout}`
    if (key !== last.current || live.frames < 30 || live.frames % (interior ? 90 : 600) === 0) {
      gl.shadowMap.needsUpdate = true
      last.current = key
    }
  })

  const size = high ? 4096 : 1536
  return (
    <>
      <mesh ref={sky} material={material} renderOrder={-10} frustumCulled={false}>
        <sphereGeometry args={[600, 32, 20]} />
      </mesh>
      <hemisphereLight ref={hemi} args={['#dfe8ee', '#8a7c62', 0.3]} />
      <directionalLight ref={sun} castShadow shadow-mapSize={[size, size]} shadow-bias={-0.0003} shadow-radius={high ? 2.2 : 1.4} shadow-camera-near={20} shadow-camera-far={270} />
    </>
  )
}

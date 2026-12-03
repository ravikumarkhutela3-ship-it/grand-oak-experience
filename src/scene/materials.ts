import * as THREE from 'three'

const std = (color: string, roughness = 0.85, metalness = 0, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra })

export const M = {
  render: std('#e8dfcc', 0.88),
  slab: std('#f5f0e4', 0.7),
  stone: std('#b3a58d', 0.92),
  green: std('#2b4a38', 0.72),
  bronze: std('#9a7448', 0.34, 0.78),
  frame: std('#34373a', 0.42, 0.65),
  wood: std('#9c744f', 0.62),
  curtain: std('#ddd0b8', 0.95),
  planter: std('#55723f', 0.95),
  glass: std('#4a6668', 0.07, 0.88, { envMapIntensity: 1.5 }),
  glassWarm: std('#536663', 0.1, 0.8, { emissive: new THREE.Color('#ffb866'), emissiveIntensity: 0, envMapIntensity: 1.3 }),
  rail: std('#cfe3de', 0.05, 0.4, { transparent: true, opacity: 0.24, depthWrite: false, envMapIntensity: 2 }),
}
export type MatKey = keyof typeof M

const original = Object.fromEntries(
  Object.entries(M).map(([k, m]) => [k, { color: m.color.clone(), metalness: m.metalness, roughness: m.roughness }]),
) as Record<MatKey, { color: THREE.Color; metalness: number; roughness: number }>

const clayTone: Partial<Record<MatKey, THREE.Color>> = {
  green: new THREE.Color('#9fae9f'),
  bronze: new THREE.Color('#b89a74'),
  frame: new THREE.Color('#8b8a84'),
  glass: new THREE.Color('#c3cbc6'),
  glassWarm: new THREE.Color('#c9cdc4'),
}
const clayDefault = new THREE.Color('#efeadf')

/** Fades the building between its rendered finish and a presentation-model finish. */
export function applyFinish(clay: number, mood: number) {
  for (const key of Object.keys(M) as MatKey[]) {
    const m = M[key]
    const o = original[key]
    m.color.copy(o.color).lerp(clayTone[key] ?? clayDefault, clay)
    m.metalness = o.metalness * (1 - clay)
    m.roughness = THREE.MathUtils.lerp(o.roughness, 0.92, clay)
  }
  M.glassWarm.emissiveIntensity = Math.max(0, mood - 0.18) * 1.9 * (1 - clay)
}

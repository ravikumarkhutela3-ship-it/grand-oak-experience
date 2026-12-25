import * as THREE from 'three'
import { finish, surface, windowGlass } from './surface'

const std = (color: string, roughness = 0.85, metalness = 0, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra })

export const M = {
  render: surface(std('#e2d9c7', 0.95), 'plaster', { scale: 0.42, tone: 0.8, bump: 0.5, weather: true, floors: true }),
  /** second paint colour, used inside balconies and shafts */
  warm: surface(std('#b7a78e', 0.95), 'plaster', { scale: 0.42, tone: 0.8, bump: 0.5, weather: true, floors: true }),
  brick: surface(std('#94664f', 0.94), 'plaster', { scale: 0.6, tone: 0.5, bump: 0.5, weather: true, floors: true, brick: true }),
  granite: surface(std('#5a5751', 0.45), 'stone', { scale: 1.6, tone: 0.5, bump: 0.1 }),
  slab: surface(std('#e2dccf', 0.9), 'plaster', { scale: 0.7, tone: 0.7, bump: 0.35, weather: true, edge: true }),
  stone: surface(std('#c2b093', 0.9), 'stone', { scale: 0.42, tone: 1, bump: 1, edge: true }),
  green: surface(std('#4b5f50', 0.92), 'plaster', { scale: 0.42, tone: 0.8, bump: 0.5, weather: true, floors: true }),
  bronze: surface(std('#84694b', 0.45, 0.6), 'plaster', { scale: 1.4, tone: 0.4, bump: 0.12, edge: true }),
  frame: std('#2c2f32', 0.4, 0.7),
  wood: surface(std('#b58f66', 0.66), 'wood', { scale: 0.55, tone: 1, bump: 0.6, edge: true, joinery: true }),
  glass: windowGlass(std('#5d7175', 0.04, 0.72, { envMapIntensity: 1.25 }), 0.38),
  glassWarm: windowGlass(std('#5d7175', 0.04, 0.72, { envMapIntensity: 1.25 }), 0.82),
  /** white so that instance colours show unchanged */
  paint: std('#ffffff', 0.7),
  cloth: surface(std('#ffffff', 0.95), 'fabric', { scale: 1.6, tone: 0.6, bump: 0.4 }),
  white: std('#dedcd3', 0.55),
  cane: surface(std('#a8946f', 0.95), 'fabric', { scale: 1.1, tone: 1, bump: 0.8 }),
  tank: std('#1d1f20', 0.55),
  solar: std('#141c2b', 0.12, 0.35, { envMapIntensity: 1.3 }),
  car: new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.42, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.15 }),
  carGlass: std('#0b0f12', 0.04, 0.3, { envMapIntensity: 1.3 }),
  tyre: std('#141415', 0.7),
  alloy: std('#b4b6b8', 0.42, 0.75, { envMapIntensity: 0.8 }),
  headlamp: std('#eef2f6', 0.15, 0.1, { emissive: '#e8f0ff' }),
  tail: std('#a50d0d', 0.22, 0, { emissive: '#ff1a10' }),
  lamp: std('#fff3dc', 0.6, 0, { emissive: '#ffbf78' }),
  sign: std('#f3e6cb', 0.5, 0, { transparent: true, emissive: '#ffd9a0' }),
}
export type MatKey = keyof typeof M

const original = Object.fromEntries(
  Object.entries(M).map(([k, m]) => [k, { color: m.color.clone(), metalness: m.metalness, roughness: m.roughness }]),
) as Record<MatKey, { color: THREE.Color; metalness: number; roughness: number }>

const clayTone: Partial<Record<MatKey, THREE.Color>> = {
  green: new THREE.Color('#9fae9f'),
  bronze: new THREE.Color('#b89a74'),
  frame: new THREE.Color('#8b8a84'),
  carGlass: new THREE.Color('#8f9896'),
  tyre: new THREE.Color('#6f6e69'),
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
  M.lamp.emissiveIntensity = (0.12 + finish.night.value * 7) * (1 - clay)
  M.headlamp.emissiveIntensity = (0.05 + finish.night.value * 1.6) * (1 - clay)
  M.tail.emissiveIntensity = (0.04 + finish.night.value * 0.7) * (1 - clay)
  M.sign.emissiveIntensity = (0.1 + finish.night.value * 2.2) * (1 - clay)
  finish.clay.value = clay
  finish.night.value = THREE.MathUtils.smoothstep(mood, 0.3, 0.95)
}

import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import floraUrl from '../assets/flora.glb?url'
import carsUrl from '../assets/cars.glb?url'
import leavesUrl from '../assets/leaves.png'

/**
 * Everything here was modelled or baked in Blender:
 *  - flora.glb: tree, oak, shrub and grass geometry. Vertex colour is data, not colour:
 *    r = ambient occlusion, g = how far the wind moves it, b = random.
 *  - cars.glb: four car models without badges, built by blender/cars.py and packed by blender/pack_cars.py.
 *  - surfaces/*_orm.jpg: tiling r = tone, g = roughness, b = occlusion. *_n.jpg: matching normals.
 */
export type SurfaceKey = 'plaster' | 'stone' | 'wood' | 'lawn' | 'asphalt' | 'paver' | 'fabric' | 'bark'
type FloraKey =
  | 'grass' | 'shrub' | 'oak_leaf' | 'oak_wood' | 'rock_a' | 'rock_b'
  | `tree_${'a' | 'b' | 'c'}_${'leaf' | 'wood'}`

const urls = import.meta.glob<string>('../assets/surfaces/*.jpg', { eager: true, query: '?url', import: 'default' })

const manager = new THREE.LoadingManager()
export const assetsReady = new Promise<void>((resolve, reject) => {
  manager.onLoad = resolve
  manager.onError = (url) => reject(new Error(`Could not load ${url.slice(0, 120)}`))
})

const textures = new THREE.TextureLoader(manager)
function tiling(file: string, color: boolean) {
  const t = textures.load(urls[`../assets/surfaces/${file}.jpg`])
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.anisotropy = 8
  if (color) t.colorSpace = THREE.SRGBColorSpace
  return t
}
const cache = new Map<SurfaceKey, { orm: THREE.Texture; normal: THREE.Texture }>()
export function surfaceMaps(key: SurfaceKey) {
  if (!cache.has(key)) cache.set(key, { orm: tiling(`${key}_orm`, true), normal: tiling(`${key}_n`, false) })
  return cache.get(key)!
}

export const leafAtlas = textures.load(leavesUrl)
leafAtlas.colorSpace = THREE.SRGBColorSpace
leafAtlas.anisotropy = 4
leafAtlas.flipY = false

export const flora = {} as Record<FloraKey, THREE.BufferGeometry>
new GLTFLoader(manager).load(floraUrl, ({ scene }) => {
  scene.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return
    const g = o.geometry as THREE.BufferGeometry
    if (g.attributes.color) {
      g.setAttribute('aux', g.attributes.color)
      g.deleteAttribute('color')
    }
    flora[o.name as FloraKey] = g
  })
})

export const CAR_PARTS = ['paint', 'glass', 'dark', 'metal', 'lamp', 'tail'] as const
export const CAR_SCALE = 3
export type CarPart = (typeof CAR_PARTS)[number]
export type CarModel = 'saloon' | 'wedge' | 'supercar' | 'hatch'
export const cars: Record<CarModel, Record<CarPart, THREE.BufferGeometry>> = { saloon: {}, wedge: {}, supercar: {}, hatch: {} } as never
new GLTFLoader(manager).load(carsUrl, ({ scene }) => {
  for (const model of Object.keys(cars) as CarModel[]) {
    scene.getObjectByName(model)!.traverse((o) => {
      if (o instanceof THREE.Mesh) cars[model][(o.material as THREE.Material).name as CarPart] = o.geometry
    })
  }
})

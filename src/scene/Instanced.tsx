import { useLayoutEffect, useRef } from 'react'
import * as THREE from 'three'

export type Item = { p: [number, number, number]; s: [number, number, number]; r?: number; c?: string }

type Props = {
  items: Item[]
  material: THREE.Material
  geometry?: THREE.BufferGeometry
  castShadow?: boolean
  receiveShadow?: boolean
}

const box = new THREE.BoxGeometry(1, 1, 1)
const dummy = new THREE.Object3D()
const color = new THREE.Color()

/** Draws many copies of one shape in a single draw call. */
export function Instanced({ items, material, geometry = box, castShadow = true, receiveShadow = true }: Props) {
  const ref = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    const mesh = ref.current!
    items.forEach((it, i) => {
      dummy.position.set(...it.p)
      dummy.scale.set(...it.s)
      dummy.rotation.set(0, it.r ?? 0, 0)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
      if (it.c) mesh.setColorAt(i, color.set(it.c))
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    mesh.computeBoundingSphere()
  }, [items])
  return (
    <instancedMesh
      key={items.length}
      ref={ref}
      args={[geometry, material, items.length]}
      castShadow={castShadow}
      receiveShadow={receiveShadow}
    />
  )
}

export function rng(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return (seed - 1) / 2147483646
  }
}

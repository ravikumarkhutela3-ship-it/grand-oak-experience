import { PerformanceMonitor } from '@react-three/drei'
import { Canvas, useFrame } from '@react-three/fiber'
import { useRef, useState } from 'react'
import * as THREE from 'three'
import { live } from '../lib/live'
import { useStore } from '../lib/store'
import { Amenities, LocationPin } from './Amenities'
import { Apartment } from './Apartment'
import { Atmosphere } from './Atmosphere'
import { Building } from './Building'
import { CameraRig } from './CameraRig'
import { Highlights } from './Highlights'
import { Landscape } from './Landscape'

function Exterior() {
  const ref = useRef<THREE.Group>(null)
  useFrame(() => (ref.current!.visible = live.scene === 'ext'))
  return (
    <group ref={ref}>
      <Building />
      <Landscape />
      <Highlights />
      <Amenities />
      <LocationPin />
    </group>
  )
}

/** Reports readiness once real frames are on screen, so the loader never hides early. */
function Ready() {
  const n = useRef(0)
  useFrame(() => {
    if (++n.current === 3) useStore.getState().set({ ready: true })
  })
  return null
}

export default function SceneCanvas() {
  const quality = useStore((s) => s.quality)
  const high = quality === 'high'
  const max = Math.min(window.devicePixelRatio, high ? 1.75 : 1.4)
  const [dpr, setDpr] = useState(max)
  return (
    <Canvas
      shadows={{ type: THREE.PCFShadowMap }}
      dpr={dpr}
      camera={{ fov: 32, near: 0.5, far: 1200, position: [80, 60, 140] }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      style={{ touchAction: 'pan-y' }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping
        gl.toneMappingExposure = 1.02
        gl.shadowMap.autoUpdate = false
        gl.domElement.addEventListener('webglcontextlost', (e) => {
          e.preventDefault()
          useStore.getState().set({ webgl: false, ready: true })
        })
      }}
      aria-label="Illustrative 3D model of a residential building that follows your scrolling"
      role="img"
    >
      <PerformanceMonitor onDecline={() => setDpr(1)} />
      <CameraRig />
      <Atmosphere />
      <Exterior />
      <Apartment />
      <Ready />
    </Canvas>
  )
}

import { PerformanceMonitor } from '@react-three/drei'
import { Canvas, useFrame } from '@react-three/fiber'
import { Suspense, use, useRef, useState, type ReactNode } from 'react'
import * as THREE from 'three'
import { live } from '../lib/live'
import { useStore } from '../lib/store'
import { Amenities, LocationPin } from './Amenities'
import { Apartment } from './Apartment'
import { assetsReady } from './assets'
import { Atmosphere } from './Atmosphere'
import { Building } from './Building'
import { CameraRig } from './CameraRig'
import { Highlights } from './Highlights'
import { Landscape } from './Landscape'
import { Pipeline } from './Pipeline'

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

/** Holds the scene back until the Blender models and textures have arrived. */
function WhenLoaded({ children }: { children: ReactNode }) {
  use(assetsReady)
  return children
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
  const max = Math.min(window.devicePixelRatio, high ? 1.5 : 1.25)
  const [dpr, setDpr] = useState(max)
  return (
    <Canvas
      shadows={{ type: THREE.PCFShadowMap }}
      dpr={dpr}
      camera={{ fov: 32, near: 0.5, far: 1200, position: [80, 60, 140] }}
      gl={{ antialias: false, powerPreference: 'high-performance' }}
      style={{ touchAction: 'pan-y' }}
      onCreated={({ gl }) => {
        // Tone mapping and grading happen at the end of the HDR pipeline.
        gl.toneMapping = THREE.NoToneMapping
        gl.shadowMap.autoUpdate = false
        gl.domElement.addEventListener('webglcontextlost', (e) => {
          e.preventDefault()
          useStore.getState().set({ webgl: false, ready: true })
        })
      }}
      aria-label="Illustrative 3D model of a residential building that follows your scrolling"
      role="img"
    >
      <PerformanceMonitor
        onDecline={() => {
          // First give up resolution, then the volumetric light.
          if (dpr > 1) setDpr(1)
          else live.fx = false
        }}
      />
      <Suspense fallback={null}>
        <WhenLoaded>
          <CameraRig />
          <Atmosphere />
          <Exterior />
          <Apartment />
          <Pipeline />
          <Ready />
        </WhenLoaded>
      </Suspense>
    </Canvas>
  )
}

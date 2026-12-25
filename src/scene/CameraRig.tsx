import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { HIGHLIGHTS } from '../data/building'
import { live, pointer } from '../lib/live'
import { useStore } from '../lib/store'
import { story } from '../lib/story'
import { shotWeight } from './Highlights'
import { resolveShot, type Shot } from './shots'

const NUM = ['az', 'el', 'dist', 'fov', 'sx', 'sy', 'mood', 'clay', 'zones', 'pin', 'wall'] as const

function blend(a: Shot, b: Shot, t: number): Shot {
  const out = { ...a, target: [0, 0, 0] as [number, number, number] }
  for (const k of NUM) out[k] = THREE.MathUtils.lerp(a[k], b[k], t)
  for (let i = 0; i < 3; i++) out.target[i] = THREE.MathUtils.lerp(a.target[i], b.target[i], t)
  return out
}

function desired(): Shot {
  const s = useStore.getState()
  const a = resolveShot(story.from, s)
  if (story.from === story.to) return a
  const b = resolveShot(story.to, s)
  const t = story.t
  if (a.scene === b.scene) return blend(a, b, t)
  // Exterior <-> interior: leave one world, dip through the veil, arrive in the other.
  return t < 0.5
    ? blend(a, { ...a, ...a.exit }, t * 2)
    : blend({ ...b, ...b.entry }, b, t * 2 - 1)
}

export function CameraRig() {
  const { camera, size, gl } = useThree()
  const pose = useRef<Shot | null>(null)
  const veil = useRef(0)
  const intro = useRef(0)
  const lastShot = useRef('')
  const target = useRef(new THREE.Vector3())
  const projected = useRef(new THREE.Vector3())

  useEffect(() => {
    const el = gl.domElement
    let x = 0
    const down = (e: PointerEvent) => {
      pointer.dragging = true
      x = e.clientX
    }
    const move = (e: PointerEvent) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1
      pointer.y = (e.clientY / window.innerHeight) * 2 - 1
      if (!pointer.dragging) return
      pointer.yaw = THREE.MathUtils.clamp(pointer.yaw - (e.clientX - x) * 0.006, -1.4, 1.4)
      x = e.clientX
    }
    const up = () => (pointer.dragging = false)
    el.addEventListener('pointerdown', down)
    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    return () => {
      el.removeEventListener('pointerdown', down)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
    }
  }, [gl])

  useFrame(({ clock }, rawDt) => {
    const dt = Math.min(rawDt, 0.1)
    const s = useStore.getState()
    const goal = desired()
    live.frames++
    const still = s.reducedMotion

    const key = `${s.activeShot}|${s.aptView}|${s.aptRoom}|${s.planMode}|${s.planLayout}`
    if (key !== lastShot.current) {
      lastShot.current = key
      pointer.yaw = 0
    }

    let snap = !pose.current || still
    if (goal.scene !== live.scene) {
      veil.current = Math.min(1, veil.current + dt / 0.24)
      if (veil.current >= 1 || !pose.current) {
        live.scene = goal.scene
        pose.current = null
        snap = true
      }
    } else veil.current = Math.max(0, veil.current - dt / 0.55)

    if (goal.scene === live.scene) {
      if (!pose.current) {
        // Arrive slightly off the mark so the camera settles into place.
        pose.current = blend(goal, goal, 0)
        if (!still && live.frames > 2) {
          pose.current.dist *= 1.12
          pose.current.az -= 0.12
        }
      } else if (snap) pose.current = blend(goal, goal, 0)
      else {
        const p = pose.current
        for (const k of NUM) p[k] = THREE.MathUtils.damp(p[k], goal[k], 3.6, dt)
        for (let i = 0; i < 3; i++) p.target[i] = THREE.MathUtils.damp(p.target[i], goal.target[i], 3.6, dt)
      }
    }
    const p = pose.current
    if (!p) return

    if (s.ready) intro.current = Math.min(1, intro.current + dt / 6)
    const arrive = still || s.activeShot !== 'hero' ? 0 : Math.pow(1 - intro.current, 3)

    const flat = p.el > 1.3
    const breathe = still || flat ? 0 : 1
    const t = clock.elapsedTime
    const ext = live.scene === 'ext'
    const az = p.az + pointer.yaw + arrive * 1.05 + breathe * (Math.sin(t * 0.11) * 0.022 + pointer.x * (ext ? 0.035 : 0.02))
    const el = Math.min(1.54, p.el + arrive * 0.5 + breathe * -pointer.y * 0.012)

    const aspect = size.width / size.height
    const narrow = aspect < 1
    // Portrait screens need to stand further back to keep the whole subject in frame.
    const fit = THREE.MathUtils.clamp(1 + (1.35 - aspect) * (ext ? 0.52 : 0.9), 1, ext ? 1.5 : 1.85)
    const dist = p.dist * fit * (1 + arrive * 1.2)
    const fov = p.fov + (narrow ? 9 : 0)

    target.current.set(...p.target)
    camera.position.set(
      p.target[0] + dist * Math.cos(el) * Math.sin(az),
      Math.max(ext ? 1.4 : -0.5, p.target[1] + dist * Math.sin(el)),
      p.target[2] + dist * Math.cos(el) * Math.cos(az),
    )
    camera.lookAt(target.current)

    const cam = camera as THREE.PerspectiveCamera
    const hero = s.activeShot === 'hero'
    const sx = narrow ? 0 : p.sx
    const sy = narrow ? (hero ? 0.1 : s.activeShot === 'enquire' ? 0 : -0.13) : p.sy
    cam.fov = fov
    cam.setViewOffset(size.width, size.height, -sx * size.width, -sy * size.height, size.width, size.height)
    cam.updateMatrixWorld()

    live.mood = p.mood
    live.clay = p.clay
    live.zones = p.zones
    live.pin = p.pin
    live.wall = p.wall
    live.camX = camera.position.x
    live.camZ = camera.position.z
    live.dist = p.dist
    live.ty = p.target[1]
    live.tx = p.target[0]
    live.tz = p.target[2]
    live.topDown = flat ? 1 : 0

    const veilEl = document.getElementById('veil')
    if (veilEl) veilEl.style.opacity = String(veil.current)

    // Leader lines from each information card to the part of the building it describes.
    for (const id in HIGHLIGHTS) {
      const line = document.getElementById(`leader-${id}`)
      if (!line) continue
      const card = document.querySelector<HTMLElement>(`[data-card="${id}"]`)
      const w = ext && card ? shotWeight(id) : 0
      if (w <= 0.02) {
        line.style.opacity = '0'
        continue
      }
      const v = projected.current.set(...HIGHLIGHTS[id].anchor).project(camera)
      const ax = ((v.x + 1) / 2) * size.width
      const ay = ((1 - v.y) / 2) * size.height
      const r = card!.getBoundingClientRect()
      const fromX = narrow ? r.left + 28 : ax > r.left + r.width / 2 ? r.right : r.left
      const fromY = narrow ? r.top : r.top + 34
      const elbow = narrow ? `${fromX},${(fromY + ay) / 2}` : `${fromX + (ax - fromX) * 0.35},${fromY}`
      const [poly, dot, ring] = line.children as unknown as SVGElement[]
      poly.setAttribute('points', `${fromX},${fromY} ${elbow} ${ax},${ay}`)
      for (const c of [dot, ring]) {
        c.setAttribute('cx', String(ax))
        c.setAttribute('cy', String(ay))
      }
      line.style.opacity = String(Math.min(1, w * 1.4))
    }
  })
  return null
}

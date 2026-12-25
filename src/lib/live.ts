import type { DirectionalLight } from 'three'

/** Per-frame values shared between the camera rig and scene objects. */
export const live = {
  scene: 'ext' as 'ext' | 'int',
  mood: 0,
  clay: 0,
  zones: 0,
  pin: 0,
  wall: 1,
  /** camera and target on the ground plane, used for the interior cutaway */
  camX: 0,
  camZ: 0,
  tx: 0,
  tz: 0,
  topDown: 0,
  /** camera distance and target height, used to fit the shadow map */
  dist: 100,
  ty: 0,
  /** the sun, read by the volumetric light pass */
  sun: null as DirectionalLight | null,
  /** cleared when the device cannot keep up */
  fx: true,
  frames: 0,
}
export const pointer = { x: 0, y: 0, yaw: 0, dragging: false }

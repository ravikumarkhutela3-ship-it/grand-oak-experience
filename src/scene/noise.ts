/** Value noise shared by terrain, planting and the shaders. */
const hash = (x: number, y: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return s - Math.floor(s)
}
const ease = (t: number) => t * t * (3 - 2 * t)
export function noise2(x: number, y: number) {
  const i = Math.floor(x)
  const j = Math.floor(y)
  const u = ease(x - i)
  const v = ease(y - j)
  const a = hash(i, j) + (hash(i + 1, j) - hash(i, j)) * u
  const b = hash(i, j + 1) + (hash(i + 1, j + 1) - hash(i, j + 1)) * u
  return a + (b - a) * v
}
export function fbm(x: number, y: number, octaves = 4) {
  let v = 0
  let a = 0.5
  for (let i = 0; i < octaves; i++) {
    v += a * noise2(x, y)
    x = x * 2.03 + 17.1
    y = y * 2.03 + 9.2
    a *= 0.5
  }
  return v
}
const step = (a: number, b: number, v: number) => ease(Math.min(1, Math.max(0, (v - a) / (b - a))))

/** Ground height: level across the site and along the road, rolling gently beyond. */
export function groundHeight(x: number, z: number) {
  const site = step(58, 190, Math.hypot(x, z - 10))
  if (site === 0) return 0
  const road = step(9, 60, Math.abs(z - 47))
  return (fbm(x * 0.011 + 4, z * 0.011) - 0.36) * 17 * site * road
}

export const noiseGLSL = /* glsl */ `
  float hash21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float vnoise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash21(i), hash21(i + vec2(1, 0)), f.x), mix(hash21(i + vec2(0, 1)), hash21(i + vec2(1, 1)), f.x), f.y);
  }
`

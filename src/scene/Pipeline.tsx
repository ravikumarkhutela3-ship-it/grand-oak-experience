import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import { live } from '../lib/live'
import { useStore } from '../lib/store'
import { finish } from './surface'

/**
 * HDR pipeline: scene -> volumetric sunlight -> bloom -> grade.
 * The scene is drawn in linear light with multisampling; everything after is a full-screen pass.
 */
const vertexShader = /* glsl */ `
  out vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`
const pass = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>, defines = {}) =>
  new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, vertexShader, uniforms, defines, depthTest: false, depthWrite: false, toneMapped: false,
    fragmentShader: `precision highp float; precision highp sampler2DShadow;\nin vec2 vUv; out vec4 outColor;\n${fragmentShader}`,
  })

/** Walks each view ray through the sun's shadow map and gathers the light in the air. */
const volumeShader = /* glsl */ `
  uniform sampler2D tDepth; uniform sampler2DShadow tShadow;
  uniform mat4 invProj; uniform mat4 camWorld; uniform mat4 shadowMat;
  uniform vec3 eye; uniform vec3 sunDir; uniform vec3 sunColor; uniform float density; uniform float time;
  float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
  float hg(float mu, float g) { return (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * mu, 1.5); }
  void main() {
    float z = texture(tDepth, vUv).r;
    vec4 v = invProj * vec4(vUv * 2.0 - 1.0, z * 2.0 - 1.0, 1.0);
    vec3 world = (camWorld * vec4(v.xyz / v.w, 1.0)).xyz;
    vec3 ray = world - eye;
    float len = length(ray);
    ray /= len;
    float reach = min(len, REACH);
    float dt = reach / float(STEPS);
    float t = dt * ign(gl_FragCoord.xy);
    float sum = 0.0;
    for (int i = 0; i < STEPS; i++) {
      vec3 p = eye + ray * t;
      vec4 s = shadowMat * vec4(p, 1.0);
      s.xyz /= s.w;
      float lit = 1.0;
      if (all(greaterThan(s.xyz, vec3(0.0))) && all(lessThan(s.xyz, vec3(1.0)))) lit = texture(tShadow, vec3(s.xy, s.z - 0.0008));
      float drift = 0.8 + 0.2 * sin(p.x * 0.09 + time * 0.12) * sin(p.z * 0.11 - time * 0.08);
      sum += lit * exp(-max(p.y, 0.0) * 0.040) * drift * dt;
      t += dt;
    }
    float mu = dot(ray, sunDir);
    outColor = vec4(sunColor * sum * density * (0.45 + hg(mu, 0.62) * 0.55), 1.0);
  }
`
const blurShader = /* glsl */ `
  uniform sampler2D tMap; uniform vec2 dir;
  void main() {
    vec3 c = texture(tMap, vUv).rgb * 0.227;
    c += (texture(tMap, vUv + dir * 1.385).rgb + texture(tMap, vUv - dir * 1.385).rgb) * 0.316;
    c += (texture(tMap, vUv + dir * 3.231).rgb + texture(tMap, vUv - dir * 3.231).rgb) * 0.0705;
    outColor = vec4(c, 1.0);
  }
`
const downShader = /* glsl */ `
  uniform sampler2D tMap; uniform vec2 texel; uniform float threshold;
  vec3 tap(vec2 o) { return min(texture(tMap, vUv + o * texel).rgb, vec3(24.0)); }
  float w(vec3 c) { return 1.0 / (1.0 + max(c.r, max(c.g, c.b)) * step(0.0001, threshold)); }
  void main() {
    // Weighting by brightness stops single hot pixels from flickering.
    vec3 a = tap(vec2(-1, -1)), b = tap(vec2(1, -1)), c = tap(vec2(-1, 1)), d = tap(vec2(1, 1)), e = tap(vec2(0));
    float wa = w(a), wb = w(b), wc = w(c), wd = w(d), we = w(e) * 2.0;
    vec3 s = (a * wa + b * wb + c * wc + d * wd + e * we) / (wa + wb + wc + wd + we);
    if (threshold > 0.0) {
      float l = max(s.r, max(s.g, s.b));
      float knee = clamp(l - threshold + 0.35, 0.0, 0.7);
      s *= max(knee * knee / 1.4, l - threshold) / max(l, 1e-4);
    }
    outColor = vec4(s, 1.0);
  }
`
const upShader = /* glsl */ `
  uniform sampler2D tMap; uniform vec2 texel; uniform float gain;
  void main() {
    vec3 s = texture(tMap, vUv).rgb * 4.0;
    for (int i = 0; i < 4; i++) {
      float a = float(i) * 1.5707963;
      vec2 o = vec2(cos(a), sin(a));
      s += texture(tMap, vUv + o * texel * 1.4).rgb * 2.0;
      s += texture(tMap, vUv + (o + vec2(-o.y, o.x)) * texel).rgb;
    }
    outColor = vec4(s / 16.0 * gain, 1.0);
  }
`
/** Exposure, bloom, filmic curve, then split toning in display space. */
const gradeShader = /* glsl */ `
  uniform sampler2D tScene; uniform sampler2D tVolume; uniform sampler2D tBloom;
  uniform float exposure; uniform float bloom; uniform float contrast; uniform float saturation; uniform float vignette; uniform float grain;
  uniform vec3 balance; uniform vec3 shadowTint; uniform vec3 lightTint; uniform float time; uniform float aspect;
  vec3 aces(vec3 c) {
    const mat3 I = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777);
    const mat3 O = mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602);
    c = I * c;
    c = (c * (c + 0.0245786) - 0.000090537) / (c * (0.983729 * c + 0.4329510) + 0.238081);
    return clamp(O * c, 0.0, 1.0);
  }
  float rand(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  void main() {
    vec3 c = texture(tScene, vUv).rgb + texture(tVolume, vUv).rgb;
    c += texture(tBloom, vUv).rgb * bloom;
    c = aces(c * balance * exposure);
    c = mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
    float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
    c = mix(vec3(l), c, saturation);
    c = mix(c, c * c * (3.0 - 2.0 * c), contrast);
    c += shadowTint * (1.0 - smoothstep(0.0, 0.55, l)) + lightTint * smoothstep(0.45, 1.0, l);
    vec2 q = (vUv - 0.5) * vec2(mix(1.0, aspect, 0.35), 1.0);
    c *= 1.0 - vignette * smoothstep(0.32, 0.95, length(q));
    c += (rand(gl_FragCoord.xy + fract(time) * 61.0) - 0.5) * grain;
    outColor = vec4(clamp(c, 0.0, 1.0), 1.0);
  }
`

const target = (options: THREE.RenderTargetOptions = {}) =>
  new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false, ...options })
const size = new THREE.Vector2()
const mix = THREE.MathUtils.lerp

export function Pipeline() {
  const high = useStore((s) => s.quality) === 'high'
  const gl = useThree((s) => s.gl)

  const p = useMemo(() => {
    const scene = target({ depthBuffer: true, samples: high ? 4 : 2 })
    scene.depthTexture = new THREE.DepthTexture(1, 1, THREE.UnsignedIntType)
    const chain = Array.from({ length: high ? 6 : 5 }, () => target())
    const u = (value: unknown = null) => ({ value })
    return {
      scene, chain,
      volume: target(), volumeB: target(),
      quad: new FullScreenQuad(),
      march: pass(volumeShader, {
        tDepth: u(), tShadow: u(), invProj: u(new THREE.Matrix4()), camWorld: u(new THREE.Matrix4()), shadowMat: u(new THREE.Matrix4()),
        eye: u(new THREE.Vector3()), sunDir: u(new THREE.Vector3()), sunColor: u(new THREE.Color()), density: u(0), time: u(0),
      }, { STEPS: high ? 28 : 12, REACH: '190.0' }),
      blur: pass(blurShader, { tMap: u(), dir: u(new THREE.Vector2()) }),
      down: pass(downShader, { tMap: u(), texel: u(new THREE.Vector2()), threshold: u(0) }),
      up: Object.assign(pass(upShader, { tMap: u(), texel: u(new THREE.Vector2()), gain: u(1) }), {
        blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true,
      }),
      grade: pass(gradeShader, {
        tScene: u(), tVolume: u(), tBloom: u(), exposure: u(1), bloom: u(0), contrast: u(0), saturation: u(1), vignette: u(0), grain: u(0),
        balance: u(new THREE.Vector3(1, 1, 1)), shadowTint: u(new THREE.Vector3()), lightTint: u(new THREE.Vector3()), time: u(0), aspect: u(1),
      }),
    }
  }, [high])

  useEffect(
    () => () => {
      p.scene.depthTexture?.dispose()
      for (const t of [p.scene, p.volume, p.volumeB, ...p.chain]) t.dispose()
      for (const m of [p.march, p.blur, p.down, p.up, p.grade]) m.dispose()
    },
    [p],
  )

  useFrame(({ scene, camera, clock }) => {
    gl.getDrawingBufferSize(size)
    const { x: w, y: h } = size
    const reduced = useStore.getState().reducedMotion
    const t = reduced ? 0 : clock.elapsedTime
    if (p.scene.width !== w || p.scene.height !== h) {
      p.scene.setSize(w, h)
      const k = high ? 2 : 4
      p.volume.setSize(Math.ceil(w / k), Math.ceil(h / k))
      p.volumeB.setSize(Math.ceil(w / k), Math.ceil(h / k))
      p.chain.forEach((c, i) => c.setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1))))
    }
    const draw = (m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) => {
      p.quad.material = m
      gl.setRenderTarget(to)
      p.quad.render(gl)
    }

    gl.setRenderTarget(p.scene)
    gl.clear()
    gl.render(scene, camera)

    const auto = gl.autoClear
    gl.autoClear = false
    const ext = live.scene === 'ext'
    const mood = live.mood

    // Light shafts: strongest at golden hour, absent from the clay model and the apartment
    const sun = live.sun
    const shadow = sun?.shadow.map?.depthTexture
    const golden = 1 - Math.min(1, Math.abs(mood - 0.55) / 0.55)
    const density = ext && live.fx ? (0.0002 + golden * golden * 0.0019) * (1 - live.clay * 0.8) * (1 - live.pin * 0.6) : 0
    if (sun && shadow && density > 0) {
      const u = p.march.uniforms
      u.tDepth.value = p.scene.depthTexture
      u.tShadow.value = shadow
      u.invProj.value.copy(camera.projectionMatrixInverse)
      u.camWorld.value.copy(camera.matrixWorld)
      u.shadowMat.value.copy(sun.shadow.matrix)
      u.eye.value.copy(camera.position)
      u.sunDir.value.copy(sun.position).sub(sun.target.position).normalize()
      u.sunColor.value.copy(sun.color).multiplyScalar(sun.intensity)
      u.density.value = density
      u.time.value = t
      draw(p.march, p.volume)
      for (const spread of [1, 2]) {
        p.blur.uniforms.tMap.value = p.volume.texture
        p.blur.uniforms.dir.value.set(spread / p.volume.width, 0)
        draw(p.blur, p.volumeB)
        p.blur.uniforms.tMap.value = p.volumeB.texture
        p.blur.uniforms.dir.value.set(0, spread / p.volume.height)
        draw(p.blur, p.volume)
      }
    } else {
      gl.setRenderTarget(p.volume)
      gl.clear()
    }

    let source = p.scene
    p.chain.forEach((c, i) => {
      p.down.uniforms.tMap.value = source.texture
      p.down.uniforms.texel.value.set(1 / source.width, 1 / source.height)
      p.down.uniforms.threshold.value = i === 0 ? mix(1.3, 0.75, finish.night.value) : 0
      draw(p.down, c)
      source = c
    })
    for (let i = p.chain.length - 1; i > 0; i--) {
      const from = p.chain[i]
      p.up.uniforms.tMap.value = from.texture
      p.up.uniforms.texel.value.set(1 / from.width, 1 / from.height)
      draw(p.up, p.chain[i - 1])
    }

    const dusk = ext ? finish.night.value : 0
    const g = p.grade.uniforms
    g.tScene.value = p.scene.texture
    g.tVolume.value = p.volume.texture
    g.tBloom.value = p.chain[0].texture
    g.exposure.value = ext ? mix(1.2, 1.4, dusk) : 0.95
    g.bloom.value = ext ? mix(0.10, 0.3, dusk) : 0.08
    g.contrast.value = ext ? mix(0.12, 0.24, dusk) * (1 - live.clay * 0.6) : 0.14
    g.saturation.value = ext ? mix(1.06, 1.08, dusk) : 1.02
    g.vignette.value = ext ? mix(0.14, 0.34, dusk) : 0.1
    g.grain.value = reduced ? 0.006 : 0.018
    g.balance.value.set(mix(1.0, 1.03, dusk), 1, mix(0.99, 0.98, dusk))
    // Oak green in the shadows, limewash in the lights
    g.shadowTint.value.set(-0.006, 0.010, mix(0.006, 0.028, dusk))
    g.lightTint.value.set(0.014, 0.006, -0.016)
    g.time.value = t
    g.aspect.value = w / h
    draw(p.grade, null)
    gl.autoClear = auto
  }, 1)
  return null
}

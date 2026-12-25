import * as THREE from 'three'
import { B } from '../data/building'
import { surfaceMaps, type SurfaceKey } from './assets'
import { noiseGLSL } from './noise'

/** Shared by every patched material; written once per frame. */
export const finish = { clay: { value: 0 }, night: { value: 0 } }

type Options = {
  /** texture repeats per metre */
  scale: number
  /** strength of the tone, normal and roughness detail */
  tone?: number
  bump?: number
  /** rain streaks and broad staining */
  weather?: boolean
  /** soft bevel on unit boxes */
  edge?: boolean
  /** shade under each floor slab */
  floors?: boolean
  /** use mesh UVs in place of world position */
  uv?: boolean
  terrain?: boolean
  /** one continuous board with upright grain, for furniture and trim */
  joinery?: boolean
  /** running-bond brick with mortar joints */
  brick?: boolean
}

const f = (n: number) => n.toFixed(4)

const vertexHead = /* glsl */ `
  varying vec3 sW; varying vec3 sN; varying vec3 sL; varying vec3 sS; varying vec2 sUv0; varying vec3 sId;
`
const vertexBody = /* glsl */ `
  #include <project_vertex>
  vec4 sP = vec4(transformed, 1.0);
  vec3 sNn = objectNormal;
  sL = position; sS = vec3(1.0); sId = vec3(0.0); sUv0 = uv;
  #ifdef USE_INSTANCING
    mat3 sM = mat3(instanceMatrix);
    sS = vec3(length(sM[0]), length(sM[1]), length(sM[2]));
    sP = instanceMatrix * sP;
    sNn = sM * (sNn / (sS * sS));
    sId = instanceMatrix[3].xyz;
  #endif
  sW = (modelMatrix * sP).xyz;
  sN = normalize(mat3(modelMatrix) * sNn);
`

/** Adds world-projected PBR detail, so stretched boxes keep evenly sized texture. */
export function surface<T extends THREE.MeshStandardMaterial>(m: T, key: SurfaceKey, o: Options): T {
  const maps = surfaceMaps(key)
  const tone = o.tone ?? 0.7
  const bump = o.bump ?? 0.6
  m.onBeforeCompile = (shader) => {
    shader.uniforms.sOrm = { value: maps.orm }
    shader.uniforms.sNrm = { value: maps.normal }
    shader.uniforms.sClay = finish.clay
    shader.vertexShader = vertexHead + shader.vertexShader.replace('#include <project_vertex>', vertexBody)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', /* glsl */ `#include <common>
        varying vec3 sW; varying vec3 sN; varying vec3 sL; varying vec3 sS; varying vec2 sUv0;
        uniform sampler2D sOrm; uniform sampler2D sNrm; uniform float sClay;
        ${noiseGLSL}`)
      .replace('#include <map_fragment>', /* glsl */ `#include <map_fragment>
        vec3 sA = abs(sN); vec2 sUV; vec3 sT; vec3 sB; float sAO = 1.0; float sKeep = 1.0 - sClay * 0.75;
        bool sUp = sA.y > sA.x && sA.y > sA.z;
        if (sUp) { sUV = sW.xz; sT = vec3(1, 0, 0); sB = vec3(0, 0, 1); }
        else if (sA.x > sA.z) { sUV = sW.zy; sT = vec3(0, 0, 1); sB = vec3(0, 1, 0); }
        else { sUV = sW.xy; sT = vec3(1, 0, 0); sB = vec3(0, 1, 0); }
        ${o.uv ? 'sUV = sUv0; sB = vec3(0, 1, 0); sT = normalize(cross(sB, sN) + vec3(1e-4));' : ''}
        sUV *= ${f(o.scale)};
        ${o.joinery ? /* glsl */ `
          if (!sUp) { sUV = sUV.yx; vec3 sSwap = sT; sT = sB; sB = sSwap; }
          // Mirror inside a single plank of the texture, so no board joints show
          sUV = vec2(0.02 + 0.96 * abs(fract(sUV.x * 0.5) * 2.0 - 1.0), 0.515 + 0.14 * abs(fract(sUV.y * 3.5) * 2.0 - 1.0));
        ` : ''}
        vec3 sDet = texture2D(sOrm, sUV).rgb;
        float sJoint = 0.0;
        ${o.brick ? /* glsl */ `
          vec2 sBr = (sUp ? sW.xz : sA.x > sA.z ? sW.zy : sW.xy) / vec2(0.235, 0.082);
          float sRow = floor(sBr.y);
          sBr.x += 0.5 * mod(sRow, 2.0);
          vec2 sCell = vec2(floor(sBr.x), sRow), sF = abs(fract(sBr) - 0.5), sFw = fwidth(sW.xy + sW.zy) / vec2(0.235, 0.082) + 1e-4;
          float sSee = 1.0 - smoothstep(0.35, 1.1, max(sFw.x, sFw.y));
          vec2 sEdge = smoothstep(vec2(0.478, 0.43) - sFw * 0.5, vec2(0.49, 0.462) + sFw * 0.5, sF);
          sJoint = mix(0.2, max(sEdge.x, sEdge.y), sSee);
          float sKiln = mix(0.5, hash21(sCell), smoothstep(0.0, 1.0, sSee));
          vec3 sClayTone = diffuseColor.rgb * mix(vec3(0.60, 0.60, 0.64), vec3(1.34, 1.24, 1.12), sKiln);
          sClayTone *= mix(1.0, 0.55, step(0.93, hash21(sCell + 17.0)) * sSee);
          sClayTone *= 0.86 + 0.28 * vnoise(sBr * vec2(5.0, 3.0));
          float sSalt = smoothstep(0.62, 0.9, vnoise(sW.xy * 0.8 + sW.z) * 0.65 + vnoise(sW.xy * 4.0 + sW.z) * 0.35);
          sClayTone = mix(sClayTone, vec3(0.56, 0.50, 0.44), sSalt * 0.25);
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(sClayTone, vec3(0.46, 0.42, 0.36), sJoint), 1.0 - sClay);
          sAO *= mix(1.0, 0.72, sJoint * sSee);
        ` : ''}
        ${o.terrain ? /* glsl */ `
          float sFar = smoothstep(25.0, 130.0, distance(cameraPosition, sW));
          sDet = mix(sDet, texture2D(sOrm, sUV * 0.13 + 0.37).rgb, 0.35 + 0.45 * sFar);
          float sMac = vnoise(sW.xz * 0.045) * 0.55 + vnoise(sW.xz * 0.17 + 9.0) * 0.3 + vnoise(sW.xz * 0.6) * 0.15;
          diffuseColor.rgb *= mix(vec3(0.72, 0.86, 0.62), vec3(1.34, 1.18, 0.98), smoothstep(0.25, 0.75, sMac));
          vec2 sQ = max(abs(sW.xz) - vec2(12.8, 6.8), 0.0);
          sAO *= mix(0.42, 1.0, smoothstep(0.0, 5.0, length(sQ)));
        ` : ''}
        diffuseColor.rgb *= mix(1.0, sDet.r * 1.16, ${f(tone)} * sKeep);
        sAO *= mix(1.0, sDet.b, 0.8 * sKeep);
        ${o.weather ? /* glsl */ `
          float sAlong = sA.x > sA.z ? sW.z : sW.x;
          vec2 sWall = sUp ? sW.xz : vec2(sAlong + sW.x * 0.37, sW.y);
          // Close up: the grain of sprayed texture paint. It fades before it can shimmer.
          float sNear = 1.0 - smoothstep(0.004, 0.02, length(fwidth(sWall)));
          float sGrit = vnoise(sWall * 85.0) * 0.6 + vnoise(sWall * 37.0) * 0.4;
          diffuseColor.rgb *= 1.0 + (sGrit - 0.5) * 0.34 * sNear * sKeep;
          // Broad patches of faded and repainted wall
          float sPatch = vnoise(sWall * 0.55) * 0.5 + vnoise(sWall * 1.7 + 5.0) * 0.32 + vnoise(sWall * 5.1) * 0.18;
          diffuseColor.rgb *= mix(vec3(1.0), mix(vec3(0.85, 0.84, 0.81), vec3(1.06, 1.055, 1.04), smoothstep(0.24, 0.72, sPatch)), 0.85 * sKeep);
          // Dark streaks where rain runs down
          float sRun = sUp ? 0.0 : smoothstep(0.56, 0.9, vnoise(vec2(sAlong * 5.0, sW.y * 0.22 + 3.0)) * 0.7 + vnoise(vec2(sAlong * 15.0, sW.y * 0.5)) * 0.42);
          diffuseColor.rgb *= mix(vec3(1.0), vec3(0.62, 0.60, 0.56), sRun * 0.26 * sKeep);
          ${o.edge ? /* glsl */ `
            // Mould collects on the top of exposed concrete
            float sMould = smoothstep(0.42, 0.8, vnoise(sWall * 2.3 + 11.0) * 0.6 + vnoise(sWall * 9.0) * 0.4);
            diffuseColor.rgb *= mix(vec3(1.0), vec3(0.50, 0.49, 0.45), sMould * (sUp ? 0.5 : 0.22) * sKeep);` : ''}
        ` : ''}
        ${o.floors ? /* glsl */ `
          if (!sUp && sW.y > ${f(B.plinth + B.ground)}) {
            float sFl = fract((sW.y - ${f(B.plinth + B.ground)}) / ${f(B.floorH)}) * ${f(B.floorH)};
            float sTop = ${f(B.floorH)} - sFl;
            sAO *= mix(0.66, 1.0, smoothstep(0.0, 0.6, sTop)) * mix(0.8, 1.0, smoothstep(0.1, 0.5, sFl));
            // Rain carries dust down from each slab edge
            float sDrip = smoothstep(0.38, 0.8, vnoise(vec2(sAlong * 8.0, sW.y * 0.4 + sAlong))) * exp(-sTop * 1.5);
            diffuseColor.rgb *= mix(vec3(1.0), vec3(0.52, 0.50, 0.46), sDrip * 0.42 * sKeep);
          }
        ` : ''}
        ${o.edge ? 'if (!sUp) sAO *= mix(0.6, 1.0, smoothstep(0.0, 1.6, sW.y));' : ''}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor * mix(1.0, sDet.g * 1.1, ${f(Math.min(1, tone + 0.2))} * sKeep), 0.04, 1.0);`)
      .replace('#include <normal_fragment_maps>', /* glsl */ `#include <normal_fragment_maps>
        {
          vec3 sNt = texture2D(sNrm, sUV).xyz * 2.0 - 1.0;
          vec3 sWn = sN + (sT * sNt.x + sB * sNt.y) * ${f(bump)} * sKeep;
          ${o.brick ? /* glsl */ `sWn += (sT * (fract(sBr.x) - 0.5) * sEdge.x + sB * (fract(sBr.y) - 0.5) * sEdge.y) * 0.9 * sSee * sKeep;` : ''}
          ${o.edge ? /* glsl */ `
            vec3 sD = (0.5 - abs(sL)) * sS;
            vec3 sBev = (1.0 - smoothstep(0.0, 0.045, sD)) * (1.0 - sA) * sign(sL);
            sWn += sBev * 0.8 * (1.0 - smoothstep(0.02, 0.08, fwidth(sW.x) + fwidth(sW.y) + fwidth(sW.z)));` : ''}
          normal = normalize((viewMatrix * vec4(normalize(sWn), 0.0)).xyz);
        }`)
      .replace('#include <aomap_fragment>', /* glsl */ `#include <aomap_fragment>
        reflectedLight.indirectDiffuse *= sAO;
        reflectedLight.indirectSpecular *= sAO;
        reflectedLight.directDiffuse *= mix(1.0, sAO, 0.3);`)
  }
  const id = `surface|${JSON.stringify(o)}`
  m.customProgramCacheKey = () => id
  return m
}

/**
 * Window glass with a room behind it. Each pane traces a ray into a box-shaped room,
 * so interiors shift with the camera without any extra geometry.
 */
export function windowGlass<T extends THREE.MeshStandardMaterial>(m: T, litShare: number): T {
  m.onBeforeCompile = (shader) => {
    shader.uniforms.sClay = finish.clay
    shader.uniforms.sNight = finish.night
    shader.vertexShader = vertexHead + shader.vertexShader.replace('#include <project_vertex>', vertexBody)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', /* glsl */ `#include <common>
        varying vec3 sW; varying vec3 sN; varying vec3 sL; varying vec3 sS; varying vec3 sId;
        uniform float sClay; uniform float sNight;
        ${noiseGLSL}
        vec3 roomBehind() {
          bool front = abs(sN.z) > abs(sN.x);
          vec3 v = normalize(sW - cameraPosition);
          vec2 size = front ? sS.xy : sS.zy;
          vec3 p = vec3((front ? sL.x : sL.z) * size.x, sL.y * size.y, 0.0);
          vec3 d = vec3(front ? v.x : v.z, v.y, front ? -v.z * sign(sN.z) : -v.x * sign(sN.x));
          d.z = max(d.z, 0.02);
          vec3 seed = floor(sId * 3.0 + 0.5);
          float r1 = hash21(seed.xy + seed.z), r2 = hash21(seed.yz + 3.7), r3 = hash21(seed.zx + seed.y + 8.1);
          float hw = size.x * 0.5 + 0.55, up = size.y * 0.5 + 0.28, dn = size.y * 0.5 + 0.55, deep = 3.6 + r2 * 1.4;
          float tx = ((d.x > 0.0 ? hw : -hw) - p.x) / (abs(d.x) < 1e-3 ? 1e-3 : d.x);
          float ty = ((d.y > 0.0 ? up : -dn) - p.y) / (abs(d.y) < 1e-3 ? 1e-3 : d.y);
          float tz = deep / d.z;
          float t = min(tz, min(abs(tx), abs(ty)));
          vec3 h = p + d * t;
          vec3 wall = mix(vec3(0.80, 0.70, 0.56), vec3(0.62, 0.68, 0.62), step(0.6, r3));
          vec3 c = wall;
          if (t == abs(ty)) c = d.y > 0.0 ? vec3(0.9, 0.87, 0.8) : vec3(0.34, 0.22, 0.13);
          else if (t == tz) {
            vec2 a = abs(h.xy - vec2(hw * (r1 - 0.5), 0.15));
            if (max(a.x - 0.42, a.y - 0.3) < 0.0) c = mix(vec3(0.16, 0.24, 0.2), vec3(0.62, 0.4, 0.24), r2);
            if (h.y < -dn + 0.85 && abs(h.x + hw * 0.3 * (r3 - 0.5)) < hw * 0.62) c = mix(vec3(0.30, 0.26, 0.22), vec3(0.16, 0.23, 0.19), r1);
          }
          vec3 lamp = vec3(hw * 0.4 * (r2 - 0.5), up - 0.35, deep * 0.55);
          vec3 q = h - lamp;
          float glow = 1.0 / (0.55 + dot(q, q) * 0.42);
          float bulb = 1.0 - smoothstep(0.10, 0.17, length(cross(d, lamp - p)));
          float lit = step(1.0 - ${f(litShare)}, r1);
          vec3 tint = mix(vec3(1.0, 0.62, 0.30), vec3(1.0, 0.78, 0.52), r3);
          vec3 day = c * (0.05 + 0.34 * exp(-h.z * 1.2));
          vec3 col = day * (1.0 - sNight * 0.92) + lit * sNight * tint * (c * glow * 2.4 + bulb * 5.0);
          // Curtains hang just inside the glass.
          float side = size.x * (0.1 + 0.26 * r2);
          float fold = 0.72 + 0.28 * sin(p.x * 34.0 + r1 * 9.0);
          float drape = step(0.4, r3) * step(size.x * 0.5 - (r1 > 0.72 ? 1.0 : -1.0) * p.x, side);
          vec3 cloth = vec3(0.86, 0.78, 0.64) * fold;
          col = mix(col, cloth * (0.26 * (1.0 - sNight * 0.9) + lit * sNight * tint * 0.9), drape);
          return col;
        }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance = roomBehind() * (1.0 - sClay);`)
      .replace('#include <roughnessmap_fragment>', /* glsl */ `#include <roughnessmap_fragment>
        vec2 sPane = (abs(sN.z) > abs(sN.x) ? sL.xy * sS.xy : sL.zy * sS.zy);
        float sDust = smoothstep(0.4, 0.9, vnoise(sPane * 3.0 + sId.xy)) * 0.6 + smoothstep(0.35, 0.0, sPane.y + sS.y * 0.5) * 0.7;
        roughnessFactor = mix(roughnessFactor, 0.5, sDust * 0.35 * (1.0 - sClay));`)
      .replace('#include <normal_fragment_maps>', /* glsl */ `#include <normal_fragment_maps>
        // No two sashes sit perfectly flat, so each reflects a slightly different sky
        vec3 sTilt = vec3(hash21(floor(sId.xy * 3.0)) - 0.5, hash21(floor(sId.yz * 3.0) + 4.0) - 0.5, hash21(floor(sId.zx * 3.0) + 9.0) - 0.5) * 0.09;
        sTilt += (vnoise(sPane * 1.3 + sId.xy * 5.0) - 0.5) * 0.03;
        normal = normalize(normal + (viewMatrix * vec4(sTilt, 0.0)).xyz);`)
  }
  m.customProgramCacheKey = () => `glass|${litShare}`
  return m
}

import * as THREE from 'three'
import { leafAtlas } from './assets'

export const wind = { value: 0 }

type Options = { sway: number; leaf?: boolean; fade?: [number, number] }

/** Wind, leaf cut-outs and light passing through leaves, shared by all planting. */
function planted<T extends THREE.MeshStandardMaterial | THREE.MeshLambertMaterial>(m: T, o: Options): T {
  m.onBeforeCompile = (shader) => {
    shader.uniforms.wind = wind
    shader.vertexShader = `uniform float wind; attribute vec3 aux; varying vec3 vAux;\n${shader.vertexShader}`.replace(
      '#include <begin_vertex>',
      /* glsl */ `#include <begin_vertex>
        vAux = aux;
        {
          vec3 root = modelMatrix[3].xyz; vec3 dir = vec3(1.0, 0.0, 0.45); float size = 1.0;
          #ifdef USE_INSTANCING
            root = instanceMatrix[3].xyz;
            mat3 im = mat3(instanceMatrix);
            size = length(im[1]);
            dir = (dir * im) / dot(im[0], im[0]);
          #endif
          float gust = 0.45 + 0.55 * sin(root.x * 0.045 + root.z * 0.03 - wind * 0.7) * sin(root.z * 0.05 + wind * 0.31);
          float phase = root.x * 0.7 + root.z * 0.9;
          float bend = (0.35 + 0.65 * sin(wind * 1.5 + phase)) * (0.3 + gust);
          transformed += dir * bend * aux.g * ${o.sway.toFixed(3)};
          transformed += normal * sin(wind * 4.2 + phase + aux.b * 40.0) * aux.g * ${(o.sway * 0.22).toFixed(3)} * (0.3 + gust);
          ${o.fade ? `transformed *= 1.0 - smoothstep(${o.fade[0].toFixed(1)}, ${o.fade[1].toFixed(1)}, distance(cameraPosition, root) + aux.b * 18.0);` : ''}
        }`,
    )
    let frag = `varying vec3 vAux;\n${shader.fragmentShader}`
    if (o.leaf)
      frag = frag.replace('#include <map_fragment>', /* glsl */ `
        vec4 leafTx = texture2D(map, vMapUv);
        vec2 ldx = dFdx(vMapUv) * vec2(1024.0, 512.0), ldy = dFdy(vMapUv) * vec2(1024.0, 512.0);
        float lod = max(0.0, 0.5 * log2(max(dot(ldx, ldx), dot(ldy, ldy))));
        // Undo the black that mipmaps pull in from empty texels, and keep far leaves from thinning out.
        diffuseColor.rgb *= leafTx.rgb / max(leafTx.a, 0.05);
        diffuseColor.a *= min(1.0, leafTx.a * (1.0 + lod * 0.32));`)
    shader.fragmentShader = frag
      .replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.rgb *= mix(0.24, 0.94, vAux.r) * mix(vec3(0.88, 0.94, 0.9), vec3(1.14, 1.06, 0.9), vAux.b);`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = normalize(vNormal);')
      .replace('#include <lights_fragment_end>', /* glsl */ `#include <lights_fragment_end>
        #if NUM_DIR_LIGHTS > 0
        {
          vec3 toSun = directionalLights[0].direction;
          float through = pow(saturate(dot(normalize(vViewPosition), -toSun)), 4.0) * 0.8 + saturate(-dot(normal, toSun)) * 0.16;
          reflectedLight.directDiffuse += diffuseColor.rgb * vec3(1.08, 1.05, 0.6) * directionalLights[0].color * through * vAux.r * vAux.r * RECIPROCAL_PI;
        }
        #endif`)
  }
  m.customProgramCacheKey = () => `planted|${JSON.stringify(o)}`
  return m
}

const card = { map: leafAtlas, alphaTest: 0.42, alphaToCoverage: true, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide }
export const leafMaterial = planted(new THREE.MeshStandardMaterial({ ...card, roughness: 0.62 }), { sway: 0.42, leaf: true })
export const shrubMaterial = planted(new THREE.MeshStandardMaterial({ ...card, roughness: 0.68 }), { sway: 0.12, leaf: true })
export const grassMaterial = planted(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), { sway: 0.07, fade: [58, 112] })

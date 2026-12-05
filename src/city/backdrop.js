import * as THREE from 'three';
import { freeSpace } from './clearance.js';

/**
 * The background city: ~200 simple low mid-rise blocks in two bands beside the corridor (|x| 60..230), drawn as ONE
 * instanced mesh (one draw call, no shadows). Placement is deterministic and pure (tools/check-city.mjs proves no block
 * overlaps a road, ramp, the station or Goal 3 sites, or KLCC).
 */
// calm palette: whites, sandstone, clay, muted greens and blues, a few cobalt accents (weights repeat entries)
const PALETTE = [
  0xf4f1ea, 0xece6d8, 0xf7f5f0,                   // whites
  0xdcc9a4, 0xcdb48a, 0xd9c7a3, 0xe3d3b4,         // sandstone
  0xc89d7c, 0xd0a98a,                             // clay
  0xa9bfa0, 0x8fae9a, 0xb9cdb0, 0x7fa08c,         // muted greens
  0xa3b9cd, 0x86a0bb, 0x6f8fa9, 0xb8c8d6, 0x93aebf, // muted blues
  0x5f9ea0,                                       // teal
  0x0047ab,                                       // cobalt accent (rare)
];
const CLEAR = 5;   // gap kept between a block and anything else, metres

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** [{ x, z, w, d, h, color }], deterministic. */
export function backdropBlocks() {
  const r = rng(20360214);
  const out = [];
  for (let z = 260; z > -740; z -= 34) {
    for (const side of [-1, 1]) {
      for (let col = 0; col < 4; col++) {
        if (r() < 0.12) continue;
        const w = 14 + r() * 12, d = 14 + r() * 12;
        const x = side * (66 + col * 42 + r() * 14);
        const zz = z + (r() - 0.5) * 20;
        const reach = Math.hypot(w, d) / 2;
        if (freeSpace(x, zz) < reach + CLEAR) continue;
        // lots of low blocks, some mid-rise, a few towers up to 45 m (a little taller further out)
        const u = r();
        const h = u < 0.55 ? 12 + r() * 9 : u < 0.88 ? 21 + r() * 12 : 33 + r() * 12 + (col > 1 ? 0 : -4);
        const cob = r() < 0.045;
        const color = cob ? 0x0047ab : PALETTE[Math.floor(r() * (PALETTE.length - 1))];
        out.push({ x, z: zz, w: w * (h > 33 ? 0.8 : 1), d: d * (h > 33 ? 0.8 : 1), h: Math.min(45, h), color });
      }
    }
  }
  // a fifth, outer band (its own random stream, so the blocks above keep their place): the plots now held back for the skyline towers and the transit demo thinned the nearer ones
  const r2 = rng(20360301);
  for (let z = 260; z > -740; z -= 34) {
    for (const side of [-1, 1]) {
      if (r2() < 0.12) continue;
      const w = 16 + r2() * 12, d = 16 + r2() * 12;
      const x = side * (234 + r2() * 16);
      const zz = z + (r2() - 0.5) * 20;
      if (freeSpace(x, zz) < Math.hypot(w, d) / 2 + CLEAR) continue;
      const h = 14 + r2() * 24;
      out.push({ x, z: zz, w: w * (h > 33 ? 0.8 : 1), d: d * (h > 33 ? 0.8 : 1), h: Math.min(45, h), color: PALETTE[Math.floor(r2() * (PALETTE.length - 1))] });
    }
  }
  return out;
}

function windowTexture() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 64, 64);
  g.fillStyle = '#8fa3b5';
  for (let i = 0; i < 2; i++) g.fillRect(6 + i * 30, 16, 22, 32);       // two windows per bay, a band of wall above and below
  g.fillStyle = 'rgba(0,0,0,0.08)'; g.fillRect(0, 62, 64, 2);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 2;
  t.encoding = THREE.sRGBEncoding;
  return t;
}

/** Facade material for instanced boxes: window texture in world-space UVs, a darker warm roof, per-block tone. Needs instanceColor. */
export function makeFacadeMaterial() {
  const mat = new THREE.MeshStandardMaterial({ map: windowTexture(), color: 0xffffff, roughness: 0.82, metalness: 0.02 });
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying float vTop; varying float vHash;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vTop; varying float vHash;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        // the roof is its own colour (darker, warmer); every block's windows get a slightly different tone
        diffuseColor.rgb = mix(diffuseColor.rgb * (0.9 + 0.2 * vHash), diffuseColor.rgb * vec3(0.5, 0.44, 0.4) + vec3(0.03, 0.015, 0.0), vTop);`);
    shader.vertexShader = shader.vertexShader.replace(
      '#include <uv_vertex>',
      `#ifdef USE_UV
        vec4 bdW = modelMatrix * instanceMatrix * vec4( position, 1.0 );
        vec3 bdN = abs( normal );
        vTop = bdN.y > 0.5 ? 1.0 : 0.0;
        vHash = fract( sin( instanceMatrix[3].x * 12.9898 + instanceMatrix[3].z * 78.233 ) * 43758.5453 );
        vUv = bdN.y > 0.5 ? vec2( 0.04, 0.04 ) : ( bdN.x > bdN.z ? vec2( bdW.z / 3.4, bdW.y / 3.6 ) : vec2( bdW.x / 3.4, bdW.y / 3.6 ) );
      #endif`
    );
  };
  mat.customProgramCacheKey = () => 'backdropWuv';
  return mat;
}

/** One InstancedMesh for the whole backdrop. Facades use a tiny generated window texture in world-space UVs. */
export function buildBackdropMesh() {
  const blocks = backdropBlocks();
  const geo = new THREE.BoxGeometry(1, 1, 1);
  geo.translate(0, 0.5, 0);
  const mat = makeFacadeMaterial();
  const mesh = new THREE.InstancedMesh(geo, mat, blocks.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), sc = new THREE.Vector3(), col = new THREE.Color();
  blocks.forEach((b, i) => {
    p.set(b.x, 0, b.z);
    sc.set(b.w, b.h, b.d);
    q.setFromAxisAngle(THREE.Object3D.DefaultUp, 0);
    m4.compose(p, q, sc);
    mesh.setMatrixAt(i, m4);
    mesh.setColorAt(i, col.setHex(b.color));
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.instanceColor.needsUpdate = true;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.frustumCulled = false;
  return { mesh, mat, count: blocks.length };
}

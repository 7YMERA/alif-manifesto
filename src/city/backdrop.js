import * as THREE from 'three';
import { freeSpace } from './clearance.js';

/**
 * The background city: ~200 simple low mid-rise blocks in two bands beside the corridor (|x| 60..230), drawn as ONE
 * instanced mesh (one draw call, no shadows). Placement is deterministic and pure (tools/check-city.mjs proves no block
 * overlaps a road, ramp, the station or Goal 3 sites, or KLCC).
 */
const PALETTE = [0xf1ede4, 0xe6dccb, 0xd9d4c6, 0xc9d4c8, 0xbcc9d6, 0xe9e3d3, 0xcdbfa6, 0xf6f4ee, 0xb6c4b0, 0xc2cfdc, 0x0047ab, 0xd6cbb8];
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
        const tall = col > 1 ? 0.45 : 0.15;                      // a little taller further out
        const h = 12 + Math.pow(r(), 1.5) * 33 * (0.6 + tall);
        const color = PALETTE[Math.floor(r() * (r() < 0.12 ? PALETTE.length : PALETTE.length - 2))];
        out.push({ x, z: zz, w, d, h: Math.min(45, h), color });
      }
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

/** One InstancedMesh for the whole backdrop. Facades use a tiny generated window texture in world-space UVs. */
export function buildBackdropMesh() {
  const blocks = backdropBlocks();
  const geo = new THREE.BoxGeometry(1, 1, 1);
  geo.translate(0, 0.5, 0);
  const mat = new THREE.MeshStandardMaterial({ map: windowTexture(), color: 0xffffff, roughness: 0.82, metalness: 0.02 });
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <uv_vertex>',
      `#ifdef USE_UV
        vec4 bdW = modelMatrix * instanceMatrix * vec4( position, 1.0 );
        vec3 bdN = abs( normal );
        vUv = bdN.y > 0.5 ? vec2( 0.04, 0.04 ) : ( bdN.x > bdN.z ? vec2( bdW.z / 3.4, bdW.y / 3.6 ) : vec2( bdW.x / 3.4, bdW.y / 3.6 ) );
      #endif`
    );
  };
  mat.customProgramCacheKey = () => 'backdropWuv';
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

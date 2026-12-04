import * as THREE from 'three';
import { X, STOPS, CROSS, HOME_X, RES } from './layout.js';
import { makeFacadeMaterial } from './backdrop.js';

/**
 * Homes (low-rise terraces) right behind the bus stops: the frontage the owner wants beside every bay. Two instanced draws in total
 * (walls with a window texture, roofs). Placed from the CROSS constants in layout.js. The right-hand stops at the station plaza
 * (z -122 and -163) have the plaza in front of them instead of houses.
 */
const WALLS = [0xf1ede4, 0xe9d6b8, 0xcfe0d2, 0xd7e2ee, 0xf3d9c7, 0xe3d3b4];
const ROOFS = [0xb5623e, 0xa85a3a, 0xc2704a, 0x9c5a44];

export function homePlacements() {
  const out = [];
  [-1, 1].forEach((side) => STOPS.forEach((sz) => {
    if (side > 0 && (sz === -122 || sz === -163)) return;
    for (let k = -1; k <= 1; k++) out.push({ x: side * HOME_X, z: sz + k * 8.4, side });
  }));
  return out;
}

/** The terraces along the residential street: two rows with their front doors on the street (side -1 faces +x, side +1 faces -x). */
export function streetHomePlacements() {
  const out = [];
  for (let z = 100; z > 0; z -= 9.4) {
    out.push({ x: RES.homeW, z, side: -1 });
    out.push({ x: RES.homeE, z: z - 4.2, side: 1 });
  }
  return out;
}

export const DOORS = [0x0047ab, 0xd92332, 0x0e7c59, 0xffb259, 0x6b4a32, 0x2b2f35];

export function buildHomes() {
  const base = homePlacements();
  const list = base.concat(streetHomePlacements());       // the homes of the residential street come last: 2036 only (setStreet)
  const W = 7.6, D = 7.6, H = 6.4, R = 2.2;
  const wallGeo = new THREE.BoxGeometry(D, H, W);
  wallGeo.translate(0, H / 2, 0);
  // gabled roof (ridge along z, so the gable end faces the neighbours and the slope faces the street)
  const hx = D / 2 + 0.35, hz = W / 2 + 0.15;
  const v = [
    [-hx, H, -hz], [hx, H, -hz], [0, H + R, -hz],   // gable at -z
    [-hx, H, hz], [0, H + R, hz], [hx, H, hz],      // gable at +z
    [-hx, H, -hz], [0, H + R, -hz], [0, H + R, hz], [-hx, H, -hz], [0, H + R, hz], [-hx, H, hz],   // west slope
    [hx, H, -hz], [hx, H, hz], [0, H + R, hz], [hx, H, -hz], [0, H + R, hz], [0, H + R, -hz],     // east slope
  ];
  const pos = new Float32Array(v.length * 3);
  v.forEach((p, i) => pos.set(p, i * 3));
  const roofGeo = new THREE.BufferGeometry();
  roofGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  roofGeo.computeVertexNormals();
  const wallMat = makeFacadeMaterial();
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78, side: THREE.DoubleSide });
  const walls = new THREE.InstancedMesh(wallGeo, wallMat, list.length);
  const roofs = new THREE.InstancedMesh(roofGeo, roofMat, list.length);
  const m4 = new THREE.Matrix4(), col = new THREE.Color();
  list.forEach((h, i) => {
    m4.makeTranslation(h.x, 0, h.z);
    walls.setMatrixAt(i, m4);
    roofs.setMatrixAt(i, m4);
    walls.setColorAt(i, col.setHex(WALLS[(i * 5 + (h.side > 0 ? 2 : 0)) % WALLS.length]));
    roofs.setColorAt(i, col.setHex(ROOFS[i % ROOFS.length]));
  });
  [walls, roofs].forEach((m) => { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; m.frustumCulled = false; m.castShadow = false; m.receiveShadow = true; });
  const group = new THREE.Group();
  group.add(walls, roofs);
  /** Shows the homes of the residential street (2036) or hides them (2026): they are the last instances. */
  function setStreet(on) { walls.count = roofs.count = on ? list.length : base.length; }
  setStreet(false);
  return { group, wallMat, setStreet };
}

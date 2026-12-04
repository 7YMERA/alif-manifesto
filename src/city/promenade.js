import * as THREE from 'three';
import { CROSS, X, STOPS, CROSS_STREET_Z, RES, stopAt } from './layout.js';

/**
 * Furniture of the highway promenade (street.js builds its surfaces): the planted buffer's low hedge, benches and tree grates.
 * Every band follows the same S as the motorbike lane round each island (stopAt), so placements use the same offset.
 * Three instanced draws. The trees themselves are planted from `promenadeTrees()` by the scene (the existing tree set, instanced).
 */
const Z_TOP = 320, Z_BOT = -250;
const keepClear = (z, half) => CROSS_STREET_Z.concat([RES.zN]).some((c) => Math.abs(z - c) < 7.5 + half) || STOPS.some((s) => Math.abs(z - s) < 4.2 + half);
const off = (z) => X.stopShift * stopAt(z);

/** [{ x, z }] of the trees in grates on the +x side (mirror for -x): every 20 m on the paver-strip edge of the walking zone. */
export function promenadeTrees() {
  const out = [];
  for (let z = 50; z > -250; z -= 20) {
    if (keepClear(z, 2)) continue;
    out.push({ x: X.stripOut + 1.0 + off(z), z });
  }
  return out;
}

export function buildPromenade() {
  const group = new THREE.Group();
  const q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), sv = new THREE.Vector3(1, 1, 1), pv = new THREE.Vector3(), m4 = new THREE.Matrix4();
  const yawAt = (z, sd) => Math.atan2(sd * (off(z - 1) - off(z + 1)) / 2, 1);

  // low hedge: 3 m runs with 1 m gaps, in the planted buffer (the buffer opens at each stop crossing and at the cross streets)
  const hedgeZ = [];
  for (let z = Z_TOP; z > Z_BOT; z -= 4) if (!keepClear(z, 1.5)) hedgeZ.push(z);
  const hedgeGeo = new THREE.BoxGeometry(0.8, 0.55, 3.0); hedgeGeo.translate(0, 0.22 + 0.275, 0);
  const hedgeMat = new THREE.MeshStandardMaterial({ color: 0x3f8a4a, roughness: 0.85 });
  const hedge = new THREE.InstancedMesh(hedgeGeo, hedgeMat, hedgeZ.length * 2);
  let n = 0;
  [-1, 1].forEach((sd) => hedgeZ.forEach((z) => {
    q.setFromAxisAngle(up, yawAt(z, sd));
    pv.set(sd * (X.bufC + 0.25 + off(z)), 0, z);
    hedge.setMatrixAt(n++, m4.compose(pv, q, sv));
  }));
  hedge.count = n;
  hedge.frustumCulled = false; hedge.receiveShadow = true;
  group.add(hedge);

  // benches (seat + back in one geometry), facing the bike track, every 20 m between the trees
  const seat = new THREE.BoxGeometry(0.55, 0.08, 1.9); seat.translate(0, 0.48, 0);
  const back = new THREE.BoxGeometry(0.08, 0.5, 1.9); back.translate(-0.24, 0.75, 0);
  const legL = new THREE.BoxGeometry(0.5, 0.45, 0.08); legL.translate(0, 0.225, -0.8);
  const legR = legL.clone(); legR.translate(0, 0, 1.6);
  const parts = [seat, back, legL, legR].map((g) => g.toNonIndexed());
  const tot = parts.reduce((t, g) => t + g.attributes.position.count, 0);
  const bp = new Float32Array(tot * 3), bn = new Float32Array(tot * 3);
  let o = 0;
  parts.forEach((g) => { bp.set(g.attributes.position.array, o * 3); bn.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; });
  const bg = new THREE.BufferGeometry();
  bg.setAttribute('position', new THREE.BufferAttribute(bp, 3)); bg.setAttribute('normal', new THREE.BufferAttribute(bn, 3));
  const benchMat = new THREE.MeshStandardMaterial({ color: 0x8a5a33, roughness: 0.75 });
  const benchZ = [];
  for (let z = 40; z > -250; z -= 20) if (!keepClear(z, 1.2)) benchZ.push(z);
  const benches = new THREE.InstancedMesh(bg, benchMat, benchZ.length * 2);
  n = 0;
  [-1, 1].forEach((sd) => benchZ.forEach((z) => {
    // back to the frontage, seat toward the bike track: the +x side faces -x
    q.setFromAxisAngle(up, yawAt(z, sd) + (sd > 0 ? Math.PI : 0));
    pv.set(sd * (X.walkC + 1.2 + off(z)), 0.26, z);
    benches.setMatrixAt(n++, m4.compose(pv, q, sv));
  }));
  benches.count = n;
  benches.frustumCulled = false; benches.castShadow = false; benches.receiveShadow = true;
  group.add(benches);

  // tree grates: dark square plates at the foot of each tree
  const spots = promenadeTrees();
  const grateGeo = new THREE.BoxGeometry(1.3, 0.03, 1.3); grateGeo.translate(0, 0.27, 0);
  const grateMat = new THREE.MeshStandardMaterial({ color: 0x2a2d31, roughness: 0.6, metalness: 0.4 });
  const grates = new THREE.InstancedMesh(grateGeo, grateMat, spots.length * 2);
  n = 0;
  [-1, 1].forEach((sd) => spots.forEach((p) => grates.setMatrixAt(n++, m4.makeTranslation(sd * p.x, 0, p.z))));
  grates.frustumCulled = false;
  group.add(grates);

  group.visible = false;
  return group;
}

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

/** Pushes the hedge, benches and tree grates into `plain` ([{ geo, color }], baked into one vertex-coloured draw by street.js). */
export function promenadeParts(plain) {
  const q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), sv = new THREE.Vector3(1, 1, 1), pv = new THREE.Vector3(), m4 = new THREE.Matrix4();
  const yawAt = (z, sd) => Math.atan2(sd * (off(z - 1) - off(z + 1)) / 2, 1);
  const put = (geo, color, x, y, z, yaw) => {
    q.setFromAxisAngle(up, yaw); pv.set(x, y, z);
    const g = geo.clone().applyMatrix4(m4.compose(pv, q, sv));
    if (g.index && g.index.count === 36) { const ix = Array.from(g.index.array); ix.splice(18, 6); g.setIndex(ix); }   // a box: the bottom face is never seen
    plain.push({ geo: g, color });
  };
  // hedge on a low stone wall in the planted buffer: 3 m runs with 1 m gaps inside the bends, 11 m runs along the straights (it opens at each stop crossing and at the cross streets)
  const hedge3 = new THREE.BoxGeometry(0.8, 0.65, 3.0); hedge3.translate(0, 0.46 + 0.325, 0);
  const hedge11 = new THREE.BoxGeometry(0.8, 0.65, 11.0); hedge11.translate(0, 0.46 + 0.325, 0);
  for (let z = Z_TOP; z > Z_BOT;) {
    const bend = stopAt(z) > 0 || stopAt(z - 6) > 0 || stopAt(z + 6) > 0;
    const run = bend ? 3 : 11, step = bend ? 4 : 12;
    if (!keepClear(z, run / 2 + 0.5)) [-1, 1].forEach((sd) => put(bend ? hedge3 : hedge11, 0x0c3f16, sd * (X.bufC + 0.25 + off(z)), 0, z, yawAt(z, sd)));
    z -= step;
  }
  // benches (seat and back), facing the bike track, every 20 m between the trees
  const seat = new THREE.BoxGeometry(0.55, 0.08, 1.9); seat.translate(0, 0.48, 0);
  const back = new THREE.BoxGeometry(0.08, 0.5, 1.9); back.translate(-0.24, 0.75, 0);
  for (let z = 40; z > -250; z -= 20) {
    if (keepClear(z, 1.2)) continue;
    [-1, 1].forEach((sd) => [seat, back].forEach((g) => put(g, 0x3d2412, sd * (X.walkC + 1.2 + off(z)), 0.26, z, yawAt(z, sd) + (sd > 0 ? Math.PI : 0))));
  }
  // tree grates: dark square plates at the foot of each tree
  const grateGeo = new THREE.PlaneGeometry(1.3, 1.3); grateGeo.rotateX(-Math.PI / 2); grateGeo.translate(0, 0.275, 0);
  promenadeTrees().forEach((p) => [-1, 1].forEach((sd) => put(grateGeo, 0x2a2d31, sd * p.x, 0, p.z, 0)));
}

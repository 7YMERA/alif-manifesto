import * as THREE from 'three';
import { mergeStaticGroup } from './mergeStatic.js';
import { CROSS, X, STOPS, TUNNEL_Z, TUNNEL_Z0, TUNNEL_Z1, stopZones, motoCentre, motoY } from './layout.js';

/**
 * The static street from the CROSS constants (layout.js): road strips, the verge (kaki lima) in its 2026 and 2036 forms, floating
 * bus stop islands and aprons, the motorbike lane ribbon, and the grade cover that closes the underpass hole in 2026.
 * Everything that only exists in 2036 sits in `g36`; what only exists in 2026 sits in `g26`. The caller flips them with laneFactor.
 */
const Z_TOP = 330, Z_BOT = -232;

function strip(width, zs, centreAt, yAt, mat, flip) {
  const pos = [], idx = [];
  zs.forEach((z, i) => {
    const cx = centreAt(z), y = yAt(z), h = width / 2;
    pos.push(cx - h, y, z, cx + h, y, z);
    if (i) { const a = (i - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  if (g.attributes.normal.getY(0) < 0) { for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; } g.setIndex(idx); g.computeVertexNormals(); }
  return new THREE.Mesh(g, mat);
}

export function buildStreet({ roads, world, roadMat, sidewalkMat, sidewalkMeshes, busLaneMat, motoLaneMat, surfaces, asphaltMat }) {
  const g36 = new THREE.Group();   // 2036 only
  const g26 = new THREE.Group();   // 2026 only
  world.add(g36, g26);
  const zones = stopZones();

  // ---- road strips: central carriageway, and the motorbike-lane strips (cut open for the underpass) -----------------------
  const box = (parent, x0, x1, z0, z1, y0, y1, mat, shadow = true) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z0 - z1), mat);
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    m.receiveShadow = shadow;
    parent.add(m);
    return m;
  };
  const road = box(roads, -X.busOuter, X.busOuter, 330, -760, 0, 0.12, roadMat);
  road.renderOrder = -10;
  [-1, 1].forEach((sd) => {
    const x0 = sd > 0 ? X.busOuter : -X.walkIn, x1 = sd > 0 ? X.walkIn : -X.busOuter;
    [[330, TUNNEL_Z0], [TUNNEL_Z1, -760]].forEach(([a, b]) => { box(roads, x0, x1, a, b, 0, 0.12, roadMat).renderOrder = -10; });
    box(g26, x0, x1, TUNNEL_Z0, TUNNEL_Z1, 0, 0.12, roadMat).renderOrder = -10;                     // 2026: the road runs over the hole at grade
  });

  // ---- verge ---------------------------------------------------------------------------------------------------------------
  const addWalk = (parent, side, x0, x1, z0, z1) => {
    if (z0 - z1 < 0.5) return;
    const sw = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.24, z0 - z1), sidewalkMat);
    sidewalkMeshes.push(sw);
    sw.position.set(side * (x0 + x1) / 2, 0.14, (z0 + z1) / 2);
    sw.receiveShadow = true;
    parent.add(sw);
  };
  [-1, 1].forEach((sd) => {
    addWalk(g26, sd, X.walkIn, X.walkOut, Z_TOP, Z_BOT);                                  // 2026: one plain kaki lima
    let top = Z_TOP;                                                                      // 2036: set back behind every stop island
    zones.forEach(([hi, lo]) => {
      addWalk(g36, sd, X.walkIn, X.walkOut, top, Math.min(top, hi));
      addWalk(g36, sd, X.walkInStop, X.walkOutStop, Math.min(hi, Z_TOP), Math.max(lo, Z_BOT));
      top = lo;
    });
    addWalk(g36, sd, X.walkIn, X.walkOut, top, Z_BOT);
    // apron: the asphalt the motorbike lane runs on once it has swung out round an island
    zones.forEach(([hi, lo]) => {
      const m = box(g36, sd > 0 ? X.walkIn : -X.walkInStop, sd > 0 ? X.walkInStop : -X.walkIn, Math.min(hi, Z_TOP), lo, 0, 0.12, roadMat);
      m.renderOrder = -10;
    });
    // islands and the cobalt bay (the bus lane widens by 3.2 m)
    STOPS.forEach((sz) => {
      const H = CROSS.islandLength / 2;
      const isl = new THREE.Mesh(new THREE.BoxGeometry(CROSS.island, 0.27, H * 2), sidewalkMat);
      isl.position.set(sd * X.islandC, 0.135, sz);
      isl.receiveShadow = true;
      sidewalkMeshes.push(isl);
      g36.add(isl);
      const bh = CROSS.bayLength / 2, bt = CROSS.bayTaper;
      const g = new THREE.BufferGeometry();
      const v = [[X.bayIn, sz + bh + bt], [X.bayOut, sz + bh], [X.bayOut, sz - bh], [X.bayIn, sz - bh - bt]];
      const pos = []; v.forEach(([x, z]) => pos.push(sd * x, 0.134, z));
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      const ix = sd > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
      g.setIndex(ix); g.computeVertexNormals();
      if (g.attributes.normal.getY(0) < 0) { g.setIndex(ix.slice().reverse()); g.computeVertexNormals(); }
      const bay = new THREE.Mesh(g, busLaneMat);
      bay.renderOrder = -4;
      g36.add(bay);
    });
  });

  // ---- the motorbike lane ribbon: follows the chicane round each island and the dip of the underpass ---------------------------
  const zs = []; for (let z = 330; z >= -760; z -= 1.5) zs.push(z);
  const ribbons = new THREE.Group();
  world.add(ribbons);
  [-1, 1].forEach((sd) => {
    const r = strip(CROSS.motoLane, zs, (z) => sd * motoCentre(z), (z) => motoY(z) + 0.135, motoLaneMat);
    r.renderOrder = -3;
    ribbons.add(r);
  });
  mergeStaticGroup(ribbons);                                // both lanes, one draw call

  mergeStaticGroup(g36); mergeStaticGroup(g26);
  mergeStaticGroup(roads);                                  // carriageway, motorbike-lane strips and the cross streets: one draw call
  return { g36, g26, zones };
}

import * as THREE from 'three';
import { mergeStaticGroup } from './mergeStatic.js';
import { CROSS, X, STOPS, TUNNEL_Z, TUNNEL_Z0, TUNNEL_Z1, stopZones, stopAt, motoCentre, motoY, bikeCentre } from './layout.js';

/**
 * The static street from the CROSS constants (layout.js): road strips, the verge (kaki lima) in its 2026 and 2036 forms, floating
 * bus stop islands and aprons, the motorbike lane ribbon, and the grade cover that closes the underpass hole in 2026.
 * Everything that only exists in 2036 sits in `g36`; what only exists in 2026 sits in `g26`. The caller flips them with laneFactor.
 */
const Z_TOP = 330, Z_BOT = -232, Z_BOT36 = -252;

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

/** A vertical ribbon along x = xAt(z), from y0 to y1; the face looks toward `face` (+1: +x). */
function wall(xAt, y0, y1, zs, mat, face) {
  const pos = [], idx = [];
  zs.forEach((z, i) => {
    const x = xAt(z);
    pos.push(x, y0, z, x, y1, z);
    if (i) { const a = (i - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx); g.computeVertexNormals();
  if (g.attributes.normal.getX(0) * face < 0) { for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; } g.setIndex(idx); g.computeVertexNormals(); }
  return new THREE.Mesh(g, mat);
}

/** A raised band (top face plus both side skirts down to y = 0) that follows centreAt(z) through the chicanes. One merged draw per material later. */
function raised(parent, width, zsList, centreAt, top, mat) {
  zsList.forEach((zs) => {
    if (zs.length < 2) return;
    const t = strip(width, zs, centreAt, () => top, mat);
    t.receiveShadow = true;
    parent.add(t);
    [-1, 1].forEach((e) => { const w = wall((z) => centreAt(z) + e * width / 2, -0.1, top, zs, mat, e); w.receiveShadow = true; parent.add(w); });
  });
}

/** z samples every 1.5 m from hi to lo, split where a gap [centre, half] is cut out. */
function zRuns(hi, lo, gaps = []) {
  const runs = [[]];
  for (let z = hi; z >= lo - 0.01; z -= 1.5) {
    const cut = gaps.some(([c, h]) => Math.abs(z - c) < h);
    if (cut) { if (runs[runs.length - 1].length) runs.push([]); continue; }
    runs[runs.length - 1].push(z);
  }
  return runs;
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
  // 2036: the shared promenade. Every band follows the same S as the motorbike lane round each island (stopAt), so the whole
  // 7.5 m swings out together: planted buffer, two-way bike track, tactile strip, walking zone.
  const kerbMat = new THREE.MeshStandardMaterial({ color: 0xc9c6bf, roughness: 0.9 });
  const soilMat = new THREE.MeshStandardMaterial({ color: 0x5e4630, roughness: 1 });
  const bikeTrackMat = new THREE.MeshStandardMaterial({ color: 0x1f7a52, roughness: 0.78 });          // green-tinted asphalt: not the amber lane, not the cobalt bus lane
  const stripMat = new THREE.MeshStandardMaterial({ color: 0x8d7f6e, roughness: 0.85 });              // tactile paver strip, darker than the walking zone
  const shift = X.stopShift;
  const gapZ = STOPS.map((z) => [z, 2.1]);                                                           // the buffer opens for the island crossing
  const allRuns = zRuns(Z_TOP, Z_BOT36);
  const bufRuns = zRuns(Z_TOP, Z_BOT36, gapZ);
  const cx = (x) => (z) => x + shift * stopAt(z);
  [-1, 1].forEach((sd) => {
    addWalk(g26, sd, X.walkIn, X.walkIn + CROSS.walk, Z_TOP, Z_BOT);                      // 2026: one plain kaki lima
    raised(g36, CROSS.kerb3, bufRuns, (z) => sd * cx(X.motoOuter + CROSS.kerb3 / 2)(z), 0.26, kerbMat);
    raised(g36, CROSS.buffer, bufRuns, (z) => sd * cx(X.motoOuter + CROSS.kerb3 + CROSS.buffer / 2)(z), 0.22, soilMat);
    raised(g36, CROSS.bikeTrack, allRuns, (z) => sd * cx(X.bikeC)(z), 0.14, bikeTrackMat);
    raised(g36, CROSS.strip, allRuns, (z) => sd * cx(X.bikeOut + CROSS.strip / 2)(z), 0.2, stripMat);
    raised(g36, CROSS.walk, allRuns, (z) => sd * cx(X.walkC)(z), 0.26, sidewalkMat);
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
  return { g36, g26, zones, bikeTrackMat };
}

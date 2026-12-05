import * as THREE from 'three';
import { mergeStaticGroup, bakePlain } from './mergeStatic.js';
import { promenadeParts } from './promenade.js';
import { residentialParts } from './residential.js';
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

/** A raised band (top face plus skirts down to the ground) that follows centreAt(z) through the chicanes. `sink(geometry)` receives each piece.
 *  `skirts`: which edges are ever seen from the side: 'in' (toward the road), 'out', 'both' or 'none' (a band between two others needs none). */
function raised(sink, width, zsList, centreAt, top, skirts, sd) {
  zsList.forEach((zs) => {
    if (zs.length < 2) return;
    sink(strip(width, zs, centreAt, () => top, null).geometry);
    [-1, 1].forEach((e) => {
      const inner = e === -sd;                                   // the edge toward the road
      if (skirts === 'none' || (skirts === 'in' && !inner) || (skirts === 'out' && inner)) return;
      sink(wall((z) => centreAt(z) + e * width / 2, -0.1, top, zs, null, e).geometry);
    });
  });
}

/** z samples for a band that only bends inside the stop zones: every 1.5 m where it bends, just the ends of the straight runs elsewhere
 *  (a long quad instead of hundreds), split where a gap [centre, half] is cut out. */
function zRuns(hi, lo, gaps = []) {
  const all = []; for (let z = hi; z >= lo - 0.01; z -= 1.5) all.push(z);
  const dense = (i) => i % 4 === 0;                          // inside a bend every 6 m is smooth enough
  const bends = (z) => stopAt(z) > 0 || stopAt(z + 1.5) > 0 || stopAt(z - 1.5) > 0;
  const cut = (z) => gaps.some(([c, h]) => Math.abs(z - c) < h);
  const runs = [[]];
  all.forEach((z, i) => {
    if (cut(z)) { if (runs[runs.length - 1].length) runs.push([]); return; }
    const edge = i === 0 || i === all.length - 1 || cut(all[i - 1]) || cut(all[i + 1]);
    if ((bends(z) && dense(i)) || edge || (bends(z) && !bends(all[i + 1]))) runs[runs.length - 1].push(z);
  });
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
  const plain = [];                                                                                   // every plain-coloured piece: ONE vertex-coloured draw
  const rails0 = [];                                                                                  // the railings of the first stop (its own draw: they appear in the stops stage)
  const add = (color) => (geo) => plain.push({ geo, color });
  const RAIL = 0x0047ab, POST = 0x3a3d42, KERB = 0xc9c6bf, SOIL = 0xcfc9bb, BIKE = 0x053a1a, STRIP = 0x8d7f6e;                          // BIKE: green-tinted asphalt, not the amber lane, not the cobalt bus lane
  const shift = X.stopShift;
  const gapZ = STOPS.map((z) => [z, 2.1]);                                                           // the buffer opens for the island crossing
  const allRuns = zRuns(Z_TOP, Z_BOT36);
  const bufRuns = zRuns(Z_TOP, Z_BOT36, gapZ);
  const cx = (x) => (z) => x + shift * stopAt(z);
  const walkSink = (geo) => { const m = new THREE.Mesh(geo, sidewalkMat); m.receiveShadow = true; g36.add(m); };
  [-1, 1].forEach((sd) => {
    addWalk(g26, sd, X.walkIn, X.walkIn + CROSS.walk, Z_TOP, Z_BOT);                      // 2026: one plain kaki lima
    raised(add(KERB), CROSS.kerb3, bufRuns, (z) => sd * cx(X.motoOuter + CROSS.kerb3 / 2)(z), 0.46, 'in', sd);
    raised(add(SOIL), CROSS.buffer, bufRuns, (z) => sd * cx(X.motoOuter + CROSS.kerb3 + CROSS.buffer / 2)(z), 0.46, 'out', sd);   // a low stone wall; the hedge stands on it (promenade.js)
    raised(add(BIKE), CROSS.bikeTrack, allRuns, (z) => sd * cx(X.bikeC)(z), 0.14, 'none', sd);
    raised(add(STRIP), CROSS.strip, allRuns, (z) => sd * cx(X.bikeOut + CROSS.strip / 2)(z), 0.2, 'none', sd);
    raised(walkSink, CROSS.walk, allRuns, (z) => sd * cx(X.walkC)(z), 0.26, 'out', sd);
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
      // waist-high railings on the island: along the bay side (open for 9 m at the bus doors) and the motorbike side (open at the zebra).
      // The waiting area is set back 1.5 m behind the first one (scene.js puts the shelter and the waiting people there).
      const railBox = (x, za, zb, y0, y1, color) => {
        const g = new THREE.BoxGeometry(0.07, y1 - y0, za - zb);
        g.translate(sd * x, (y0 + y1) / 2 + 0.27, (za + zb) / 2);
        (sz === STOPS[0] ? rails0 : plain).push({ geo: g, color });   // the first stop's railings grow in with its shelter (scene.js)
      };
      const railRun = (x, za, zb) => {
        railBox(x, za, zb, 0.98, 1.06, RAIL);
        for (let z = za; z >= zb - 0.01; z -= (za - zb) / Math.max(1, Math.round((za - zb) / 2.8))) railBox(x, z + 0.04, z - 0.04, 0, 1.05, POST);
      };
      [[X.islandIn + 0.14, 4.5], [X.islandOut - 0.14, 2.8]].forEach(([rx, open]) => { railRun(rx, sz + H - 0.2, sz + open); railRun(rx, sz - open, sz - H + 0.2); });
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

  // the residential street (kerbs, bike lanes: plain; asphalt and sidewalks: the shared road and paving materials) and the promenade furniture
  const res = residentialParts({ g36, roadMat, sidewalkMat, plain });
  promenadeParts(plain);
  const plainMesh = bakePlain(plain);
  mergeStaticGroup(g36); mergeStaticGroup(g26);
  g36.add(plainMesh, res.paint);
  const stopRails0 = bakePlain(rails0);
  g36.add(stopRails0);
  mergeStaticGroup(roads);                                  // carriageway, motorbike-lane strips and the cross streets: one draw call
  return { g36, g26, zones, stopRails0 };
}

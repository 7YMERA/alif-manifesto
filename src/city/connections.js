import * as THREE from 'three';
import { X, STOPS, RES, DECK_X, VIADUCT_X, CROSS_STREET_Z, stopAt, bikeCentre } from './layout.js';
import { UL } from './underLine.js';
import { bakePlain } from './mergeStatic.js';
import { BufferGeometryUtils } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * End-to-end connectivity (spec 3, part 2): the 2036 network of buses, bike lanes, walk paths and rail, drawn as thin glowing ribbons
 * just above the ground, joined at interchange nodes. Pure data first (NET, JOURNEY, BREAKS), then one builder.
 *
 * Draw calls: four ribbon meshes (one per mode, merged), one grey mesh for the 2026 fragments, one instanced node mesh, one instanced
 * "break" mesh, plus one plain mesh for the physical links added to the street (the few missing pieces that closed the gaps).
 * Left-hand traffic: -z traffic uses the -x side, so the bus spine is drawn once per side, each in its travel direction.
 */

const BUS_Y = 0.78, BIKE_Y = 0.92, WALK_Y = 0.85, RAIL_Y = 9.5;
const STEP = 4;

/** x(z) sampled every STEP metres from z0 to z1, as [[x, z], ...]. */
function along(z0, z1, xf, step = STEP) {
  const out = [], n = Math.max(1, Math.ceil(Math.abs(z1 - z0) / step));
  for (let i = 0; i <= n; i++) { const z = z0 + ((z1 - z0) * i) / n; out.push([xf(z), z]); }
  return out;
}

// ── Roads the buses use ──────────────────────────────────────────────────────────────────────────────────────────────────────
const CZ = { n: 112, a: -12, b: -96 };                 // connector street, the z -12 and z -96 cross streets
const LANE = 2.9;                                       // a cross street lane's offset from its centre line (half width 5.75)

/** The feeder routes: closed loops of [x, z]. Buses run them in the order given (left-hand traffic, only left turns across nothing). */
export const FEEDERS = [
  // A: the home streets. +x bus lane north -> connector east -> residential street south -> z -12 west -> back to the lane (all left turns)
  { id: 'A', speed: 6.5, pts: [[X.busC, -10], [X.busC, 100], [X.busC + 3, 106], [X.busC + 9, CZ.n - LANE], [RES.x - 8, CZ.n - LANE], [RES.x - 1.5, CZ.n - LANE - 4],
    [RES.x - 1.5, CZ.a + LANE + 4], [RES.x - 8, CZ.a + LANE], [X.busC + 10, CZ.a + LANE], [X.busC + 2, CZ.a + LANE - 1.5]] },
  // B: the station: out along the z -96 cross street to the foot of the LRT station, a turn round, and back
  { id: 'B', speed: 5.5, pts: [[-X.busC, -86], [-X.busC, -92], [-X.busC + 5, CZ.b - LANE], [UL.stopX + 6, CZ.b - LANE], [UL.stopX + 10, CZ.b], [UL.stopX + 6, CZ.b + LANE],
    [-X.busC + 5, CZ.b + LANE], [-X.busC - 3, CZ.b + LANE - 1], [-X.busC - 3, -86]] },
  // C: the park & ride: from the -x bus lane at z 62, west under the highway to the shared-spaces site and back
  { id: 'C', speed: 6.0, pts: [[-X.busC, 70], [-X.busC, 64], [-X.busC - 4, 63.5], [-60, 63.5], [-57, 62], [-60, 60.5], [-X.busC - 4, 60.5], [-X.busC, 59], [-X.busC, 70]] },
];

/** The bus lane spine on both sides and the feeders, each polyline in its direction of travel. */
function busLines() {
  const L = [];
  L.push(along(300, -250, () => -X.busC));            // -x side: heading -z
  L.push(along(-250, 300, () => X.busC));             // +x side: heading +z
  FEEDERS.forEach((f) => L.push(f.pts.concat([f.pts[0]]).map((p) => p.slice())));
  // the boarding approach at the -x island stop (z 40): the lane swings into the bay, the stop itself
  return L;
}

/** Bike tracks: the promenade on both sides, the residential street's protected lanes, the links that close the gaps. */
function bikeLines() {
  const L = [];
  [-1, 1].forEach((sd) => {
    L.push(along(300, -250, (z) => sd * bikeCentre(z)));
    L.push(along(-250, 300, (z) => sd * bikeCentre(z)));
  });
  [-1, 1].forEach((sd) => L.push(along(sd < 0 ? RES.zN - 6 : RES.zS + 6, sd < 0 ? RES.zS + 6 : RES.zN - 6, () => RES.x + sd * RES.bikeC)));
  L.push([[RES.x - RES.bikeC, 107.4], [24.7, 107.4], [X.bikeOut, 107.4]]);                   // the connector's bike lane (east of the promenade)
  L.push([[X.bikeOut, 107.4], [-X.bikeOut, 107.4]]);                                           // the new raised crossing over the boulevard
  L.push([[X.bikeOut, 117.1], [RES.x - RES.bikeC, 117.1]]);
  L.push(along(UL.zTop, UL.zBot, () => UL.bikeC));                                             // under the line
  L.push([[X.bikeC, UL.zTop], [UL.bikeC, UL.zTop - 3]]);
  L.push([[-X.bikeOut, 88], [DECK_X + 3.4, 88]]);                                              // link to the Bike & Ride under the highway
  L.push(along(-26, -150, () => -72.0));                                                       // the riverside track under the highway
  L.push([[-X.bikeC, -26], [-72.0, -30]]);
  return L;
}

/** Walking paths: the promenades, the residential sidewalks, the walk under the line, the zebras, the park paths. */
function walkLines() {
  const L = [];
  [-1, 1].forEach((sd) => {
    L.push(along(290, -250, (z) => sd * (X.walkC + X.stopShift * stopAt(z))));
    L.push(along(-250, 290, (z) => sd * (X.walkC + X.stopShift * stopAt(z))));
  });
  [-1, 1].forEach((sd) => L.push(along(RES.zN - 6, RES.zS + 6, () => RES.x + sd * RES.walkC)));
  L.push(along(UL.zTop, UL.zBot, () => 31.55));                                                // the covered walkway under the line
  L.push([[UL.stopX, -104], [36, -104], [31.55, -106]]);
  L.push(along(-108, -146, () => 36.4));                                                       // the station plaza
  STOPS.forEach((z) => [-1, 1].forEach((sd) => L.push([[sd * X.islandC, z], [sd * (X.walkC + 1.5), z]])));   // island <-> promenade, over the raised zebras
  L.push([[-17, -96], [17, -96]]);                                                             // the raised crossing at z -96
  L.push([[-X.walkOut, 110.6], [X.walkOut, 110.6]]);                                           // the raised crossing at the connector
  L.push([[-62, 56], [-83, 12], [-120, 12], [-150, 56]]);                                      // the park paths at the shared-spaces site
  L.push([[-X.walkC - 3.6, 63.5], [-62, 63.5]]);                                               // from the promenade to the park & ride
  L.push(along(-26, -150, () => -78.2));                                                       // the riverside walk
  return L;
}

/** Rail: the LRT viaduct and the KTM line. Thin white lines (rail is part of the network, not the whole of it). */
function railLines() {
  return [along(250, -196, () => VIADUCT_X, 8), along(-20, -236, () => 78.1, 8)];
}

export const NET = { bus: busLines(), bike: bikeLines(), walk: walkLines(), rail: railLines() };

/** Interchanges: [x, z, modes (b = bus, k = bike, w = walk, r = rail), name]. */
export const NODES = [
  [-X.islandC, STOPS[0], 'bkw', 'Island stop'], [X.islandC, STOPS[0], 'bkw', 'Island stop'],
  [-X.islandC, STOPS[1], 'bkw', 'Island stop'], [X.islandC, STOPS[1], 'bkw', 'Island stop'],
  [-X.islandC, STOPS[2], 'bkw', 'Island stop'], [X.islandC, STOPS[2], 'bkw', 'Island stop'],
  [DECK_X, 88, 'kw', 'Bike & Ride, under the highway'],
  [RES.x - RES.bikeC, 107.4, 'kw', 'Home street corner'],
  [0, 109, 'kw', 'Boulevard crossing'],
  [-62, 62, 'bkw', 'Park & ride'],
  [UL.stopX, -101, 'bkwr', 'Station foot'],
  [36.4, -127, 'bkwr', 'Station plaza'],
  [X.busC + 4, CZ.a + LANE, 'bw', 'Feeder interchange'],
];

/** 2026: where the trip breaks. [x, z, what] */
export const BREAKS = [
  [X.bikeOut + 1, 107.4, 'The bike lane ends at the highway'],
  [-X.islandC - 1.5, STOPS[0] + 3, 'A pole by fast traffic'],
  [31.55, -66, 'The walk path is cut by a car park'],
  [-96, 30, 'The car park is in the way'],
];

/** The traveller's trip, in legs. Positions are [x, z]; `t0`/`t1` are the stage progress each leg plays over. */
const homeX = RES.x - RES.walkC;
export const JOURNEY = {
  legs: [
    { kind: 'walk', t0: 0.04, t1: 0.15, pts: [[homeX, 92], [homeX, 104], [RES.x - RES.bikeC, 107.4]] },
    { kind: 'bike', t0: 0.15, t1: 0.44, pts: [[RES.x - RES.bikeC, 107.4], [24.7, 107.4], [X.bikeOut, 107.4], [-X.bikeOut, 107.4], [-X.bikeC, 104], [-X.bikeC, 94], [-X.bikeOut, 88], [DECK_X + 2.6, 88]] },
    { kind: 'walk', t0: 0.44, t1: 0.57, pts: [[DECK_X + 2.6, 88], [-X.walkC, 86], [-X.walkC, 48], [-X.walkC, 41], [-X.islandC - 1.0, 41]] },
    { kind: 'bus', t0: 0.57, t1: 0.82, pts: [[-X.busC, 82], [-X.busC, 50], [-X.bayC, 44], [-X.bayC, 40], [-X.bayC, 38], [-X.busC, 31], [-X.busC, -90], [-X.busC + 4, CZ.b - LANE - 0.4], [UL.stopX - 8, CZ.b - LANE], [UL.stopX + 0.6, CZ.b - LANE]] },
    { kind: 'walk', t0: 0.82, t1: 0.95, pts: [[UL.stopX, -101.5], [UL.stopX, -104], [36, -105], [31.55, -107], [31.55, -118], [36.4, -126]] },
  ],
  pins: [
    { label: 'Walk 4 min', t: [0.05, 0.2], leg: 0 },
    { label: 'Cycle 6 min, protected', t: [0.2, 0.42], leg: 1 },
    { label: 'Bus 12 min, own lane', t: [0.6, 0.82], leg: 3 },
    { label: 'Walk 3 min, covered', t: [0.83, 0.94], leg: 4 },
    { label: 'Arrived: 25 min, no car', t: [0.95, 1.01], leg: 4 },
  ],
};
JOURNEY.legs.forEach((lg) => {
  lg.len = [0]; let s = 0;
  for (let i = 1; i < lg.pts.length; i++) { s += Math.hypot(lg.pts[i][0] - lg.pts[i - 1][0], lg.pts[i][1] - lg.pts[i - 1][1]); lg.len.push(s); }
  lg.total = s;
});

/** Point (and heading) at fraction f (0..1) along polyline `pts` whose cumulative lengths are `len`. out = [x, z, heading]; no allocation. */
export function pointOn(lg, f, out) {
  const d = Math.max(0, Math.min(1, f)) * lg.total;
  let i = 1;
  while (i < lg.pts.length - 1 && lg.len[i] < d) i++;
  const a = lg.pts[i - 1], b = lg.pts[i], seg = Math.max(1e-6, lg.len[i] - lg.len[i - 1]), u = Math.min(1, Math.max(0, (d - lg.len[i - 1]) / seg));
  out[0] = a[0] + (b[0] - a[0]) * u; out[1] = a[1] + (b[1] - a[1]) * u;
  out[2] = Math.atan2(b[0] - a[0], b[1] - a[1]);     // model +z forward: rotation.y = atan2(dx, dz)
  return out;
}

/** Closed feeder loop helper: cumulative lengths, once. */
FEEDERS.forEach((f) => {
  f.pts = f.pts.slice();
  f.len = [0]; let s = 0;
  for (let i = 1; i <= f.pts.length; i++) { const a = f.pts[i - 1], b = f.pts[i % f.pts.length]; s += Math.hypot(b[0] - a[0], b[1] - a[1]); f.len.push(s); }
  f.total = s;
});
export function feederAt(f, dist, out) {
  const d = ((dist % f.total) + f.total) % f.total;
  let i = 1;
  while (i < f.len.length - 1 && f.len[i] < d) i++;
  const a = f.pts[i - 1], b = f.pts[i % f.pts.length], seg = Math.max(1e-6, f.len[i] - f.len[i - 1]), u = (d - f.len[i - 1]) / seg;
  out[0] = a[0] + (b[0] - a[0]) * u; out[1] = a[1] + (b[1] - a[1]) * u; out[2] = Math.atan2(b[0] - a[0], b[1] - a[1]);
  return out;
}

// ── Mesh builders ────────────────────────────────────────────────────────────────────────────────────────────────────────────
const DASH = 6;   // metres per texture repeat

function ribbonGeo(lines, width, y, gaps) {
  const pos = [], uv = [], idx = [];
  lines.forEach((pts) => {
    // optionally cut the line around the breaks (the 2026 version): split into runs
    const runs = [];
    let run = [], dist = 0;
    for (let i = 0; i < pts.length; i++) {
      if (i) dist += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      const cut = gaps && gaps.some((g) => Math.hypot(pts[i][0] - g[0], pts[i][1] - g[1]) < g[3]);
      const keepEvery = gaps ? (Math.floor(dist / 26) % 3 !== 0) : true;   // 2026: dashes and dead ends
      if (cut || !keepEvery) { if (run.length > 1) runs.push(run); run = []; } else run.push([pts[i][0], pts[i][1], dist]);
    }
    if (run.length > 1) runs.push(run);
    runs.forEach((r) => {
      const base = pos.length / 3;
      for (let i = 0; i < r.length; i++) {
        const p0 = r[Math.max(0, i - 1)], p1 = r[Math.min(r.length - 1, i + 1)];
        let dx = p1[0] - p0[0], dz = p1[1] - p0[1]; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
        const nx = -dz * width / 2, nz = dx * width / 2;
        pos.push(r[i][0] + nx, y, r[i][1] + nz, r[i][0] - nx, y, r[i][1] - nz);
        uv.push(r[i][2] / DASH, 0, r[i][2] / DASH, 1);
        if (i) { const a = base + (i - 1) * 2, b = a + 2; idx.push(a, a + 1, b, a + 1, b + 1, b); }
      }
    });
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

function dashTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 32;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 128, 32);
  for (let x = 0; x < 128; x++) {
    const a = x < 76 ? 1 : 0.62;                       // a bright run, then a dimmer tail
    for (let y = 0; y < 32; y++) {
      const e = 1 - Math.abs((y - 15.5) / 16);
      g.fillStyle = `rgba(255,255,255,${(a * Math.pow(e, 0.6)).toFixed(3)})`;
      g.fillRect(x, y, 1, 1);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = 4;
  return t;
}

export const MODE_COL = { bus: 0x4d8dff, bike: 0x39f08a, walk: 0xffd98a, rail: 0xffffff };

/** The "X" that marks a break in 2026: two flat bars plus two upright pairs, readable from every side. */
function crossGeo() {
  const parts = [];
  const bar = (w, h, d, rx, ry, rz) => { const g = new THREE.BoxGeometry(w, h, d); g.rotateX(rx); g.rotateY(ry); g.rotateZ(rz); return g; };
  [Math.PI / 4, -Math.PI / 4].forEach((a) => {
    const f = bar(2.6, 0.18, 0.34, 0, a, 0); f.translate(0, 0.25, 0); parts.push(f);                         // flat on the ground
    const v = bar(2.6, 0.34, 0.18, 0, 0, a); v.translate(0, 1.7, 0); parts.push(v);                          // upright, facing +z
    const w = bar(0.18, 0.34, 2.6, 0, 0, a); w.rotateY(0); w.translate(0, 1.7, 0); parts.push(w);             // upright, facing +x
  });
  const list = parts.map((geo) => ({ geo, color: 0xffffff }));
  return bakePlain(list).geometry;
}

export function createConnections({ links = true } = {}) {
  const group = new THREE.Group();
  group.visible = false;
  const tex = {};
  const mats = {};
  const meshes = {};
  const W = { bus: 3.0, bike: 2.4, walk: 1.8, rail: 1.1 };
  const Y = { bus: BUS_Y, bike: BIKE_Y, walk: WALK_Y, rail: RAIL_Y };
  const base = dashTexture();
  ['bus', 'bike', 'walk', 'rail'].forEach((m) => {
    tex[m] = base.clone(); tex[m].needsUpdate = true;
    mats[m] = new THREE.MeshBasicMaterial({ map: tex[m], color: MODE_COL[m], transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    meshes[m] = new THREE.Mesh(ribbonGeo(NET[m], W[m], Y[m]), mats[m]);
    meshes[m].renderOrder = 7; meshes[m].frustumCulled = false;
    group.add(meshes[m]);
  });
  // a dark soft underlay beneath all four modes (one draw), so the bright ribbons read on grass, paving and asphalt alike
  const underMat = new THREE.MeshBasicMaterial({ color: 0x0a2236, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const underGeoms = ['bus', 'bike', 'walk'].map((m) => ribbonGeo(NET[m], W[m] + 1.0, Y[m] - 0.05));
  const under = new THREE.Mesh(BufferGeometryUtils.mergeBufferGeometries(underGeoms.map((g) => { g.deleteAttribute('uv'); return g; }), false), underMat);
  under.renderOrder = 6; under.frustumCulled = false;
  group.add(under);
  // 2026: the same network, in grey fragments with dead ends at the breaks
  const gaps = BREAKS.map((b) => [b[0], b[1], 0, 14]);
  const greyTex = base.clone(); greyTex.needsUpdate = true;
  const greyMat = new THREE.MeshBasicMaterial({ map: greyTex, color: 0x9aa0a8, transparent: true, opacity: 0.0, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  const greyLines = NET.bus.slice(0, 2).concat(NET.bike.slice(0, 4), NET.walk.slice(0, 2));
  const grey = new THREE.Mesh(ribbonGeo(greyLines, 1.1, 0.4, gaps), greyMat);
  grey.renderOrder = 7; grey.frustumCulled = false;
  group.add(grey);

  // interchange nodes: a soft disc, a ring and one small dot per mode
  const discGeo = new THREE.CircleGeometry(1, 28); discGeo.rotateX(-Math.PI / 2);
  const total = NODES.reduce((n, nd) => n + 2 + nd[2].length, 0);
  const nodeMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.0, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 });
  const nodes = new THREE.InstancedMesh(discGeo, nodeMat, total);
  nodes.frustumCulled = false; nodes.renderOrder = 8;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3(), col = new THREE.Color();
  let k = 0;
  const put = (x, y, z, s, c) => { p.set(x, y, z); sc.set(s, 1, s); m4.compose(p, q, sc); nodes.setMatrixAt(k, m4); nodes.setColorAt(k, col.setHex(c)); k++; };
  const KEY = { b: MODE_COL.bus, k: MODE_COL.bike, w: MODE_COL.walk, r: 0xffffff };
  NODES.forEach(([x, z, modes]) => {
    const y = modes.includes('r') ? 0.5 : 0.5;
    put(x, y, z, 3.0, 0x10304a);                       // dark halo
    put(x, y + 0.03, z, 2.4, 0xfdfcf6);                // the disc
    for (let i = 0; i < modes.length; i++) {           // the icon cluster: one dot per mode
      const a = (i / modes.length) * Math.PI * 2 + 0.6, r = modes.length > 1 ? 1.05 : 0;
      put(x + Math.cos(a) * r, y + 0.06, z + Math.sin(a) * r, 0.62, KEY[modes[i]]);
    }
  });
  nodes.instanceMatrix.needsUpdate = true; nodes.instanceColor.needsUpdate = true;
  group.add(nodes);

  // 2026 breaks: red crosses
  const crossMat = new THREE.MeshBasicMaterial({ color: 0xe0202e, transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
  const geo = crossGeo(); geo.deleteAttribute('color');
  const crosses = new THREE.InstancedMesh(geo, crossMat, BREAKS.length);
  BREAKS.forEach(([x, z], i) => { p.set(x, 0.3, z); sc.set(1, 1, 1); m4.compose(p, q, sc); crosses.setMatrixAt(i, m4); });
  crosses.frustumCulled = false; crosses.renderOrder = 9;
  group.add(crosses);

  // the traveller's ring, a beacon and a leg colour
  const ringGeo = new THREE.RingGeometry(1.1, 1.55, 40); ringGeo.rotateX(-Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({ color: MODE_COL.walk, transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  const ring = new THREE.Mesh(ringGeo, ringMat); ring.renderOrder = 10; ring.frustumCulled = false;
  const beaconGeo = new THREE.CylinderGeometry(0.18, 0.5, 9, 12, 1, true); beaconGeo.translate(0, 4.5, 0);
  const beaconMat = new THREE.MeshBasicMaterial({ color: MODE_COL.walk, transparent: true, opacity: 0.32, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
  const beacon = new THREE.Mesh(beaconGeo, beaconMat); beacon.renderOrder = 10; beacon.frustumCulled = false;
  const you = new THREE.Group(); you.add(ring, beacon); you.visible = false;
  group.add(you);

  // physical links: the few pieces that were missing so every track joins (green patches, a raised crossing, the feeder street)
  let linkGroup = null;
  if (links) {
    linkGroup = new THREE.Group();
    const BIKE = 0x053a1a, STRIP = 0xefece4, ASPH = 0x6a6e73, KERB = 0xc9c6bf;
    const slab = (x0, x1, z0, z1, y0, y1) => { const g = new THREE.BoxGeometry(Math.abs(x1 - x0), y1 - y0, Math.abs(z0 - z1)); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return g; };
    const list = [];
    // 1. the connector's bike lane meets the residential street's protected lane
    list.push({ geo: slab(RES.x - RES.half - 0.2, RES.x - RES.bikeC + RES.bike / 2, 108.45, 106.25, 0.115, 0.14), color: BIKE });
    // 2. a raised crossing over the whole boulevard at the connector: green bike strip, zebra bars
    list.push({ geo: slab(-X.bikeIn, X.bikeIn, 108.9, 105.9, 0.12, 0.2), color: ASPH });
    list.push({ geo: slab(-X.bikeIn, X.bikeIn, 108.9, 105.9, 0.2, 0.215), color: BIKE });
    for (let x = -X.bikeIn + 0.8; x < X.bikeIn - 0.4; x += 1.1) list.push({ geo: slab(x, x + 0.55, 112.2, 109.4, 0.2, 0.215), color: STRIP });
    // 3. the link from the -x promenade track to the Bike & Ride under the highway
    list.push({ geo: slab(-X.bikeIn - 3.2, DECK_X + 3.8, 89.3, 86.7, 0.04, 0.12), color: BIKE });
    // 4. the feeder street to the park & ride: an asphalt strip with kerbs, from the promenade west under the highway to the site
    list.push({ geo: slab(-X.walkOut - 1.5, -60, 66, 58, 0.0, 0.1), color: ASPH });
    list.push({ geo: slab(-X.walkOut - 1.5, -60, 66.4, 66, 0.0, 0.2), color: KERB });
    list.push({ geo: slab(-X.walkOut - 1.5, -60, 58, 57.6, 0.0, 0.2), color: KERB });
    for (let x = -X.walkOut - 4; x > -58; x -= 5) list.push({ geo: slab(x, x - 2.4, 62.07, 61.93, 0.1, 0.12), color: STRIP });
    linkGroup.add(bakePlain(list));
    linkGroup.visible = false;
  }

  let crawl = 0;
  const bright = { bus: 1, bike: 1, walk: 1, rail: 1 };
  return {
    group, links: linkGroup, you, ring, ringMat, beaconMat,
    /** k36: 0 = 2026 (grey fragments + breaks), 1 = 2036; amount: overall fade; focus: 0..1 brightening of one mode (leg) */
    update(k36, amount, dt, focusMode, snap) {
      group.visible = amount > 0.01;
      if (!group.visible) return;
      crawl = (crawl + dt * 3.2) % 1;                   // 3.2 dashes per second: a slow crawl in the direction of travel
      const on = Math.min(1, Math.max(0, (k36 - 0.35) / 0.3));
      ['bus', 'bike', 'walk', 'rail'].forEach((m) => {
        tex[m].offset.x = -crawl;
        const target = focusMode ? (focusMode === m ? 1 : 0.55) : 0.9;
        bright[m] = snap ? target : bright[m] + (target - bright[m]) * 0.12;
        mats[m].opacity = amount * on * bright[m];
        meshes[m].visible = mats[m].opacity > 0.01;
      });
      underMat.opacity = amount * on * 0.42; under.visible = underMat.opacity > 0.01;
      greyMat.opacity = amount * (1 - on) * 0.75; grey.visible = greyMat.opacity > 0.01;
      nodeMat.opacity = amount * (0.35 + 0.65 * on) * 0.95; nodes.visible = nodeMat.opacity > 0.01;
      crossMat.opacity = amount * (1 - on); crosses.visible = crossMat.opacity > 0.01;
    },
    setCrawlStatic() { ['bus', 'bike', 'walk', 'rail'].forEach((m) => { tex[m].offset.x = 0; }); },
  };
}

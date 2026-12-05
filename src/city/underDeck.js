import * as THREE from 'three';
import { DECK_X, RIVER, riverFrames } from './layout.js';
import { bakePlain } from './mergeStatic.js';

/**
 * "Under the highway": the land under and beside the elevated deck (x DECK_X = -32.5, the boulevard verge at x -24.3) down to the river
 * (centre RIVER.x, a channel cut in the ground). Pure geometry; the scene flips the groups with deckFactor.
 *   channel   ch26 concrete trapezoid / ch36 terraced planted bank (a swept ribbon along the river, one draw each) + one water strip
 *   2036 (g36) futsal court and a basketball half-court under the deck (low fences, lit poles), permeable paving, rain gardens, wakaf,
 *              hawker kiosks, benches, mural-wrapped piers, warm LED strips under the deck, a lawn with trees and a playground, a wetland
 *              pond with reeds, a riverside walk and two-way bike track joined to the boulevard promenade, steps down the terraces,
 *              a flood-level post.
 *   2026 (g26) gravel, chain-link fence along the river, parked cars, puddles, litter, weeds, stained piers.
 * Draw calls: ch = 1, water = 1, g36 = plain + paving + permeable + LED, g26 = plain + fence.
 */
export const DK = {
  zTop: -30, zBot: -150, crossZ0: -90.25, crossZ1: -101.75,
  padX0: -24.7, padX1: -37.0,
  trackX0: -70.5, trackX1: -73.5, walkX0: -73.9, walkX1: -78.1,
  lipX: -79.6
};
DK.trackC = (DK.trackX0 + DK.trackX1) / 2;                   // -72
const PIERS = [-48, -76, -104, -132];
const BIKE = 0x053a1a, STRIP = 0x8d7f6e, KERB = 0xc9c6bf, WHITE = 0xf2f2ee, DARK = 0x3a3d42, TIMBER = 0x8a5a33;

/** three 0.128 treats a hex as linear: this gives the colour as it should look (the bike-track green is already authored as a linear value). */
function lin(hex) { if (hex === BIKE) return hex; const c = new THREE.Color(hex); c.convertSRGBToLinear(); return c.getHex(); }

function slab(xa, xb, za, zb, y0, y1) {
  const x0 = Math.min(xa, xb), x1 = Math.max(xa, xb), z0 = Math.min(za, zb), z1 = Math.max(za, zb);
  const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0);
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  return g;
}
function dropBottom(g) { const ix = Array.from(g.index.array); ix.splice(18, 6); g.setIndex(ix); return g; }
function mergeGeos(list) {
  const gs = list.map((g) => (g.index ? g.toNonIndexed() : g.clone()));
  let n = 0; gs.forEach((g) => { n += g.attributes.position.count; });
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
  let o = 0;
  gs.forEach((g) => {
    if (!g.attributes.normal) g.computeVertexNormals();
    pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3);
    if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2);
    o += g.attributes.position.count;
  });
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return out;
}

// ── the channel: a profile swept along the river, both banks ─────────────────────────────────────────────────────────────────────
const PROFILE_26 = [   // [offset, y, colour] from the bank top to the middle: a stained concrete trapezoid
  [14, -0.15, null], [8.76, -2.45, 0xa4a39b], [6.6, -3.4, 0x6d675a], [0, -3.4, 0x6a665c]
];
const PROFILE_36 = [   // three tiers: planted, planted, the lowest a paved riverside promenade with seating steps
  [14, -0.15, null], [12.4, -0.15, 0x6aa860], [12.4, -0.95, 0xbdb8ac], [10.4, -0.95, 0x4f9a4f], [10.4, -1.75, 0xbdb8ac], [8.6, -1.75, 0x74a65a],
  [8.6, -2.45, 0xbdb8ac], [6.2, -2.45, 0xd6cbb8], [5.6, -3.4, 0x8f8f82], [0, -3.4, 0x6b7a78]
];
function sweep(profile, i0, i1) {
  const f = riverFrames(), pos = [], col = [];
  const c = new THREE.Color();
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), D = new THREE.Vector3();
  const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), nrm = new THREE.Vector3(), want = new THREE.Vector3();
  const quad = (a, b, cc, d, color, centre) => {   // a,b on sample i; d,cc on i+1 (a-d outer, b-cc inner)
    e1.subVectors(b, a); e2.subVectors(d, a); nrm.crossVectors(e1, e2);
    want.set(centre.x, 1, centre.z);
    const flip = nrm.dot(want) < 0;
    const tri = flip ? [a, cc, b, a, d, cc] : [a, b, cc, a, cc, d];
    c.setHex(lin(color));
    tri.forEach((p) => { pos.push(p.x, p.y, p.z); col.push(c.r, c.g, c.b); });
  };
  for (let i = i0; i < i1; i++) {
    const p = f[i], q = f[i + 1];
    for (const s of [1, -1]) {
      for (let j = 0; j < profile.length - 1; j++) {
        const [o0, y0] = profile[j], [o1, y1, color] = profile[j + 1];
        A.set(p.x + s * o0 * p.nx, y0, p.z + s * o0 * p.nz); B.set(p.x + s * o1 * p.nx, y1, p.z + s * o1 * p.nz);
        D.set(q.x + s * o0 * q.nx, y0, q.z + s * o0 * q.nz); C.set(q.x + s * o1 * q.nx, y1, q.z + s * o1 * q.nz);
        quad(A, B, C, D, color, { x: -s * p.nx, z: -s * p.nz });
      }
    }
  }
  // bridges: the cross streets (z -96, -182) carry on over the channel on a plain deck with parapets
  const addBox = (g, color) => {
    const n = g.toNonIndexed(); c.setHex(lin(color));
    const pa = n.attributes.position;
    for (let k = 0; k < pa.count; k++) { pos.push(pa.getX(k), pa.getY(k), pa.getZ(k)); col.push(c.r, c.g, c.b); }
  };
  [-96, -182].forEach((z) => {
    if (z > f[i0].z + 6 || z < f[i1].z - 6) return;   // only the chunk that holds the bridge
    addBox(slab(RIVER.x - 15.5, RIVER.x + 15.5, z + 5.75, z - 5.75, -0.9, 0.0), 0x9a978f);
    [z + 5.75, z - 5.75].forEach((zz) => addBox(slab(RIVER.x - 15.5, RIVER.x + 15.5, zz - 0.15, zz + 0.15, 0.1, 1.0), KERB));
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}
/** The whole river is one mesh per material (two draws), so its sample range is a single chunk. */
function riverChunks() { return [[0, riverFrames().length - 1]]; }
function channelMesh(profile) {
  const g = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 });
  riverChunks().forEach(([i0, i1]) => g.add(new THREE.Mesh(sweep(profile, i0, i1), mat)));
  return g;
}

function waterStrip(i0, i1) {
  const f = riverFrames().slice(i0, i1 + 1), w = RIVER.waterHalf;
  const pos = [], uv = [], idx = [];
  f.forEach((p, i) => {
    pos.push(p.x + p.nx * w, RIVER.level, p.z + p.nz * w, p.x - p.nx * w, RIVER.level, p.z - p.nz * w);
    uv.push(1.17, p.d / 14, 0, p.d / 14);
    if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  if (g.attributes.normal.getY(0) < 0) { for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; } g.setIndex(idx); g.computeVertexNormals(); }
  return g;
}
function rippleTexture() {
  const W = 128, c = document.createElement('canvas'); c.width = c.height = W;
  const g = c.getContext('2d');
  g.fillStyle = '#c9d2d6'; g.fillRect(0, 0, W, W);
  let s = 7; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < 70; i++) {
    const x = r() * W, y = r() * W, w = 10 + r() * 26, a = 0.10 + r() * 0.16;
    g.strokeStyle = r() > 0.45 ? `rgba(255,255,255,${a + 0.1})` : `rgba(60,90,110,${a})`; g.lineWidth = 1.2 + r() * 1.6;
    [-W, 0, W].forEach((ox) => [-W, 0, W].forEach((oy) => { g.beginPath(); g.moveTo(x + ox, y + oy); g.quadraticCurveTo(x + ox + w / 2, y + oy - 3, x + ox + w, y + oy); g.stroke(); }));
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.encoding = THREE.sRGBEncoding;
  return t;
}
function ribTexture() {   // absorptive acoustic panel: pale green-grey ribs with dark slots (the texture varies along u only)
  const W = 64, c = document.createElement('canvas'); c.width = W; c.height = 8;
  const g = c.getContext('2d');
  g.fillStyle = '#a9b8ae'; g.fillRect(0, 0, W, 8);
  for (let i = 0; i < 4; i++) { g.fillStyle = '#56655d'; g.fillRect(i * 16 + 10, 0, 5, 8); g.fillStyle = '#c3d0c6'; g.fillRect(i * 16 + 2, 0, 3, 8); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.encoding = THREE.sRGBEncoding;
  return t;
}
function gridTexture() {   // permeable pavers: grey blocks with grass joints
  const W = 128, c = document.createElement('canvas'); c.width = c.height = W;
  const g = c.getContext('2d');
  g.fillStyle = '#6f9a58'; g.fillRect(0, 0, W, W);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#b9beb9' : '#aab2ad'; g.fillRect(i * 32 + 3, j * 32 + 3, 26, 26); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.encoding = THREE.sRGBEncoding;
  return t;
}

export function createUnderDeck({ surfaces }) {
  const group = new THREE.Group();
  const g36 = new THREE.Group(), g26 = new THREE.Group();
  const p36 = [], p26 = [], paving = [], perm = [], led = [], panels = [];
  const box = (list, xa, xb, za, zb, y0, y1, color) => list.push({ geo: dropBottom(slab(xa, xb, za, zb, y0, y1)), color });
  const put = (list, geo, x, y, z, color, ry = 0) => { const g = geo.clone(); if (ry) g.rotateY(ry); g.translate(x, y, z); list.push({ geo: g, color }); };
  const { zTop, zBot, crossZ0: cz0, crossZ1: cz1 } = DK;
  const runs = [[zTop, -60], [-60, cz0], [cz1, -130], [-130, zBot]];   // segments of about 30 m, so each draws and culls with its zone
  const runs26 = [[zTop + 4, -60], [-60, cz0], [cz1, -130], [-130, zBot]];
  // the park is drawn in two zones (north and south of the z -96 cross street) so a view of one half skips the other; the 2026 state is one zone
  const zoneOf = (geo, n) => { if (n < 2) return 0; geo.computeBoundingBox(); const z = (geo.boundingBox.min.z + geo.boundingBox.max.z) / 2; return z > -96 ? 0 : 1; };
  const byZone = (list, get, n = 2) => Array.from({ length: n }, (_, k) => list.filter((e) => zoneOf(get(e), n) === k));

  // ---- channel and river ------------------------------------------------------------------------------------------------------------
  const ch26 = channelMesh(PROFILE_26), ch36 = channelMesh(PROFILE_36);
  ch36.visible = false;
  const waterTex = rippleTexture();
  const waterMat = new THREE.MeshStandardMaterial({ color: 0x7b705c, map: waterTex, roughness: 0.28, metalness: 0.1 });
  const water = new THREE.Group();
  riverChunks().forEach(([i0, i1]) => water.add(new THREE.Mesh(waterStrip(i0, i1), waterMat)));
  const C26 = new THREE.Color(0x5e5442), C36 = new THREE.Color(0x2f93c8);   // linear values: brown-grey to a clear blue

  // ---- 2036 --------------------------------------------------------------------------------------------------------------------------
  // lawn, edge kerb beside the verge, riverside track (joined to the promenade at the north end), walk, buffer
  runs.forEach(([a, b]) => box(p36, -37.0, DK.trackX0 + 2.4, a, b, 0, 0.04, 0x5ea565));            // lawn
  runs.forEach(([a, b]) => {
    box(p36, -24.3, -24.7, a, b, 0, 0.2, KERB);
    box(p36, DK.trackX0, DK.trackX1, a, b, 0, 0.14, BIKE);                                            // two-way bike track
    box(p36, DK.trackX1, DK.walkX0, a, b, 0, 0.2, STRIP);
    paving.push(dropBottom(slab(DK.walkX0, DK.walkX1, a, b, 0, 0.22)));                               // riverside walk
    for (let z = a - 2; z > b + 2; z -= 4) box(p36, DK.trackC - 0.07, DK.trackC + 0.07, z, z - 1.8, 0.14, 0.152, WHITE);
  });
  box(p36, DK.trackX0, DK.trackX1, cz0 + 0.3, cz1 - 0.3, 0, 0.2, BIKE);                               // raised crossing over the cross street
  paving.push(dropBottom(slab(DK.trackX1, DK.walkX1, cz0 + 0.3, cz1 - 0.3, 0, 0.22)));
  for (let z = cz0 - 0.3; z > cz1 + 0.3; z -= 1.0) box(p36, DK.walkX0 + 0.2, DK.walkX1 - 0.2, z, z - 0.5, 0.22, 0.235, WHITE);
  // the link to the boulevard promenade (bike track x -16.8..-19.8): a green track and a paved path across the lawn and under the deck
  box(p36, DK.trackX0, -19.7, -26.5, -29.7, 0, 0.14, BIKE);
  for (let x = DK.trackX0 + 2; x < -22; x += 4) box(p36, x, x + 1.8, -28.17, -28.03, 0.14, 0.152, WHITE);
  paving.push(dropBottom(slab(DK.walkX1, -24.3, -23.2, -26.4, 0, 0.22)));
  // cross paths from the pad to the riverside
  [[-44.0, -46.4], [-126.0, -128.4]].forEach(([a, b]) => paving.push(dropBottom(slab(-37.0, DK.walkX0, a, b, 0, 0.22))));
  // low rail along the bank top, with gaps at the two stairs
  for (let z = -32; z > zBot; z -= 3) { if (Math.abs(z + 66) < 3.5 || Math.abs(z + 126) < 3.5 || (z < cz0 + 1 && z > cz1 - 1)) continue; box(p36, DK.lipX - 0.05, DK.lipX + 0.05, z + 0.05, z - 0.05, 0.22, 1.1, DARK); }
  runs.forEach(([a, b]) => { box(p36, DK.lipX - 0.05, DK.lipX + 0.05, a, b, 1.0, 1.1, DARK); });
  // stairs down the terraces (z -66, -126) and seating steps facing the water on the lowest tier
  [-66, -126].forEach((z) => {
    for (let i = 0; i < 5; i++) {
      const top = -0.15 - 0.46 * (i + 1) + 0.46, o0 = 13.4 - i * 0.9;
      box(p36, RIVER.x + o0, RIVER.x + o0 - 0.9, z + 1.3, z - 1.3, top - 0.55, top - 0.02 + 0.0, 0xd6cbb8);
    }
  });
  [-44, -58, -76, -112, -136].forEach((z) => {   // seating steps on the lowest tier (tier 3 sits at y -2.45)
    box(p36, RIVER.x + 8.6, RIVER.x + 8.0, z + 3.0, z - 3.0, -2.45, -2.0, 0xe8e0cf);
    box(p36, RIVER.x + 8.0, RIVER.x + 7.4, z + 3.0, z - 3.0, -2.45, -2.2, 0xe8e0cf);
  });
  // reeds on the two planted tiers (east bank, in the park stretch) and a flood-level post on the lowest tier
  {
    const reed = new THREE.ConeGeometry(0.1, 0.8, 4); reed.translate(0, 0.4, 0);
    let k = 0;
    for (let z = -30; z > zBot - 8; z -= 3.2) {
      k++;
      if (Math.abs(z + 66) < 3.5 || Math.abs(z + 126) < 3.5) continue;
      put(p36, reed, RIVER.x + 11.4, -0.95, z, k % 2 ? 0x6b8f3a : 0x8aa63f);
      put(p36, reed, RIVER.x + 9.5, -1.75, z + 1.2, k % 2 ? 0x9bb04a : 0x5f8b3b);
    }
    // flood post (z -60): three bands = the three tiers, lowest floods first
    box(p36, RIVER.x + 6.7, RIVER.x + 6.9, -59.9, -60.1, -2.45, 0.9, DARK);
    box(p36, RIVER.x + 6.62, RIVER.x + 6.98, -59.8, -60.2, -2.45, -1.75, 0x2f7fb0);
    box(p36, RIVER.x + 6.62, RIVER.x + 6.98, -59.8, -60.2, -1.75, -0.95, 0xe0a43a);
    box(p36, RIVER.x + 6.62, RIVER.x + 6.98, -59.8, -60.2, -0.95, -0.15, 0xc4663a);
  }

  // under the deck: permeable pad (own texture), then the courts on top
  runs.forEach(([a, b]) => {
    const pg = new THREE.PlaneGeometry(DK.padX0 - DK.padX1 > 0 ? DK.padX0 - DK.padX1 : DK.padX1 - DK.padX0, a - b);
    pg.rotateX(-Math.PI / 2); pg.translate((DK.padX0 + DK.padX1) / 2, 0.05, (a + b) / 2);
    const uv = pg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 12.3 / 2.4, uv.getY(i) * (a - b) / 2.4);
    perm.push(pg);
  });
  // futsal court (x -36.4..-25.6, z -51..-71) and a basketball half-court (z -107..-121)
  {
    const cx = -31, x0 = -36.4, x1 = -25.6, zA = -51, zB = -71;
    box(p36, x0, x1, zA, zB, 0.05, 0.1, 0x2b8a6e);
    [[x0, x0 + 0.1, zA, zB], [x1 - 0.1, x1, zA, zB], [x0, x1, zA, zA - 0.1], [x0, x1, zB + 0.1, zB], [x0, x1, -60.95, -61.05]].forEach(([a, b, c, d]) => box(p36, a, b, c, d, 0.1, 0.112, WHITE));
    p36.push({ geo: new THREE.RingGeometry(1.4, 1.5, 20).rotateX(-Math.PI / 2).translate(cx, 0.113, -61), color: WHITE });
    [zA, zB].forEach((z, k) => {   // goals
      const s = k ? 1 : -1;
      box(p36, cx - 1.5, cx - 1.4, z + s * 0.1, z, 0.1, 2.0, WHITE); box(p36, cx + 1.4, cx + 1.5, z + s * 0.1, z, 0.1, 2.0, WHITE); box(p36, cx - 1.5, cx + 1.5, z + s * 0.1, z, 2.0, 2.1, WHITE);
    });
    const bx0 = -36.4, bx1 = -25.6, bz0 = -107, bz1 = -121;
    box(p36, bx0, bx1, bz0, bz1, 0.05, 0.1, 0x2c6fb0);
    box(p36, -33.45, -28.55, bz1, -115.2, 0.1, 0.106, 0xc4663a);                                      // the key
    [[bx0, bx0 + 0.1, bz0, bz1], [bx1 - 0.1, bx1, bz0, bz1], [bx0, bx1, bz0, bz0 - 0.1], [bx0, bx1, bz1 + 0.1, bz1], [-33.45, -28.55, -115.25, -115.15]].forEach(([a, b, c, d]) => box(p36, a, b, c, d, 0.106, 0.118, WHITE));
    p36.push({ geo: new THREE.RingGeometry(4.9, 5.0, 20, 1, 0, Math.PI).rotateX(-Math.PI / 2).rotateY(Math.PI).translate(-31, 0.119, -120.5), color: WHITE });
    box(p36, -31.07, -30.93, -121.5, -121.7, 0.1, 3.1, DARK);                                        // hoop post and backboard
    box(p36, -31.9, -30.1, -121.2, -121.3, 2.55, 3.45, 0xf2f2ee);
    p36.push({ geo: new THREE.TorusGeometry(0.23, 0.025, 4, 10).rotateX(Math.PI / 2).translate(-31, 2.7, -120.95), color: 0xd9531e });
    // low court fences (posts and two rails), one gap on each
    const fence = (x0f, x1f, za, zb, gapZ) => {
      const sides = [[x0f, x0f, za, zb], [x1f, x1f, za, zb], [x0f, x1f, za, za], [x0f, x1f, zb, zb]];
      sides.forEach(([ax, bx, az, bz]) => {
        const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 3.5));
        for (let i = 0; i <= n; i++) { const px = ax + (bx - ax) * i / n, pz = az + (bz - az) * i / n; if (gapZ !== undefined && ax === x1f && bx === x1f && Math.abs(pz - gapZ) < 1.4) continue; box(p36, px - 0.04, px + 0.04, pz + 0.04, pz - 0.04, 0.05, 1.15, DARK); }
        [0.6, 1.12].forEach((y) => box(p36, Math.min(ax, bx) - 0.03, Math.max(ax, bx) + 0.03, Math.max(az, bz) + 0.03, Math.min(az, bz) - 0.03, y, y + 0.05, DARK));
      });
    };
    fence(x0 - 0.3, x1 + 0.3, zA + 0.3, zB - 0.3, -61);
    fence(bx0 - 0.3, bx1 + 0.3, bz0 + 0.3, bz1 - 0.3, -114);
    // lit poles at the court corners (the glowing heads are in the LED mesh)
    [[x0 - 0.4, zA + 0.4], [x1 + 0.4, zA + 0.4], [x0 - 0.4, zB - 0.4], [x1 + 0.4, zB - 0.4], [bx0 - 0.4, bz0 + 0.4], [bx1 + 0.4, bz0 + 0.4], [bx0 - 0.4, bz1 - 0.4], [bx1 + 0.4, bz1 - 0.4]].forEach(([x, z]) => {
      box(p36, x - 0.06, x + 0.06, z + 0.06, z - 0.06, 0, 4.7, DARK);
      led.push(slab(x - 0.28, x + 0.28, z + 0.15, z - 0.15, 4.7, 4.78));
    });
  }
  // rain gardens: low planted swales between the courts and the walk (not across the cross street)
  runs.forEach(([a, b]) => {
    box(p36, -37.0, -40.4, a - 0.2, b + 0.2, 0, 0.1, 0x9a9488);                                       // gravel edge
    box(p36, -37.3, -40.1, a - 0.5, b + 0.5, 0.1, 0.16, 0x4a3a2a);                                     // dark soil, a little sunk
  });
  {
    const tuft = new THREE.ConeGeometry(0.28, 0.75, 5); tuft.translate(0, 0.37, 0);
    let k = 0;
    for (let z = -31.5; z > zBot; z -= 2.6) { if (z < cz0 + 1 && z > cz1 - 1) continue; k++; put(p36, tuft, -38.0 - (k % 2) * 1.4, 0.14, z, [0x3f8a4a, 0x6bab4f, 0x9ab84a][k % 3]); }
  }
  // planted berm facing the courts: a low earth bank between the boulevard kerb and the courts (where no court, kiosk or wakaf stands), with shrubs on its crest
  {
    const prof = new THREE.Shape(); prof.moveTo(-24.8, 0); prof.lineTo(-25.35, 1.3); prof.lineTo(-25.95, 1.3); prof.lineTo(-27.6, 0); prof.lineTo(-24.8, 0);
    const shrub = new THREE.IcosahedronGeometry(0.5, 0); shrub.scale(1, 0.8, 1.5); shrub.translate(0, 0.4, 0);
    let k = 0;
    [[-30.8, -36.0], [-43.0, -50.0], [-72.8, -78.8], [-122.8, -133.8]].forEach(([za, zb]) => {
      const g = new THREE.ExtrudeGeometry(prof, { depth: za - zb, bevelEnabled: false }); g.translate(0, 0, zb);
      p36.push({ geo: g, color: 0x4f9a55 });
      for (let z = za - 0.8; z > zb + 0.4; z -= 1.5, k++) put(p36, shrub, -25.65, 1.22, z, [0x2c7a45, 0x3f8a4a, 0x5aa04f][k % 3]);
    });
  }
  // wakaf pavilion (zone A) with benches, hawker kiosks, plain benches
  {
    const cx = -30.6, cz = -39;
    box(p36, cx - 2.3, cx + 2.3, cz + 2.3, cz - 2.3, 0.1, 0.5, TIMBER);
    [[-2, -2], [2, -2], [-2, 2], [2, 2]].forEach(([dx, dz]) => box(p36, cx + dx - 0.1, cx + dx + 0.1, cz + dz + 0.1, cz + dz - 0.1, 0.5, 2.9, 0x6b4a32));
    const roof = new THREE.ConeGeometry(3.7, 1.5, 4); roof.rotateY(Math.PI / 4); put(p36, roof, cx, 3.65, cz, 0xb5623e);
    box(p36, cx - 1.8, cx + 1.8, cz + 2.1, cz + 1.7, 0.5, 0.95, 0xa87444);
    box(p36, cx - 1.8, cx + 1.8, cz - 1.7, cz - 2.1, 0.5, 0.95, 0xa87444);
  }
  const kBody = new THREE.BoxGeometry(1.5, 2.4, 2.7); kBody.translate(0, 1.2, 0);
  const kFront = new THREE.BoxGeometry(0.06, 1.0, 2.1); kFront.translate(-0.78, 1.4, 0);
  const kAwn = new THREE.BoxGeometry(1.2, 0.08, 2.9); kAwn.translate(-1.05, 2.3, 0);
  const kCols = [0xffb259, 0x0e7c59, 0xd92332, 0x0047ab];
  [-80.5, -86.0, -136.0, -144.0].forEach((z, i) => {
    [[kBody, 0xe9d6b8], [kFront, 0xfff0c8], [kAwn, kCols[i % 4]]].forEach(([g, c]) => put(p36, g, -26.8, 0.1, z, c));
  });
  const seat = new THREE.BoxGeometry(0.55, 0.08, 1.9); seat.translate(0, 0.52, 0);
  const back = new THREE.BoxGeometry(0.08, 0.5, 1.9); back.translate(-0.24, 0.8, 0);
  const leg = new THREE.BoxGeometry(0.5, 0.3, 1.5); leg.translate(0, 0.36, 0);
  const bench = (x, z, face) => [[seat, TIMBER], [back, TIMBER], [leg, DARK]].forEach(([g, c]) => put(p36, g, x, 0.1, z, c, face > 0 ? 0 : Math.PI));
  [-45, -75, -110, -126].forEach((z) => bench(-37.7, z, 1));                                           // under the deck, facing the courts and pad
  [-40, -56, -72, -112, -128, -142].forEach((z) => bench(-78.7, z, -1));                               // along the walk, facing the water

  // piers: planter base and a mural in calm colours; warm LED strips along the underside of the deck
  {
    const base = new THREE.CylinderGeometry(1.35, 1.4, 0.9, 12); base.translate(0, 0.45, 0);
    const bands = [[0x1f8a8a, 0.9, 2.3], [0xf1e8d2, 2.3, 3.7], [0xe0a43a, 3.7, 5.1], [0x4aa05f, 5.1, 6.4]];
    PIERS.forEach((z, k) => {
      put(p36, base, DECK_X, 0, z, 0x6b4a32);
      bands.forEach(([c, y0, y1], j) => {
        const g = new THREE.CylinderGeometry(1.24, 1.26, y1 - y0, 12, 1, false, ((k + j) % 4) * 0.9, Math.PI * 1.55); g.translate(0, (y0 + y1) / 2, 0);
        put(p36, g, DECK_X, 0, z, c);
      });
    });
    [DECK_X - 3.4, DECK_X + 3.4, DECK_X - 1.4, DECK_X + 1.4].forEach((x) => [[zTop + 6, -62], [-62, -108], [-108, zBot - 4]].forEach(([a, b]) => led.push(slab(x - 0.07, x + 0.07, a, b, 6.62, 6.7))));
  }

  // absorptive panels: ribbed acoustic lining on the underside of the deck (between the LED strips) and on both fascias, so the roar of the deck above stays above
  {
    const z0 = zTop + 4, z1 = zBot - 4, len = z0 - z1, cz = (z0 + z1) / 2;
    [[-4.35, -3.5], [-3.3, -1.5], [-1.3, 1.3], [1.5, 3.3], [3.5, 4.35]].forEach(([a, b]) => {
      const g = new THREE.PlaneGeometry(b - a, len); g.rotateX(Math.PI / 2);
      const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (b - a) / 0.5, uv.getY(i));
      g.translate(DECK_X + (a + b) / 2, 6.63, cz); panels.push(g);
    });
    [-1, 1].forEach((sd) => {
      const g = new THREE.PlaneGeometry(len, 0.95); g.rotateY(sd * Math.PI / 2);
      const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * len / 0.5, uv.getY(i));
      g.translate(DECK_X + sd * 4.42, 7.2, cz); panels.push(g);
    });
  }

  // trees (lawn, buffer line, around the wetland), playground, wetland pond
  {
    const trunk = new THREE.CylinderGeometry(0.12, 0.18, 2.2, 6); trunk.translate(0, 1.1, 0);
    const crown = new THREE.IcosahedronGeometry(1.5, 1); crown.scale(1, 0.9, 1); crown.translate(0, 3.3, 0);
    const crownLow = new THREE.IcosahedronGeometry(1.5, 0); crownLow.scale(1, 0.9, 1); crownLow.translate(0, 3.3, 0);   // the buffer line along the river: cheaper, seen from afar
    const greens = [0x2c9a55, 0x1f7a45, 0x4aa05f, 0x3f8a4a];
    const trees = [];
    for (let z = -36; z > zBot; z -= 11) { if (z < cz0 + 4 && z > cz1 - 4) continue; trees.push([-67.2, z - 2]); }
    [[-42, -34], [-50, -38], [-58, -44], [-47, -62], [-56, -66], [-62, -76], [-43, -80], [-51, -86], [-63, -104], [-42, -104], [-62, -118], [-45, -130], [-66, -136], [-58, -150]].forEach((t) => trees.push(t));
    trees.forEach(([x, z], i) => { put(p36, trunk, x, 0.04, z, 0x6b4a2f); put(p36, x === -67.2 ? crownLow : crown, x, 0.04, z, greens[i % 4]); });
    // playground (rubber surface, tower with a slide, swing frame, seesaw)
    box(p36, -44, -57, -108, -122, 0.04, 0.1, 0x7a8c9a);
    const tx = -48.5, tz = -112;
    [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]].forEach(([dx, dz]) => box(p36, tx + dx - 0.07, tx + dx + 0.07, tz + dz + 0.07, tz + dz - 0.07, 0.1, 2.6, 0x0047ab));
    box(p36, tx - 0.9, tx + 0.9, tz + 0.9, tz - 0.9, 1.4, 1.5, 0xe0a43a);
    const proof = new THREE.ConeGeometry(1.5, 0.8, 4); proof.rotateY(Math.PI / 4); put(p36, proof, tx, 3.0, tz, 0xc4663a);
    const slide = new THREE.BoxGeometry(0.7, 0.08, 3.4); slide.rotateX(-0.45); put(p36, slide, tx, 0.78, tz - 2.5, 0x1f8a8a);
    [-1.5, 1.5].forEach((dz) => { box(p36, -53.9, -54.1, -117 + dz + 0.06, -117 + dz - 0.06, 0.1, 2.3, 0x0047ab); });
    box(p36, -53.9, -54.1, -115.5, -118.5, 2.3, 2.4, 0x0047ab);
    [-0.6, 0.6].forEach((dz) => { box(p36, -53.97, -54.03, -117 + dz + 0.03, -117 + dz - 0.03, 0.7, 2.3, DARK); box(p36, -54.2, -53.8, -117 + dz + 0.25, -117 + dz - 0.25, 0.65, 0.7, 0xd92332); });
    box(p36, -52.0, -50.8, -119.4, -121.8, 0.1, 0.4, 0xe0a43a);
    box(p36, -51.9, -50.9, -118.8, -122.4, 0.4, 0.5, 0xe0a43a);
    // retention pond / wetland (z -132..-148) with reeds and a boardwalk from the walk
    const pond = new THREE.CylinderGeometry(7.5, 7.5, 0.06, 20); pond.scale(1, 1, 0.9);
    put(p36, new THREE.CylinderGeometry(8.4, 8.4, 0.05, 20).scale(1, 1, 0.9), -57, 0.04, -140, 0x6f8f4a);   // reedy rim
    put(p36, pond, -57, 0.07, -140, 0x4f94a0);
    const reed = new THREE.ConeGeometry(0.16, 1.5, 4); reed.translate(0, 0.75, 0);
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * Math.PI * 2, rr = 7.2 + (i % 3) * 0.5;
      put(p36, reed, -57 + Math.cos(a) * rr, 0.06, -140 + Math.sin(a) * rr * 0.9, i % 2 ? 0x8aa63f : 0xb8a45a);
    }
    box(p36, -60, -70.5, -139.2, -140.8, 0.15, 0.22, TIMBER);
  }
  // grow the people and the totem-free layout from here: the scene adds pedestrians and riders as instances

  // 2036 meshes
  const panelMat = new THREE.MeshStandardMaterial({ map: ribTexture(), roughness: 0.95, color: 0xdfe8e2 });
  g36.add(new THREE.Mesh(mergeGeos(panels), panelMat));
  const pavingMat = new THREE.MeshStandardMaterial({ color: 0xd6cbb8, roughness: 0.88 });
  if (surfaces) surfaces.use('paving', pavingMat, 3.0, (m) => { m.color.setHex(0xd6cbb8).multiplyScalar(1.5); });
  const permMat = new THREE.MeshStandardMaterial({ map: gridTexture(), roughness: 0.9 });
  const ledMat = new THREE.MeshBasicMaterial({ color: 0xffd28a, toneMapped: false }); ledMat.color.multiplyScalar(1.8);
  const ledMeshes = [];
  const z36 = byZone(p36, (e) => e.geo), zp = byZone(paving, (e) => e), zq = byZone(perm, (e) => e), zl = byZone(led, (e) => e);
  for (let k = 0; k < 2; k++) {   // two zones along the deck: each plain mesh, paving, pad and LED mesh culls on its own
    g36.add(bakePlain(z36[k].map(({ geo, color }) => ({ geo, color: lin(color) }))));
    if (zp[k].length) { const m = new THREE.Mesh(mergeGeos(zp[k]), pavingMat); m.receiveShadow = true; g36.add(m); }
    if (zq[k].length) { const m = new THREE.Mesh(mergeGeos(zq[k]), permMat); m.receiveShadow = true; g36.add(m); }
    if (zl[k].length) { const m = new THREE.Mesh(mergeGeos(zl[k]), ledMat); g36.add(m); ledMeshes.push(m); }
  }

  // ---- 2026 --------------------------------------------------------------------------------------------------------------------------
  runs26.forEach(([a, b]) => box(p26, -24.7, DK.lipX - 0.4, a, b, -0.05, 0.05, 0x8c8479));          // gravel and dirt
  box(p26, -40, -52, -34, -50, 0.05, 0.07, 0x6e665b); box(p26, -58, -68, -110, -130, 0.05, 0.07, 0x5f594f); box(p26, -28, -36, -118, -146, 0.05, 0.07, 0x756d62);
  runs26.forEach(([a, b]) => box(p26, -24.3, -24.7, a, b, 0, 0.12, 0x9a978f));
  // chain-link fence along the river bank (posts here, the mesh below)
  const fz = []; for (let z = zTop + 4; z > zBot - 0.1; z -= 3) fz.push(z);
  fz.forEach((z) => { if (z > cz0 + 0.5 || z < cz1 - 0.5) box(p26, -79.05, -78.95, z + 0.05, z - 0.05, 0.05, 2.0, 0x6d7278); });
  runs26.forEach(([a, b]) => { box(p26, -79.05, -78.95, a, b, 1.95, 2.0, 0x6d7278); });
  // parked cars (body, cabin, wheels), two rows under the deck either side of the piers and a few near the lawn
  const cars = [[-27.6, -34, 0x7d8896], [-27.6, -37.4, 0x8a3b32], [-27.6, -42, 0xb8b2a2], [-37.5, -36, 0x39434d], [-37.5, -41, 0xa67c3e], [-27.6, -78, 0x9aa5b1], [-37.5, -80, 0x5a6b5d],
    [-27.6, -106, 0xb8352e], [-37.5, -110, 0x2d3a4a], [-27.6, -126, 0xc8c2b2], [-37.5, -124, 0x7d8896], [-40, -146, 0x8a3b32]];
  cars.forEach(([x, z, col]) => {
    box(p26, x - 2.1, x + 2.1, z + 0.9, z - 0.9, 0.25, 1.0, col);
    box(p26, x - 1.0, x + 1.2, z + 0.8, z - 0.8, 1.0, 1.55, 0x2d3338);
    [[-1.3, -0.85], [-1.3, 0.85], [1.3, -0.85], [1.3, 0.85]].forEach(([dx, dz]) => box(p26, x + dx - 0.3, x + dx + 0.3, z + dz + 0.1, z + dz - 0.1, 0.05, 0.5, 0x15181b));
  });
  // puddles, litter, weeds, stained piers
  const puddle = new THREE.CylinderGeometry(1, 1, 0.012, 9);
  [[-34.5, -57, 2.2], [-26.8, -64, 1.6], [-36, -112, 2.6], [-29, -140, 1.9], [-45, -40, 1.8], [-52, -124, 2.4], [-60, -60, 1.5], [-70, -140, 2.0]].forEach(([x, z, s]) => {
    const g = puddle.clone(); g.scale(s, 1, s * 0.7); g.translate(x, 0.056, z); p26.push({ geo: g, color: 0x56656e });
  });
  const litCol = [0xf2f2ee, 0xe0a43a, 0xd92332, 0x0047ab, 0x8aa63f];
  for (let i = 0; i < 26; i++) { const x = -26 - ((i * 37) % 52), z = -32 - ((i * 53) % 114); if (z < cz0 + 1 && z > cz1 - 1) continue; box(p26, x, x + 0.22, z, z - 0.18, 0.05, 0.1, litCol[i % 5]); }
  const weed = new THREE.ConeGeometry(0.35, 0.9, 5); weed.translate(0, 0.45, 0);
  for (let i = 0; i < 22; i++) { const x = -38 - ((i * 29) % 40), z = -33 - ((i * 47) % 114); if (z < cz0 + 1 && z > cz1 - 1) continue; put(p26, weed, x, 0.05, z, i % 2 ? 0x6f7f3a : 0x55662f); }
  PIERS.forEach((z, k) => {
    [[0.6, 2.8], [3.4, 6.2]].forEach(([y0, y1], j) => {
      const g = new THREE.CylinderGeometry(1.2, 1.24, y1 - y0, 10, 1, true, (k * 1.3 + j * 2.2), 3.3); g.translate(DECK_X, (y0 + y1) / 2, z);
      p26.push({ geo: g, color: j ? 0x6a655c : 0x4f4b44 });
    });
  });
  byZone(p26, (e) => e.geo, 1).forEach((l) => g26.add(bakePlain(l.map(({ geo, color }) => ({ geo, color: lin(color) })))));
  makeFence(fz, runs26).forEach((m) => g26.add(m));

  function makeFence(zs, rs) {
    const W = 128, c = document.createElement('canvas'); c.width = c.height = W;
    const g = c.getContext('2d');
    g.strokeStyle = '#c9ced4'; g.lineWidth = 5;
    for (let i = -W; i < W * 2; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + W, W); g.stroke(); g.beginPath(); g.moveTo(i + W, 0); g.lineTo(i, W); g.stroke(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping;
    const geos = rs.map(([a, b]) => {
      const pg = new THREE.PlaneGeometry(a - b, 1.85); pg.rotateY(Math.PI / 2); pg.translate(-79.0, 1.0, (a + b) / 2);
      const uv = pg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (a - b) / 1.2, uv.getY(i) * 1.5);
      return pg;
    });
    const mat = new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, color: 0xb9bec4 });
    return byZone(geos, (g) => g, 1).filter((l) => l.length).map((l) => new THREE.Mesh(mergeGeos(l), mat));
  }

  g36.visible = false; g26.visible = true;
  group.add(ch26, ch36, water, g26, g36);
  const fx = ledMeshes;
  return {
    group, g36, g26, ch26, ch36, water,
    setFx(on) { for (let i = 0; i < fx.length; i++) fx[i].visible = on; },
    /** Water colour (brown-grey to clear blue) with the 2026 to 2036 factor. */
    setWater(k) { waterMat.color.copy(C26).lerp(C36, k); },
    /** Scroll the water (called each frame while motion is on). */
    flow(dt) { waterTex.offset.y -= dt * 0.03; }
  };
}

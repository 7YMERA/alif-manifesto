import * as THREE from 'three';
import { BufferGeometryUtils } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { TRANSIT_DEMO } from './layout.js';
import { bakePlain } from './mergeStatic.js';

/**
 * "Dream transit" (spec 4, Part C): a cutaway diorama of an Elizabeth-line style railway, built on the free plot east of the station district
 * (TRANSIT_DEMO in layout.js). The line runs along -z and goes through every kind of alignment, in this order:
 *   1. a small ELEVATED station on a slim viaduct with a planted underside
 *   2. the viaduct settles to the ground and the line drops down a PORTAL (a cutting with green, noise-absorbing walls)
 *   3. a DAYLIT BOX STATION: platforms 10 m down in an open-topped box, with a glass-and-lattice canopy over it and light shafts to the platforms
 *   4. twin BORED TUNNELS (the ring segments hinted)
 *   5. a deep station in a vaulted CAVERN: full-height platform screen doors, an inclined escalator shaft and a lift up to a ticket hall,
 *      with an oversite building on top
 * The earth is a thick block cut away on its west face, with the structures' voids carved out of it and soft sand strata on the cut. The vertical scale
 * is exaggerated (steeper ramps than a real line) so that a 330 m model can show all of it. The whole model stands on a plinth (local y = 0 is the ground;
 * the group is lifted by `lift` so the cut face hangs in the air and the camera can look straight at it).
 * Finishes: deep teal (#0f6e6a) with warm brass, light stone, timber. No roundels, no copied signage, no purple.
 *
 * Draw calls: earth (3: caps, sides, back block), structures (1 plain), glass (1), lights (1), daylight shafts (1), train (1 instanced), doors (1 instanced), people (1 instanced);
 * the 2026 "today" scene is one more plain mesh. Everything static is merged; only the train, doors and people move.
 */
const T = TRANSIT_DEMO;
export const DT = {
  x: T.x, lift: 36, cutX: T.x - 6.2,
  zN: T.zN, zS: T.zS,
  trackX: 6.2,                        // the train's centre line, from the cut face (local x)
  depth: 17,                          // how far the voids reach behind the cut face
  back: 20,                           // the solid block behind them
  // stations: platform ranges [zHead, zTail] (the train stops with its head at zHead)
  stops: [{ name: 'elevated', z: 34 }, { name: 'box', z: -114 }, { name: 'deep', z: -238 }],   // the head's z when stopped (the train trails behind it, towards +z)
  trainCars: 9, carLen: 5.6, carGap: 0.32,
};
const TEAL = 0x0f6e6a, TEAL_D = 0x0a4e4b, BRASS = 0xc9a24a, STONE = 0xe4e0d6, STONE_D = 0xc9c5ba, CONC = 0xd9d9d3, CONC_D = 0xb9bab4, TIMBER = 0xa5784a, GRASS = 0x86a863, GREEN = 0x3c7a3e, GREEN_D = 0x2c5f33;

/** Rail level at z (local y; ground = 0). Piecewise: elevated, settling, portal ramp, box floor, tunnel descent, deep floor. */
const RAIL = [[120, 6.2], [26, 6.2], [-6, 0.0], [-52, -9.2], [-122, -9.2], [-150, -19.5], [-300, -19.5]];
const sm = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
export function railY(z) {
  for (let i = 0; i < RAIL.length - 1; i++) {
    const a = RAIL[i], b = RAIL[i + 1];
    if (z <= a[0] && z >= b[0]) return a[1] + (b[1] - a[1]) * sm((a[0] - z) / (a[0] - b[0]));
  }
  return z > RAIL[0][0] ? RAIL[0][1] : RAIL[RAIL.length - 1][1];
}
const slopeAt = (z) => (railY(z - 0.5) - railY(z + 0.5));   // dy/d(-z)

const col = (g, hex) => {
  const n = g.attributes.position.count, c = new Float32Array(n * 3), k = new THREE.Color(hex);
  for (let i = 0; i < n; i++) { c[i * 3] = k.r; c[i * 3 + 1] = k.g; c[i * 3 + 2] = k.b; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
};
const strip = (g) => { if (g.index) g = g.toNonIndexed(); ['uv', 'uv2', 'color'].forEach((n) => { if (g.attributes[n]) g.deleteAttribute(n); }); return g; };

/** A flat-topped ribbon along the rail profile, between zA and zB, centred on local x `cx`, `w` wide, from `dy0` to `dy1` relative to the rail. */
function railStrip(zA, zB, cx, w, dy0, dy1, step = 2) {
  const n = Math.max(1, Math.ceil(Math.abs(zA - zB) / step)), pos = [], idx = [];
  for (let i = 0; i <= n; i++) {
    const z = zA + (zB - zA) * i / n, y = railY(z);
    [[cx - w / 2, y + dy1], [cx + w / 2, y + dy1], [cx - w / 2, y + dy0], [cx + w / 2, y + dy0]].forEach(([x, yy]) => pos.push(x, yy, z));
    if (i) { const p = (i - 1) * 4, q = i * 4; idx.push(p, q, p + 1, p + 1, q, q + 1,  p + 2, p + 3, q + 2, p + 3, q + 3, q + 2,  p, p + 2, q, p + 2, q + 2, q,  p + 1, q + 1, p + 3, p + 3, q + 1, q + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

export function createDreamTransit({ people = true } = {}) {
  const group = new THREE.Group();            // local origin: x = the cut face, y = the ground level, z = world z
  group.position.set(DT.cutX, DT.lift, 0);
  group.visible = false;
  const P = [], G = [], LT = [];               // plain structures, translucent glass, emissive lights (geometry + colour)
  const box = (list, x0, x1, y0, y1, z0, z1, color) => { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, Math.abs(z0 - z1)); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); list.push({ geo: g, color }); };
  const cyl = (list, r0, r1, h, x, y, z, color, seg = 8, rx = 0) => { const g = new THREE.CylinderGeometry(r0, r1, h, seg); if (rx) g.rotateX(rx); g.translate(x, y, z); list.push({ geo: g, color }); };
  const D = DT.depth, TX = DT.trackX;

  // ═══ 1. the earth: profile in (z, y), the voids carved out, extruded along +x from the cut face ═════════════════════════════════════════════
  const BOT = -34;
  const shape = new THREE.Shape();
  const sx = (z) => -z;                       // shape x = -z, so a +90 degree turn about y puts it back on world z
  shape.moveTo(sx(DT.zN), BOT); shape.lineTo(sx(DT.zS), BOT); shape.lineTo(sx(DT.zS), 0);
  shape.lineTo(sx(-122), 0);                  // the ground up to the box's end wall
  shape.lineTo(sx(-122), railY(-122) - 0.7);  // down the end wall, along the box floor, up the portal ramp
  const floor = (z) => railY(z) - 0.7;
  for (let z = -122; z <= -6; z += 4) shape.lineTo(sx(z), floor(z));
  shape.lineTo(sx(-6), 0);
  shape.lineTo(sx(DT.zN), 0);
  shape.lineTo(sx(DT.zN), BOT);
  // the tunnel and the cavern: one closed hole
  const hole = new THREE.Path();
  const up = (z) => railY(z) + (z < -176 ? 9.2 : z < -168 ? 6.4 + 2.8 * sm((-168 - z) / 8) : 6.4);
  const lo = (z) => railY(z) - (z < -176 ? 1.5 : 1.0);
  const zs = []; for (let z = -121; z >= -241; z -= 3) zs.push(z);
  hole.moveTo(sx(-121), lo(-121));
  zs.forEach((z) => hole.lineTo(sx(z), lo(z)));
  hole.lineTo(sx(-241), up(-241));
  zs.slice().reverse().forEach((z) => hole.lineTo(sx(z), up(z)));
  shape.holes.push(hole);
  let eg = new THREE.ExtrudeGeometry(shape, { depth: D, bevelEnabled: false, steps: 1 });
  eg.rotateY(Math.PI / 2);                     // (x, y, z) -> (z, y, -x): shape x -> world -z, extrusion -> +x
  eg = eg.index ? eg.toNonIndexed() : eg;
  eg.computeVertexNormals();
  {   // vertex colours by what each face is, and a second material group for the caps (the cut face carries the strata texture)
    const pos = eg.attributes.position, nor = eg.attributes.normal, n = pos.count, c = new Float32Array(n * 3), tmp = new THREE.Color();
    const capIdx = [], sideIdx = [];
    for (let i = 0; i < n; i += 3) {
      const nx = nor.getX(i), ny = nor.getY(i), nz = nor.getZ(i);
      const cap = Math.abs(nx) > 0.95;
      const y = (pos.getY(i) + pos.getY(i + 1) + pos.getY(i + 2)) / 3;
      const z = (pos.getZ(i) + pos.getZ(i + 1) + pos.getZ(i + 2)) / 3;
      if (cap) tmp.setHex(0xffffff);
      else if (ny > 0.9) tmp.setHex(y > -0.3 ? GRASS : CONC);                 // the ground, or a trench / hole floor
      else if (Math.abs(nz) > 0.9 && (z > DT.zN - 0.1 || z < DT.zS + 0.1)) tmp.setHex(0xb59b78);   // the earth at the ends of the block
      else if (ny < -0.9) tmp.setHex(0xe9e6de);                                // ceilings: light and even
      else if (y > -0.3) tmp.setHex(GRASS);
      else tmp.setHex(CONC);                                                   // trench walls, tunnel and cavern walls: smooth light concrete
      for (let k = 0; k < 3; k++) { c[(i + k) * 3] = tmp.r; c[(i + k) * 3 + 1] = tmp.g; c[(i + k) * 3 + 2] = tmp.b; }
      (cap ? capIdx : sideIdx).push(i, i + 1, i + 2);
    }
    eg.setAttribute('color', new THREE.BufferAttribute(c, 3));
    const uv = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { uv[i * 2] = pos.getZ(i) * 0.05; uv[i * 2 + 1] = (pos.getY(i) + 36) / 36; }   // v: 1 at the surface, 0 at the bottom
    eg.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    // reorder triangles so each material is one contiguous group
    const idx = capIdx.concat(sideIdx);
    eg.setIndex(idx);
    eg.clearGroups(); eg.addGroup(0, capIdx.length, 0); eg.addGroup(capIdx.length, sideIdx.length, 1);
  }
  const strataTex = (() => {
    const cv = document.createElement('canvas'); cv.width = 4; cv.height = 256;
    const g = cv.getContext('2d');
    // surface -> depth: topsoil, sandy silt, warm clay, laterite, pale sandstone: soft, warm bands with a slow wobble
    const bands = [[0, '#9a7a52'], [0.06, '#bf9d6c'], [0.17, '#dcc296'], [0.3, '#e6d2ac'], [0.42, '#d9b98a'], [0.55, '#e0c59c'], [0.7, '#ecdcb8'], [0.86, '#e0cba4'], [1, '#d3bb94']];
    const gr = g.createLinearGradient(0, 0, 0, 256);
    bands.forEach(([t, c]) => gr.addColorStop(t, c));
    g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
    const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping;
    return t;
  })();
  const capMat = new THREE.MeshStandardMaterial({ map: strataTex, vertexColors: true, roughness: 0.95 });
  const sideMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
  const earthA = new THREE.Mesh(eg, [capMat, sideMat]);
  group.add(earthA);
  // the solid block behind the voids: ground on top, strata on its ends and back, a light concrete back wall facing the voids
  {
    const w = DT.back, len = DT.zN - DT.zS, h = -BOT;
    const g = new THREE.BoxGeometry(w, h, len).toNonIndexed();
    g.translate(D + w / 2, BOT + h / 2, (DT.zN + DT.zS) / 2);
    const pos = g.attributes.position, nor = g.attributes.normal, c = new Float32Array(pos.count * 3), uv = new Float32Array(pos.count * 2), tmp = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const nx = nor.getX(i), ny = nor.getY(i);
      tmp.setHex(ny > 0.9 ? GRASS : nx < -0.9 ? CONC : 0xffffff);
      c[i * 3] = tmp.r; c[i * 3 + 1] = tmp.g; c[i * 3 + 2] = tmp.b;
      uv[i * 2] = pos.getZ(i) * 0.05; uv[i * 2 + 1] = (pos.getY(i) + 36) / 36;
    }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    const m = new THREE.Mesh(g, capMat);
    group.add(m);
  }
  // the plinth under the whole model
  box(P, -2.5, D + DT.back + 2, BOT - 2.2, BOT, DT.zN + 3, DT.zS - 3, 0xf1eee6);
  box(P, -2.5, D + DT.back + 2, BOT - 0.2, BOT, DT.zN + 3, DT.zS - 3, BRASS);

  // ═══ 2. the line: viaduct, rails, portal, box station, tunnels, cavern ═════════════════════════════════════════════════════════════════════════
  const addTrack = (zA, zB) => {
    P.push({ geo: strip(railStrip(zA, zB, TX, 2.6, -0.28, -0.08)), color: 0x6b6f72 });          // ballast bed
    [-0.72, 0.72].forEach((dx) => P.push({ geo: strip(railStrip(zA, zB, TX + dx, 0.09, -0.08, 0.1)), color: 0xaeb2b4 }));   // rails
  };
  // 2a. elevated: deck, parapets, piers, planted underside, a slim canopy station
  P.push({ geo: strip(railStrip(DT.zN, -6, TX, 5.6, -1.1, -0.3, 2)), color: STONE });          // the deck (follows the rail down to the ground)
  P.push({ geo: strip(railStrip(DT.zN, 26, TX, 5.9, -0.3, -0.05, 2)), color: TEAL });           // the teal edge beam
  P.push({ geo: strip(railStrip(DT.zN, 26, TX, 4.6, -1.35, -1.1, 2)), color: GREEN });          // planted underside
  addTrack(DT.zN, -6);
  for (let z = 98; z >= 30; z -= 14) { const y = railY(z) - 1.2; cyl(P, 0.38, 0.5, y, TX, y / 2, z, STONE_D, 8); box(P, TX - 1.5, TX + 1.5, y - 0.5, y, z + 0.9, z - 0.9, STONE); }
  for (let z = 24; z >= -2; z -= 8) { const y = railY(z) - 1.2; if (y > 0.2) { cyl(P, 0.38, 0.5, y, TX, y / 2, z, STONE_D, 8); } }
  // the elevated station: a 54 m platform on the far side (x +2.6..+5.4 beside the track is 6.2; platform to the east), canopy on slim posts
  box(P, TX + 1.6, TX + 4.6, 5.4, 6.3, 90, 34, STONE_D);
  box(P, TX + 1.6, TX + 4.6, 6.3, 6.34, 90, 34, 0xf1eee6);
  box(P, TX + 1.7, TX + 4.5, 6.34, 6.46, 90, 34, BRASS);                                       // a brass edge-lip
  for (let z = 88; z >= 36; z -= 13) { box(P, TX + 3.9, TX + 4.1, 6.3, 9.7, z + 0.1, z - 0.1, TEAL_D); }
  G.push({ geo: new THREE.BoxGeometry(3.3, 0.12, 54).translate(TX + 3.2, 9.7, 62), color: 0xbfe3e0 });   // glass canopy
  box(P, TX + 1.5, TX + 4.8, 9.6, 9.72, 90, 34, TEAL);
  // 2b. the portal: a cutting; green, noise-absorbing walls (ribbed panels) on the back wall and capping the cut at the far end
  for (let z = -6; z > -52; z -= 4) {
    const fl = railY(z) - 0.7;
    box(P, D - 0.35, D, fl, 0, z, z - 3.4, GREEN_D);
    box(P, D - 0.5, D - 0.35, fl + 0.4, -0.2, z - 0.2, z - 3.2, GREEN);                         // ribbed green panel (planted)
  }
  addTrack(-6, -122);
  // the floor of the cutting, and the green wall at the box's end
  P.push({ geo: strip(railStrip(-6, -122, TX, 16.4, -0.7, -0.32, 3)), color: CONC_D });
  // 2c. the daylit box station: platforms, platform screen doors, the glass-and-lattice canopy, a ticket hall pavilion and the square above
  const boxFloor = railY(-60);
  const pl = (x0, x1, z0, z1, y, c1 = STONE, c2 = STONE_D) => { box(P, x0, x1, y - 1.0, y, z0, z1, c2); box(P, x0, x1, y - 0.05, y + 0.0, z0, z1, c1); box(P, x0, x1, y, y + 0.1, z0, z1, 0xf4f1ea); };
  const PZ0 = -58, PZ1 = -114;
  pl(0.2, 4.0, PZ0, PZ1, boxFloor + 0.1);          // near platform (the people stand here)
  pl(8.4, D - 0.2, PZ0, PZ1, boxFloor + 0.1);      // far platform
  box(P, 3.95, 4.15, boxFloor + 0.1, boxFloor + 0.25, PZ0, PZ1, BRASS);   // the tactile / brass edge
  box(P, 8.35, 8.55, boxFloor + 0.1, boxFloor + 0.25, PZ0, PZ1, BRASS);
  // one family of components at every station: a bench, a sign totem and a light bar, repeated
  const family = (x, y, z, face) => {
    box(P, x - 0.9, x + 0.9, y + 0.1, y + 0.5, z + 0.25, z - 0.25, TIMBER);                      // bench
    box(P, x - 0.9, x - 0.8, y + 0.1, y + 0.4, z + 0.25, z - 0.25, TEAL_D);
    box(P, x + 0.8, x + 0.9, y + 0.1, y + 0.4, z + 0.25, z - 0.25, TEAL_D);
  };
  const totem = (x, y, z) => { box(P, x - 0.06, x + 0.06, y + 0.1, y + 2.5, z + 0.06, z - 0.06, TEAL_D); box(P, x - 0.5, x + 0.5, y + 2.1, y + 2.6, z + 0.08, z - 0.08, TEAL); LT.push({ geo: new THREE.BoxGeometry(0.8, 0.14, 0.04).translate(x, y + 2.35, z + 0.12), color: 0xfff1cf }); };
  for (let z = PZ0 - 8; z > PZ1; z -= 14) { family(2.0, boxFloor + 0.1, z); family(12.4, boxFloor + 0.1, z - 4); }
  totem(1.0, boxFloor + 0.1, PZ0 - 3); totem(1.0, boxFloor + 0.1, PZ1 + 3); totem(15.3, boxFloor + 0.1, (PZ0 + PZ1) / 2);
  // platform screen doors: floor to ceiling glass with teal frames and door gaps every 5.9 m
  const psd = (x, yFloor, z0, z1, h) => {
    const n = Math.round(Math.abs(z0 - z1) / 5.9);
    for (let i = 0; i <= n; i++) box(P, x - 0.05, x + 0.05, yFloor, yFloor + h, z0 - i * 5.9 + 0.08, z0 - i * 5.9 - 0.08, TEAL_D);
    box(P, x - 0.05, x + 0.05, yFloor + h, yFloor + h + 0.12, z0, z1, TEAL_D);
    box(P, x - 0.05, x + 0.05, yFloor, yFloor + 0.18, z0, z1, TEAL_D);
    G.push({ geo: new THREE.BoxGeometry(0.06, h, Math.abs(z0 - z1)).translate(x, yFloor + h / 2, (z0 + z1) / 2), color: 0xcfe7e6 });
  };
  psd(4.35, boxFloor + 0.1, PZ0, PZ1, 3.0);
  psd(8.15, boxFloor + 0.1, PZ0, PZ1, 3.0);
  // canopy over the box: lattice frame (purlins + diagonals) and glass, 7 m above the ground, on tree-like posts; the cut side stays open
  const CY = 6.4;
  for (let z = -52; z >= -122; z -= 7) {
    box(P, 0, D, CY, CY + 0.14, z + 0.1, z - 0.1, TEAL);                                         // cross beam
    box(P, 0, D, CY + 0.14, CY + 0.2, z + 0.03, z - 0.03, BRASS);
    for (let x = 0; x < D - 0.5; x += 3.4) {                                                      // diagonals of the lattice
      const g = new THREE.BoxGeometry(0.08, 0.08, Math.hypot(3.4, 7)); g.rotateY(Math.atan2(3.4, 7)); g.translate(x + 1.7, CY + 0.07, z - 3.5);
      P.push({ geo: g, color: TEAL_D });
    }
  }
  box(P, 0, D, CY, CY + 0.14, -52, -122, TEAL);
  box(P, -0.05, 0.05, CY, CY + 0.14, -52, -122, BRASS);
  [0.4, D - 0.4].forEach((x) => { for (let z = -52; z >= -122; z -= 14) cyl(P, 0.14, 0.2, CY, x, CY / 2, z, TEAL_D, 6); });   // posts (hidden below the ground except the part above it)
  G.push({ geo: new THREE.BoxGeometry(D - 0.2, 0.06, 70).translate(D / 2, CY + 0.18, -87), color: 0xcfeceb });   // the glass roof
  // the ticket hall pavilion and the public square on the far side of the box (a bus stop, bike parking, trees)
  box(P, D + 0.5, D + 9, 0, 0.3, -66, -94, STONE_D);                                              // the paved square
  box(P, D + 1, D + 7.5, 0.3, 4.2, -70, -90, 0xf4f1ea);                                           // the hall (glass-fronted, timber roof)
  box(P, D + 0.6, D + 8, 4.2, 4.5, -69, -91, TIMBER);
  G.push({ geo: new THREE.BoxGeometry(0.1, 3.4, 18).translate(D + 1, 2.2, -80), color: 0xcfe7e6 });
  LT.push({ geo: new THREE.BoxGeometry(0.1, 0.5, 14).translate(D + 1.06, 3.4, -80), color: 0xfff1cf });
  box(P, D + 10, D + 12, 0.3, 0.35, -66, -78, STONE);                                             // bus bay + shelter + bike racks
  box(P, D + 10, D + 14, 0.3, 0.33, -66, -78, 0x2a3f6a);
  box(P, D + 12, D + 14, 2.6, 2.75, -68, -76, TEAL); [-68, -76].forEach((z) => box(P, D + 12, D + 12.12, 0.3, 2.6, z, z - 0.12, TEAL_D));
  for (let i = 0; i < 6; i++) box(P, D + 11, D + 11.4, 0.3, 0.8, -82 - i * 1.2, -82.6 - i * 1.2, BRASS);   // bike hoops
  const tree = (x, z, s = 1) => { cyl(P, 0.12 * s, 0.18 * s, 1.6 * s, x, 0.8 * s, z, 0x6b4a2a, 6); const ico = new THREE.IcosahedronGeometry(1.5 * s, 0); ico.translate(x, 2.7 * s, z); P.push({ geo: ico, color: GREEN }); };
  [[D + 10, -62], [D + 15, -85], [D + 10, -98], [D + 16, -64], [D + 3, -62], [D + 16, -100]].forEach(([x, z]) => tree(x, z));
  // 2d. the twin bored tunnels: 3.1 m radius rings, each 3 m long, alternating tones so the segments read
  for (let z = -123; z > -176; z -= 3) {
    const y = railY(z - 1.5), sl = slopeAt(z - 1.5);
    [TX, TX + 6.4].forEach((x, k) => {
      const g = new THREE.CylinderGeometry(3.1, 3.1, 2.86, 20, 1, true); g.rotateX(Math.PI / 2); g.rotateX(Math.atan(sl));
      g.translate(x, y + 2.9, z - 1.5);
      P.push({ geo: g, color: ((z / 3) | 0) % 2 ? 0xdedfd9 : 0xc4c6bf });
    });
  }
  P.push({ geo: strip(railStrip(-122, -176, TX + 6.4, 2.6, -0.28, -0.08, 3)), color: 0x6b6f72 });
  [-0.72, 0.72].forEach((dx) => P.push({ geo: strip(railStrip(-122, -176, TX + 6.4 + dx, 0.09, -0.08, 0.1, 3)), color: 0xaeb2b4 }));
  addTrack(-122, -241);
  // 2e. the deep station: vault ribs, platforms, screen doors, light strips, the family of components
  const deepFloor = railY(-200);
  const DZ0 = -182, DZ1 = -238;
  for (let z = DZ0; z >= DZ1; z -= 7) {
    const t = new THREE.TorusGeometry(8.2, 0.22, 6, 18, Math.PI); t.translate(8.5, deepFloor + 0.1, z);
    P.push({ geo: t, color: 0xece8de });
  }
  pl(0.2, 4.0, DZ0 + 2, DZ1 - 2, deepFloor + 0.1); pl(8.4, D - 0.2, DZ0 + 2, DZ1 - 2, deepFloor + 0.1);
  box(P, 3.95, 4.15, deepFloor + 0.1, deepFloor + 0.25, DZ0 + 2, DZ1 - 2, BRASS); box(P, 8.35, 8.55, deepFloor + 0.1, deepFloor + 0.25, DZ0 + 2, DZ1 - 2, BRASS);
  psd(4.35, deepFloor + 0.1, DZ0 + 2, DZ1 - 2, 3.4); psd(8.15, deepFloor + 0.1, DZ0 + 2, DZ1 - 2, 3.4);
  for (let z = DZ0 - 6; z > DZ1; z -= 14) { family(2.0, deepFloor + 0.1, z); family(12.4, deepFloor + 0.1, z - 4); }
  totem(1.0, deepFloor + 0.1, DZ0 - 3); totem(1.0, deepFloor + 0.1, DZ1 + 3);
  for (let z = DZ0; z > DZ1; z -= 7) { LT.push({ geo: new THREE.BoxGeometry(5.6, 0.1, 0.5).translate(2.4, deepFloor + 7.6, z - 3.5), color: 0xfff1cf }); LT.push({ geo: new THREE.BoxGeometry(5.6, 0.1, 0.5).translate(14.4, deepFloor + 7.6, z - 3.5), color: 0xfff1cf }); }
  // light bars under the box canopy and in the tunnels
  for (let z = -60; z > -118; z -= 7) { LT.push({ geo: new THREE.BoxGeometry(0.3, 0.08, 4).translate(2.4, boxFloor + 3.35, z), color: 0xfff1cf }); LT.push({ geo: new THREE.BoxGeometry(0.3, 0.08, 4).translate(12.4, boxFloor + 3.35, z), color: 0xfff1cf }); }
  for (let z = -128; z > -172; z -= 9) [TX, TX + 6.4].forEach((x) => LT.push({ geo: new THREE.BoxGeometry(0.4, 0.08, 1.4).translate(x, railY(z) + 5.7, z), color: 0xfff1cf }));

  // ═══ 3. the access: an inclined escalator shaft, a lift, the ticket hall and the oversite building on the deep station ═══════════════════════════
  // The shaft stands proud of the cut face (an "x-ray" of the access passage) rising from the platform concourse to the hall at ground level.
  const sh0 = [-204, deepFloor + 0.4], sh1 = [-172, -0.4];
  const shLen = Math.hypot(sh0[0] - sh1[0], sh0[1] - sh1[1]), shAng = Math.atan2(sh1[1] - sh0[1], sh0[0] - sh1[0]);
  {
    const g = new THREE.BoxGeometry(3.4, 0.25, shLen); g.rotateX(shAng); g.translate(-2.2, (sh0[1] + sh1[1]) / 2, (sh0[0] + sh1[0]) / 2);   // the escalator bank's floor
    P.push({ geo: g, color: TEAL_D });
    const steps = new THREE.BoxGeometry(2.6, 0.06, shLen - 0.6); steps.rotateX(shAng); steps.translate(-2.2, (sh0[1] + sh1[1]) / 2 + 0.2, (sh0[0] + sh1[0]) / 2);
    P.push({ geo: steps, color: 0x9aa0a4 });
    [-0.9, 0.9].forEach((dx) => { const h = new THREE.BoxGeometry(0.1, 0.9, shLen - 0.4); h.rotateX(shAng); h.translate(-2.2 + dx * 1.5, (sh0[1] + sh1[1]) / 2 + 0.7, (sh0[0] + sh1[0]) / 2); P.push({ geo: h, color: BRASS }); });
    const gl = new THREE.BoxGeometry(0.06, 3.0, shLen); gl.rotateX(shAng); gl.translate(-3.95, (sh0[1] + sh1[1]) / 2 + 1.6, (sh0[0] + sh1[0]) / 2);
    G.push({ geo: gl, color: 0xcfe7e6 });
    const roof = new THREE.BoxGeometry(3.6, 0.08, shLen); roof.rotateX(shAng); roof.translate(-2.2, (sh0[1] + sh1[1]) / 2 + 3.1, (sh0[0] + sh1[0]) / 2);
    G.push({ geo: roof, color: 0xcfe7e6 });
    for (let i = 0; i < 5; i++) { const t = (i + 0.5) / 5; LT.push({ geo: new THREE.BoxGeometry(0.4, 0.06, 0.5).translate(-2.2, sh0[1] + (sh1[1] - sh0[1]) * t + 3.0, sh0[0] + (sh1[0] - sh0[0]) * t), color: 0xfff1cf }); }
  }
  box(P, -4, -0.4, deepFloor, deepFloor + 0.4, -198, -208, STONE_D);                                // the landing at the foot of the shaft
  // the lift: a glass car in a teal-framed shaft from the platform level to the hall (step-free)
  const liftX = -4.4, liftZ = -213;
  box(P, liftX - 1.4, liftX + 1.4, deepFloor, deepFloor + 0.3, liftZ + 1.4, liftZ - 1.4, STONE_D);
  [[-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3]].forEach(([dx, dz]) => box(P, liftX + dx - 0.07, liftX + dx + 0.07, deepFloor, 4.2, liftZ + dz + 0.07, liftZ + dz - 0.07, TEAL));
  G.push({ geo: new THREE.BoxGeometry(2.6, 4.2 - deepFloor, 2.6).translate(liftX, (4.2 + deepFloor) / 2, liftZ), color: 0xcfe7e6 });
  box(P, liftX - 1.5, liftX + 1.5, 4.2, 4.4, liftZ + 1.5, liftZ - 1.5, TEAL);
  const lcar = new THREE.BoxGeometry(2.0, 2.3, 2.0); lcar.translate(liftX, deepFloor + 1.3 + 0.6, liftZ);
  LT.push({ geo: lcar, color: 0xf2e6c0 });
  // the compact ticket hall at the top of the shaft and the plaza in front of the oversite building
  box(P, -6.2, 4.5, 0, 0.3, -160, -176, STONE_D);
  box(P, -6.2, -0.6, 0.3, 3.6, -166, -176, 0xf4f1ea); box(P, -6.4, -0.4, 3.6, 3.9, -165.6, -176.4, TIMBER);
  G.push({ geo: new THREE.BoxGeometry(0.1, 3.0, 9.4).translate(-6.15, 1.9, -171), color: 0xcfe7e6 });
  LT.push({ geo: new THREE.BoxGeometry(0.1, 0.5, 7).translate(-6.2, 3.2, -171), color: 0xfff1cf });
  box(P, 0, D + 4, 0, 0.25, -184, -242, STONE);                                                     // the plaza above the cavern
  // oversite building: five storeys of glass and teal, with a brass cornice, on top of the deep station
  box(P, 2, D - 1, 0.25, 15.5, -190, -236, STONE);
  box(P, 1.9, D - 0.9, 15.5, 15.9, -189.9, -236.1, TEAL);
  box(P, 1.8, D - 0.8, 15.9, 16.1, -189.8, -236.2, BRASS);
  for (let y = 3.2; y < 15; y += 2.9) G.push({ geo: new THREE.BoxGeometry(0.06, 1.7, 40).translate(1.95, y + 0.8, -213), color: 0x9bc4c3 });
  for (let z = -194; z >= -234; z -= 6) box(P, 1.9, 2.1, 0.25, 15.5, z + 0.12, z - 0.12, TEAL_D);
  tree(5, -186); tree(11, -186, 1.1); tree(D + 3, -190); tree(D + 3, -212); tree(D + 3, -234); tree(-2, -240, 1.2); tree(-3, -182);

  // ═══ 4. materials and meshes ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════
  const plain = bakePlain(P, { roughness: 0.78, receive: false });
  plain.material.side = THREE.DoubleSide;
  group.add(plain);
  const glassMesh = (() => {
    const geos = G.map(({ geo, color }) => { const g = strip(geo); const n = g.attributes.position.count, c = new Float32Array(n * 3), k = new THREE.Color(color); for (let i = 0; i < n; i++) { c[i * 3] = k.r; c[i * 3 + 1] = k.g; c[i * 3 + 2] = k.b; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; });
    const m = new THREE.Mesh(BufferGeometryUtils.mergeBufferGeometries(geos, false), new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.2, roughness: 0.1, metalness: 0.2, depthWrite: false, side: THREE.DoubleSide }));
    m.renderOrder = 4; return m;
  })();
  group.add(glassMesh);
  const lightMesh = (() => {
    const geos = LT.map(({ geo, color }) => { const g = strip(geo); const n = g.attributes.position.count, c = new Float32Array(n * 3), k = new THREE.Color(color); for (let i = 0; i < n; i++) { c[i * 3] = k.r; c[i * 3 + 1] = k.g; c[i * 3 + 2] = k.b; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; });
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); mat.color.setScalar(1.5);
    return new THREE.Mesh(BufferGeometryUtils.mergeBufferGeometries(geos, false), mat);
  })();
  group.add(lightMesh);

  // daylight shafts: soft additive beams from the canopy to the box platforms and from the glass roof of the elevated station
  const shaftMesh = (() => {
    const pos = [], idx = [], alpha = [];
    const beam = (x0, z0, x1, z1, y0, y1, w) => {
      const b = pos.length / 3;
      pos.push(x0 - w, y0, z0, x0 + w, y0, z0, x1 + w * 1.6, y1, z1, x1 - w * 1.6, y1, z1);
      alpha.push(0, 0, 0.0, 0.0);
      idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    };
    for (let i = 0; i < 8; i++) { const z = -58 - i * 8.5; beam(11.5 + (i % 2) * 2, z, 5.5 + (i % 3), z - 6, CY + 0.2, boxFloor + 0.2, 0.7); }
    const g = new THREE.BufferGeometry();
    // vertex alpha along the beam: strong at the top, fading at the bottom
    const a = new Float32Array(pos.length / 3); for (let i = 0; i < a.length; i += 4) { a[i] = 0.5; a[i + 1] = 0.5; a[i + 2] = 0.0; a[i + 3] = 0.0; }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('a', new THREE.BufferAttribute(a, 1));
    g.setIndex(idx);
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: 'attribute float a; varying float vA; void main() { vA = a; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'varying float vA; void main() { gl_FragColor = vec4(1.0, 0.86, 0.55, 1.0) * vA * 0.42; }',
    });
    const m = new THREE.Mesh(g, mat); m.renderOrder = 5; m.frustumCulled = false;
    return m;
  })();
  group.add(shaftMesh);

  // ═══ 5. the train (9 cars, teal and brass), its doors and the people: instanced, moved by update() ═════════════════════════════════════════════
  const carGeo = (() => {
    const L = DT.carLen, parts = [];
    const add = (w, h, d, x, y, z, color) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); parts.push(col(strip(g), color)); };
    add(2.8, 2.6, L, 0, 1.55, 0, TEAL);                          // body
    add(2.86, 0.1, L - 0.2, 0, 2.9, 0, 0xe8efee);                 // roof
    add(2.84, 0.16, L - 0.1, 0, 1.0, 0, BRASS);                   // brass waistline
    add(2.9, 0.78, L - 0.3, 0, 1.95, 0, 0x18262d);                // window band (dark glass)
    for (let i = 0; i < 3; i++) { const z = (i - 1) * (L / 3); add(2.9, 1.9, 0.9, 0, 1.35, z, 0x0a4e4b); }   // door recesses
    add(2.7, 0.3, L - 0.3, 0, 0.35, 0, 0x1b2226);                 // skirt
    const merged = BufferGeometryUtils.mergeBufferGeometries(parts, false);
    return merged;
  })();
  const carMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.35 });
  const cars = new THREE.InstancedMesh(carGeo, carMat, DT.trainCars);
  cars.frustumCulled = false;
  group.add(cars);
  const doorGeo = new THREE.PlaneGeometry(0.9, 1.7); doorGeo.rotateY(-Math.PI / 2);
  const doorMat = new THREE.MeshBasicMaterial({ color: 0xffe9b0, toneMapped: false, side: THREE.DoubleSide }); doorMat.color.setScalar(1.4);
  const doors = new THREE.InstancedMesh(doorGeo, doorMat, DT.trainCars * 3 * 2);   // 3 doors per car, both sides
  doors.frustumCulled = false;
  group.add(doors);
  // people
  const PEOPLE = [];
  const addP = (x, z, y, c) => PEOPLE.push({ x, z, y, c });
  const PC = [0xd92332, 0x0047ab, 0xffb259, 0xe8e4da, 0x0e7c59, 0x7aa6c9, 0xd6cbb8, 0x3a3f47];
  if (people) {
    let k = 0;
    for (let z = 84; z > 40; z -= 3.6) addP(TX + 3.0 + ((k * 0.37) % 1) * 0.9, z, 6.4, PC[k++ % PC.length]);                   // elevated platform
    for (let z = -62; z > -112; z -= 3.0) { addP(1.5 + ((k * 0.41) % 1) * 1.8, z, boxFloor + 0.2, PC[k++ % PC.length]); if (k % 2) addP(10 + ((k * 0.3) % 1) * 5, z - 1, boxFloor + 0.2, PC[k++ % PC.length]); }
    for (let z = -186; z > -236; z -= 2.8) { addP(1.5 + ((k * 0.37) % 1) * 1.8, z, deepFloor + 0.2, PC[k++ % PC.length]); if (k % 3) addP(10 + ((k * 0.3) % 1) * 5, z - 1, deepFloor + 0.2, PC[k++ % PC.length]); }
    for (let i = 0; i < 7; i++) { const t = i / 7; addP(-1.8 - (i % 2) * 0.6, sh0[0] + (sh1[0] - sh0[0]) * t, sh0[1] + (sh1[1] - sh0[1]) * t + 0.45, PC[k++ % PC.length]); }   // on the escalators
    for (let i = 0; i < 16; i++) addP(D + 1.5 + ((i * 0.57) % 1) * 11, -64 - ((i * 0.83) % 1) * 36, 0.3, PC[k++ % PC.length]);   // the square
    for (let i = 0; i < 10; i++) addP(1 + ((i * 0.57) % 1) * 14, -190 - ((i * 0.83) % 1) * 46, 0.3, PC[k++ % PC.length]);          // the plaza
    addP(liftX, liftZ, deepFloor + 0.5, PC[2]);
  }
  const pg = (() => {
    const t = new THREE.BoxGeometry(0.46, 0.7, 0.3); t.translate(0, 1.0, 0);
    const l = new THREE.BoxGeometry(0.34, 0.65, 0.24); l.translate(0, 0.33, 0);
    const h = new THREE.SphereGeometry(0.15, 6, 4); h.translate(0, 1.55, 0);
    return BufferGeometryUtils.mergeBufferGeometries([col(strip(t), 0xffffff), col(strip(l), 0x2e3440), col(strip(h), 0xe0b08a)], false);
  })();
  const folk = new THREE.InstancedMesh(pg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), Math.max(1, PEOPLE.length));
  folk.frustumCulled = false;
  const mat4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(1, 1, 1), p3 = new THREE.Vector3(), euler = new THREE.Euler(), cc = new THREE.Color();
  PEOPLE.forEach((p, i) => {
    mat4.compose(p3.set(p.x, p.y, p.z), q.setFromEuler(euler.set(0, ((i * 2.3) % 6.28), 0)), sc);
    folk.setMatrixAt(i, mat4); folk.setColorAt(i, cc.setHex(p.c));
  });
  folk.instanceMatrix.needsUpdate = true;
  if (folk.instanceColor) folk.instanceColor.needsUpdate = true;
  group.add(folk);

  // ── the timetable: the train's head position over one cycle (a smooth move between the three stops, a dwell at each) ─────────────────────────────
  const KEYS = [[0, 150], [8, 34], [14.5, 34], [26, -114], [32, -114], [43, -238], [49, -238], [58, -330], [62, -330]];
  const CYCLE = KEYS[KEYS.length - 1][0];
  function headZ(t) {
    for (let i = 0; i < KEYS.length - 1; i++) {
      const a = KEYS[i], b = KEYS[i + 1];
      if (t >= a[0] && t <= b[0]) return a[1] + (b[1] - a[1]) * sm((t - a[0]) / (b[0] - a[0]));
    }
    return KEYS[KEYS.length - 1][1];
  }
  let clock = 0;
  const dummy = new THREE.Object3D();
  const stopsZ = DT.stops.map((s) => s.z);
  /** Move the train and open its doors. `k` (0..1) is how fully the model is shown; `staticPose` freezes it at a stop (reduced motion). */
  function update(dt, staticPose) {
    if (staticPose) clock = 29.0;                    // standing in the box station, doors open
    else clock = (clock + dt) % CYCLE;
    const hz = headZ(clock);
    // how open are the doors: only while the head is within 0.3 m of a stop
    let open = 0;
    for (let s = 0; s < stopsZ.length; s++) open = Math.max(open, 1 - Math.min(1, Math.abs(hz - stopsZ[s]) / 0.35));
    const pitchOf = (z) => Math.atan(slopeAt(z));
    const L = DT.carLen + DT.carGap;
    let di = 0;
    for (let i = 0; i < DT.trainCars; i++) {
      const z = hz + DT.carLen / 2 + i * L;
      const y = railY(z);
      dummy.position.set(DT.trackX, y + 0.05, z);
      dummy.rotation.set(pitchOf(z), 0, 0);
      const vis = z < DT.zN - 3 && z > DT.zS + 3;
      dummy.scale.setScalar(vis ? 1 : 0.0001);
      dummy.updateMatrix();
      cars.setMatrixAt(i, dummy.matrix);
      for (let side = 0; side < 2; side++) for (let d = 0; d < 3; d++) {
        dummy.position.set(DT.trackX + (side ? 1.43 : -1.43), y + 1.4, z + (d - 1) * (DT.carLen / 3));
        dummy.rotation.set(pitchOf(z), 0, 0);
        dummy.scale.set(1, vis ? open : 0.0001, vis && open > 0.01 ? Math.max(0.05, open) : 0.0001);
        dummy.updateMatrix();
        doors.setMatrixAt(di++, dummy.matrix);
      }
    }
    cars.instanceMatrix.needsUpdate = true; doors.instanceMatrix.needsUpdate = true;
  }
  update(0, true);

  return { group, update, DT, railY };
}

/**
 * The same plot in 2026 (the hold): a six-lane highway, a plain footbridge over it with stairs only, a cramped concrete station with one stair,
 * bare ground, a chain-link fence and a few cars. Plain colours, one mesh. Dim on purpose.
 */
export function createTransitToday() {
  const group = new THREE.Group();
  group.position.set(DT.x - 40, 0, 0);
  group.visible = false;
  const P = [];
  const box = (x0, x1, y0, y1, z0, z1, color) => { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, Math.abs(z0 - z1)); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); P.push({ geo: g, color }); };
  box(-6, 78, -0.3, 0.08, 120, -250, 0x8a8576);                            // bare, packed ground
  box(18, 40, 0.0, 0.14, 120, -250, 0x4b4e52);                              // the highway: six lanes
  for (let z = 118; z > -250; z -= 8) { [24.7, 29.0, 33.3].forEach((x) => box(x - 0.08, x + 0.08, 0.14, 0.16, z, z - 3.6, 0xbdbdb4)); }
  for (let z = 112; z > -250; z -= 17) { const lane = [21.5, 26.5, 31.2, 36.4][((z / 17) | 0) & 3]; box(lane - 1, lane + 1, 0.14, 1.3, z, z - 4.3, [0x9a2b30, 0x6b7279, 0xb7b2a5, 0x3d556b][((z / 17) | 0) & 3]); }
  // the footbridge: one high span, stairs at each end, no lift, no roof
  box(14, 44, 5.2, 5.6, 6, 3.4, 0x7d7a72);
  for (let i = 0; i < 12; i++) { const h = 0.43 * (12 - i) + 0.2; box(14 - (i + 1) * 0.85, 14 - i * 0.85, 0, h, 6, 3.4, 0x8d8a82); box(44 + i * 0.85, 44 + (i + 1) * 0.85, 0, h, 6, 3.4, 0x8d8a82); }
  box(14, 44, 5.6, 6.6, 6, 5.9, 0x6a6760); box(14, 44, 5.6, 6.6, 3.5, 3.4, 0x6a6760);
  // the station: a squat concrete block with a single narrow stair, dim, no daylight
  box(46, 66, 0, 8, -120, -170, 0x77746c);
  box(46.4, 48.4, 0, 6.4, -120.1, -123.6, 0x2a2a2a);                        // the stair mouth
  box(46, 66, 8, 8.4, -118, -172, 0x5e5c57);
  // chain-link fence along the lot, and a few plain posts
  for (let z = 100; z > -230; z -= 6) box(60.8, 61, 0, 2.2, z, z - 0.2, 0x6f7377);
  box(60.8, 61, 2.1, 2.2, 100, -230, 0x6f7377); box(60.8, 61, 1.1, 1.14, 100, -230, 0x7e8387);
  const mesh = bakePlain(P, { roughness: 1 });
  mesh.material.side = THREE.DoubleSide;
  group.add(mesh);
  return { group };
}

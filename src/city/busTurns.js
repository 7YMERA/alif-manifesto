import * as THREE from 'three';
import { bakePlain } from './mergeStatic.js';

/**
 * Fix C: the infrastructure where a bus leaves the bus lane. At every exit / entry the feeder's rounded path (connections.js) crosses the motorbike lane
 * and the promenade; there the street gets a BUS GATE: a cobalt bus-only pocket that follows the bus's own curve, a raised table across the motorbike lane
 * and the promenade (so riders and walkers cross at the bus's speed), white stop lines on both sides and a bus-priority signal (a small "B" aspect)
 * on a pole. Buses never cross the car lanes: every exit is a left turn off the bus lane (the car lanes lie on the other side of it).
 * Two draw calls: one plain vertex-coloured mesh (pocket, table, lines, poles) and one textured mesh (the "B" signal faces).
 */
export function createBusTurns({ feeders, gates }) {
  const list = [];
  const COB = 0x0047ab, TABLE = 0x5a5e63, LINE = 0xf2f2ee, POLE = 0x2b2f35;
  const ribbon = (pts, w, y0, y1, color) => {   // a flat strip along `pts` ([x, z] list), thickness y0..y1
    const pos = [], idx = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      let dx = b[0] - a[0], dz = b[1] - a[1]; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
      const nx = -dz * w / 2, nz = dx * w / 2;
      pos.push(pts[i][0] + nx, y1, pts[i][1] + nz, pts[i][0] - nx, y1, pts[i][1] - nz, pts[i][0] + nx, y0, pts[i][1] + nz, pts[i][0] - nx, y0, pts[i][1] - nz);
      if (i) { const p = (i - 1) * 4, q = i * 4; idx.push(p, p + 1, q, p + 1, q + 1, q, p, q, p + 2, p + 2, q, q + 2, p + 1, p + 3, q + 1, p + 3, q + 3, q + 1); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx); g.computeVertexNormals();
    list.push({ geo: g, color });
  };
  const box = (x, y, z, w, h, d, ry, color) => { const g = new THREE.BoxGeometry(w, h, d); g.rotateY(ry); g.translate(x, y, z); list.push({ geo: g, color }); };
  const signs = [];
  gates.forEach((gt) => {
    const f = feeders.find((q) => q.id === gt.feeder);
    if (!f) return;
    // the part of the path within 15 m of the gate
    const near = f.pts.filter((p) => Math.hypot(p[0] - gt.at[0], p[1] - gt.at[1]) < 15);
    if (near.length < 4) return;
    const xy = near.map((p) => [p[0], p[1]]);
    ribbon(xy, 4.4, 0.18, 0.34, TABLE);                // the raised table (over the motorbike lane and the promenade)
    ribbon(xy, 3.3, 0.34, 0.352, COB);                 // the bus-only pocket
    // stop lines for the riders and walkers either side of the table, and the signal pole
    let best = 0, bd = 1e9;
    for (let i = 0; i < xy.length; i++) { const d = Math.hypot(xy[i][0] - gt.at[0], xy[i][1] - gt.at[1]); if (d < bd) { bd = d; best = i; } }
    const c = xy[best], a = xy[Math.max(0, best - 1)], b = xy[Math.min(xy.length - 1, best + 1)];
    let tx = b[0] - a[0], tz = b[1] - a[1]; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
    const ry = Math.atan2(tx, tz);
    [-1, 1].forEach((sd) => box(c[0] + tx * 3.6 * sd, 0.356, c[1] + tz * 3.6 * sd, 4.6, 0.012, 0.35, ry + Math.PI / 2, LINE));
    for (let k = -2; k <= 2; k++) box(c[0] + tx * 0.9 * k, 0.356, c[1] + tz * 0.9 * k, 0.36, 0.012, 3.2, ry + Math.PI / 2, LINE);   // zebra bars along the bus's path
    const px = c[0] - tz * 3.0, pz = c[1] + tx * 3.0;   // pole on the bus's left (-z of tangent rotated)
    box(px, 1.5, pz, 0.14, 3.0, 0.14, 0, POLE);
    box(px, 3.05, pz, 0.62, 0.62, 0.12, ry, 0x15181c);
    signs.push({ x: px - tx * 0.075, y: 3.05, z: pz - tz * 0.075, ry: ry + Math.PI });
  });
  const mesh = bakePlain(list, { roughness: 0.8 });
  mesh.material.side = THREE.DoubleSide;
  // the "B" aspect: one canvas texture shared by every signal face
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const g = cv.getContext('2d');
  g.fillStyle = '#15181c'; g.fillRect(0, 0, 64, 64);
  g.fillStyle = '#ffffff'; g.font = '800 46px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('B', 32, 36);
  const tex = new THREE.CanvasTexture(cv);
  const mat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  mat.color.setScalar(1.5);
  const geos = signs.map((s) => { const q = new THREE.PlaneGeometry(0.5, 0.5); q.rotateY(s.ry); q.translate(s.x, s.y, s.z); return q; });
  const signMesh = new THREE.Mesh(geos.length ? mergePlanes(geos) : new THREE.PlaneGeometry(0.01, 0.01), mat);
  const group = new THREE.Group();
  group.add(mesh, signMesh);
  return { group };
}

function mergePlanes(geos) {
  const pos = [], uv = [], idx = [];
  geos.forEach((g, k) => {
    const p = g.attributes.position, u = g.attributes.uv, base = k * 4;
    for (let i = 0; i < 4; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); uv.push(u.getX(i), u.getY(i)); }
    const ix = g.index.array; for (let i = 0; i < ix.length; i++) idx.push(ix[i] + base);
  });
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  out.setIndex(idx);
  return out;
}

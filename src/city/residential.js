import * as THREE from 'three';
import { RES, X } from './layout.js';
import { bikeIcon } from './busMotoLane.js';
import { streetHomePlacements, DOORS } from './homes.js';

/**
 * The residential street (no motorbike lane): 2 x 3.0 m car lanes at 30 km/h, a 2.2 m kerb-protected bike lane each side, 2.5 m
 * sidewalks, homes with their front doors on it. It runs along z at x = RES.x (layout.js), joined to the boulevard by a connector street
 * at z 112 and to the existing cross street at z -12. Where the connector meets the promenade the sidewalk and bike track run on over
 * it (a raised crossing) and the street's bike lanes join the bike track on a green patch.
 * One merged mesh for road, kerbs and lanes; paint is three instanced draws; trees and people are planted by the scene (instanced sets).
 */
export const RES_Z_TOP = RES.zN - RES.connector / 2;     // the street proper runs between the two cross streets' near edges
export const RES_Z_BOT = RES.zS + 11.5 / 2;

export function residentialParts({ g36, roadMat, sidewalkMat, plain }) {
  const KERB = 0xc9c6bf, BIKE = 0x053a1a;
  const slab = (x0, x1, z0, z1, y0, y1) => { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z0 - z1); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return g; };
  const mesh = (geo, mat, order = 0) => { const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; m.renderOrder = order; g36.add(m); };
  const cx = RES.x, zt = RES_Z_TOP, zb = RES_Z_BOT;
  const lane = (e0, e1) => [cx + e0, cx + e1];
  // carriageway (both car lanes), 30 km/h
  mesh(slab(cx - RES.car, cx + RES.car, zt, zb, 0, 0.12), roadMat, -10);
  [-1, 1].forEach((sd) => {
    const span = (a, b) => (sd > 0 ? lane(a, b) : lane(-b, -a));
    let [x0, x1] = span(RES.car, RES.car + RES.kerb);
    plain.push({ geo: slab(x0, x1, zt, zb, 0, 0.27), color: KERB });                                  // kerb between the car lane and the bike lane
    [x0, x1] = span(RES.car + RES.kerb, RES.car + RES.kerb + RES.bike);
    plain.push({ geo: slab(x0, x1, zt, zb, 0, 0.13), color: BIKE });                                  // protected bike lane
    [x0, x1] = span(RES.car + RES.kerb + RES.bike, RES.car + RES.kerb + RES.bike + RES.kerb2);
    plain.push({ geo: slab(x0, x1, zt, zb, 0, 0.27), color: KERB });                                  // kerb between the bike lane and the sidewalk
    [x0, x1] = span(RES.car + RES.kerb + RES.bike + RES.kerb2, RES.half);
    mesh(slab(x0, x1, zt, zb, 0, 0.24), sidewalkMat);                                                 // sidewalk (front doors open onto it)
  });
  // connector street to the boulevard (to the horizon on the far side, as the other cross streets), with a green bike lane on each edge
  const c0 = RES.zN + RES.connector / 2, c1 = RES.zN - RES.connector / 2;
  mesh(slab(X.walkIn, 470, c0, c1, 0, 0.12), roadMat, -10);
  [[c0, c0 - 2.2], [c1 + 2.2, c1]].forEach(([a, b]) => plain.push({ geo: slab(X.walkOut + 0.4, cx - RES.half, a, b, 0.115, 0.135), color: BIKE }));
  // raised crossing over the promenade: green patches carry each bike lane across the walking zone onto the bike track
  [[c0 - 0.3, c0 - 2.5], [c1 + 2.5, c1 + 0.3]].forEach(([a, b]) => plain.push({ geo: slab(X.bikeOut - 0.1, X.walkOut + 0.4, a, b, 0.2, 0.28), color: BIKE }));
  // front doors, on the street side of every home (plain pieces, so they cost no extra draw)
  streetHomePlacements().forEach((h, i) => {
    const d = slab(h.x - h.side * (3.8 + 0.1) - 0.06, h.x - h.side * (3.8 + 0.1) + 0.06, h.z + 0.55, h.z - 0.55, 0, 2.1);
    plain.push({ geo: d, color: DOORS[(i * 5) % DOORS.length] });
  });

  // ---- paint: "30" and bicycle symbols on one atlas, ONE mesh (static quads), plus the centre dashes from the atlas's white corner -----------
  const W = 1024, H = 512;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.anisotropy = 8; tex.encoding = THREE.sRGBEncoding;
  const draw = () => {
    g.clearRect(0, 0, W, H);
    g.fillStyle = '#ffffff'; g.strokeStyle = '#ffffff';
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 360px "Bricolage Grotesque", Arial, sans-serif';
    g.fillText('30', 256, 270);
    g.save(); g.translate(512, 0); bikeIcon(g, 512, 512); g.restore();
    g.fillRect(W - 24, 0, 24, 24);
    tex.needsUpdate = true;
  };
  draw();
  if (document.fonts && document.fonts.load) document.fonts.load('800 100px "Bricolage Grotesque"').then(draw).catch(() => {});
  const pos = [], uv = [], idx = [];
  const quad = (x, z, w, h, spin, u0, v0, u1, v1, y) => {          // a flat w x h quad centred at (x, z); `spin` is 0 or PI (text reads along the direction of travel)
    const hw = w / 2, hh = h / 2, k = spin ? -1 : 1, n = pos.length / 3;
    // corners (left-top, right-top, right-bottom, left-bottom): texture-up points to -z when spin = 0
    [[-hw, -hh, u0, v1], [hw, -hh, u1, v1], [hw, hh, u1, v0], [-hw, hh, u0, v0]].forEach(([cx_, cz_, u, v]) => { pos.push(x + k * cx_, y, z + k * cz_); uv.push(u, v); });
    idx.push(n, n + 2, n + 1, n, n + 3, n + 2);
  };
  for (let z = 98; z > 0; z -= 30) [-1, 1].forEach((sd) => quad(cx + sd * 1.5, z, 1.9, 1.9, sd < 0 ? 0 : Math.PI, 0, 0, 0.5, 1, 0.13));   // -z traffic keeps to the -x lane (keep left)
  for (let z = 96; z > 0; z -= 16) [-1, 1].forEach((sd) => quad(cx + sd * RES.bikeC, z, 1.1, 1.1, sd < 0 ? 0 : Math.PI, 0.5, 0, 1, 1, 0.14));
  for (let z = RES_Z_TOP - 2; z > RES_Z_BOT + 2; z -= 4) quad(cx, z, 0.14, 1.8, 0, 0.985, 0.965, 0.995, 0.99, 0.13);
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  pg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  pg.setIndex(idx); pg.computeVertexNormals();
  if (pg.attributes.normal.getY(0) < 0) { for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; } pg.setIndex(idx); pg.computeVertexNormals(); }
  const paint = new THREE.Mesh(pg, new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  paint.renderOrder = 3; paint.frustumCulled = false;
  return { paint };
}

/** Tree positions along both sidewalks (x, z): every 14 m, between the doors. */
export function residentialTrees() {
  const out = [];
  for (let z = 100; z > 0; z -= 14) [-1, 1].forEach((sd) => out.push({ x: RES.x + sd * (RES.half - 0.9), z: z - (sd > 0 ? 7 : 0) }));
  return out;
}

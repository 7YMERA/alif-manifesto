import * as THREE from 'three';
import { VIADUCT_X } from './layout.js';
import { bakePlain } from './mergeStatic.js';

/**
 * "Under the line": the land beneath the elevated LRT, between the boulevard promenade (x 24.3) and the Goal 2 plaza (x 34.9),
 * z UL.zTop .. UL.zBot, centred on the existing station canopy at z -102. Pure geometry; the scene flips the two groups with underFactor.
 *   2036 (g36): bike track (joined to the promenade track at both ends and at the cross street), a paved walkway with the pier colonnade
 *               wrapped in planters, a concourse with a glass lift and an escalator down from the station, kiosks, benches, wayfinding totems,
 *               warm LED strips under the beam, a raised crossing over the z -96 cross street and a feeder bus stop at the station's foot.
 *   2026 (g26): gravel, chain-link fence, weeds, three parked cars and a plain staircase.
 * Draw calls: g36 = plain (vertex colours) + paving + LED + glass; g26 = plain + fence mesh.
 */
export const UL = {
  zTop: -34, zBot: -152, station: -102,
  bikeIn: 25.0, bikeOut: 28.0, walkIn: 28.3, walkOut: 34.8,
  crossZ0: -90.25, crossZ1: -101.75,           // the cross street at z -96
  stopX: 40.5, stopZ: -102.6                   // feeder bus stop on the south kerb of the cross street
};
UL.bikeC = (UL.bikeIn + UL.bikeOut) / 2;
const PIERS = [-44, -68, -92, -116, -140];   // viaduct piers (every 24 m) inside the stretch

const BIKE = 0x053a1a, STRIP = 0x8d7f6e, KERB = 0xc9c6bf, SOIL = 0x2a1c10, HEDGE = 0x0c3f16;

function slab(x0, x1, z0, z1, y0, y1) {   // z0 > z1
  const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z0 - z1);
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  return g;
}
function dropBottom(g) { const ix = Array.from(g.index.array); ix.splice(18, 6); g.setIndex(ix); return g; }

export function createUnderLine({ surfaces }) {
  const g36 = new THREE.Group(), g26 = new THREE.Group();
  const p36 = [], p26 = [], paving = [], glass = [], led = [];
  const box = (list, x0, x1, z0, z1, y0, y1, color) => list.push({ geo: dropBottom(slab(x0, x1, z0, z1, y0, y1)), color });
  const { zTop, zBot } = UL;
  const cz0 = UL.crossZ0, cz1 = UL.crossZ1;
  const runs = [[zTop, cz0], [cz1, zBot]];                 // the stretch minus the cross street

  // ---- 2036 --------------------------------------------------------------------------------------------------------------------
  runs.forEach(([a, b]) => {
    box(p36, 24.3, 24.9, a, b, 0, 0.26, KERB);                                 // planted edge beside the promenade
    box(p36, 24.45, 24.75, a, b, 0.26, 0.8, HEDGE);
    box(p36, UL.bikeIn, UL.bikeOut, a, b, 0, 0.14, BIKE);                      // two-way bike track
    box(p36, UL.bikeOut, UL.walkIn, a, b, 0, 0.2, STRIP);                      // tactile strip
    paving.push(dropBottom(slab(UL.walkIn, UL.walkOut, a, b, 0, 0.22)));       // walkway (paving texture)
  });
  // raised crossing over the cross street: track and walkway run on at +0.08 m
  box(p36, UL.bikeIn, UL.bikeOut, cz0 + 0.3, cz1 - 0.3, 0, 0.2, BIKE);
  paving.push(dropBottom(slab(UL.bikeOut, UL.walkOut, cz0 + 0.3, cz1 - 0.3, 0, 0.22)));
  for (let z = cz0 - 0.3; z > cz1 + 0.3; z -= 1.0) box(p36, 29.0, 34.0, z, z - 0.5, 0.22, 0.235, 0xf2f2ee);   // zebra bars (parallel to the traffic)
  // dashed centre line of the track (plain pieces, so the markings cost no extra draw)
  runs.forEach(([a, b]) => { for (let z = a - 2; z > b + 2; z -= 4) box(p36, UL.bikeC - 0.07, UL.bikeC + 0.07, z, z - 1.8, 0.14, 0.152, 0xf2f2ee); });
  // links to the promenade bike track (x 16.8..19.8): green patch for the bikes + paving for walkers, at both ends and each side of the cross street
  [[zTop, zTop - 3.6], [cz0 + 3.9, cz0 + 0.3], [cz1 - 0.3, cz1 - 3.9], [zBot + 3.6, zBot]].forEach(([a, b]) => {
    box(p36, 19.7, UL.bikeIn + 0.1, a, b, 0, 0.14, BIKE);
    paving.push(dropBottom(slab(UL.bikeIn - 0.2, UL.walkIn, a - 0.2, b + 0.2, 0, 0.2)));
  });

  // pier colonnade: planter ring and vines on every pier, hanging planters from the beam
  const ringGeo = new THREE.CylinderGeometry(1.0, 1.05, 3.4, 10); ringGeo.translate(0, 1.7, 0);
  const crownGeo = new THREE.CylinderGeometry(0.95, 1.0, 3.2, 10); crownGeo.translate(0, 5.0, 0);
  const potGeo = new THREE.BoxGeometry(2.3, 0.45, 2.3); potGeo.translate(0, 0.22, 0);
  const potTop = new THREE.BoxGeometry(2.0, 0.22, 2.0); potTop.translate(0, 0.56, 0);
  PIERS.forEach((z) => {
    if (Math.abs(z + 64) < 6) return;   // the Bike & Ride hub stands round the pier at z -68
    const m = new THREE.Matrix4().makeTranslation(VIADUCT_X, 0, z);
    p36.push({ geo: potGeo.clone().applyMatrix4(m), color: 0x6b4a32 });
    p36.push({ geo: potTop.clone().applyMatrix4(m), color: 0x2e6a2a });
    p36.push({ geo: ringGeo.clone().applyMatrix4(m), color: 0x2f8a3c });
    p36.push({ geo: crownGeo.clone().applyMatrix4(m), color: 0x3fa04c });
  });
  const hang = new THREE.BoxGeometry(0.7, 0.28, 0.4); hang.translate(0, 6.7, 0);
  const hangLeaf = new THREE.IcosahedronGeometry(0.3, 0); hangLeaf.scale(1.3, 0.8, 0.9); hangLeaf.translate(0, 6.98, 0);
  const vine = new THREE.BoxGeometry(0.05, 1.0, 0.05); vine.translate(0, 7.2, 0);
  for (let z = zTop - 6; z > zBot; z -= 12) {
    if (z < cz0 + 3 && z > cz1 - 3) continue;
    [30.3, 34.9].forEach((x, k) => {
      const m = new THREE.Matrix4().makeTranslation(x, 0, z + k * 3);
      p36.push({ geo: hang.clone().applyMatrix4(m), color: 0x6b4a32 });
      p36.push({ geo: hangLeaf.clone().applyMatrix4(m), color: 0x3fa04c });
      p36.push({ geo: vine.clone().applyMatrix4(m), color: 0x2f8a3c });
    });
  }

  // benches (west edge of the walkway), wayfinding totems (cobalt, with a white pictogram strip), kiosks (east edge, between piers)
  const seat = new THREE.BoxGeometry(0.55, 0.08, 1.9); seat.translate(0, 0.52, 0);
  const back = new THREE.BoxGeometry(0.08, 0.5, 1.9); back.translate(-0.24, 0.8, 0);
  const leg = new THREE.BoxGeometry(0.5, 0.3, 1.5); leg.translate(0, 0.36, 0);
  [-56, -80, -126, -146].forEach((z) => {
    const m = new THREE.Matrix4().makeTranslation(29.1, 0.22, z);
    [[seat, 0x8a5a33], [back, 0x8a5a33], [leg, 0x3a3d42]].forEach(([g, c]) => p36.push({ geo: g.clone().applyMatrix4(m), color: c }));
  });
  const totem = new THREE.BoxGeometry(0.5, 2.5, 0.35); totem.translate(0, 1.25, 0);
  const totemFace = new THREE.BoxGeometry(0.34, 0.34, 0.37); totemFace.translate(0, 2.0, 0);
  const totemFace2 = totemFace.clone().translate(0, -0.55, 0);
  [-50, -86, -109, -134].forEach((z) => {
    const m = new THREE.Matrix4().makeTranslation(31.1, 0.22, z);
    [[totem, 0x0047ab], [totemFace, 0xf2f2ee], [totemFace2, 0xffb259]].forEach(([g, c]) => p36.push({ geo: g.clone().applyMatrix4(m), color: c }));
  });
  const kBody = new THREE.BoxGeometry(1.5, 2.4, 2.7); kBody.translate(0, 1.2, 0);
  const kFront = new THREE.BoxGeometry(0.06, 1.0, 2.1); kFront.translate(-0.78, 1.4, 0);
  const kAwn = new THREE.BoxGeometry(1.2, 0.08, 2.9); kAwn.translate(-1.05, 2.3, 0);
  const kCols = [0xffb259, 0x0e7c59, 0xd92332, 0x0047ab];
  [-56, -78, -128, -148].forEach((z, i) => {
    const m = new THREE.Matrix4().makeTranslation(34.0, 0.22, z);
    [[kBody, 0xe9d6b8], [kFront, 0xfff0c8], [kAwn, kCols[i % 4]]].forEach(([g, c]) => p36.push({ geo: g.clone().applyMatrix4(m), color: c }));
  });

  // station foot: concourse (roof, back wall, ticket gates), glass lift shaft, escalator down from the platform beam
  {
    const zc0 = -104.8, zc1 = -112.8;
    box(p36, 31.6, 34.8, zc0, zc1, 0.22, 0.3, 0xe8e4da);                       // concourse floor edge
    box(p36, 31.6, 34.8, zc0, zc1, 3.1, 3.35, 0xeaf0f6);                       // roof
    box(p36, 34.55, 34.8, zc0, zc1, 0.3, 3.1, 0xb98a5a);                       // back wall (timber)
    [zc0 - 0.1, zc1 + 0.1].forEach((z) => box(p36, 31.6, 31.8, z + 0.1, z - 0.1, 0.3, 3.1, 0x3a3d42));   // posts
    box(p36, 32.4, 33.0, zc0 - 2.2, zc0 - 2.8, 0.3, 1.1, 0x0047ab);          // ticket gates
    box(p36, 32.4, 33.0, zc0 - 4.2, zc0 - 4.8, 0.3, 1.1, 0x0047ab);
    // lift shaft (frame in plain, glass separately): x 32.1..33.7, z -104.0..-102.4, up to the beam underside
    const sx0 = 32.1, sx1 = 33.7, sz0 = -102.4, sz1 = -104.0, top = 7.75;
    [[sx0, sz0], [sx1, sz0], [sx0, sz1], [sx1, sz1]].forEach(([x, z]) => box(p36, x - 0.05, x + 0.05, z + 0.05, z - 0.05, 0.22, top, 0x3a3d42));
    box(p36, sx0, sx1, sz0, sz1, top - 0.1, top, 0x3a3d42);
    box(p36, sx0 + 0.1, sx1 - 0.1, sz0 - 0.1, sz1 + 0.1, 0.22, 0.3, 0x3a3d42);
    const lift = new THREE.BoxGeometry(1.2, 2.2, 1.2); lift.translate((sx0 + sx1) / 2, 1.4 + 2.2 / 2 + 2.0, (sz0 + sz1) / 2);   // the cabin, part-way up
    p36.push({ geo: lift, color: 0xe8e4da });
    glass.push(slab(sx0, sx1, sz0, sz1, 0.3, top - 0.1));
    glass.push(slab(31.62, 31.78, zc0 - 0.2, zc1 + 0.2, 0.3, 3.1));          // concourse glass front
    // escalator: a 38 degree ramp with side balustrades from z -118.5 (ground) up to the beam at z -108.5 (x 33.8..35.0)
    const run = 10.0, rise = 7.7, len = Math.hypot(run, rise), ang = Math.atan2(rise, run);
    const m4 = new THREE.Matrix4().compose(new THREE.Vector3(34.4, rise / 2 + 0.2, -113.5), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -ang), new THREE.Vector3(1, 1, 1));   // the ramp rises towards +z (the platform end)
    p36.push({ geo: new THREE.BoxGeometry(1.1, 0.3, len).applyMatrix4(m4), color: 0x555a60 });
    [-0.6, 0.6].forEach((dx) => p36.push({ geo: new THREE.BoxGeometry(0.08, 0.9, len).translate(dx, 0.5, 0).applyMatrix4(m4), color: 0xcfd3d8 }));
    // canopy over the landing at the foot of the escalator
    box(p36, 33.6, 35.2, -118.0, -121.0, 2.6, 2.75, 0x0047ab);
  }

  // feeder bus stop on the south kerb of the cross street: shelter, bench, cobalt sign, raised kerb (the bus itself is an instance added by the scene)
  {
    const sx = UL.stopX, sz = UL.stopZ;
    box(p36, sx - 3.2, sx + 3.2, cz1, cz1 - 2.0, 0, 0.24, KERB);                // waiting platform
    box(p36, sx - 3.0, sx + 3.0, cz1 - 1.9, cz1 - 2.0, 0.24, 2.6, 0x9fd8e6);   // glass back panel (plain tint)
    box(p36, sx - 3.2, sx + 3.2, cz1 - 0.1, cz1 - 2.1, 2.6, 2.75, 0x0047ab);   // roof
    [-3.0, 3.0].forEach((dx) => box(p36, sx + dx - 0.05, sx + dx + 0.05, cz1 - 0.2, cz1 - 0.3, 0.24, 2.6, 0x3a3d42));
    box(p36, sx - 1.3, sx + 1.3, cz1 - 1.5, cz1 - 1.9, 0.24, 0.5, 0x8a5a33);   // bench
    box(p36, sx + 3.4, sx + 3.55, cz1 - 0.3, cz1 - 0.45, 0.24, 3.0, 0x3a3d42); // sign post
    box(p36, sx + 3.0, sx + 3.95, cz1 - 0.28, cz1 - 0.47, 2.7, 3.4, 0x0047ab); // sign
    box(p36, UL.walkOut, sx - 3.2, cz1 - 0.3, cz1 - 2.0, 0, 0.2, 0xd6cbb8);   // path from the walkway to the stop
    // raised zebra from the walkway to the stop
    for (let x = UL.walkOut + 0.4; x < sx - 3.4; x += 0.9) box(p36, x, x + 0.45, cz1 - 0.1, cz1 - 2.0, 0.2, 0.215, 0xf2f2ee);
  }

  // LED strips under the beam (emissive basic material, no real lights) and amber lamp blocks along the walkway
  [VIADUCT_X - 2.35, VIADUCT_X + 2.35, VIADUCT_X - 0.9, VIADUCT_X + 0.9].forEach((x) => led.push(slab(x - 0.07, x + 0.07, zTop + 2, zBot - 2, 7.7, 7.78)));
  for (let z = zTop - 4; z > zBot; z -= 12) led.push(slab(UL.walkIn - 0.1, UL.walkIn + 0.3, z + 0.12, z - 0.12, 3.6, 3.7));

  // 2036 meshes
  const plainMesh36 = bakePlain(p36);
  g36.add(plainMesh36);
  const pavingMat = new THREE.MeshStandardMaterial({ color: 0xd6cbb8, roughness: 0.88 });
  if (surfaces) surfaces.use('paving', pavingMat, 3.0, (m) => { m.color.setHex(0xd6cbb8).multiplyScalar(1.5); });
  const pavingMesh = new THREE.Mesh(mergeGeos(paving), pavingMat);
  pavingMesh.receiveShadow = true; g36.add(pavingMesh);
  const ledMat = new THREE.MeshBasicMaterial({ color: 0xffd28a, toneMapped: false });
  ledMat.color.multiplyScalar(1.8);
  const ledMesh = new THREE.Mesh(mergeGeos(led), ledMat); g36.add(ledMesh);
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x9fd8e6, roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.32, depthWrite: false });
  const glassMesh = new THREE.Mesh(mergeGeos(glass), glassMat); glassMesh.renderOrder = 4; g36.add(glassMesh);
  const fx = [ledMesh, glassMesh];   // the two small effect meshes: the scene shows them while the stage plays (draw-call budget at later stages)

  // ---- 2026 --------------------------------------------------------------------------------------------------------------------
  box(p26, 24.9, UL.walkOut, zTop, zBot, 0, 0.05, 0x8c8479);                    // gravel and dirt
  box(p26, 25.6, 27.4, zTop - 20, zTop - 40, 0.05, 0.07, 0x6e665b);
  box(p26, 30.2, 33.2, zBot + 30, zBot + 52, 0.05, 0.07, 0x5f594f);
  // fence posts and rails (the mesh itself is one alpha-tested plane below), with gaps
  const fz = []; for (let z = zTop; z > zBot - 0.1; z -= 3) fz.push(z);
  fz.forEach((z) => { if (z > cz0 + 0.5 || z < cz1 - 0.5) box(p26, 24.55, 24.65, z + 0.05, z - 0.05, 0.05, 2.0, 0x6d7278); });
  runs.forEach(([a, b]) => { box(p26, 24.55, 24.65, a, b, 1.95, 2.0, 0x6d7278); box(p26, 24.55, 24.65, a, b, 0.05, 0.1, 0x6d7278); });
  // weeds
  const weed = new THREE.ConeGeometry(0.35, 0.9, 5); weed.translate(0, 0.45, 0);
  for (let i = 0; i < 18; i++) {
    const z = zTop - 4 - ((i * 37) % 112), x = 25.4 + ((i * 53) % 90) / 10;
    if (z < cz0 + 1 && z > cz1 - 1) continue;
    p26.push({ geo: weed.clone().translate(x, 0.05, z), color: i % 2 ? 0x6f7f3a : 0x55662f });
  }
  // three parked cars (body and cabin boxes)
  [[30.0, -80, 0x7d8896], [29.4, -122, 0x8a3b32], [30.6, -134, 0xb8b2a2]].forEach(([x, z, col]) => {
    box(p26, x - 0.9, x + 0.9, z + 2.1, z - 2.1, 0.25, 1.0, col);
    box(p26, x - 0.8, x + 0.8, z + 1.0, z - 1.2, 1.0, 1.55, 0x2d3338);
    [[-0.85, 1.3], [0.85, 1.3], [-0.85, -1.3], [0.85, -1.3]].forEach(([dx, dz]) => box(p26, x + dx - 0.1, x + dx + 0.1, z + dz + 0.3, z + dz - 0.3, 0.05, 0.5, 0x15181b));
  });
  // the plain staircase at the station foot
  {
    const run = 10.0, rise = 7.7, len = Math.hypot(run, rise), ang = Math.atan2(rise, run);
    const m4 = new THREE.Matrix4().compose(new THREE.Vector3(34.4, rise / 2 + 0.1, -113.5), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -ang), new THREE.Vector3(1, 1, 1));
    p26.push({ geo: new THREE.BoxGeometry(1.4, 0.25, len).applyMatrix4(m4), color: 0x9a978f });
    [-0.7, 0.7].forEach((dx) => p26.push({ geo: new THREE.BoxGeometry(0.07, 0.9, len).translate(dx, 0.5, 0).applyMatrix4(m4), color: 0x6d7278 }));
  }
  g26.add(bakePlain(p26));
  g26.add(makeFence(fz, runs));

  function makeFence(zs, rs) {
    const W = 128, c = document.createElement('canvas'); c.width = c.height = W;
    const g = c.getContext('2d');
    g.strokeStyle = '#c9ced4'; g.lineWidth = 5;
    for (let i = -W; i < W * 2; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + W, W); g.stroke(); g.beginPath(); g.moveTo(i + W, 0); g.lineTo(i, W); g.stroke(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping;
    const geos = rs.map(([a, b]) => {
      const pg = new THREE.PlaneGeometry(a - b, 1.85); pg.rotateY(Math.PI / 2); pg.translate(24.6, 1.0, (a + b) / 2);
      const uv = pg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (a - b) / 1.2, uv.getY(i) * 1.5);
      return pg;
    });
    const m = new THREE.Mesh(mergeGeos(geos), new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, color: 0xb9bec4 }));
    return m;
  }

  g36.visible = false; g26.visible = true;
  return { g36, g26, setFx: (on) => { for (let i = 0; i < fx.length; i++) fx[i].visible = on; } };
}

function mergeGeos(list) {
  // minimal merge of position/normal/uv (non-indexed) so a list of boxes is ONE draw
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

import { mergeStaticGroup, bakePlain } from './mergeStatic.js';
import * as THREE from 'three';
import { CROSS, X, STOPS, BIKE_OFF, TUNNEL_Z0, TUNNEL_Z1, stopZones, motoCentre, bikeCentre } from './layout.js';

/**
 * Fix 2 in 3D: the centre bus lanes become a walled "BAS & MOTOSIKAL" lane (low concrete kerbs,
 * cobalt reflector posts, painted road text), plus raised at-grade pedestrian crossings that replace
 * the overhead jejantas bridges. Everything is built once; setFactor() only touches scale/opacity.
 */

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// Dimensions all come from CROSS / X in layout.js (the leftmost lane of each direction is the bus + motorbike lane).
export const LANE_Z_MAX = 60;
export const LANE_Z_MIN = -240;
export const CROSS_STREETS = [-12, -96, -182];
export const RAISED_CROSSINGS = [-96];   // the zebra sits over the underpass roof, at the z -96 junction

function segments(gaps) {
  const sorted = gaps.slice().sort((a, b) => b[0] - a[0]);   // [centre, half]
  const segs = [];
  let top = LANE_Z_MAX;
  sorted.forEach(([c, h]) => {
    segs.push([top, c + h]);
    top = c - h;
  });
  segs.push([top, LANE_Z_MIN]);
  return segs.filter(([a, b]) => a - b > 1);
}

/** A road-text decal: `lines` are [text, px, y] rows, drawn white on a transparent canvas; `icon` draws a pictogram on top. */
export function makeDecal(lines, icon, w = 512, h = 1024) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 8;
  tex.encoding = THREE.sRGBEncoding;
  const draw = () => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#ffffff'; g.strokeStyle = '#ffffff';
    if (icon) icon(g, w, h);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    lines.forEach(([text, px, y]) => { g.font = `800 ${px}px "Bricolage Grotesque", Arial, sans-serif`; g.fillText(text, w / 2, y); });
    tex.needsUpdate = true;
  };
  draw();
  if (document.fonts && document.fonts.load) document.fonts.load('800 100px "Bricolage Grotesque"').then(draw).catch(() => {});
  return tex;
}
const busIcon = (g) => {
  g.save(); g.translate(0, 70);
  g.fillRect(110, 60, 290, 120);
  g.clearRect(126, 76, 54, 46); g.clearRect(192, 76, 54, 46); g.clearRect(258, 76, 54, 46); g.clearRect(324, 76, 60, 46);
  g.beginPath(); g.arc(170, 186, 26, 0, Math.PI * 2); g.arc(350, 186, 26, 0, Math.PI * 2); g.fill();
  g.restore();
};
export const bikeIcon = (g, w, h) => {      // a bicycle with a rider, drawn upright on the canvas
  g.save(); g.translate(w / 2, h / 2); g.lineWidth = 26; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); g.arc(-120, 150, 90, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.arc(120, 150, 90, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.moveTo(-120, 150); g.lineTo(-30, 20); g.lineTo(80, 20); g.lineTo(120, 150); g.moveTo(-30, 20); g.lineTo(30, 150); g.lineTo(-120, 150); g.moveTo(80, 20); g.lineTo(70, -40); g.lineTo(110, -50); g.stroke();
  g.beginPath(); g.arc(-10, -140, 36, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.moveTo(-10, -100); g.lineTo(-30, 20); g.moveTo(-10, -90); g.lineTo(80, -40); g.stroke();
  g.restore();
};

export function createBusMotoLane() {
  const group = new THREE.Group();
  group.position.y = 0.12;                                  // road surface

  const gaps = CROSS_STREETS.map((z) => [z, 6.5]);
  const segs = segments(gaps);
  const bayGaps = STOPS.map((z) => [z, CROSS.bayLength / 2 + CROSS.bayTaper]).concat([[(TUNNEL_Z0 + TUNNEL_Z1) / 2, (TUNNEL_Z0 - TUNNEL_Z1) / 2]]).concat(gaps);
  const segs2 = segments(bayGaps);                          // the low kerb stops at every bay and over the underpass

  // ---- kerbs -----------------------------------------------------------------------------
  const kerbMat = new THREE.MeshStandardMaterial({ color: 0xc9c6bf, roughness: 0.9 });
  const kerbs = new THREE.Group();
  group.add(kerbs);
  const addKerb = (x, w, h, list) => list.forEach(([a, b]) => {
    const geo = new THREE.BoxGeometry(w, h, a - b);
    geo.translate(0, h / 2, 0);
    const m = new THREE.Mesh(geo, kerbMat);
    m.position.set(x, 0, (a + b) / 2);
    m.receiveShadow = true;
    kerbs.add(m);
  });
  [[-X.kerbC, CROSS.kerb, 0.32, segs], [X.kerbC, CROSS.kerb, 0.32, segs], [0, CROSS.median, 0.32, segs],
   [-X.kerb2C, CROSS.kerb2, 0.16, segs2], [X.kerb2C, CROSS.kerb2, 0.16, segs2]].forEach(([x, w, h, list]) => addKerb(x, w, h, list));

  // short bollards on the low kerb between the bus and motorbike lanes (the car-lane kerb carries the noise wall instead of posts)
  const bolPos = [];
  segs2.forEach(([a, b]) => { for (let z = Math.floor(a / 5) * 5; z >= b + 0.5; z -= 5) { if (z > a - 0.5) continue; bolPos.push(-X.kerb2C, z, X.kerb2C, z); } });
  const bolMat = new THREE.MeshStandardMaterial({ color: 0xf2f0e8, roughness: 0.5, emissive: 0x555248, emissiveIntensity: 0.3 });
  const mkPosts = (list, w, hh, y0, mat) => {
    const geo = new THREE.BoxGeometry(w, hh, w); geo.translate(0, y0 + hh / 2, 0);
    const im = new THREE.InstancedMesh(geo, mat, list.length / 2);
    const pm = new THREE.Matrix4();
    for (let i = 0; i < list.length / 2; i++) { pm.makeTranslation(list[i * 2], 0, list[i * 2 + 1]); im.setMatrixAt(i, pm); }
    im.instanceMatrix.needsUpdate = true;
    kerbs.add(im);
  };
  mkPosts(bolPos, 0.1, 0.5, 0.16, bolMat);
  mergeStaticGroup(kerbs);                                  // the ~30 kerb boxes become one draw call


  // ---- the green noise wall: a 1.2 m planter on the car-lane kerb (2036): concrete body with pilasters, dense shrubs and creepers spilling over.
  // Segments stop at the cross streets. One vertex-coloured draw; it grows with the kerbs.
  const wall = new THREE.Group();
  group.add(wall);
  {
    const lin = (hex) => { const c = new THREE.Color(hex); c.convertSRGBToLinear(); return c.getHex(); };   // three 0.128 reads vertex colours as linear
    const list = [];
    const bx = (x0, x1, z0, z1, y0, y1, color) => {   // z0 > z1
      const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z0 - z1);
      g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
      const ix = Array.from(g.index.array); ix.splice(18, 6); g.setIndex(ix);
      list.push({ geo: g, color: lin(color) });
    };
    const greens = [0x2f8a47, 0x1f6e3a, 0x4a9d4f, 0x2a7d44, 0x5aa85a];
    const half = CROSS.kerb / 2;
    [-1, 1].forEach((sd) => segs.forEach(([a, b]) => {
      const x0 = sd * X.kerbC - half + 0.08, x1 = sd * X.kerbC + half - 0.08;
      bx(x0, x1, a, b, 0.2, 0.82, 0xc9c6bf);                                 // planter body
      bx(x0 - 0.03, x1 + 0.03, a, b, 0.82, 0.9, 0xa8a49b);                   // coping
      for (let z = a - 3; z > b + 0.4; z -= 6) bx(x0 - 0.05, x1 + 0.05, z + 0.12, z - 0.12, 0.2, 0.84, 0x9b978e);   // pilasters every 6 m
      let k = 0;
      for (let z = a - 1.2; z > b + 0.3; z -= 2.4, k++) {                    // shrubs: a lumpy hedge, 0.5 to 0.85 m high above the coping
        const h = 0.5 + ((k * 37) % 7) * 0.05, w = 0.78 + ((k * 13) % 3) * 0.06;
        bx(sd * X.kerbC - w / 2, sd * X.kerbC + w / 2, z + 1.25, z - 1.25, 0.88, 0.88 + h, greens[k % 5]);
        if (k % 2 === 0) {
          bx(sd * X.kerbC - 0.3, sd * X.kerbC + 0.3, z + 0.7, z - 0.7, 0.88 + h, 0.88 + h + 0.22, greens[(k + 2) % 5]);   // taller tuft
          const e = (k % 4 ? 1 : -1);                                        // creepers hanging over one face, then the other
          bx(sd * X.kerbC + e * (half - 0.02), sd * X.kerbC + e * (half + 0.08), z + 0.5, z - 0.5, 0.5, 0.95, greens[(k + 1) % 4]);
        }
      }
    }));
    const m = bakePlain(list, { roughness: 0.9 });
    m.castShadow = false;
    wall.add(m);
  }

  // ---- road text and symbols ---------------------------------------------------------------
  const decalMats = {};
  const dmat = (key, tex) => (decalMats[key] = new THREE.MeshBasicMaterial({
    map: tex, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4
  }));
  const busM = dmat('bus', makeDecal([['BAS', 190, 470], ['SAHAJA', 112, 640]], busIcon));
  const motoM = dmat('moto', makeDecal([['MOTOSIKAL', 98, 600], ['50', 220, 800]], (g) => {
    g.lineWidth = 20; g.lineCap = 'round';
    g.beginPath(); g.arc(150, 330, 60, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.arc(360, 330, 60, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.moveTo(150, 330); g.lineTo(230, 250); g.lineTo(300, 250); g.lineTo(360, 330); g.moveTo(300, 250); g.lineTo(290, 190); g.lineTo(330, 180); g.stroke();
    g.beginPath(); g.arc(240, 180, 26, 0, Math.PI * 2); g.fill();
  }));
  const bikeM = dmat('bike', makeDecal([], bikeIcon, 512, 512));
  const thirtyM = dmat('thirty', makeDecal([['30', 360, 400]], null, 512, 512));
  const giveM = dmat('give', makeDecal([], (g, w, h) => {      // "bikes give way": a row of white shark-teeth triangles, tips up
    for (let k = 0; k < 6; k++) { const cx = 42 + k * 86; g.beginPath(); g.moveTo(cx - 36, 230); g.lineTo(cx + 36, 230); g.lineTo(cx, 120); g.closePath(); g.fill(); }
  }, 512, 256));
  const decals = new THREE.Group();
  decals.position.y = 0.15 - 0.12;
  group.add(decals);
  const inZone = (z) => stopZones().some(([hi, lo]) => z < hi + 3 && z > lo - 3) || (z < TUNNEL_Z0 + 3 && z > TUNNEL_Z1 - 3);
  const placed = new Map();      // [geo, mat] -> matrices: one InstancedMesh per decal type, not one mesh per decal
  const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);
  const place = (geo, mat, x, z, side, yaw = 0) => {
    _e.set(-Math.PI / 2, 0, (side < 0 ? 0 : Math.PI) + yaw);   // read along the direction of travel
    _q.setFromEuler(_e);
    _v.set(x, 0, z);
    if (!placed.has(mat)) placed.set(mat, { geo, list: [] });
    placed.get(mat).list.push(new THREE.Matrix4().compose(_v, _q, _s));
  };
  const busGeo = new THREE.PlaneGeometry(2.6, 5.2), motoGeo = new THREE.PlaneGeometry(2.4, 4.8), bikeGeo = new THREE.PlaneGeometry(1.1, 1.1), thirtyGeo = new THREE.PlaneGeometry(2.0, 2.0), giveGeo = new THREE.PlaneGeometry(3.0, 1.5);
  for (let z = 40; z > LANE_Z_MIN; z -= 36) {
    if (gaps.some(([c, h]) => Math.abs(z - c) < h + 3.5) || inZone(z)) continue;
    [-1, 1].forEach((sd) => place(busGeo, busM, sd * X.busC, z, sd));
  }
  for (let z = 52; z > LANE_Z_MIN; z -= 20.5) {
    if (gaps.some(([c, h]) => Math.abs(z - c) < h + 3.5) || inZone(z)) continue;
    [-1, 1].forEach((sd) => place(motoGeo, motoM, sd * motoCentre(z), z, sd));
  }
  // the bike track: a bicycle symbol in each half every 30 m (each pointing the way that half rides), alternating halves
  for (let z = 50; z > LANE_Z_MIN - 6; z -= 30) {
    if (gaps.some(([c, h]) => Math.abs(z - c) < h + 3.5) || inZone(z)) continue;
    [-1, 1].forEach((sd) => [-1, 1].forEach((hd) => place(bikeGeo, bikeM, sd * bikeCentre(z) + hd * BIKE_OFF, z + (hd > 0 ? 15 : 0), hd)));
  }
  STOPS.forEach((sz) => [-1, 1].forEach((sd) => {          // "30" before the raised zebra, on both approaches
    [sz + 17, sz - 17].forEach((z) => place(thirtyGeo, thirtyM, sd * motoCentre(z), z, sd));
  }));
  STOPS.forEach((sz) => [-1, 1].forEach((sd) => {          // bikes give way, on both approaches, before the island zebra (tips toward the oncoming rider)
    place(giveGeo, giveM, sd * bikeCentre(sz + 5.2), sz + 5.2, 1);
    place(giveGeo, giveM, sd * bikeCentre(sz - 5.2), sz - 5.2, -1);
  }));
  placed.forEach(({ geo, list }, mat) => {
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((m, i) => im.setMatrixAt(i, m));
    im.instanceMatrix.needsUpdate = true;
    im.frustumCulled = false;
    im.renderOrder = 3;
    decals.add(im);
  });
  // the bike track's white centre dashes, and the motorbike lane's edge lines, both following the chicane
  {
    const dm = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    decalMats.dash = dm;
    const dg = new THREE.PlaneGeometry(0.12, 1.5); dg.rotateX(-Math.PI / 2);
    const lineZ = []; for (let z = 330; z > -255; z -= 3) lineZ.push(z);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), pv = new THREE.Vector3(), sv = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0);
    const dashes = new THREE.InstancedMesh(dg, dm, lineZ.length * 2);
    let n = 0;
    [-1, 1].forEach((sd) => lineZ.forEach((z) => {
      const dx = sd * (bikeCentre(z - 0.75) - bikeCentre(z + 0.75)) / 1.5;
      q.setFromAxisAngle(up, Math.atan2(dx, 1));
      pv.set(sd * bikeCentre(z), 0.045, z);
      m4.compose(pv, q, sv);
      dashes.setMatrixAt(n++, m4);
    }));
    dashes.frustumCulled = false;
    decals.add(dashes);
    const edgeZ = []; for (let z = LANE_Z_MAX; z > LANE_Z_MIN; z -= 3) { if (z < TUNNEL_Z0 + 2 && z > TUNNEL_Z1 - 2) continue; edgeZ.push(z); }
    // solid white edge lines on both sides of the lane (3.1 m overlapping segments follow the chicane)
    const eg = new THREE.PlaneGeometry(0.14, 3.2); eg.rotateX(-Math.PI / 2);
    const edges = new THREE.InstancedMesh(eg, dm, edgeZ.length * 4);
    let ne = 0;
    [-1, 1].forEach((sd) => [-1, 1].forEach((es) => edgeZ.forEach((z) => {
      const dx = sd * (motoCentre(z - 0.75) - motoCentre(z + 0.75)) / 1.5;
      q.setFromAxisAngle(up, Math.atan2(dx, 1));
      pv.set(sd * (motoCentre(z) + es * (CROSS.motoLane / 2 - 0.1)), 0.03, z);
      m4.compose(pv, q, sv);
      edges.setMatrixAt(ne++, m4);
    })));
    edges.frustumCulled = false;
    decals.add(edges);
  }

  // ---- raised zebra at every stop: island -> motorbike lane -> planted buffer (open here) -> bike track -> walking zone ----------
  const stopsG = new THREE.Group();
  group.add(stopsG);
  {
    const tableMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 });   // one unit box, scaled and coloured per instance
    const barMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 });
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x2b2f35, roughness: 0.6, metalness: 0.3 });
    const lamp = new THREE.MeshBasicMaterial({ color: 0x3dff8a }); lamp.color.multiplyScalar(1.6);
    const shift = X.stopShift;
    const tableGeo = new THREE.BoxGeometry(1, 1, 1); tableGeo.translate(0, 0.5, 0);
    const midW = (X.bikeC - CROSS.bikeTrack / 2) - (X.motoOuter + 0.2);                      // the buffer's width: the table pieces across the three bands
    const barGeo = new THREE.BoxGeometry(0.5, 0.02, 3.0); barGeo.translate(0, 0.1, 0);
    const pGeo = new THREE.BoxGeometry(0.1, 2.2, 0.1); pGeo.translate(0, 1.1, 0);
    const lGeo = new THREE.BoxGeometry(0.22, 0.22, 0.12); lGeo.translate(0, 2.0, 0.08);
    const nStop = STOPS.length * 2, nBars = 9;
    const tables = new THREE.InstancedMesh(tableGeo, tableMat, nStop * 3);
    const bars = new THREE.InstancedMesh(barGeo, barMat, nStop * nBars);
    const poles = new THREE.InstancedMesh(pGeo, poleMat, nStop * 2);
    const lamps = new THREE.InstancedMesh(lGeo, lamp, nStop * 2);
    const m = new THREE.Matrix4();
    let hi = 0, bi = 0, pi = 0;
    const tv = new THREE.Vector3(), tq = new THREE.Quaternion(), ts = new THREE.Vector3(), tcol = new THREE.Color();
    const x0 = X.islandOut + 0.7, x1 = X.stripOut + shift - 0.3;                  // the zebra runs from the island to the walking zone
    STOPS.forEach((sz) => [-1, 1].forEach((sd) => {
      [[X.motoC + shift, CROSS.motoLane + 0.4, 0.08, 0xb4600a], [X.bikeC + shift, CROSS.bikeTrack + 0.4, 0.085, 0x053a1a], [X.motoOuter + shift + 0.2 + midW / 2, midW + 0.4, 0.09, 0xd6cbb8]].forEach(([tx, tw, th, tc]) => {
        m.compose(tv.set(sd * tx, 0, sz), tq, ts.set(tw, th, 3.4)); tables.setMatrixAt(hi, m); tables.setColorAt(hi++, tcol.setHex(tc));
      });
      for (let k = 0; k < nBars; k++) { m.makeTranslation(sd * (x0 + (k + 0.5) * (x1 - x0) / nBars), 0, sz); bars.setMatrixAt(bi++, m); }
      [X.islandOut - 0.2, X.stripOut + shift + 0.3].forEach((px) => {
        m.makeTranslation(sd * px, 0, sz + 2.2); poles.setMatrixAt(pi, m); lamps.setMatrixAt(pi++, m);
      });
    }));
    tables.instanceColor.needsUpdate = true;
    [tables, bars, poles, lamps].forEach((im) => { im.instanceMatrix.needsUpdate = true; im.frustumCulled = false; im.castShadow = false; stopsG.add(im); });
  }

  group.visible = false;
  function setFactor(f) {
    group.visible = f > 0.003;
    kerbs.scale.y = Math.max(0.001, smooth(0, 0.6, f));
    wall.scale.y = Math.max(0.001, smooth(0.15, 0.75, f));
    stopsG.scale.y = Math.max(0.001, smooth(0.1, 0.7, f));
    Object.keys(decalMats).forEach((k) => { decalMats[k].opacity = f; });
  }
  setFactor(0);
  return { group, setFactor, kerbMat };
}

/**
 * Raised at-grade crossings (tabletop speed tables) at the jejantas positions.
 */
export function createRaisedCrossings() {
  const group = new THREE.Group();
  const slabMat = new THREE.MeshStandardMaterial({ color: 0xd6cbb8, roughness: 0.85 });
  const barMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 });
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x2b2f35, roughness: 0.6, metalness: 0.3 });
  const greenMat = new THREE.MeshBasicMaterial({ color: 0x3dff8a });
  greenMat.color.multiplyScalar(1.6);                       // glow through the bloom
  const slabGeo = new THREE.BoxGeometry(X.walkIn * 2, 0.12, 7);
  slabGeo.translate(0, 0.06, 0);
  const barGeo = new THREE.BoxGeometry(0.8, 0.03, 5.6);
  barGeo.translate(0, 0.12 + 0.015, 0);
  const poleGeo = new THREE.BoxGeometry(0.12, 2.5, 0.12);
  poleGeo.translate(0, 1.25 + 0.12, 0);
  const headGeo = new THREE.BoxGeometry(0.26, 0.55, 0.42);
  headGeo.translate(0, 2.3 + 0.12, 0);
  const lampGeo = new THREE.BoxGeometry(0.04, 0.24, 0.24);
  const redMat = new THREE.MeshBasicMaterial({ color: 0xff3b3b });
  redMat.color.multiplyScalar(1.5);                           // car signal: red while people cross
  const redGeo = new THREE.BoxGeometry(0.2, 0.2, 0.04);
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const lineGeo = new THREE.BoxGeometry(X.motoOuter - X.carInner, 0.02, 0.4);
  const m4 = new THREE.Matrix4();

  RAISED_CROSSINGS.forEach((zc) => {
    const g = new THREE.Group();
    g.position.set(0, 0.12, zc);
    const slab = new THREE.Mesh(slabGeo, slabMat);
    slab.receiveShadow = true;
    g.add(slab);
    const nBars = 23;
    const bars = new THREE.InstancedMesh(barGeo, barMat, nBars);
    for (let i = 0; i < nBars; i++) {
      m4.makeTranslation(-15.4 + i * 1.4, 0, 0);
      bars.setMatrixAt(i, m4);
    }
    bars.instanceMatrix.needsUpdate = true;
    g.add(bars);
    [-1, 1].forEach((sx) => {
      const px = sx * (X.walkIn + 0.6), pz = 3.9;      // signals stand on the kaki lima
      const pole = new THREE.Mesh(poleGeo, poleMat);
      pole.position.set(px, -0.12, pz);
      const head = new THREE.Mesh(headGeo, poleMat);
      head.position.set(px, -0.12, pz);
      const lamp = new THREE.Mesh(lampGeo, greenMat);
      lamp.position.set(px - sx * 0.14, 2.42 - 0.12 + 0.0, pz);
      g.add(pole, head, lamp);
      [-1, 1].forEach((sz) => {                              // red facing the traffic on both approaches
        const rl = new THREE.Mesh(redGeo, redMat);
        rl.position.set(px, 2.5 - 0.12 + 0.05, pz + sz * 0.22);
        g.add(rl);
      });
    });
    // stop lines: southbound traffic stops 4 m before the slab on its approach, northbound likewise
    const l1 = new THREE.Mesh(lineGeo, lineMat); l1.position.set(-(X.motoOuter + X.carInner) / 2, 0.03, 7.5);
    const l2 = new THREE.Mesh(lineGeo, lineMat); l2.position.set((X.motoOuter + X.carInner) / 2, 0.03, -7.5);
    g.add(l1, l2);
    group.add(g);
    group.userData.pads = group.userData.pads || [];
    group.userData.pads.push(g);
  });

  group.visible = false;
  function setGrowth(t) {
    group.visible = t > 0.02;
    group.scale.y = Math.max(0.001, t);
  }
  setGrowth(0);
  return { group, setGrowth };
}

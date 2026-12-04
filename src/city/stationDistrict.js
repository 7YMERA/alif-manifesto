import * as THREE from 'three';
import { FRONT_SHIFT as SH } from './layout.js';

/**
 * Signature Goal 2: a grand station with a city around it. Everything is built once from loaded models;
 * update(f) only touches scale / visibility / opacity (no allocations). f: 0 = 2026 (shabby shed, car park,
 * empty lot), 1 = 2036 (grand station, plaza, bus interchange, mixed-use blocks, Komuter at the platform).
 */

// All positions are scene units (metres). The cross streets at z -96 and -182 (11.5 wide) bound the site.
export const STATION_AT = { x: 62 + SH, z: -128 };   // everything here moved out by SH (the promenade widened the boulevard)
export const INTERCHANGE_AT = { x: 41.5 + SH, z: -62 };
export const PLAZA = { x0: 31 + SH, x1: 41 + SH, z0: -153, z1: -103 };
/** The dedicated, kerbed two-way bike track beside the plaza (3.2 m wide): bicycles belong here, not on the highway. */
export const BIKE_TRACK = { x0: 21.2 + SH, x1: 24.4 + SH, z0: -100, z1: -150 };   // just beyond the promenade, clear of the stop zones and the viaduct piers
// shop rows on the +x side that stand in the way in 2026 and are replaced by the plaza in 2036
export const HIDDEN_SHOP_ROWS = [-112, -140];

// [model block, x, z, rotY]
const TOD_SLOTS = [
  ['A', 72, -62, 0],
  ['A', 72, -34, 0],
  ['B', 104, -34, Math.PI],
  ['B', 104, -60, Math.PI],
  ['A', 100, -117, Math.PI / 2],
  ['C', 108, -147, 0]
];
const ACCENTS = [0x0047ab, 0x0e7c59, 0xd6cbb8, 0xffb259, 0x7fa88f];

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const easeOut = (t) => 1 - (1 - t) * (1 - t);
const clamp01 = (x) => Math.min(1, Math.max(0, x));

function cloneMaterials(root, fn) {
  const seen = new Map();
  root.traverse((o) => {
    if (!o.isMesh) return;
    const swap = (m) => {
      if (!m) return m;
      if (!seen.has(m)) {
        const c = m.clone();
        if (fn) fn(c);
        seen.set(m, c);
      }
      return seen.get(m);
    };
    o.material = Array.isArray(o.material) ? o.material.map(swap) : swap(o.material);
  });
}

export function createStationDistrict({ oldScene, grandScene, todScene, interchangeScene, treeScene, lrtScene, prep, phone, surfaces, registerSet }) {
  const group = new THREE.Group();
  const grow = [];   // { obj, from, to, ease, vis } scale.y growth windows
  const set = (obj, k, minVis = 0.02) => {
    obj.visible = k > minVis;
    if (obj.visible) obj.scale.y = Math.max(0.001, k);
  };

  // ---- 2026: bare lot where the blocks will go ---------------------------------------------------
  const lotMat = new THREE.MeshStandardMaterial({
    color: 0x4d4840, roughness: 1, transparent: true, opacity: 1, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1
  });
  const lot = new THREE.Mesh(new THREE.PlaneGeometry(92, 154), lotMat);
  lot.rotation.x = -Math.PI / 2;
  lot.position.set(82 + SH, 0.04, -101);
  lot.receiveShadow = true;
  group.add(lot);

  // ---- stations ------------------------------------------------------------------------------------
  let oldSt = null, grandSt = null;
  if (oldScene) {
    oldSt = prep(oldScene, 0, 0, true);
    oldSt.position.set(STATION_AT.x, 0, STATION_AT.z);
    group.add(oldSt);
  }
  if (grandScene) {
    grandSt = prep(grandScene, 0, 0, true);
    grandSt.position.set(STATION_AT.x, 0, STATION_AT.z);
    if (surfaces) {   // real wood and stone from ambientCG (CC0), colour-only on phones
      const seenM = new Set();
      grandSt.traverse((o) => {
        if (!o.isMesh) return;
        [].concat(o.material).forEach((m) => {
          if (!m || seenM.has(m)) return;
          seenM.add(m);
          if (m.name === 'Timber') surfaces.use('wood', m, 2.6, (mm) => { mm.color.setHex(0xe8d4b6); });
          else if (m.name === 'Podium_Sandstone') surfaces.use('stone', m, 3.0, (mm) => { mm.color.setHex(0xf3e5c8); });
        });
      });
    }
    grandSt.scale.y = 0.001;
    grandSt.visible = false;
    group.add(grandSt);
  }

  // ---- plaza: sandstone paving, shade trees, benches ------------------------------------------
  const plaza = new THREE.Group();
  const pw = PLAZA.x1 - PLAZA.x0, pl = PLAZA.z1 - PLAZA.z0;
  const pavingMat = new THREE.MeshStandardMaterial({ color: 0xd6cbb8, roughness: 0.88 });
  if (surfaces) surfaces.use('paving', pavingMat, 3.0, (m) => { m.color.setHex(0xd6cbb8).multiplyScalar(1.5); });
  const paving = new THREE.Mesh(
    new THREE.BoxGeometry(pw, 0.1, pl),
    pavingMat
  );
  paving.geometry.translate(0, 0.05, 0);
  paving.position.set((PLAZA.x0 + PLAZA.x1) / 2, 0.06, (PLAZA.z0 + PLAZA.z1) / 2);
  paving.receiveShadow = true;
  plaza.add(paving);
  // service road from the bus interchange to the cross street at z -96
  const svc = new THREE.Mesh(new THREE.PlaneGeometry(8, 12), new THREE.MeshStandardMaterial({ color: 0x4a4d52, roughness: 0.9 }));
  svc.rotation.x = -Math.PI / 2;
  svc.position.set(INTERCHANGE_AT.x - 4.2, 0.14, -85.5);
  const trees = [];
  if (treeScene) {
    // proxies (position / rotation / growth); the instanced draw is registered with the scene (one set for all 10 trees)
    for (let r = 0; r < 5; r++) {
      [33.2 + SH, 38 + SH].forEach((x, c) => {
        const t = new THREE.Group();
        t.rotation.y = (r * 2 + c) * 0.7;
        t.position.set(x, 0.1, PLAZA.z1 - 7 - r * 9.5);
        t.userData.s = 1;
        plaza.add(t);
        trees.push(t);
      });
    }
    registerSet({ template: prep(treeScene, 5.4, 0), proxies: trees, parent: group, chunkSize: 0, cull: 5 });
  }
  const benchMat = new THREE.MeshStandardMaterial({ color: 0x8a5a33, roughness: 0.7 });
  const benchGeo = new THREE.BoxGeometry(0.6, 0.45, 2.2);
  benchGeo.translate(0, 0.32, 0);
  for (let r = 0; r < 5; r++) {
    const b = new THREE.Mesh(benchGeo, benchMat);
    b.position.set(35.6 + SH, 0.1, PLAZA.z1 - 11.7 - r * 9.5);
    b.castShadow = true;
    plaza.add(b);
  }
  // dedicated bike track: green, 3.2 m two-way, kerbed on both sides, dashed centre line
  {
    const tw = BIKE_TRACK.x1 - BIKE_TRACK.x0, tl = BIKE_TRACK.z0 - BIKE_TRACK.z1, tcx = (BIKE_TRACK.x0 + BIKE_TRACK.x1) / 2, tcz = (BIKE_TRACK.z0 + BIKE_TRACK.z1) / 2;
    const trackMat = new THREE.MeshStandardMaterial({ color: 0x3d8a58, roughness: 0.85 });
    const track = new THREE.Mesh(new THREE.BoxGeometry(tw, 0.08, tl), trackMat);
    track.position.set(tcx, 0.04, tcz);
    track.receiveShadow = true;
    plaza.add(track);
    const kerbMat = new THREE.MeshStandardMaterial({ color: 0xd6cbb8, roughness: 0.85 });
    [BIKE_TRACK.x0 - 0.1, BIKE_TRACK.x1 + 0.1].forEach((kx) => {
      const k = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.16, tl), kerbMat);
      k.position.set(kx, 0.08, tcz);
      plaza.add(k);
    });
    const mid = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.02, tl), new THREE.MeshBasicMaterial({ color: 0xe8e4da }));
    mid.position.set(tcx, 0.09, tcz);
    plaza.add(mid);
  }
  plaza.visible = false;
  group.add(plaza);

  // ---- bus interchange -------------------------------------------------------------------------
  let inter = null;
  if (interchangeScene) {
    inter = prep(interchangeScene, 0, Math.PI);   // bays face -x, towards the boulevard
    inter.position.set(INTERCHANGE_AT.x, 0, INTERCHANGE_AT.z);
    inter.scale.y = 0.001;
    inter.visible = false;
    group.add(inter);
  }
  svc.visible = false;
  group.add(svc);

  // ---- transit-oriented blocks ---------------------------------------------------------------------
  const blocks = [];
  if (todScene) {
    const slots = phone ? TOD_SLOTS.slice(0, 6) : TOD_SLOTS;
    slots.forEach(([name, x, z, rot], i) => {
      const src = todScene.getObjectByName('TOD_Block_' + name);
      if (!src) return;
      const b = src.clone(true);
      b.position.set(x + SH, 0, z);
      b.rotation.set(0, rot, 0);
      b.scale.set(1, 0.001, 1);
      b.visible = false;
      const accent = ACCENTS[i % ACCENTS.length];
      cloneMaterials(b, (m) => {
        const n = m.name || '';
        if (n === 'Balcony') m.color.setHex(0xece7dd);
        else if (n === 'Facade_Main') m.color.setHex(0xf4f1ea);
        else if (n === 'Louvres') m.color.setHex(0xb98a5a);
        else if (n === 'Facade_Accent') m.color.setHex(accent);
        else if (n === 'Shopfront_Glow' && m.emissive) { m.emissive.setHex(0xffcf8a); m.emissiveIntensity = 0.6; }
      });
      b.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = !phone; } });
      group.add(b);
      blocks.push({ obj: b, x });
    });
    blocks.sort((p, q) => p.x - q.x);   // nearest the boulevard first
    blocks.forEach((b, i) => { b.start = 0.45 + (blocks.length > 1 ? (i / (blocks.length - 1)) * 0.25 : 0); });
  }

  // ---- Komuter at the platform --------------------------------------------------------------------------
  const train = new THREE.Group();
  if (lrtScene) {
    const coaches = [];
    for (let i = 0; i < 4; i++) {
      const c = new THREE.Group();
      c.position.set(0, 0.4, (i - 1.5) * 11.8);
      train.add(c);
      coaches.push(c);
    }
    const coachTpl = prep(lrtScene, 11.6, Math.PI);
    cloneMaterials(coachTpl, (m) => {
      if (m.name === 'paint_blue') m.color.setHex(0x0047ab);
      else if (m.name === 'paint_red') m.color.setHex(0xffb259);
    });
    registerSet({ template: coachTpl, proxies: coaches, parent: group, chunkSize: 0, cull: 8 });
    train.position.set(STATION_AT.x + 12.2, 0, STATION_AT.z);
  }
  train.visible = false;
  group.add(train);

  function update(f) {
    if (oldSt) set(oldSt, 1 - smooth(0, 0.45, f));
    if (grandSt) set(grandSt, easeOut(clamp01((f - 0.35) / 0.4)), 0.01);
    const p = smooth(0.45, 0.85, f);
    plaza.visible = p > 0.02;
    svc.visible = plaza.visible;
    if (plaza.visible) {
      paving.scale.y = Math.max(0.001, p);
      for (let i = 0; i < trees.length; i++) trees[i].scale.setScalar(Math.max(0.001, p) * trees[i].userData.s);
    }
    if (inter) set(inter, smooth(0.5, 0.85, f));
    for (let i = 0; i < blocks.length; i++) set(blocks[i].obj, smooth(blocks[i].start, blocks[i].start + 0.3, f));
    lotMat.opacity = 1 - smooth(0.5, 0.8, f);
    lot.visible = lotMat.opacity > 0.01;
    train.visible = f > 0.6;
  }
  update(0);
  return { group, update };
}

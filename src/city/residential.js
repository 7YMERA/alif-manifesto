import * as THREE from 'three';
import { RES, X } from './layout.js';
import { mergeStaticGroup } from './mergeStatic.js';
import { makeDecal, bikeIcon } from './busMotoLane.js';

/**
 * The residential street (no motorbike lane): 2 x 3.0 m car lanes at 30 km/h, a 2.2 m kerb-protected bike lane each side, 2.5 m
 * sidewalks, homes with their front doors on it. It runs along z at x = RES.x (layout.js), joined to the boulevard by a connector street
 * at z 112 and to the existing cross street at z -12. Where the connector meets the promenade the sidewalk and bike track run on over
 * it (a raised crossing) and the street's bike lanes join the bike track on a green patch.
 * One merged mesh for road, kerbs and lanes; paint is three instanced draws; trees and people are planted by the scene (instanced sets).
 */
export const RES_Z_TOP = RES.zN - RES.connector / 2;     // the street proper runs between the two cross streets' near edges
export const RES_Z_BOT = RES.zS + 11.5 / 2;

export function buildResidential({ roadMat, sidewalkMat, bikeTrackMat }) {
  const group = new THREE.Group();
  const kerbMat = new THREE.MeshStandardMaterial({ color: 0xc9c6bf, roughness: 0.9 });
  const box = (x0, x1, z0, z1, y0, y1, mat, order = 0) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z0 - z1), mat);
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    m.receiveShadow = true; m.renderOrder = order;
    group.add(m);
  };
  const cx = RES.x, zt = RES_Z_TOP, zb = RES_Z_BOT;
  const lane = (e0, e1) => [cx + e0, cx + e1];
  // carriageway (both car lanes), 30 km/h
  box(cx - RES.car, cx + RES.car, zt, zb, 0, 0.12, roadMat, -10);
  [-1, 1].forEach((sd) => {
    const span = (a, b) => (sd > 0 ? lane(a, b) : lane(-b, -a));
    let [x0, x1] = span(RES.car, RES.car + RES.kerb);
    box(x0, x1, zt, zb, 0, 0.27, kerbMat);                                                   // kerb between the car lane and the bike lane
    [x0, x1] = span(RES.car + RES.kerb, RES.car + RES.kerb + RES.bike);
    box(x0, x1, zt, zb, 0, 0.13, bikeTrackMat, -9);                                          // protected bike lane
    [x0, x1] = span(RES.car + RES.kerb + RES.bike, RES.car + RES.kerb + RES.bike + RES.kerb2);
    box(x0, x1, zt, zb, 0, 0.27, kerbMat);                                                   // kerb between the bike lane and the sidewalk
    [x0, x1] = span(RES.car + RES.kerb + RES.bike + RES.kerb2, RES.half);
    box(x0, x1, zt, zb, 0, 0.24, sidewalkMat);                                               // sidewalk (front doors open onto it)
  });
  // connector street to the boulevard (to the horizon on the far side, as the other cross streets), with a green bike lane on each edge
  const c0 = RES.zN + RES.connector / 2, c1 = RES.zN - RES.connector / 2;
  box(X.walkIn, 470, c0, c1, 0, 0.12, roadMat, -10);
  [[c0, c0 - 2.2], [c1 + 2.2, c1]].forEach(([a, b]) => box(X.walkOut + 0.4, cx - RES.half, a, b, 0.115, 0.135, bikeTrackMat, -9));
  // raised crossing over the promenade: green patches carry each bike lane across the walking zone onto the bike track
  [[c0 - 0.3, c0 - 2.5], [c1 + 2.5, c1 + 0.3]].forEach(([a, b]) => box(X.bikeOut - 0.1, X.walkOut + 0.4, a, b, 0.2, 0.28, bikeTrackMat, -9));
  mergeStaticGroup(group);

  // ---- paint (instanced) ----------------------------------------------------------------------------------------------------
  const mk = (tex) => new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  const thirtyM = mk(makeDecal([['30', 360, 400]], null, 512, 512)), bikeM = mk(makeDecal([], bikeIcon, 512, 512));
  const dashM = new THREE.MeshBasicMaterial({ color: 0xffffff, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  const q = new THREE.Quaternion(), e = new THREE.Euler(), pv = new THREE.Vector3(), sv = new THREE.Vector3(1, 1, 1), m4 = new THREE.Matrix4();
  const inst = (geo, mat, list, y) => {
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach(([x, z, spin], i) => { e.set(-Math.PI / 2, 0, spin); q.setFromEuler(e); pv.set(x, y, z); im.setMatrixAt(i, m4.compose(pv, q, sv)); });
    im.instanceMatrix.needsUpdate = true; im.frustumCulled = false; im.renderOrder = 3;
    group.add(im);
  };
  const thirty = [], bikes = [], dashes = [];
  for (let z = 98; z > 0; z -= 30) [-1, 1].forEach((sd) => thirty.push([cx + sd * 1.5, z, sd < 0 ? 0 : Math.PI]));   // -z traffic keeps to the -x lane (keep left)
  for (let z = 96; z > 0; z -= 16) [-1, 1].forEach((sd) => bikes.push([cx + sd * RES.bikeC, z, sd < 0 ? 0 : Math.PI]));
  for (let z = RES_Z_TOP - 2; z > RES_Z_BOT + 2; z -= 4) dashes.push([cx, z, 0]);
  const dg = new THREE.PlaneGeometry(0.14, 1.8);
  inst(new THREE.PlaneGeometry(1.9, 1.9), thirtyM, thirty, 0.13);
  inst(new THREE.PlaneGeometry(1.1, 1.1), bikeM, bikes, 0.14);
  inst(dg, dashM, dashes, 0.13);
  return group;
}

/** Tree positions along both sidewalks (x, z): every 14 m, between the doors. */
export function residentialTrees() {
  const out = [];
  for (let z = 100; z > 0; z -= 14) [-1, 1].forEach((sd) => out.push({ x: RES.x + sd * (RES.half - 0.9), z: z - (sd > 0 ? 7 : 0) }));
  return out;
}

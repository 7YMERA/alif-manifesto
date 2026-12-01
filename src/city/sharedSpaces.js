import * as THREE from 'three';

/**
 * Signature Goal 3: an empty hypermarket car park becomes places for people. The three site models share one
 * frame (110 x 80 m, street edge at -X). update(f): 0 = 2026 (huge empty car park), 1 = 2036 (parking building with
 * shop lots, food stalls and a bus stop underneath, plus a park with futsal, playground, wakaf and a pasar malam plaza).
 * Pure placement + scale/visibility; no per-frame allocation.
 */

/** Site centre in the world. The model is turned half a turn so its street edge (-X) faces the boulevard (+X). */
export const SHARED_SITE = { x: -115, z: 38, w: 110, d: 80 };

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const easeOut = (t) => 1 - (1 - t) * (1 - t);
const clamp01 = (x) => Math.min(1, Math.max(0, x));

/** Model-frame point -> world. */
export const siteToWorld = (mx, my, mz) => [SHARED_SITE.x - mx, my, SHARED_SITE.z - mz];

// walkers: [ped, model z, model x from, model x to, phase]; they stroll back and forth along x
const STROLLS = [
  ['Ped_Student', -2, -42, -10, 0.0], ['Ped_Worker', -2, -42, -10, 0.45], ['Ped_Grandmother', -2, -40, -12, 0.8],
  ['Ped_Parent_Stroller', 2, -38, -14, 0.2], ['Ped_Child', 2, -38, -14, 0.25],
  ['Ped_Wheelchair', 19.5, -43, -21, 0.5], ['Ped_Student', 19.5, -43, -21, 0.9],
  ['Ped_Worker', 12, -22, -8, 0.3], ['Ped_Grandmother', 12, -22, -8, 0.7],
  ['Ped_Student', -3, 4, 48, 0.1], ['Ped_Child', -3, 4, 48, 0.15], ['Ped_Parent_Stroller', -3, 4, 48, 0.6]
];
// cyclists ride the band between the parking building and the store
const RIDES = [[-6.6, -44, 50, 0.0], [-6.6, -44, 50, 0.3], [-6.6, -44, 50, 0.55], [-6.6, -44, 50, 0.8]];

export function createSharedSpaces({ beforeScene, afterScene, parkScene, pedScene, cycleScene, prep, phone }) {
  const group = new THREE.Group();
  group.position.set(SHARED_SITE.x, 0, SHARED_SITE.z);
  group.rotation.y = Math.PI;
  const mk = (scene, shadow) => {
    if (!scene) return null;
    const o = prep(scene, 0, 0);
    if (!shadow) o.traverse((m) => { if (m.isMesh) m.castShadow = false; });
    group.add(o);
    return o;
  };
  const before = mk(beforeScene, false);
  const after = mk(afterScene, false);
  const park = mk(parkScene, false);
  if (after) { after.scale.y = 0.001; after.visible = false; }
  if (park) { park.scale.set(0.6, 0.001, 0.6); park.visible = false; }

  // people and bikes (world space, they walk the park paths)
  const people = [];
  const world = new THREE.Group();
  if (pedScene) {
    STROLLS.forEach(([name, mz, x0, x1, ph]) => {
      const src = pedScene.getObjectByName(name);
      if (!src) return;
      const o = src.clone(true);
      o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(0.001); o.visible = false;
      o.traverse((m) => { if (m.isMesh) { m.castShadow = false; m.receiveShadow = !phone; } });
      world.add(o);
      people.push({ obj: o, mz, x0, x1, ph, speed: 0.7, s: 1, kind: 0 });
    });
  }
  if (cycleScene) {
    RIDES.forEach(([mz, x0, x1, ph], i) => {
      const o = prep(cycleScene, 1.76, 0);
      o.scale.setScalar(o.scale.x);        // keep the prep scale as the base
      o.userData.base = o.scale.x;
      o.visible = false;
      o.scale.setScalar(0.001);
      world.add(o);
      people.push({ obj: o, mz: mz - (i % 2) * 1.2, x0, x1, ph, speed: 3.4, s: o.userData.base, kind: 1 });
    });
  }
  world.visible = false;

  function place(p, t) {
    // ping-pong along the segment; t in [0,1) loops
    const L = Math.abs(p.x1 - p.x0);
    const u = ((t % 1) + 1) % 1;
    const tri = u < 0.5 ? u * 2 : 2 - u * 2;      // 0..1..0
    const mx = p.x0 + (p.x1 - p.x0) * tri;
    const fwd = u < 0.5;                          // heading towards x1 (model +x) while true
    const wp = siteToWorld(mx, 0, p.mz);
    p.obj.position.set(wp[0], p.kind ? 0.1 : 0.1 + 0, wp[2]);
    // model +x maps to world -x
    p.obj.rotation.y = (fwd === (p.x1 > p.x0)) ? -Math.PI / 2 : Math.PI / 2;
    return L;
  }

  const clocks = people.map(() => 0);
  function update(f, dt, speedMult, elapsed) {
    if (before) { const k = 1 - smooth(0, 0.45, f); before.visible = k > 0.02; if (before.visible) before.scale.y = Math.max(0.001, k); }
    if (after) { const k = easeOut(clamp01((f - 0.35) / 0.4)); after.visible = k > 0.01; if (after.visible) after.scale.y = Math.max(0.001, k); }
    if (park) {
      const k = smooth(0.45, 0.9, f);
      park.visible = k > 0.02;
      if (park.visible) { const xz = 0.6 + 0.4 * k; park.scale.set(xz, Math.max(0.001, k), xz); }
    }
    const vis = smooth(0.7, 0.85, f);
    world.visible = vis > 0.02;
    if (world.visible) {
      for (let i = 0; i < people.length; i++) {
        const p = people[i];
        const L = Math.max(1, Math.abs(p.x1 - p.x0));
        clocks[i] += (p.speed * dt * speedMult) / (2 * L);
        place(p, p.ph + clocks[i]);
        p.obj.visible = true;
        p.obj.scale.setScalar(Math.max(0.001, vis) * p.s);
      }
    }
  }
  update(0, 0, 0, 0);
  return { group, world, update };
}

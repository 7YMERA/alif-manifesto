import * as THREE from 'three';
import { bakePlain } from './mergeStatic.js';

/**
 * Passengers for the bus model (Fix A): about 55% of the 18 forward-facing seats taken (low-poly shoulders and head) plus three people standing in the aisle
 * near the front door. ONE vertex-coloured mesh, baked once, so a whole set of instanced buses (or the hero bus) pays one extra draw call.
 * Coordinates are in metres in the bus's own frame (the 11.8 m model: seat rows at z 2.9 .. -4.8, blocks at x +-0.72, seat cushion top 0.92, floor 0.46,
 * the model faces +z, the door side is +x).
 */
const SKIN = [0xf0c8a0, 0xd9a066, 0xb97a4a, 0x8d5a36, 0x6b4328];
const CLOTH = [0x0047ab, 0xe8e4da, 0x0e7c59, 0xffb259, 0x3a3f47, 0xd92332, 0x7aa6c9, 0x9c8a6a];
const ROWS = [2.92, 1.95, 0.97, 0, -0.97, -1.95, -2.92, -3.9, -4.78];
const TAKEN = [[1, 0], [0, 1], [1, 1], [1, 0], [0, 1], [0, 0], [1, 0], [0, 1], [0, 0]];   // per row: [x- block, x+ block] (9 of 18 plus the standing three)
const STAND = [[0.05, 3.5], [-0.1, 1.5], [0.15, -1.3]];                                  // x, z in the aisle

/** Adds the passengers to a prepGLB'd bus root (`target` = the length the model was scaled to; the layout above is for 11.8 m). */
export function addBusPassengers(root, target = 11.8) {
  const k = root.scale.x;
  const list = [];
  let n = 0;
  const person = (x, z, y0, sit) => {
    const skin = SKIN[(n * 3 + 1) % SKIN.length], cloth = CLOTH[(n * 5 + 2) % CLOTH.length];
    n++;
    const h = sit ? 0.5 : 0.62;
    const lift = sit ? 0 : 0.78;
    const torso = new THREE.BoxGeometry(0.4, h, 0.24); torso.translate(x, y0 + h / 2 + lift, z);
    list.push({ geo: torso, color: cloth });
    const head = new THREE.SphereGeometry(0.115, 6, 4); head.translate(x, y0 + h + lift + 0.15, z);
    list.push({ geo: head, color: skin });
    if (!sit) {   // legs, so a standing person reads from the window
      const legs = new THREE.BoxGeometry(0.32, 0.78, 0.2); legs.translate(x, y0 + 0.39, z);
      list.push({ geo: legs, color: 0x2e3440 });
    }
  };
  ROWS.forEach((z, r) => TAKEN[r].forEach((on, b) => { if (on) person(b ? 0.72 : -0.72, z - 0.02, 0.92, true); }));
  STAND.forEach(([x, z]) => person(x, z, 0.46, false));
  const mesh = bakePlain(list, { roughness: 0.9, receive: false });
  mesh.scale.setScalar(target / 11.8 / k);
  mesh.name = 'busPassengers';
  root.add(mesh);
  return mesh;
}

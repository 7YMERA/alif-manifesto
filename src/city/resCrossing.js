import * as THREE from 'three';
import { RES, RES_CROSS } from './layout.js';
import { bakePlain } from './mergeStatic.js';

/**
 * Fix D: "Cross the road and feel safe, not lucky" now lives on the residential street (RES, 30 km/h), not on the boulevard (a highway has no
 * at-grade crossings; people cross it on the low footbridges with lifts). A raised table the width of the carriageway AND both protected bike lanes
 * (so everyone crosses at one level), zebra bars, hedge planters and bollards at the kerbs, belisha beacons and a "school ahead, 30" sign.
 * One plain vertex-coloured mesh plus one sign mesh; the scene scales the group in with crossFactor (growth 0..1).
 */
export function createResCrossing() {
  const cx = RES.x, z0 = RES_CROSS.z, hz = RES_CROSS.table / 2 * 1.9;   // table half length
  const list = [];
  const slab = (x0, x1, za, zb, y0, y1) => { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, Math.abs(za - zb)); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (za + zb) / 2); return g; };
  const PAVER = 0xcfa982, BIKE = 0x053a1a, LINE = 0xf2f2ee, HEDGE = 0x1f5a2a, STONE = 0xc9c6bf, POLE = 0x2b2f35, ORANGE = 0xffb259, TACTILE = 0xe0b43a;
  const E = RES.car + RES.kerb + RES.bike;                       // 5.5: the table's half width (carriageway + both bike lanes)
  list.push({ geo: slab(cx - E, cx + E, z0 + hz, z0 - hz, 0, 0.24), color: PAVER });
  // approach ramps (1:17), on both sides
  [-1, 1].forEach((sd) => {
    const L = 2.0, g = new THREE.BoxGeometry(2 * E, 0.04, L);
    g.rotateX(sd * Math.atan(0.12 / L)); g.translate(cx, 0.18, z0 + sd * (hz + L / 2));
    list.push({ geo: g, color: PAVER });
  });
  // green carries across the bike lanes; white zebra bars across the car lanes (bars parallel to the traffic)
  [-1, 1].forEach((sd) => list.push({ geo: slab(cx + sd * (RES.car + RES.kerb), cx + sd * E, z0 + hz, z0 - hz, 0.24, 0.252), color: BIKE }));
  for (let x = -RES.car + 0.5; x < RES.car - 0.2; x += 1.0) list.push({ geo: slab(cx + x - 0.28, cx + x + 0.28, z0 + hz - 0.4, z0 - hz + 0.4, 0.24, 0.254), color: LINE });
  [-1, 1].forEach((sd) => list.push({ geo: slab(cx - E, cx + E, z0 + sd * (hz - 0.15) + 0.12, z0 + sd * (hz - 0.15) - 0.12, 0.24, 0.256), color: LINE }));
  // landing pads with tactile paving where the kerb is dropped, hedge planters + bollards beside the table (build-outs: the crossing is short and seen from afar)
  [-1, 1].forEach((sd) => {
    const xs = cx + sd * (E + 0.55);
    list.push({ geo: slab(xs - 0.65, xs + 0.65, z0 + 1.6, z0 - 1.6, 0.24, 0.262), color: TACTILE });
    [-1, 1].forEach((sz) => {
      const zc = z0 + sz * (hz + 1.6);
      list.push({ geo: slab(cx + sd * (E + 0.15) - 0.45, cx + sd * (E + 0.15) + 0.45, zc + 1.0, zc - 1.0, 0.0, 0.5), color: HEDGE });   // planter on the kerb build-out
      const b = new THREE.CylinderGeometry(0.07, 0.07, 0.8, 6); b.translate(cx + sd * (E - 0.05), 0.5, zc - sz * 1.4);
      list.push({ geo: b, color: STONE });
    });
    // belisha beacon: a pole with an orange globe, each side of the table
    list.push({ geo: slab(cx + sd * (RES.half - 0.55) - 0.06, cx + sd * (RES.half - 0.55) + 0.06, z0 + 0.06, z0 - 0.06, 0.24, 2.6), color: POLE });
    const ball = new THREE.SphereGeometry(0.22, 8, 6); ball.translate(cx + sd * (RES.half - 0.55), 2.75, z0);
    list.push({ geo: ball, color: ORANGE });
  });
  const mesh = bakePlain(list, { roughness: 0.8 });
  // the school sign (one textured plane per approach, on poles)
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 160;
  const g = cv.getContext('2d');
  g.fillStyle = '#ffb259'; g.fillRect(0, 0, 128, 160);
  g.fillStyle = '#15181c'; g.fillRect(6, 6, 116, 148); g.fillStyle = '#ffb259'; g.fillRect(12, 12, 104, 136);
  g.fillStyle = '#15181c'; g.font = '800 26px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('SEKOLAH', 64, 34);
  g.font = '800 72px Arial, sans-serif'; g.fillText('30', 64, 98);
  g.font = '700 18px Arial, sans-serif'; g.fillText('km/h', 64, 140);
  const tex = new THREE.CanvasTexture(cv); tex.anisotropy = 4; tex.encoding = THREE.sRGBEncoding;
  const mat = new THREE.MeshBasicMaterial({ map: tex });
  const sg = new THREE.Group();
  [[-1, 1], [1, -1]].forEach(([sd, face]) => {   // sd: which sidewalk; the sign faces the traffic on its own side
    const x = cx + sd * (RES.half - 0.9), z = z0 + face * (hz + 9);
    const pole = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.4, 0.1), new THREE.MeshStandardMaterial({ color: POLE }));
    pole.position.set(x, 1.45, z);
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.0), mat);
    plate.position.set(x, 2.35, z + face * 0.08); plate.rotation.y = face > 0 ? 0 : Math.PI;
    const back = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.0), new THREE.MeshBasicMaterial({ color: 0x8a8f96 }));
    back.position.set(x, 2.35, z + face * 0.06); back.rotation.y = face > 0 ? Math.PI : 0;
    sg.add(pole, plate, back);
  });
  const group = new THREE.Group();
  group.add(mesh, sg);
  group.visible = false;
  return { group, z: z0, cx, hz, half: E };
}

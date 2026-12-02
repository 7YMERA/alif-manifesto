import * as THREE from 'three';
import { mergeStaticGroup } from './mergeStatic.js';
import { CROSS, X, TUNNEL_Z, TUNNEL_Z0, TUNNEL_Z1, tunnelDepth } from './layout.js';

/**
 * The motorbike underpass beneath the z -96 cross street: 4.5 m wide per direction, 3.2 m clear headroom, ramps at 1:14, light walls
 * with a cobalt band, a continuous warm LED strip on both walls, a drainage channel with a grate along the low point, and planters
 * on the portal walls. The bus and car lanes stay at grade. Riders follow motoY(z) (layout.js), which is the same dip.
 */
export function buildTunnel() {
  const group = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xe9e4d8, roughness: 0.85, side: THREE.DoubleSide });
  const floorMat = new THREE.MeshStandardMaterial({ color: 0x4a4e54, roughness: 0.9 });
  const bandMat = new THREE.MeshStandardMaterial({ color: 0x0047ab, roughness: 0.6, side: THREE.DoubleSide });
  const ledMat = new THREE.MeshBasicMaterial({ color: 0xffbe5c, toneMapped: false, side: THREE.DoubleSide });
  ledMat.color.multiplyScalar(1.15);                           // glows through the bloom
  const grateMat = new THREE.MeshStandardMaterial({ color: 0x1d2125, roughness: 0.6, metalness: 0.5 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xcfcac0, roughness: 0.9 });
  const soilMat = new THREE.MeshStandardMaterial({ color: 0x6b4a32, roughness: 1 });
  const plantMat = new THREE.MeshStandardMaterial({ color: 0x3f8a4a, roughness: 0.8 });

  const zs = []; for (let z = TUNNEL_Z0; z >= TUNNEL_Z1 - 0.01; z -= 1.5) zs.push(z);
  zs.push(TUNNEL_Z1);
  const inner = X.motoIn, outer = X.motoIn + 4.5;     // the 4.5 m interior (the 0.6 m kerb2 is the inner wall's thickness)

  // vertical ribbon along a wall: from height h0 to h1 above the floor, at wall x
  function wallRibbon(x, h0, h1, mat, side, push = 0) {
    const pos = [], idx = [];
    zs.forEach((z, i) => {
      const fy = -tunnelDepth(z);
      const xx = x + push;
      pos.push(side * xx, Math.min(fy + h0, -0.05), z, side * xx, Math.min(fy + h1, -0.05), z);   // never above the road: on the ramps the strip only exists where the cutting is deep enough
      if (i) { const a = (i - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat);
    m.receiveShadow = true;
    return m;
  }

  [-1, 1].forEach((sd) => {
    // floor
    const pos = [], idx = [];
    zs.forEach((z, i) => {
      const fy = -tunnelDepth(z);
      pos.push(sd * inner, fy, z, sd * outer, fy, z);
      if (i) { const a = (i - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    });
    const fg = new THREE.BufferGeometry();
    fg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    fg.setIndex(idx); fg.computeVertexNormals();
    if (fg.attributes.normal.getY(0) < 0) { for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; } fg.setIndex(idx); fg.computeVertexNormals(); }
    const floor = new THREE.Mesh(fg, floorMat);
    floor.receiveShadow = true;
    group.add(floor);
    // walls (inner = the kerb2 wall, outer = the verge side), 0.12 m above the road so they read as a clean upstand
    [inner, outer].forEach((wx) => {
      const pw = [], pi = [];
      zs.forEach((z, i) => {
        const fy = -tunnelDepth(z);
        pw.push(sd * wx, fy, z, sd * wx, 0.12, z);
        if (i) { const a = (i - 1) * 2; pi.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
      });
      const wg = new THREE.BufferGeometry();
      wg.setAttribute('position', new THREE.Float32BufferAttribute(pw, 3));
      wg.setIndex(pi); wg.computeVertexNormals();
      const wall = new THREE.Mesh(wg, wallMat);
      wall.receiveShadow = true;
      group.add(wall);
      group.add(wallRibbon(wx, 0.9, 1.4, bandMat, sd, wx === inner ? 0.02 : -0.02));
      group.add(wallRibbon(wx, 2.45, 2.6, ledMat, sd, (wx === inner ? 0.03 : -0.03)));
    });
    // roof: the structure the cross street rides on (0.3 m slab, 3.2 m clear above the floor)
    const rz0 = TUNNEL_Z + CROSS.tunnelStreet, rz1 = TUNNEL_Z - CROSS.tunnelStreet;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(outer - inner + 0.6, 0.3, rz0 - rz1), roofMat);
    roof.position.set(sd * ((inner + outer) / 2), -0.15, (rz0 + rz1) / 2);
    group.add(roof);
    // drainage channel with a grate along the low point
    const grate = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.03, rz0 - rz1), grateMat);
    grate.position.set(sd * ((inner + outer) / 2 + 0.9), -tunnelDepth(TUNNEL_Z) + 0.02, (rz0 + rz1) / 2);
    group.add(grate);
    // planters on top of the portal walls (both ends, both walls)
    [[TUNNEL_Z0, -1], [TUNNEL_Z1, 1]].forEach(([pz, dirIn]) => {
      [inner - 0.3, outer + 0.2].forEach((wx) => {
        const base = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.3, 7), soilMat);
        base.position.set(sd * wx, 0.12 + 0.15, pz + dirIn * 4.5);
        const plants = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.35, 6.6), plantMat);
        plants.position.set(sd * wx, 0.12 + 0.47, pz + dirIn * 4.5);
        group.add(base, plants);
      });
    });
  });
  mergeStaticGroup(group);
  group.visible = false;
  return group;
}

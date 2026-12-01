import * as THREE from 'three';
import { CROSS, X } from './layout.js';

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
export const RAISED_CROSSINGS = [-70];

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

function decalTexture() {
  const W = 512, H = 1024;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 8;
  tex.encoding = THREE.sRGBEncoding;
  const draw = () => {
    g.clearRect(0, 0, W, H);
    g.fillStyle = '#ffffff';
    g.strokeStyle = '#ffffff';
    // pictogram: bus (left) + scooter (right), seen from the side
    g.save();
    g.translate(0, 40);
    g.fillRect(40, 60, 250, 110);                           // bus body
    g.clearRect(56, 76, 50, 42); g.clearRect(116, 76, 50, 42); g.clearRect(176, 76, 50, 42); g.clearRect(236, 76, 38, 42);
    g.beginPath(); g.arc(100, 176, 24, 0, Math.PI * 2); g.arc(236, 176, 24, 0, Math.PI * 2); g.fill();
    g.clearRect(94, 170, 12, 12); g.clearRect(230, 170, 12, 12);
    g.lineWidth = 12; g.lineCap = 'round';
    g.beginPath(); g.arc(352, 164, 26, 0, Math.PI * 2); g.stroke();      // scooter wheels
    g.beginPath(); g.arc(460, 164, 26, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.moveTo(352, 164); g.lineTo(392, 120); g.lineTo(436, 120); g.lineTo(460, 164); g.stroke();
    g.beginPath(); g.moveTo(436, 120); g.lineTo(446, 78); g.lineTo(474, 70); g.stroke();
    g.beginPath(); g.arc(404, 84, 18, 0, Math.PI * 2); g.fill();         // rider
    g.fillRect(392, 100, 22, 28);
    g.restore();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const font = (px) => `800 ${px}px "Bricolage Grotesque", Arial, sans-serif`;
    g.font = font(210); g.fillText('BAS', W / 2, 400);
    g.font = font(150); g.fillText('&', W / 2, 560);
    g.font = font(104); g.fillText('MOTOSIKAL', W / 2, 720);
    g.fillRect(40, 820, W - 80, 14);
    tex.needsUpdate = true;
  };
  draw();
  if (document.fonts && document.fonts.load) {
    document.fonts.load('800 100px "Bricolage Grotesque"').then(draw).catch(() => {});
  }
  return tex;
}

export function createBusMotoLane() {
  const group = new THREE.Group();
  group.position.y = 0.12;                                  // road surface

  const gaps = CROSS_STREETS.map((z) => [z, 6.5]).concat(RAISED_CROSSINGS.map((z) => [z, 4]));
  const segs = segments(gaps);

  // ---- kerbs -----------------------------------------------------------------------------
  const kerbMat = new THREE.MeshStandardMaterial({ color: 0xc9c6bf, roughness: 0.9 });
  const kerbs = new THREE.Group();
  group.add(kerbs);
  [[-X.kerbC, CROSS.kerb], [X.kerbC, CROSS.kerb], [0, CROSS.median]].forEach(([x, w]) => {
    segs.forEach(([a, b]) => {
      const geo = new THREE.BoxGeometry(w, 0.32, a - b);
      geo.translate(0, 0.16, 0);
      const m = new THREE.Mesh(geo, kerbMat);
      m.position.set(x, 0, (a + b) / 2);
      m.receiveShadow = true;
      kerbs.add(m);
    });
  });

  // reflector posts
  const postPos = [];
  segs.forEach(([a, b]) => {
    for (let z = Math.floor(a / 6) * 6; z >= b + 0.5; z -= 6) {
      if (z > a - 0.5) continue;
      postPos.push(-X.kerbC, z, X.kerbC, z);
    }
  });
  const postGeo = new THREE.BoxGeometry(0.12, 0.62, 0.12);
  postGeo.translate(0, 0.32 + 0.31, 0);
  const postMat = new THREE.MeshStandardMaterial({ color: 0x0047ab, roughness: 0.5, emissive: 0x0a2a66, emissiveIntensity: 0.5 });
  const posts = new THREE.InstancedMesh(postGeo, postMat, postPos.length / 2);
  const pm = new THREE.Matrix4();
  for (let i = 0; i < postPos.length / 2; i++) {
    pm.makeTranslation(postPos[i * 2], 0, postPos[i * 2 + 1]);
    posts.setMatrixAt(i, pm);
  }
  posts.instanceMatrix.needsUpdate = true;
  kerbs.add(posts);

  // ---- road text -------------------------------------------------------------------------
  const decalMat = new THREE.MeshBasicMaterial({
    map: decalTexture(), transparent: true, opacity: 0, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4
  });
  const decalGeo = new THREE.PlaneGeometry(3.4, 6.8);
  const decals = new THREE.Group();
  decals.position.y = 0.15 - 0.12;
  group.add(decals);
  for (let z = 40; z > LANE_Z_MIN; z -= 36) {
    if (gaps.some(([c, h]) => Math.abs(z - c) < h + 3.5)) continue;
    [-X.busC, X.busC].forEach((x) => {
      const d = new THREE.Mesh(decalGeo, decalMat);
      d.rotation.set(-Math.PI / 2, 0, x < 0 ? 0 : Math.PI);   // text reads along each lane's direction of travel
      d.position.set(x, 0, z);
      d.renderOrder = 3;
      decals.add(d);
    });
  }

  group.visible = false;
  function setFactor(f) {
    group.visible = f > 0.003;
    kerbs.scale.y = Math.max(0.001, smooth(0, 0.6, f));
    decalMat.opacity = f;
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
  const slabGeo = new THREE.BoxGeometry(X.busOuter * 2, 0.12, 7);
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
  const lineGeo = new THREE.BoxGeometry(X.busOuter - X.carInner, 0.02, 0.4);
  const m4 = new THREE.Matrix4();

  RAISED_CROSSINGS.forEach((zc) => {
    const g = new THREE.Group();
    g.position.set(0, 0.12, zc);
    const slab = new THREE.Mesh(slabGeo, slabMat);
    slab.receiveShadow = true;
    g.add(slab);
    const nBars = 17;
    const bars = new THREE.InstancedMesh(barGeo, barMat, nBars);
    for (let i = 0; i < nBars; i++) {
      m4.makeTranslation(-11.2 + i * 1.4, 0, 0);
      bars.setMatrixAt(i, m4);
    }
    bars.instanceMatrix.needsUpdate = true;
    g.add(bars);
    [-1, 1].forEach((sx) => {
      const px = sx * (X.walkIn + 0.4), pz = 3.9;      // signals stand on the verge at the edge of the bike track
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
    const l1 = new THREE.Mesh(lineGeo, lineMat); l1.position.set(-(X.busOuter + X.carInner) / 2, 0.03, 7.5);
    const l2 = new THREE.Mesh(lineGeo, lineMat); l2.position.set((X.busOuter + X.carInner) / 2, 0.03, -7.5);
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

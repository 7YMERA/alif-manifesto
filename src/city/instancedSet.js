import * as THREE from 'three';

/**
 * Draws many clones of one (merged) model as a few InstancedMesh calls instead of clones x materials separate draws.
 *
 * The scene code keeps working with plain `proxies`: empty Object3Ds in the scene graph that carry each clone's position,
 * rotation, scale and `visible` exactly as before. `sync()` (call once per frame) notices when a proxy's world matrix or
 * visibility changed and rewrites only that chunk's instance matrices; nothing is allocated per frame.
 * The instanced meshes must sit under a parent whose own world transform is the identity (the scene `world`, or a group at the origin);
 * each instance carries its proxy's full world matrix. Proxies are sorted by z into chunks so a chunk far behind or beyond the fog is skipped entirely.
 *
 * `template` is a model root from prepGLB (its own scale / rotation / ground offset is baked into every instance).
 * `tint(proxy, mesh)` may return a hex colour for a mesh (per-instance colour, e.g. a bike's Body); other meshes ignore it.
 */
export class InstancedSet {
  constructor({ template, proxies, parent, chunkSize = 0, cast = false, receive = true, extent = 14, cull = 0, tint = null }) {
    this.proxies = proxies;
    this.tint = tint;
    this.cull = cull;            // per-instance view test radius (0 = none): InstancedMesh cannot be culled per instance by three
    this._s = new THREE.Sphere();
    template.updateMatrixWorld(true);
    const base = new THREE.Matrix4().copy(template.matrix);
    const inv = new THREE.Matrix4().copy(template.matrixWorld).invert();
    this.parts = [];
    template.traverse((o) => {
      if (!o.isMesh) return;
      const rel = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);   // mesh relative to the template root
      this.parts.push({ geo: o.geometry, mat: o.material, local: new THREE.Matrix4().multiplyMatrices(base, rel) });
    });
    const sorted = proxies.map((p, i) => ({ p, z: p.position.z })).sort((a, b) => b.z - a.z).map((x) => x.p);
    const n = chunkSize > 0 ? chunkSize : sorted.length;
    this.chunks = [];
    for (let i = 0; i < sorted.length; i += n) {
      const list = sorted.slice(i, i + n);
      let cx = 0, cy = 0, cz = 0;
      list.forEach((p) => { cx += p.position.x; cy += p.position.y; cz += p.position.z; });
      cx /= list.length; cy /= list.length; cz /= list.length;
      let rad = 0;
      list.forEach((p) => { rad = Math.max(rad, Math.hypot(p.position.x - cx, p.position.y - cy, p.position.z - cz)); });
      const chunk = {
        list, sphere: new THREE.Sphere(new THREE.Vector3(cx, cy + 4, cz), rad + extent + 8),
        cache: new Float32Array(list.length * 17), meshes: [], dirty: true, moving: chunkSize === 0
      };
      this.parts.forEach((part) => {
        const im = new THREE.InstancedMesh(part.geo, part.mat, list.length);
        im.castShadow = cast;
        im.receiveShadow = receive;
        im.frustumCulled = false;
        im.userData.part = part;
        if (tint) { im.setColorAt(0, new THREE.Color(0xffffff)); im.userData.colored = false; }   // allocates the colour buffer at full capacity
        im.count = 0;
        (parent || template.parent).add(im);
        chunk.meshes.push(im);
      });
      this.chunks.push(chunk);
    }
    this._m = new THREE.Matrix4();
    this._c = new THREE.Color();
  }

  /** Call once per frame (after the scene code has moved / scaled / shown the proxies). `frustum` is the camera's view frustum:
   *  InstancedMesh cannot be frustum-culled per instance, so whole chunks outside the view are switched off here. */
  sync(frustum) {
    const ch = this.chunks;
    for (let ci = 0; ci < ch.length; ci++) {
      const c = ch[ci];
      const inRange = c.moving || frustum.intersectsSphere(c.sphere);
      for (let k = 0; k < c.meshes.length; k++) c.meshes[k].visible = inRange;
      if (!inRange) continue;
      // detect changes in visibility or world matrix
      let dirty = c.dirty;
      const list = c.list;
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        p.updateWorldMatrix(true, false);
        const e = p.matrixWorld.elements, o = i * 17;
        let shown = p.visible;
        for (let q = p.parent; shown && q; q = q.parent) if (!q.visible) shown = false;   // a hidden ancestor hides the proxy too
        if (shown && this.cull > 0) {
          this._s.center.set(e[12], e[13] + this.cull * 0.4, e[14]);
          this._s.radius = this.cull;
          shown = frustum.intersectsSphere(this._s);
        }
        p._shown = shown;
        const vis = shown ? 1 : 0;
        if (c.cache[o + 16] !== vis) { dirty = true; c.cache[o + 16] = vis; }
        if (!shown) continue;
        for (let j = 0; j < 16; j++) { if (c.cache[o + j] !== e[j]) { dirty = true; c.cache[o + j] = e[j]; } }
      }
      if (!dirty) continue;
      c.dirty = false;
      let n = 0;
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        if (!p._shown) continue;
        for (let k = 0; k < c.meshes.length; k++) {
          const im = c.meshes[k];
          this._m.multiplyMatrices(p.matrixWorld, im.userData.part.local);
          im.setMatrixAt(n, this._m);
          if (this.tint) {
            const hex = this.tint(p, im.userData.part);
            if (hex !== null && hex !== undefined) { im.setColorAt(n, this._c.setHex(hex)); im.userData.colored = true; }
            else if (im.instanceColor) im.setColorAt(n, this._c.setHex(0xffffff));
          }
        }
        n++;
      }
      for (let k = 0; k < c.meshes.length; k++) {
        const im = c.meshes[k];
        im.count = n;
        im.instanceMatrix.needsUpdate = true;
        if (im.instanceColor) im.instanceColor.needsUpdate = true;
        if (n === 0) im.visible = false;
      }
    }
  }
}

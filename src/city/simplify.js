import * as THREE from 'three';

/**
 * Vertex-clustering simplifier for far LODs: snaps every vertex to a `cell` m grid, merges the vertices in one cell (attributes
 * averaged) and drops triangles that collapse. Crude, but at 30+ m a bus, a motorbike or a tree reads the same with a third
 * of the triangles. Returns a new non-indexed-free (indexed) geometry; the source is untouched.
 */
export function clusterSimplify(src, cell) {
  const pos = src.attributes.position;
  const names = ['position', 'normal', 'uv', 'color'].filter((n) => src.attributes[n]);
  const index = src.index ? src.index.array : null;
  const count = index ? index.length : pos.count;
  const map = new Map();
  const remap = new Int32Array(pos.count).fill(-1);
  const sums = names.map((n) => []);
  const nOf = [];
  const keyOf = (i) => Math.round(pos.getX(i) / cell) + ',' + Math.round(pos.getY(i) / cell) + ',' + Math.round(pos.getZ(i) / cell);
  // vertices are keyed per cell AND per material-visible attribute class (colour bucket) so a tyre does not smear into a body
  const col = src.attributes.color;
  const bucket = (i) => (col ? ((Math.round(col.getX(i) * 3) * 4 + Math.round(col.getY(i) * 3)) * 4 + Math.round(col.getZ(i) * 3)) : 0);
  const out = [];
  for (let t = 0; t < count; t += 3) {
    const a = index ? index[t] : t, b = index ? index[t + 1] : t + 1, c = index ? index[t + 2] : t + 2;
    const ids = [a, b, c].map((i) => {
      if (remap[i] >= 0) return remap[i];
      const k = keyOf(i) + '|' + bucket(i);
      let id = map.get(k);
      if (id === undefined) { id = nOf.length; map.set(k, id); nOf.push(0); names.forEach((n, ni) => { const sz = src.attributes[n].itemSize; for (let q = 0; q < sz; q++) sums[ni].push(0); }); }
      remap[i] = id;
      nOf[id]++;
      names.forEach((n, ni) => { const at = src.attributes[n], sz = at.itemSize; for (let q = 0; q < sz; q++) sums[ni][id * sz + q] += at.array[i * sz + q]; });
      return id;
    });
    if (ids[0] !== ids[1] && ids[1] !== ids[2] && ids[0] !== ids[2]) out.push(ids[0], ids[1], ids[2]);
  }
  const g = new THREE.BufferGeometry();
  names.forEach((n, ni) => {
    const sz = src.attributes[n].itemSize;
    const arr = new Float32Array(nOf.length * sz);
    for (let id = 0; id < nOf.length; id++) {
      const inv = 1 / nOf[id];
      for (let q = 0; q < sz; q++) arr[id * sz + q] = sums[ni][id * sz + q] * inv;
      if (n === 'normal') { const l = Math.hypot(arr[id * 3], arr[id * 3 + 1], arr[id * 3 + 2]) || 1; arr[id * 3] /= l; arr[id * 3 + 1] /= l; arr[id * 3 + 2] /= l; }
    }
    g.setAttribute(n, new THREE.BufferAttribute(arr, sz));
  });
  g.setIndex(out);
  g.computeBoundingSphere();
  return g;
}

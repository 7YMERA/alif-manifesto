/**
 * Clean shading for the SketchUp landmark exports (Merdeka 118, The Exchange 106).
 *
 * Their triangles are wound at random, so `computeVertexNormals` averages normals that point in opposite
 * directions (patchy, dark facets) and flat shading shows every slightly non-coplanar facade triangle as its
 * own shade (faint triangle marks). This re-winds every triangle to face away from the tower's vertical axis
 * (near-horizontal faces face up), then gives each corner the average of the neighbouring face normals that
 * lie within `creaseDeg` of its own face: smooth across a facade, sharp at real edges.
 *
 * Pure: no THREE, no DOM. Returns non-indexed `positions` and `normals` (Float32Array, xyz per corner).
 */
export function orientAndSmooth(pos, idx, creaseDeg = 30) {
  const triCount = Math.floor(idx.length / 3);
  // the tower's vertical axis: centre of the referenced vertices, in x and z
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (let i = 0; i < idx.length; i++) {
    const x = pos[idx[i] * 3], z = pos[idx[i] * 3 + 2];
    if (x < minX) minX = x; if (x > maxX) maxX = x;
    if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
  }
  const ax = (minX + maxX) / 2, az = (minZ + maxZ) / 2;

  const corner = new Uint32Array(triCount * 3); // vertex index per corner, after re-winding
  const fn = new Float32Array(triCount * 3); // unit face normal
  const fa = new Float32Array(triCount); // face area (weight)
  for (let t = 0; t < triCount; t++) {
    let a = idx[t * 3], b = idx[t * 3 + 1], c = idx[t * 3 + 2];
    const ax0 = pos[a * 3], ay0 = pos[a * 3 + 1], az0 = pos[a * 3 + 2];
    const e1x = pos[b * 3] - ax0, e1y = pos[b * 3 + 1] - ay0, e1z = pos[b * 3 + 2] - az0;
    const e2x = pos[c * 3] - ax0, e2y = pos[c * 3 + 1] - ay0, e2z = pos[c * 3 + 2] - az0;
    let nx = e1y * e2z - e1z * e2y, ny = e1z * e2x - e1x * e2z, nz = e1x * e2y - e1y * e2x;
    const len = Math.hypot(nx, ny, nz);
    if (len > 1e-12) { nx /= len; ny /= len; nz /= len; } else { nx = 0; ny = 1; nz = 0; }
    // which way is "out": up for roofs and floors, away from the axis for walls
    const cx = (ax0 + pos[b * 3] + pos[c * 3]) / 3 - ax, cz = (az0 + pos[b * 3 + 2] + pos[c * 3 + 2]) / 3 - az;
    const out = Math.abs(ny) > 0.7 ? ny : nx * cx + nz * cz;
    if (out < 0) { const s = b; b = c; c = s; nx = -nx; ny = -ny; nz = -nz; }
    corner[t * 3] = a; corner[t * 3 + 1] = b; corner[t * 3 + 2] = c;
    fn[t * 3] = nx; fn[t * 3 + 1] = ny; fn[t * 3 + 2] = nz;
    fa[t] = len / 2;
  }

  // faces touching each position (positions are quantised so duplicated vertices still join up)
  const key = (v) => `${Math.round(pos[v * 3] * 1000)},${Math.round(pos[v * 3 + 1] * 1000)},${Math.round(pos[v * 3 + 2] * 1000)}`;
  const vKey = new Map();
  const keyOf = (v) => { let k = vKey.get(v); if (k === undefined) { k = key(v); vKey.set(v, k); } return k; };
  const faces = new Map();
  for (let i = 0; i < corner.length; i++) {
    const k = keyOf(corner[i]);
    let list = faces.get(k);
    if (!list) { list = []; faces.set(k, list); }
    list.push((i / 3) | 0);
  }

  const cos = Math.cos((creaseDeg * Math.PI) / 180);
  const positions = new Float32Array(corner.length * 3);
  const normals = new Float32Array(corner.length * 3);
  for (let i = 0; i < corner.length; i++) {
    const v = corner[i], t = (i / 3) | 0;
    positions[i * 3] = pos[v * 3]; positions[i * 3 + 1] = pos[v * 3 + 1]; positions[i * 3 + 2] = pos[v * 3 + 2];
    const fx = fn[t * 3], fy = fn[t * 3 + 1], fz = fn[t * 3 + 2];
    let sx = 0, sy = 0, sz = 0;
    for (const o of faces.get(keyOf(v))) {
      const ox = fn[o * 3], oy = fn[o * 3 + 1], oz = fn[o * 3 + 2];
      if (ox * fx + oy * fy + oz * fz >= cos) { sx += ox * fa[o]; sy += oy * fa[o]; sz += oz * fa[o]; }
    }
    const l = Math.hypot(sx, sy, sz);
    if (l > 1e-12) { normals[i * 3] = sx / l; normals[i * 3 + 1] = sy / l; normals[i * 3 + 2] = sz / l; }
    else { normals[i * 3] = fx; normals[i * 3 + 1] = fy; normals[i * 3 + 2] = fz; }
  }
  return { positions, normals };
}

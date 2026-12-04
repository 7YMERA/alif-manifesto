import * as THREE from 'three';
import { BufferGeometryUtils } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * Replaces the plain meshes of a static group (built once, never moved) by one merged mesh per material and render order,
 * so a street full of kerbs and boxes costs a handful of draw calls. Geometry is baked into the group's own space.
 */
export function mergeStaticGroup(group) {
  group.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(group.matrixWorld).invert();
  const buckets = new Map();
  const meshes = [];
  group.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && !Array.isArray(o.material) && !o.userData.keep) meshes.push(o); });
  meshes.forEach((o) => {
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    ['uv2', 'color', 'tangent'].forEach((n) => { if (g.attributes[n]) g.deleteAttribute(n); });
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    if (!g.attributes.normal) g.computeVertexNormals();
    g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    const key = o.material.uuid + '|' + o.renderOrder;
    if (!buckets.has(key)) buckets.set(key, { mat: o.material, ro: o.renderOrder, cast: o.castShadow, recv: o.receiveShadow, geos: [] });
    buckets.get(key).geos.push(g);
    o.parent.remove(o);
    o.geometry.dispose();
  });
  buckets.forEach((b) => {
    const merged = BufferGeometryUtils.mergeBufferGeometries(b.geos, false);
    b.geos.forEach((g) => g.dispose());
    const m = new THREE.Mesh(merged, b.mat);
    m.renderOrder = b.ro; m.castShadow = b.cast; m.receiveShadow = b.recv;
    group.add(m);
  });
  return group;
}

/**
 * Bakes plain-coloured geometries ({ geo, color }) into ONE vertex-coloured mesh (one draw call for kerbs, planted strips, lanes,
 * hedges, benches...). Position + normal only. The mesh is flagged `keep` so mergeStaticGroup leaves its colours alone.
 */
export function bakePlain(list, { roughness = 0.85, receive = true } = {}) {
  const geos = list.map(({ geo, color }) => {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    ['uv', 'uv2', 'color', 'tangent'].forEach((n) => { if (g.attributes[n]) g.deleteAttribute(n); });
    if (!g.attributes.normal) g.computeVertexNormals();
    const n = g.attributes.position.count, c = new Float32Array(n * 3), k = new THREE.Color(color);
    for (let i = 0; i < n; i++) { c[i * 3] = k.r; c[i * 3 + 1] = k.g; c[i * 3 + 2] = k.b; }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    return g;
  });
  const merged = BufferGeometryUtils.mergeBufferGeometries(geos, false);
  geos.forEach((g) => g.dispose());
  const mesh = new THREE.Mesh(merged, new THREE.MeshStandardMaterial({ vertexColors: true, roughness }));
  mesh.receiveShadow = receive;
  mesh.userData.keep = true;
  return mesh;
}

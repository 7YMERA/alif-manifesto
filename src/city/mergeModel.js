import * as THREE from 'three';
import { BufferGeometryUtils } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const _inv = new THREE.Matrix4();
const _m = new THREE.Matrix4();

/**
 * glTF exports from Blender arrive as hundreds of tiny meshes (one per bolt, vine and stair). Each is a draw call, and a
 * shadow-pass draw call too. This folds every static mesh under `root` into ONE mesh per material (and per optional
 * `tagOf(mesh)` bucket, kept as userData.tag), in root-local space, so a whole model costs a handful of calls.
 * Materials are shared, never cloned. Node names below `root` are lost, so merge per addressable root only.
 */
export function mergeUnder(root, tagOf) {
  root.updateMatrixWorld(true);
  _inv.copy(root.matrixWorld).invert();
  const groups = new Map();
  const meshes = [];
  root.traverse((o) => { if (o.isMesh && !o.isSkinnedMesh && o.geometry && !Array.isArray(o.material)) meshes.push(o); });
  if (meshes.length < 2) return;
  meshes.forEach((o) => {
    const tag = tagOf ? tagOf(o) || '' : '';
    const key = o.material.uuid + '|' + tag + '|' + (o.geometry.index ? 'i' : 'n');
    let g = groups.get(key);
    if (!g) { g = { mat: o.material, tag, geos: [] }; groups.set(key, g); }
    const geo = o.geometry.clone();
    Object.keys(geo.attributes).forEach((k) => { if (k !== 'position' && k !== 'normal' && k !== 'uv') geo.deleteAttribute(k); });
    if (!geo.attributes.normal) geo.computeVertexNormals();
    if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
    _m.multiplyMatrices(_inv, o.matrixWorld);
    geo.applyMatrix4(_m);
    g.geos.push(geo);
  });
  meshes.forEach((o) => { o.parent.remove(o); });
  // drop now-empty groups so traversals stay short
  const prune = (n) => { for (let i = n.children.length - 1; i >= 0; i--) { const c = n.children[i]; prune(c); if (!c.isMesh && c.children.length === 0 && c !== root) n.remove(c); } };
  prune(root);
  groups.forEach((g) => {
    const geo = g.geos.length > 1 ? BufferGeometryUtils.mergeBufferGeometries(g.geos, false) : g.geos[0];
    if (!geo) return;
    g.geos.forEach((x) => { if (x !== geo) x.dispose(); });
    const mesh = new THREE.Mesh(geo, g.mat);
    mesh.name = (root.name || 'model') + '_' + (g.mat.name || 'mat');
    mesh.userData.tag = g.tag;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    root.add(mesh);
  });
}

/** Merge a loaded glTF scene in place: per top-level node (so names like Ped_Worker / TOD_Block_A survive), loose meshes together. */
export function mergeScene(scene, tagOf) {
  const tops = scene.children.slice();
  const loose = [];
  tops.forEach((t) => {
    if (t.isMesh && t.children.length === 0) loose.push(t);
    else if (t.children.length) mergeUnder(t, tagOf);
  });
  if (loose.length > 1) {
    // fold the loose meshes under a throwaway group so the same routine applies, then hand the results back to the scene
    const tmp = new THREE.Group();
    loose.forEach((m) => { scene.remove(m); tmp.add(m); });
    tmp.updateMatrixWorld(true);
    mergeUnder(tmp, tagOf);
    tmp.children.slice().forEach((c) => scene.add(c));
  }
}

/**
 * Flat-colour models (pedestrians, trees, planters, vine modules...) fold into ONE mesh per root: each material's colour is baked
 * into a vertex colour and a single vertex-colour material is used, so the model costs one draw call instead of one per material.
 * Textured, transparent and emissive materials stay separate meshes (they need their own material).
 * Each call makes its own material, so animating one model's opacity never touches another's.
 */
const needsOwnMaterial = (m) => !!(m.map || m.transparent || m.opacity < 1 || (m.emissive && m.emissive.getHex() !== 0 && m.emissiveIntensity > 0));
export function bakeVertexColors(scene) {
  const bakedMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0.04, name: 'baked' });
  mergeScene(scene);                        // one mesh per material first (also folds loose meshes directly under the scene)
  const bake = (host, parts) => {
    if (parts.length < 2) return;
    const geos = parts.map((o) => {
      const g = o.geometry.clone();
      const c = o.material.color;
      const n = g.attributes.position.count;
      const arr = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
      g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
      return g;
    });
    const merged = BufferGeometryUtils.mergeBufferGeometries(geos, false);
    if (!merged) return;
    parts.forEach((o) => o.parent.remove(o));
    const mesh = new THREE.Mesh(merged, bakedMat);
    mesh.name = (host.name || 'model') + '_baked';
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    host.add(mesh);
  };
  const ok = (o) => o.isMesh && !Array.isArray(o.material) && !needsOwnMaterial(o.material);
  scene.children.filter((c) => !c.isMesh).forEach((top) => {
    const parts = [];
    top.traverse((o) => { if (ok(o)) parts.push(o); });
    bake(top, parts);
  });
  bake(scene, scene.children.filter(ok));   // loose meshes that sit directly under the scene
}

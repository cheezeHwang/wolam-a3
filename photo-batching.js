import * as THREE from 'three';

// Batch static parts that share their material and parent transform. Grouping
// within sectors keeps frustum culling effective across the unit.
const dimensions = new THREE.Vector3();
const size = new THREE.Vector3();
const matrix = new THREE.Matrix4();

// Merge same-material box (or shared-geometry) meshes under one parent into
// a single InstancedMesh, preserving each mesh's transform.
export function mergeBoxes(parent, meshes, unitBox) {
  const first = meshes[0];
  const box = first.geometry.type === 'BoxGeometry';
  const geometry = box ? unitBox : first.geometry;
  const batch = new THREE.InstancedMesh(geometry, first.material, meshes.length);
  batch.castShadow = first.castShadow;
  batch.receiveShadow = first.receiveShadow;
  batch.userData.hideInOverview = first.userData.hideInOverview;
  batch.renderOrder = first.renderOrder;
  batch.visible = first.visible;
  meshes.forEach((mesh, index) => {
    size.copy(mesh.scale);
    if (box) {
      const {width, height, depth} = mesh.geometry.parameters;
      size.multiply(dimensions.set(width, height, depth));
    }
    batch.setMatrixAt(index, matrix.compose(mesh.position, mesh.quaternion, size));
    mesh.removeFromParent();
  });
  batch.computeBoundingSphere();
  parent.add(batch);
  return box;
}

export function batchPhotoBoxes(groups, mirrors, floors) {
  const excluded = new Set(floors);
  const parents = [];
  const seen = new Set();
  const unitBox = new THREE.BoxGeometry(1,1,1);
  let usingUnitBox = false;
  for (const group of groups) group.traverse(node => {
    if (!node.isMesh && node.children.length && !seen.has(node)) {
      seen.add(node);
      parents.push(node);
    }
  });

  for (const parent of parents) {
    const batches = new Map();
    for (const mesh of parent.children) {
      const m = mesh.material;
      const geometry = mesh.geometry;
      if (!mesh.isMesh || mesh.isInstancedMesh || mesh.children.length ||
          mesh.userData.wall || mesh.userData.noPhotoBatch || excluded.has(mesh) ||
          m?.transparent || Array.isArray(m) || m === mirrors ||
          mesh.customDepthMaterial || mesh.customDistanceMaterial ||
          !mesh.frustumCulled || mesh.layers.mask !== 1 ||
          mesh.scale.x <= 0 || mesh.scale.y <= 0 || mesh.scale.z <= 0) continue;
      const box = geometry.type === 'BoxGeometry';
      if (box) {
        const {width,height,depth,widthSegments,heightSegments,depthSegments} = geometry.parameters;
        if (width <= 0 || height <= 0 || depth <= 0 ||
            widthSegments !== 1 || heightSegments !== 1 || depthSegments !== 1) continue;
      }
      const {x,z} = mesh.position;
      const key = [box ? 'box' : geometry.id, m.id, mesh.castShadow, mesh.receiveShadow, mesh.userData.hideInOverview === true,
        mesh.visible, mesh.renderOrder, Math.floor(x/2.8), Math.floor(z/2.8)].join('/');
      const batch = batches.get(key);
      if (batch) batch.push(mesh);
      else batches.set(key,[mesh]);
    }
    for (const meshes of batches.values()) {
      if (meshes.length < 3) continue;
      usingUnitBox = mergeBoxes(parent, meshes, unitBox) || usingUnitBox;
    }
  }
  if (!usingUnitBox) unitBox.dispose();
}

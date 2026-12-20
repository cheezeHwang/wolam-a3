import * as THREE from 'three';

export function collectInstances(tileSize,capacity,colored=false){
  const matrices=new Float32Array(capacity*16);
  const colors=colored?new Float32Array(capacity*3):null;
  const tiles=new Map();
  let count=0;
  return {
    add(matrix,color){
      const x=Math.floor(matrix.elements[12]/tileSize),z=Math.floor(matrix.elements[14]/tileSize);
      const key=x+':'+z;
      let tile=tiles.get(key);
      if(!tile){tile=[];tiles.set(key,tile)}
      matrix.toArray(matrices,count*16);
      if(colors)color.toArray(colors,count*3);
      tile.push(count++);
    },
    pack(geometry){
      if(!geometry.boundingSphere)geometry.computeBoundingSphere();
      const transformed=new THREE.Sphere(),matrix=new THREE.Matrix4();
      return Array.from(tiles.values(),tile=>{
        const transforms=new Float32Array(tile.length*16),tints=colors?new Float32Array(tile.length*3):null;
        const sphere=new THREE.Sphere();
        for(let i=0;i<tile.length;i++){
          const source=tile[i];
          matrix.fromArray(matrices,source*16).toArray(transforms,i*16);
          if(colors){
            tints[i*3]=colors[source*3];tints[i*3+1]=colors[source*3+1];tints[i*3+2]=colors[source*3+2];
          }
          sphere.union(transformed.copy(geometry.boundingSphere).applyMatrix4(matrix));
        }
        return {transforms,tints,sphere};
      });
    }
  };
}

export function addInstanceTiles(parent,geometry,material,tiles,castShadow=false,receiveShadow=false){
  for(const {transforms,tints,sphere} of tiles){
    const mesh=new THREE.InstancedMesh(geometry,material,0);
    mesh.count=transforms.length/16;
    mesh.instanceMatrix=new THREE.InstancedBufferAttribute(transforms,16);
    if(tints)mesh.instanceColor=new THREE.InstancedBufferAttribute(tints,3);
    mesh.boundingSphere=sphere;
    mesh.castShadow=castShadow;mesh.receiveShadow=receiveShadow;
    parent.add(mesh);
  }
}

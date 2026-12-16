import * as THREE from 'three';

// B2 block, in the developer's north-up site plan scaled to 850 px in width.
// Counts by type and storey band in the 2024-12-20 offering table give 201=8,
// 205=28, 207=26, remaining towers=29 (201 has three homes per level).
const towers=[
  [201,318,561,  3, 8,3],[202,315,454,  8,29,4],[203,315,302, 16,29,4],
  [204,289,215, 18,29,4],[205,434,317,-38,28,4],
  [206,431,398,-35,29,4],[207,405,515,  7,26,4]
];
export function buildNeighbour(scene){
  const future=new THREE.Group();
  future.name='월암 디에트르 레이크파크 B2';
  scene.add(future);
  const cube=new THREE.BoxGeometry();
  const graphite=new THREE.MeshStandardMaterial({color:0x555f69});
  const top=new THREE.MeshStandardMaterial({color:0xd5d4ca});
  const edge=new THREE.MeshStandardMaterial({color:0xb6b7b6});
  const wall=new THREE.MeshStandardMaterial({color:0xebe6db});
  const facades={};
  function facade(n){
    if(facades[n])return facades[n];
    const c=document.createElement('canvas');c.width=320;c.height=72;
    const ctx=c.getContext('2d');
    ctx.fillStyle='#e7e4dc';ctx.fillRect(0,0,320,72);
    ctx.fillStyle='#49596a';ctx.fillRect(112,0,87,72);
    for(const [x,w] of [[9,91],[123,64],[212,48],[270,35]]){
      const g=ctx.createLinearGradient(0,6,0,60);
      g.addColorStop(0,'#385368');g.addColorStop(.6,'#7993a3');g.addColorStop(1,'#495b6b');
      ctx.fillStyle=g;ctx.fillRect(x,5,w,55);
      ctx.fillStyle='#c8cdd0';ctx.fillRect(x+w*.44,5,2,55);ctx.fillRect(x,44,w,2);
    }
    ctx.fillStyle='#aaa79f';ctx.fillRect(0,70,320,2);
    const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
    tex.wrapT=THREE.RepeatWrapping;tex.repeat.y=n;
    return facades[n]=new THREE.MeshStandardMaterial({map:tex});
  }
  for(const [id,u,v,angle,n,count] of towers){
    const hub=new THREE.Group();
    hub.position.set((u-379)*.625,0,(v-33)*.625);
    hub.rotation.y=-angle*Math.PI/180;future.add(hub);
    const h=n*2.9+2;
    function block(x,z,w,d,rot,mat,bottom,height,body=false){
      const mesh=new THREE.Mesh(cube,mat);
      mesh.position.set(x,bottom+height/2,z);mesh.rotation.y=rot;
      mesh.scale.set(w,height,d);mesh.castShadow=true;mesh.receiveShadow=true;
      if(body)mesh.userData.neighbour=id;
      hub.add(mesh);
    }
    block(0,0,12,13,0,graphite,0,h+2.6,true);
    block(0,0,12.6,13.6,0,top,h+2.6,.45);
    const glass=facade(n);
    for(const [x,z,angle] of [[-6,10,0],[6,10,0],[11,-6,.71],...count===4?[[-11,-6,-.71]]:[]]){
      block(x,z,12.6,10.6,angle,[edge,edge,top,graphite,glass,glass],0,h,true);
      block(x,z,13,11,angle,wall,h,.86);
    }
  }
  return future;
}

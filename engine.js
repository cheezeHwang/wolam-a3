import * as THREE from 'three';
import {mapPoint,pads} from './circulation.js';
import {wx,wz} from './levels.js';
import {grade} from './landscape.js';

// An illustrative pump truck on the east-facing wing of 303, in metres.
export function addFireEngine(scene){
  const [,u,v,a]=pads.find(([id,,,deg])=>id===303&&deg===0);
  const [x,z]=mapPoint(u,v),truck=new THREE.Group();
  truck.position.set(wx(x),grade(wx(x),wz(z))+.06,wz(z));
  truck.rotation.y=-a*Math.PI/180;
  scene.add(truck);
  const boxes=[],wheels=[];
  const red=0xcd2116,white=0xfff7e7,glass=0x203642,rubber=0x202326,steel=0xbfc8cd,yellow=0xffca0b;
  function box(color,x,y,z,l,h,w){boxes.push([color,x,y,z,l,h,w])}
  box(rubber,0,.71,0,8.04,.41,2.1);
  box(red,-2.65,1.93,0,2.85,2.18,2.36);
  box(red,1.5,1.91,0,5.14,2.14,2.44);
  box(white,-2.65,3.04,0,2.88,.13,2.4);
  box(glass,-4.09,2.34,0,.06,.95,2.21);
  box(rubber,-4.105,1.38,0,.06,.5,1.35);
  box(steel,-4.14,.84,0,.17,.27,2.42);
  box(white,-3.61,3.18,0,.36,.14,1.97);
  for(const side of [-1,1]){
    box(0xf92c18,-3.61,3.21,side*.68,.35,.19,.66);
    box(white,-4.12,1.25,side*.95,.07,.24,.37);
    box(glass,-4,2.28,side*1.36,.21,.45,.16);
    box(steel,-4,2.52,side*1.26,.12,.08,.3);
    for(const cx of [-3.34,-2.02])box(glass,cx,2.36,side*1.19,1.13,.91,.06);
    box(white,-2.64,1.61,side*1.198,2.82,.21,.06);
    box(yellow,.03,1.37,side*1.23,8.05,.12,.05);
    for(const cx of [-.16,1.48,3.11]){
      box(steel,cx,2.19,side*1.226,1.44,1.3,.05);
      for(let i=0;i<7;i++)box(0x838d93,cx,1.62+i*.181,side*1.26,1.42,.027,.02);
      box(rubber,cx,1.68,side*1.28,.38,.06,.035);
    }
    for(const cx of [-2.91,1.86,3.06]){
      for(const [color,r,w,d] of [[rubber,.55,.35,1.09],[steel,.3,.065,1.28],[rubber,.14,.07,1.32]])
        wheels.push([color,cx,.55,side*d,r,w,r]);
    }
    box(steel,1.5,3.09,side*1.1,5.14,.16,.11);
    box(steel,1.42,3.26,side*.4,5.07,.18,.085);
  }
  for(let i=0;i<14;i++)box(white,-.91+i*.353,3.26,0,.071,.073,.76);
  const material=new THREE.MeshStandardMaterial({roughness:.55});
  for(const [geometry,parts] of [[new THREE.BoxGeometry(),boxes],[new THREE.CylinderGeometry(1,1,1,16).rotateX(Math.PI/2),wheels]]){
    const mesh=new THREE.InstancedMesh(geometry,material,parts.length);
    parts.forEach(([color,x,y,z,l,h,w],i)=>{
      mesh.setMatrixAt(i,new THREE.Matrix4().makeScale(l,h,w).setPosition(x,y,z));
      mesh.setColorAt(i,new THREE.Color(color));
    });
    mesh.castShadow=mesh.receiveShadow=true;
    truck.add(mesh);
  }
  return truck;
}

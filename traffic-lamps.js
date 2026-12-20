import * as THREE from 'three';
import {grade} from './landscape.js';
import {approaches,crosswalks,vehicleLight,pedestrianLight} from './traffic-signals.js';

export function addTrafficLamps(parent){
  const housings=[], steel=[], bulbs=[];
  const yaw=vector=>Math.atan2(vector.x,vector.y);
  const part=(collection,point,y,w,h,d,angle,read,tint)=>{
    collection.push({point,y,w,h,d,angle,read,tint});
  };
  const activeColors=[0xff261f,0xffad20,0x13f76a];
  const inactiveColors=[0x351c1b,0x362c1a,0x173829];

  for(const leg of approaches){
    const turnout=-leg.width/2-1.23, beam=-leg.width*.24;
    const pole=leg.point(.9,turnout);
    const shaft=grade(pole.x,pole.y);
    const angle=yaw(leg.forward);
    part(steel,pole,shaft+.17,.36,.34,.36,angle);
    part(steel,pole,shaft+2.63,.17,5.28,.17,angle);
    part(steel,leg.point(.9,(turnout+beam)/2),shaft+5.17,beam-turnout+.44,.12,.12,angle);
    const head=leg.point(.91,beam);
    part(housings,head,shaft+4.74,.43,1.24,.33,angle);
    part(housings,head,shaft+4.74,.65,1.42,.09,angle);
    for(let i=0;i<3;i++){
      const y=shaft+5.10-i*.36;
      part(housings,leg.point(1.16,beam),y+.15,.32,.095,.25,angle);
      part(bulbs,leg.point(1.095,beam),y,.233,.233,.12,angle,
        time=>vehicleLight(leg,time)===i,i);
    }
  }
  for(const leg of crosswalks)for(const side of [-1,1]){
    const across=(leg.width/2+1.58)*side;
    const pole=leg.point(-1.46,across);
    const shaft=grade(pole.x,pole.y);
    const angle=yaw(leg.right.clone().multiplyScalar(-side));
    part(steel,pole,shaft+1.27,.10,2.56,.10,angle);
    part(housings,pole,shaft+2.47,.40,.72,.21,angle);
    part(housings,leg.point(-1.46,across-side*.12),shaft+2.51,.30,.59,.07,angle);
    for(const [i,base] of [[0,shaft+2.64],[2,shaft+2.31]]){
      const isWalk=i===2;
      const read=time=>{
        const state=pedestrianLight(leg.controller,time);
        return isWalk?state===2||state===1&&((time*2)%1)<.5:state===0;
      };
      // Face the person waiting on the opposite curb. The coloured pieces
      // form the conventional standing and walking figures instead of dots.
      const facing=leg.right.clone().multiplyScalar(-side);
      const lateral=leg.forward.clone().multiplyScalar(side);
      for(const [x,y,w,h,turn] of isWalk
        ?[[.012,.08,.06,.067,0],[0,0,.056,.115,-.40],[.052,.008,.035,.111,.86],
          [-.054,-.02,.025,.08,1.05],[.059,-.091,.038,.117,.68],[-.048,-.083,.034,.134,-.63]]
        :[[0,.08,.066,.068,0],[0,.005,.072,.107,0],[.059,.004,.033,.104,0],
          [-.059,.004,.033,.104,0],[.023,-.081,.032,.112,0],[-.023,-.081,.032,.112,0]]){
        const point=pole.clone().addScaledVector(facing,.161).addScaledVector(lateral,x);
        part(bulbs,point,base+y,w,h,.025,angle,read,i);
        bulbs.at(-1).turn=turn;
      }
    }
  }

  const matrix=new THREE.Object3D();
  const box=new THREE.BoxGeometry();
  const color=new THREE.Color();
  function batch(geometry,material,parts){
    const mesh=new THREE.InstancedMesh(geometry,material,parts.length);
    parts.forEach(({point,y,w,h,d,angle,turn},i)=>{
      matrix.position.set(point.x,y,point.y);
      matrix.rotation.set(0,angle,turn||0,'YXZ');
      matrix.scale.set(w,h,d);matrix.updateMatrix();
      mesh.setMatrixAt(i,matrix.matrix);
    });
    parent.add(mesh);
    return mesh;
  }
  batch(box,new THREE.MeshStandardMaterial({color:0x262a29,roughness:.8}),housings);
  batch(box,new THREE.MeshStandardMaterial({color:0x666e68,metalness:.25,roughness:.7}),steel);
  const circular=bulbs.filter(bulb=>!('turn' in bulb));
  const icons=bulbs.filter(bulb=>'turn' in bulb);
  const material=new THREE.MeshBasicMaterial({toneMapped:false});
  const batches=[
    [batch(new THREE.CylinderGeometry(.5,.5,1,16).rotateX(Math.PI/2),material,circular),circular],
    [batch(box,material,icons),icons]
  ];
  const lit=new Uint8Array(bulbs.length).fill(255);
  return time=>{
    let index=0;
    for(const [mesh,parts] of batches){
      let changed=false;
      parts.forEach(({read,tint},i)=>{
        const state=Number(read(time));
        if(lit[index]!==state){
          lit[index]=state;changed=true;
          mesh.setColorAt(i,color.setHex((state?activeColors:inactiveColors)[tint]));
        }
        index++;
      });
      if(changed)mesh.instanceColor.needsUpdate=true;
    }
  };
}

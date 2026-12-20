import * as THREE from 'three';
import {mapPoint,walks} from './circulation.js';
import {wx,wz} from './levels.js';
import {grade} from './landscape.js';
import {crosswalks,crossingPosition} from './traffic-signals.js';

const pavingHeight=.045;
const up=new THREE.Vector3(0,1,0);
const tau=2*Math.PI;

// Distances along the garden walks, in metres. The ends are inset from
// junctions, tower entrances, stairs, furniture and fire-engine staging bays.
const routes=[
  [0,26,48,2],[0,68,98,1],[1,16,28,1],[3,5,27,2],[5,2,12,1],
  [10,11,27,2],[11,15,40,1],[12,6,34,2],[17,21,31,1],
  [21,8,24,2],[22,3,15,1],[23,6,13,1],
  [4,5,16,2],[9,11,31,2],[13,5,24,1],[15,2,9,1],[16,6,24,2],[18,4,16,1]
];
const shirts=[0xa34d40,0x355e79,0xe3cab2,0x487265,0x9a7841,0x765870,0x51688c,0xaa6651];
const trousers=[0x293749,0x625347,0x414541,0x545e6b];
const skins=[0xd9ab89,0xb98362,0xe5bda1,0x986344,0xcea083];
const hairs=[0x332725,0x443024,0x685349,0x282526];

function pathFor(index){
  const points=walks[index].map(uv=>{
    const [x,z]=mapPoint(...uv);
    return new THREE.Vector2(wx(x),wz(z));
  });
  // Match the quadratic stroke used to paint the footway in garden.js.
  const path=new THREE.CurvePath();
  let start=points[0];
  for(let i=1;i<points.length-1;i++){
    const end=points[i].clone().lerp(points[i+1],.5);
    path.add(new THREE.QuadraticBezierCurve(start,points[i],end));
    start=end;
  }
  path.add(new THREE.LineCurve(start,points.at(-1)));
  return path;
}

function shadowGeometry(){
  const position=[0,0,0],color=[1,1,1,.42],indices=[];
  const sides=16;
  for(const [radius,opacity] of [[.44,.31],[.73,.11],[1,0]]){
    for(let i=0;i<sides;i++){
      const angle=i*tau/sides;
      position.push(radius*Math.cos(angle),0,radius*Math.sin(angle));
      color.push(1,1,1,opacity);
    }
  }
  for(let i=0;i<sides;i++){
    const a=1+i,b=1+(i+1)%sides;
    indices.push(0,b,a);
    for(let ring=0;ring<2;ring++){
      const l=a+ring*sides,r=b+ring*sides;
      indices.push(l,r,l+sides,r,r+sides,l+sides);
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(position,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(color,4));
  geometry.setIndex(indices);
  return geometry;
}

export function addPedestrians(scene){
  const people=routes.flatMap(([walk,start,end,count],routeIndex)=>{
    const path=pathFor(walk);
    return Array.from({length:count},(_,companion)=>({
      path,start,end,speed:1.04+(routeIndex%4)*.085,
      offset:routeIndex*8.71+companion*.57,
      lane:count===1?0:companion===0?-.46:.46,
      gait:routeIndex*1.9+companion*2.4
    }));
  });
  for(const crossing of crosswalks)for(let index=0;index<4;index++){
    people.push({crossing,index});
  }
  const partsPerPerson=22;
  const parts=new THREE.InstancedMesh(
    new THREE.SphereGeometry(.5,8,6),
    new THREE.MeshStandardMaterial({roughness:.91}),
    people.length*partsPerPerson
  );
  const shadows=new THREE.InstancedMesh(
    shadowGeometry(),
    new THREE.MeshBasicMaterial({color:0x302e21,vertexColors:true,transparent:true,depthWrite:false}),
    people.length
  );
  const group=new THREE.Group();
  group.name='A3 pedestrians';
  for(const mesh of [parts,shadows]){
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled=false;
    group.add(mesh);
  }
  scene.add(group);

  const matrix=new THREE.Matrix4(),root=new THREE.Matrix4();
  const position=new THREE.Vector3(),scale=new THREE.Vector3();
  const rotation=new THREE.Quaternion(),shadowTilt=new THREE.Quaternion();
  const direction=new THREE.Vector3();
  const tint=new THREE.Color();
  people.forEach((_,i)=>{
    const skin=skins[i%skins.length],shirt=shirts[i%shirts.length];
    const pant=trousers[(i*3+Math.floor(i/4))%trousers.length];
    const hair=hairs[(i+Math.floor(i/3))%hairs.length],shoe=i%4===0?0xded9ca:0x343431;
    const colors=[pant,shirt,shirt,skin,skin,hair,skin,
      pant,pant,shoe,shirt,skin,skin,skin,pant,pant,shoe,shirt,skin,skin,skin,
      i%2?0x403b4a:0x996144];
    colors.forEach((color,j)=>parts.setColorAt(i*partsPerPerson+j,tint.setHex(color)));
  });

  let partIndex=0;
  function ellipsoid(x,y,z,w,h,d){
    position.set(x,y,z);scale.set(w,h,d);rotation.identity();
    matrix.compose(position,rotation,scale).premultiply(root);
    parts.setMatrixAt(partIndex++,matrix);
  }
  function limb(x,y,z,endY,endZ,width){
    direction.set(0,endY-y,endZ-z);
    const length=direction.length();
    rotation.setFromUnitVectors(up,direction.multiplyScalar(1/length));
    position.set(x,(y+endY)/2,(z+endZ)/2);
    scale.set(width,length+width*.60,width);
    matrix.compose(position,rotation,scale).premultiply(root);
    parts.setMatrixAt(partIndex++,matrix);
  }

  function walkPosition(person,elapsedSeconds){
    const {path,start,end,speed,offset,lane,gait}=person;
    const walkTime=(end-start)/speed;
    const turnTime=.88, period=2*(walkTime+turnTime);
    const elapsed=elapsedSeconds+offset;
    const time=THREE.MathUtils.euclideanModulo(elapsed,period);
    const returning=time>=walkTime+turnTime;
    const legTime=returning?time-walkTime-turnTime:time;
    const progress=Math.min(legTime,walkTime);
    const distance=returning?end-progress*speed:start+progress*speed;
    const turn=THREE.MathUtils.smoothstep((legTime-walkTime)/turnTime,0,1);
    const effort=THREE.MathUtils.smoothstep(Math.min(legTime,walkTime-legTime),0,.36);
    const length=path.getLength();
    const point=path.getPoint(distance/length);
    const before=path.getPoint((distance-.27)/length);
    const after=path.getPoint((distance+.27)/length);
    const heading=Math.atan2(after.x-before.x,after.y-before.y);
    const x=point.x+lane*Math.cos(heading),z=point.y-lane*Math.sin(heading);
    return {x,z,yaw:heading+(Number(returning)+turn)*Math.PI,effort,travel:elapsed*speed+gait};
  }

  function update(elapsedSeconds){
    partIndex=0;
    for(const [i,person] of people.entries()){
      const {x,z,yaw,effort,travel}=person.crossing
        ?crossingPosition(person.crossing,person.index,elapsedSeconds)
        :walkPosition(person,elapsedSeconds);
      const ground=grade(x,z)+pavingHeight;
      const heightScale=.88+(i*7%11)*.019;
      const phase=travel/1.26;
      const bob=.024*effort*(.5+.5*Math.cos(phase*tau*2));
      position.set(x,ground,z);scale.setScalar(heightScale);
      rotation.setFromAxisAngle(up,yaw);
      root.compose(position,rotation,scale);
      ellipsoid(0,.86+bob,0,.31,.25,.213);
      ellipsoid(0,1.12+bob,0,.377,.47,.233);
      ellipsoid(0,1.29+bob,0,.42,.19,.239);
      ellipsoid(0,1.418+bob,0,.088,.14,.085);
      ellipsoid(0,1.556+bob,.013,.171,.235,.180);
      ellipsoid(0,1.625+bob,-.010,.179,.132,.182);
      ellipsoid(0,1.531+bob,.102,.048,.054,.045);

      for(const side of [-1,1]){
        const cycle=THREE.MathUtils.euclideanModulo(phase+(side===1?.5:0),1);
        // During stance the shoe moves backwards relative to its moving hip.
        const swing=THREE.MathUtils.clamp((cycle-.57)/.43,0,1);
        const stride=.63*effort;
        const footZ=cycle<.57?stride*(.57-2*cycle):stride*.57*(2*swing-1);
        const footY=.058+.123*effort*Math.sin(Math.PI*swing);
        const hipY=.895+bob,legX=side*.097;
        const legHeight=hipY-footY,legLength=Math.hypot(legHeight,footZ);
        const bend=Math.sqrt(Math.max(.002,.46**2-(legLength*.5)**2));
        const kneeY=(hipY+footY)*.5+bend*footZ/legLength;
        const kneeZ=footZ*.5+bend*legHeight/legLength;
        limb(legX,hipY,0,kneeY,kneeZ,.149);
        limb(legX,kneeY,kneeZ,footY,footZ,.113);
        ellipsoid(legX,footY-.008,footZ+.059,.112,.103,.244);

        const armX=side*.205,elbowZ=-.17*effort*Math.cos(tau*cycle);
        const elbowY=1.027+bob+.038*effort*Math.abs(Math.cos(tau*cycle));
        const handY=elbowY-.219,handZ=elbowZ*1.55+.105;
        limb(armX,1.305+bob,0,elbowY+.12,elbowZ*.57,.116);
        limb(armX,elbowY+.12,elbowZ*.57,elbowY,elbowZ,.086);
        limb(armX,elbowY,elbowZ,handY,handZ,.080);
        ellipsoid(armX,handY-.017,handZ,.080,.112,.076);
      }
      const bag=i%4===1?.69:i%7===2?.93:0;
      ellipsoid(0,1.168+bob,-.136,bag*.28,bag*.35,bag*.20);
      direction.set(
        grade(x-.18,z)-grade(x+.18,z),
        .36,
        grade(x,z-.18)-grade(x,z+.18)
      ).normalize();
      shadowTilt.setFromUnitVectors(up,direction);
      rotation.setFromAxisAngle(up,yaw).premultiply(shadowTilt);
      matrix.compose(position.set(x,ground+.014,z),rotation,scale.set(.40*heightScale,1,.57*heightScale));
      shadows.setMatrixAt(i,matrix);
    }
    parts.instanceMatrix.needsUpdate=true;
    shadows.instanceMatrix.needsUpdate=true;
  }
  update(0);
  return update;
}

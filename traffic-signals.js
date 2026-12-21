import * as THREE from 'three';
import {m,toSheet} from './district-plan.js';
import {westRoad, northRoad, eastRoad, roadX, eastX, wx, wz} from './levels.js';

export const roads=[westRoad,northRoad,eastRoad].map(path=>
  path.map(([x,z])=>new THREE.Vector2(wx(x),wz(z))));
const widths=[21,18,18];
export const signalPeriod=76;
const cycle=(time,period)=>((time%period)+period)%period;
const pedestrianStart=52, pedestrianFinish=59;
const halfZebra=1.9;

function approach(road,node,sign,offset,controller,axis){
  const path=roads[road];
  let nearest, segment, closest=Infinity;
  for(let i=1;i<path.length;i++){
    const line=new THREE.Line3(
      new THREE.Vector3(path[i-1].x,0,path[i-1].y),
      new THREE.Vector3(path[i].x,0,path[i].y));
    const p=line.closestPointToPoint(new THREE.Vector3(node.x,0,node.y),true,new THREE.Vector3());
    const distance=node.distanceToSquared(new THREE.Vector2(p.x,p.z));
    if(distance>=closest)continue;
    closest=distance;
    nearest=new THREE.Vector2(p.x,p.z);
    segment=i;
  }
  let forward, center=nearest.clone();
  for(let rest=offset;rest>0;){
    const end=path[sign>0?segment:segment-1];
    forward=end.clone().sub(center);
    const distance=forward.length();
    if(distance>=rest){
      center.addScaledVector(forward.normalize(),rest);
      break;
    }
    rest-=distance;
    center.copy(end);
    segment+=sign;
  }
  // Both midblock approaches use one zebra; each has its own stop line and lamp.
  if(!offset){
    forward=path[segment].clone().sub(path[segment-1]).normalize().multiplyScalar(sign);
  }
  const right=new THREE.Vector2(-forward.y,forward.x);
  const width=widths[road];
  const point=(along,across)=>center.clone().addScaledVector(forward,along).addScaledVector(right,across);
  return {road,controller,axis,sign,width,center,forward,right,point};
}

function intersection(a,b){
  const pathA=roads[a],pathB=roads[b];
  for(let i=1;i<pathA.length;i++)for(let j=1;j<pathB.length;j++){
    const p=pathA[i-1],q=pathB[j-1],r=pathA[i].clone().sub(p),s=pathB[j].clone().sub(q);
    const d=r.cross(s);
    if(Math.abs(d)<.001)continue;
    const delta=q.clone().sub(p),t=delta.cross(s)/d,u=delta.cross(r)/d;
    if(t>=0&&t<=1&&u>=0&&u<=1)return p.clone().addScaledVector(r,t);
  }
  throw new Error('Missing traffic junction');
}

function junction(name,a,b,offset,phase){
  const center=intersection(a,b);
  const result={name,center,phase};
  result.approaches=[a,b].flatMap((road,axis)=>[-1,1].map(sign=>
    approach(road,center,sign,offset,result,axis)));
  result.crosswalks=result.approaches;
  return result;
}

function midblock(name,road,x,z,phase){
  const center=new THREE.Vector2(wx(x),wz(z));
  const result={name,center,phase,midblock:true};
  result.approaches=[-1,1].map(sign=>approach(road,center,sign,0,result,0));
  result.crosswalks=[result.approaches[0]];
  return result;
}

export const signals=[
  junction('북서 교차로',0,1,19,2),
  junction('동북 교차로',1,2,16,27),
  midblock('서측 보행 횡단',0,roadX(636),636,37),
  midblock('상가 앞 보행 횡단',2,eastX(777),777,16)
];
export const approaches=signals.flatMap(signal=>signal.approaches);
export const crosswalks=signals.flatMap(signal=>signal.crosswalks);
export const stopLine=halfZebra+1.5;

export function signalTime(signal,elapsed){return cycle(elapsed+signal.phase,signalPeriod)}
export function vehicleLight(leg,elapsed){
  const t=signalTime(leg.controller,elapsed), second=leg.axis===1;
  const start=second?26:0,end=second||leg.controller.midblock?42:16;
  if(t>=start&&t<end)return 2;
  if(t>=end&&t<end+3)return 1;
  return 0;
}
export function pedestrianLight(signal,elapsed){
  const t=signalTime(signal,elapsed);
  if(t>=pedestrianStart&&t<pedestrianFinish)return 2;
  if(t>=pedestrianFinish&&t<74)return 1;
  return 0;
}

export function crossingPosition(leg,index,elapsed){
  const clock=elapsed+leg.controller.phase;
  const t=signalTime(leg.controller,elapsed);
  const trip=Math.floor(clock/signalPeriod)+index;
  const sign=cycle(trip,2)?1:-1;
  const trail=index>>1;
  const lane=(index-1.5)*.85;
  const curb=leg.width/2+(leg.controller.midblock?1.15:.65+trail);
  const stride=1.60+.08*(index%2);
  const leave=pedestrianStart+.45+trail*2.3+(index%2)*.32;
  const acrossTime=(2*curb)/stride;
  const receive=leave+acrossTime;
  const linger=receive+.35;
  const toCorner=leg.controller.midblock?6.8+trail*1.2:6.6;
  const approachStart=40.5-trail*1.4;
  const arrive=approachStart+toCorner/stride;
  // At junctions the two files approach from outside the shared corner,
  // using separate tracks on the landing beside the crossing.
  const curbHeading=leg.controller.midblock&&trail===0?1:-1;
  let along=lane-curbHeading*toCorner, across=curb*sign, dx=curbHeading, dz=0, effort=0, travel=0;
  if(t>=approachStart&&t<arrive){
    travel=(t-approachStart)*stride;
    along+=curbHeading*travel;
    effort=THREE.MathUtils.smoothstep(Math.min(t-approachStart,arrive-t),0,.25);
  }else if(t>=arrive&&t<leave){
    along=lane;
    const turn=Math.PI/2*THREE.MathUtils.smoothstep(t,arrive,arrive+.65);
    dx=curbHeading*Math.cos(turn); dz=-sign*Math.sin(turn);
    travel=toCorner;
  }else if(t>=leave&&t<receive){
    along=lane; across-=sign*(t-leave)*stride;
    dx=0;dz=-sign;effort=1;travel=toCorner+(t-leave)*stride;
  }else if(t>=receive){
    // Leave the roadway, then turn back along the pavement to the next
    // departure point on this side.
    const departure=linger+.7;
    const moving=THREE.MathUtils.clamp((t-departure)*stride,0,toCorner);
    const stop=departure+toCorner/stride;
    const turn=Math.PI/2*THREE.MathUtils.smoothstep(t,linger,departure);
    const turnaround=Math.PI*THREE.MathUtils.smoothstep(t,stop,Math.min(stop+.72,signalPeriod));
    along=lane-curbHeading*moving;
    across=-sign*curb;
    dx=-curbHeading*Math.sin(turn-turnaround);
    dz=-sign*Math.cos(turn-turnaround);
    effort=THREE.MathUtils.smoothstep(Math.min(t-departure,(toCorner-moving)/stride),0,.28);
    travel=toCorner+2*curb+moving;
  }
  const point=leg.point(along,across);
  const direction=leg.forward.clone().multiplyScalar(dx).addScaledVector(leg.right,dz);
  return {x:point.x,z:point.y,yaw:Math.atan2(direction.x,direction.y),effort,travel};
}

export function paintTrafficSignals(context){
  // Apply after the contextual roads so lane lines end at the signal bars.
  const coords=p=>toSheet(p.x,p.y);
  const rectangle=(leg,a,b,c,d,color)=>{
    context.fillStyle=color;
    context.beginPath();
    [leg.point(a,c),leg.point(b,c),leg.point(b,d),leg.point(a,d)].forEach((p,i)=>{
      const [x,z]=coords(p);
      if(i)context.lineTo(x,z);else context.moveTo(x,z);
    });
    context.fill();
  };
  for(const signal of signals){
    if(signal.midblock)continue;
    context.lineCap='butt';
    for(const leg of signal.approaches){
      context.beginPath();
      context.moveTo(...coords(signal.center));
      context.lineTo(...coords(leg.point(stopLine+.4,0)));
      context.strokeStyle='#696f70';
      context.lineWidth=(leg.width-.1)/m;
      context.stroke();
    }
  }
  for(const leg of crosswalks){
    const edge=leg.width/2;
    // Reserve a short walking apron on either end of the crosswalk.
    for(const side of [-1,1]){
      rectangle(leg,leg.controller.midblock?-9.5:-2.8,9.5,side*edge,side*(edge+2.3),'#c7c4b6');
      rectangle(leg,-halfZebra,halfZebra,side*edge,side*(edge+.5),'#c6a66a');
    }
    for(let x=-edge+.22;x<edge-.45;x+=1.08){
      rectangle(leg,-halfZebra,halfZebra,x,x+.55,'#edece3');
    }
  }
  for(const leg of approaches){
    rectangle(leg,stopLine-.18,stopLine+.18,-leg.width/2+.3,-.12,'#edece3');
  }
}

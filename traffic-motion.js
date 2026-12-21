import * as THREE from 'three';
import {bounds,toWorld} from './district-plan.js';
import {approaches,roads,signalPeriod,stopLine,vehicleLight} from './traffic-signals.js';

const sampleRate=10;
const dt=1/sampleRate;
const loopTime=signalPeriod*3;
const loopTicks=loopTime*sampleRate;
const warmupLoops=3;
const warmupTicks=warmupLoops*loopTicks;
const steps=warmupTicks+loopTicks+1;
const acceleration=2.05;
const brake=2.9;
const gap=6.75;
export const fadeDistance=17;

function laneCurve(road,reverse,offset){
  const center=roads[road].map(p=>new THREE.Vector3(p.x,0,p.y));
  // Fade traffic out where the traced pavement meets the map boundary.
  if(road!==2){
    const [x,z]=toWorld([bounds.left+2,bounds.top+2]);
    const [a,b]=center;
    const axis=road===0?'z':'x';
    const edge=road===0?z:x;
    a.lerp(b,(edge-a[axis])/(b[axis]-a[axis]));
  }
  // The southern connecting road feeds into the west route. The east stream
  // merges out before this join, outside the A3 and B2 frontage.
  if(road===2){
    const last=center.pop(), previous=center.at(-1);
    center.push(previous.clone().lerp(last,1-27/last.distanceTo(previous)));
  }
  if(reverse)center.reverse();
  const points=center.map((p,i)=>{
    const dir=center[Math.min(i+1,center.length-1)].clone()
      .sub(center[Math.max(0,i-1)]).normalize();
    return p.clone().add(new THREE.Vector3(-dir.z,0,dir.x).multiplyScalar(offset));
  });
  const knots=[points[0]];
  for(let i=1;i<points.length-1;i++){
    for(const neighbor of [points[i-1],points[i+1]]){
      const delta=neighbor.clone().sub(points[i]);
      knots.push(points[i].clone().add(delta.setLength(Math.min(5,delta.length()*.4))));
    }
  }
  knots.push(points.at(-1));
  const curve=new THREE.CatmullRomCurve3(knots);
  curve.arcLengthDivisions=1600;
  return curve;
}

function findStop(curve,length,leg,offset){
  // Match the approach's ground marking to its lane, then place the
  // vehicle centre behind it by one bonnet length plus a small margin.
  const target=leg.point(stopLine+3.1,-offset);
  const point=new THREE.Vector3();
  function error(d){
    curve.getPointAt(d/length,point);
    return (point.x-target.x)**2+(point.z-target.y)**2;
  }
  let best=0,errorBest=Infinity;
  for(let d=0;d<=length;d+=2){
    const candidate=error(d);
    if(candidate<errorBest){best=d;errorBest=candidate}
  }
  let lo=Math.max(best-2,0),hi=Math.min(best+2,length);
  for(let i=0;i<16;i++){
    const a=(lo*2+hi)/3,b=(lo+hi*2)/3;
    if(error(a)<error(b))hi=b;else lo=a;
  }
  return (lo+hi)/2;
}

function laneSchedule(road,reverse,laneIndex,interval,index,signalSamples){
  const offset=laneIndex?6.68:2.41;
  const curve=laneCurve(road,reverse,offset);
  const length=curve.getLength();
  const stops=approaches.filter(leg=>leg.road===road&&leg.sign===(reverse?1:-1))
    .map(leg=>({leg,d:findStop(curve,length,leg,offset)})).sort((a,b)=>a.d-b.d);
  const lightsByStop=stops.map(({leg})=>signalSamples.get(leg));
  const limit=[11.85,10.75,9.8][road]-(laneIndex?.38:0);
  const count=Math.round(loopTime/interval);
  const cars=Array.from({length:count},(_,i)=>({
    speed:limit*(.94+((i*3+index*5)%9)*.015),
    departure:Math.floor((i+.17+.57*(index%4)/4)*loopTicks/count)
  }));
  const departures=new Int16Array(loopTicks).fill(-1);
  cars.forEach(({departure},i)=>{departures[departure]=i;});
  const frames=new Float32Array((loopTicks+1)*count).fill(-1);
  const active=[];
  for(let step=0;step<steps;step++){
    const frame=(step-warmupTicks)*count;
    const key=departures[step%loopTicks];
    if(key>=0&&(!active.length||active.at(-1).d>gap)){
      active.push({key,d:0,speed:cars[key].speed,stop:0});
    }
    for(let i=0;i<active.length;i++){
      const car=active[i], leader=active[i-1], stop=stops[car.stop];
      const room=leader?leader.d-gap:Infinity;
      let obstacle=room;
      if(stop){
        const toLine=stop.d-car.d;
        const light=lightsByStop[car.stop][step];
        const canClear=light===2||light===1&&car.speed>4.5&&
          toLine<car.speed**2/(2*brake)+.35;
        if(!canClear)obstacle=Math.min(room,stop.d);
      }
      const attainable=Math.sqrt(Math.max(0,2*brake*(obstacle-car.d)));
      car.speed=Math.min(cars[car.key].speed,car.speed+acceleration*dt,attainable);
      car.d=Math.min(car.d+car.speed*dt,Math.max(car.d,obstacle));
      if(stop&&car.d>stop.d+.002)car.stop++;
      if(frame>=0&&car.d<length)frames[frame+car.key]=car.d;
    }
    if(active[0]?.d>=length)active.shift();
  }
  return {curve,length,stops,cars,frames};
}

let lanes;
export function trafficLanes(){
  if(lanes)return lanes;
  // Share the signal states between both lanes of each approach. Sample at
  // the original elapsed time, including every warm-up tick.
  const signalSamples=new Map(approaches.map(leg=>{
    const lights=new Uint8Array(steps);
    for(let step=0;step<steps;step++)lights[step]=vehicleLight(leg,(step-warmupTicks)/sampleRate);
    return [leg,lights];
  }));
  lanes=roads.flatMap((_,road)=>[false,true].flatMap((reverse,dir)=>[0,1].map(laneIndex=>{
    const interval=[[13,17],[11,16],[10,15]][road][laneIndex];
    const index=road*4+dir*2+laneIndex;
    return laneSchedule(road,reverse,laneIndex,interval,index,signalSamples);
  })));
  return lanes;
}

export function trafficTime(elapsed){return ((elapsed%loopTime)+loopTime)%loopTime*sampleRate}
export function carDistance(lane,i,time){
  const tick=Math.floor(time),a=lane.frames[tick*lane.cars.length+i];
  const b=lane.frames[(tick+1)*lane.cars.length+i];
  if(a<0)return b<0?0:b*(time-tick);
  if(b<0)return THREE.MathUtils.lerp(a,lane.length,time-tick);
  return THREE.MathUtils.lerp(a,b,time-tick);
}

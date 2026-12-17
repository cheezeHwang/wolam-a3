import {datum} from './levels.js';
import {grade,waterPoints,waterY} from './landscape.js';
// NOAA fractional-year approximation, Wolam-dong, Uiwang. Local civil time = UTC+9.
const rad=Math.PI/180,lat=37.31*rad,lon=126.9593;
export function solarPosition(date,minutes) {
  const day=(Date.parse(date+'T00:00:00Z')-Date.UTC(+date.slice(0,4),0,1))/86400000;
  const t=(day+minutes/1440-.5)*2*Math.PI/365;
  const eq=229.18*(.000075+.001868*Math.cos(t)-.032077*Math.sin(t)-.014615*Math.cos(2*t)-.040849*Math.sin(2*t));
  const d=.006918-.399912*Math.cos(t)+.070257*Math.sin(t)-.006758*Math.cos(2*t)+.000907*Math.sin(2*t)-.002697*Math.cos(3*t)+.00148*Math.sin(3*t);
  const h=((minutes+eq+4*lon-540)/4-180)*rad;
  const altitude=Math.asin(Math.sin(lat)*Math.sin(d)+Math.cos(lat)*Math.cos(d)*Math.cos(h))/rad;
  const azimuth=180+Math.atan2(Math.sin(h),Math.cos(h)*Math.sin(lat)-Math.tan(d)*Math.cos(lat))/rad;
  return {azimuth,altitude};
}
// Rays in the apartment frame, +Z facing out the living-room window.
// A bounded segment (limit=1) may descend towards the reservoir.
function obstructed(x,y,z,dx,dy,dz,bodies,limit=Infinity) {
  for(const q of bodies){
    if(dy>=0&&q.top<=y)continue;
    const px=q.c*(x-q.x)-q.s*(z-q.z),pz=q.s*(x-q.x)+q.c*(z-q.z);
    const a=q.c*dx-q.s*dz||1e-10,b=q.s*dx+q.c*dz||1e-10;
    const tx=-px/a,tz=-pz/b,rx=q.a/Math.abs(a),rz=q.b/Math.abs(b);
    const near=Math.max(0,tx-rx,tz-rz),far=Math.min(limit,tx+rx,tz+rz);
    if(near<far && y+dy*(dy<0?far:near)<q.top &&
       y+dy*(dy<0?near:far)>(q.bottom??-Infinity))return true;
  }
  return false;
}

function lakeSight(site,ctx,bodies){
  const {height,angle,spotX,spotZ}=site;
  const c=Math.cos(angle),s=Math.sin(angle);
  const window=ctx.windows.find(w=>Math.abs(w.b-w.a-2.7)<.01);
  const mid=(window.a+window.b-ctx.width)/2;
  const x=mid+(angle===0?.52:.13),y=1.53,z=ctx.depth/2-ctx.frontT-.22;
  const east=spotX+c*x-s*z,south=spotZ+s*x+c*z;
  const before=[],visible=[];
  for(const [ex,sz] of waterPoints){
    const a=ex-east,b=sz-south,dx=c*a+s*b,dz=-s*a+c*b,dy=waterY-height-y;
    if(dz<=0||Math.abs(x-mid+dx*(ctx.frontT+.22)/dz)>1.30)continue;
    const mullion=x-mid+dx*(ctx.frontT/2+.22)/dz;
    if(Math.abs(mullion)<.035)continue;
    const distance=Math.hypot(a,b);
    const target={dx,dy,dz,distance};
    before.push(target);
    if(obstructed(x,y,z,dx,dy,dz,bodies,1))continue;
    let clear=true;
    for(let d=1.5;d<distance-4;d+=d<200?1.5:8){
      const f=d/distance;
      if(grade(east+a*f,south+b*f)>height+y+f*dy){clear=false;break}
    }
    if(clear)visible.push(target);
  }
  // Aim at a sampled sightline near the middle of the largest visible sector.
  const samples=visible.length?visible:before;
  samples.sort((a,b)=>a.dx/a.dz-b.dx/b.dz);
  let best=0,start=0,run=0;
  for(let i=0;i<samples.length;i++){
    if(i&&Math.atan2(samples[i].dx,samples[i].dz)-Math.atan2(samples[i-1].dx,samples[i-1].dz)>.035)start=i;
    if(i-start>=run){run=i-start;best=Math.floor((start+i)/2)}
  }
  const aim=samples[best]||{dx:0,dy:-.06,dz:1};
  return {x,y,z,yaw:Math.atan2(-aim.dx,-aim.dz),pitch:Math.atan2(aim.dy,Math.hypot(aim.dx,aim.dz)),
    status:visible.length?(visible.length<12?'수면이 거의 가려짐':'수면 일부 조망 예상'):before.length?'건물·지형에 가림 예상':'거실 창 시야 밖',count:visible.length};
}

export function sunshine(site,ctx){
  const {bearing,bodies,spotX,spotZ,height}=site;
  const {windows,width,depth,frontT}=ctx;
  const current=bodies.filter(q=>!q.neighbour),future=bodies.filter(q=>q.neighbour);
  const views=[lakeSight(site,ctx,current),lakeSight(site,ctx,bodies)];
  const samples=[];
  for(const {a,b,low,high} of windows){
    for(let i=0;i<9;i++)for(let j=0;j<6;j++){
      samples.push([a+(b-a)*(i+.5)/9,low+(high-low)*(j+.5)/6,a,b,high,(b-a)*(high-low)]);
    }
  }
  const co=Math.cos(site.angle),si=Math.sin(site.angle),reveal=frontT/2;
  const rays=samples.filter((_,i)=>i%6===0).map(([x])=>[
    spotX+co*(x-width/2)-si*(depth/2-reveal),
    spotZ+si*(x-width/2)+co*(depth/2-reveal)
  ]);
  const area=samples.reduce((sum,s)=>sum+s[5],0);
  function calc(date,minutes) {
    const {azimuth,altitude}=solarPosition(date,minutes);
    const theta=(azimuth-bearing)*rad,elev=altitude*rad;
    const dx=-Math.sin(theta)*Math.cos(elev),dz=Math.cos(theta)*Math.cos(elev),dy=Math.sin(elev);
    let lit=0,without=0,screened=false;
    if(dy>0&&dz>0){
      // For each vertical column of glass, find the lowest unobstructed height.
      // Once the ray is above the local relief, distant hills need only coarse sampling.
      const east=Math.sin(azimuth*rad),south=-Math.cos(azimuth*rad),slope=Math.tan(elev);
      let groundLimit=-Infinity,passed=false;
      for(let i=0;i<samples.length;i++){
        const [x,y,a,b,head,weight]=samples[i];
        if(i%6===0){
          groundLimit=-Infinity;
          if(altitude<28){
            const [ox,oz]=rays[i/6];
            for(let d=1.5;d<2160;d+=d<205?1.8:11){
              const rise=d*slope;
              if(height+rise>206)break;
              groundLimit=Math.max(groundLimit,grade(ox+d*east,oz+d*south)-rise-height);
              if(groundLimit>=head)break;
            }
          }
        }
        if(y<=groundLimit)continue;
        passed=true;
        const outer=x+dx*reveal/dz;
        if(outer<a||outer>b||y+dy*reveal/dz>head)continue;
        if(obstructed(x-width/2,y,depth/2-reveal,dx,dy,dz,current))continue;
        without+=weight;
        if(!obstructed(x-width/2,y,depth/2-reveal,dx,dy,dz,future))lit+=weight;
      }
      screened=!passed;
    }
    return {groundEL:site.groundEL,floorEL:height+datum,azimuth,altitude,bearing,dx,dy,dz,screened,withB2:lit/area*100,withoutB2:without/area*100};
  }
  const cache=new Map();
  return (date,minutes,include=true)=>{
    if(!cache.has(date)){
      const daily=[];
      for(let m=5;m<1440;m+=10)daily.push(calc(date,m));
      cache.set(date,['withoutB2','withB2'].map(key=>{
        const curve=daily.map(t=>t[key]);
        return {curve,hours:curve.filter(x=>x>0).length/6};
      }));
    }
    const now=calc(date,minutes);
    const pair=cache.get(date),idx=Number(include);
    return {...now,...pair[idx],include,percent:include?now.withB2:now.withoutB2,
      lostMinutes:Math.round((pair[0].hours-pair[1].hours)*60),sight:views[idx]};
  };
}

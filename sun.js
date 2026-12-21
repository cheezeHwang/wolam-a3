import {datum} from './levels.js';
import {grade,waterPoints,waterY} from './landscape.js';
// NOAA fractional-year approximation, Wolam-dong, Uiwang. Local civil time = UTC+9.
const rad=Math.PI/180,lat=37.31*rad,lon=126.9593;
export function solarPosition(date,minutes) {
  const year=Number(date.slice(0,4));
  const start=Date.UTC(year,0,1),end=Date.UTC(year+1,0,1);
  const t=(Date.parse(date+'T00:00:00Z')-start+(minutes/1440-.5)*86400000)*2*Math.PI/(end-start);
  const eq=229.18*(.000075+.001868*Math.cos(t)-.032077*Math.sin(t)-.014615*Math.cos(2*t)-.040849*Math.sin(2*t));
  const d=.006918-.399912*Math.cos(t)+.070257*Math.sin(t)-.006758*Math.cos(2*t)+.000907*Math.sin(2*t)-.002697*Math.cos(3*t)+.00148*Math.sin(3*t);
  const h=((minutes+eq+4*lon-540)/4-180)*rad;
  const altitude=Math.asin(Math.sin(lat)*Math.sin(d)+Math.cos(lat)*Math.cos(d)*Math.cos(h))/rad;
  const azimuth=180+Math.atan2(Math.sin(h),Math.cos(h)*Math.sin(lat)-Math.tan(d)*Math.cos(lat))/rad;
  // Clear-sky direct normal estimate (Meinel) with Kasten–Young air mass.
  const air=altitude>0?1/(Math.sin(altitude*rad)+.50572*(altitude+6.07995)**-1.6364):Infinity;
  const dni=1361*(1+.033*Math.cos(t))*.7**(air**.678);
  return {azimuth,altitude,dni};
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

function openStrip(bottom,top,weight,intervals){
  let y=bottom,blocked=0;
  if(intervals){
    intervals.sort((a,b)=>a[0]-b[0]);
    for(const [start,end] of intervals){
      blocked+=Math.max(0,end-Math.max(y,start));
      y=Math.max(y,end);
    }
  }
  return Math.max(0,top-bottom-blocked)*weight;
}

function lakeSight(site,ctx,bodies,window,sign){
  const {height,angle,spotX,spotZ}=site;
  const c=Math.cos(angle),s=Math.sin(angle);
  const mid=(window.a+window.b-ctx.width)*sign/2;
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
  const {width,depth,apertures}=ctx;
  const sign=ctx.mirrored?-1:1;
  const living=apertures.find(w=>w.pane==='living');
  const views=[];
  const co=Math.cos(site.angle),si=Math.sin(site.angle);
  // The openings use plan coordinates. Reflect them once into the same
  // apartment frame as the obstruction boxes and the rendered glazing.
  const prepare=windows=>{
    let area=0;
    const strips=[];
    for(const w of windows){
      const {a,b,low,high,v,f,t,role}=w,center=(a+b)/2;
      const normal=v?[sign,0]:[0,role==='front'?1:-1];
      for(const [left,right] of [[a+.030,center-.026],[center+.026,b-.030]]){
        const count=Math.ceil((right-left)/.086),weight=(right-left)/count;
        area+=weight*count*(high-low-.060);
        for(let j=0;j<count;j++){
          const u=left+(j+.5)*weight;
          const x=( (v?f:u)-width/2)*sign,z=depth/2-(v?u:f);
          strips.push({u,x,z,v,normal,weight,low:low+.03,high:high-.03,head:high,
            a,b,reveal:t/2,walk:v?-1:sign,ox:spotX+co*x-si*z,oz:spotZ+si*x+co*z});
        }
      }
    }
    const [nx,nz]=strips[0]?.normal??[0,1];
    return {area,strips,paneBearing:(bearing+Math.atan2(-nx,nz)/rad+360)%360};
  };
  const paneNames=['front','allFront','kitchen','bed1','bed2','bed3'];
  const panes=new Map();
  function paneFor(name){
    if(!panes.has(name)){
      const windows=name==='front'?[living]:name==='allFront'?
        apertures.filter(w=>w.role==='front'):apertures.filter(w=>w.pane===name);
      panes.set(name,prepare(windows));
    }
    return panes.get(name);
  }
  function terrainLimit(ox,oz,east,south,slope,head){
    let max=-Infinity;
    for(let d=1.5;d<2160;d+=d<205?1.8:11){
      const rise=d*slope;
      if(height+rise>244)break;
      max=Math.max(max,grade(ox+d*east,oz+d*south)-rise-height);
      if(max>=head)break;
    }
    return max;
  }
  function calc(date,minutes,pane,lighting=false) {
    const {azimuth,altitude,dni}=solarPosition(date,minutes);
    const theta=(azimuth-bearing)*rad,elev=altitude*rad;
    const dx=-Math.sin(theta)*Math.cos(elev),dz=Math.cos(theta)*Math.cos(elev),dy=Math.sin(elev);
    const east=Math.sin(azimuth*rad),south=-Math.cos(azimuth*rad),slope=Math.tan(elev);
    const {area,strips,paneBearing}=pane;
    let lit=0,without=0;
    const incidence=strips.length?dx*strips[0].normal[0]+dz*strips[0].normal[1]:0;
    if(dy>0&&incidence>1e-5){
      const dir=bodies.map(q=>{
        const ax=q.c*dx-q.s*dz||1e-10,az=q.s*dx+q.c*dz||1e-10;
        return [q,ax,az,q.a/Math.abs(ax),q.b/Math.abs(az)];
      });
      for(const {u,x,z,v,weight,low,high,head,a,b,reveal,walk,ox,oz} of strips){
        const cross=u+(v?dz:dx)*walk*reveal/incidence;
        if(cross<a||cross>b)continue;
        const top=Math.min(high,head-dy*reveal/incidence);
        if(top<=low)continue;
        const ground=altitude<28?terrainLimit(ox,oz,east,south,slope,top):-Infinity;
        const bottom=Math.max(low,ground);
        if(top<=bottom)continue;
        let covered,future;
        for(const [q,ax,az,rx,rz] of dir){
          if(q.top<=bottom)continue;
          const tx=-(q.c*(x-q.x)-q.s*(z-q.z))/ax;
          const tz=-(q.s*(x-q.x)+q.c*(z-q.z))/az;
          const near=Math.max(0,tx-rx,tz-rz),far=Math.min(tx+rx,tz+rz);
          if(near>=far)continue;
          const start=Math.max(bottom,(q.bottom??-Infinity)-dy*far),end=Math.min(top,q.top-dy*near);
          if(start<end)(q.neighbour?(future??=[]):(covered??=[])).push([start,end]);
        }
        const now=openStrip(bottom,top,weight,covered);
        without+=now;
        lit+=future?openStrip(bottom,top,weight,covered?covered.concat(future):future):now;
      }
    }
    const withB2=area?Math.min(1,lit/area):0,withoutB2=area?Math.min(1,without/area):0;
    const screened=lighting&&altitude>0&&altitude<28&&terrainLimit(spotX,spotZ,east,south,slope,2.3)>=2.3;
    return {groundEL:site.groundEL,floorEL:height+datum,azimuth,altitude,bearing,paneBearing,dx,dy,dz,screened,
      withB2:withB2*100,withoutB2:withoutB2*100,
      wattsWithB2:dni*Math.max(0,incidence)*withB2,wattsWithoutB2:dni*Math.max(0,incidence)*withoutB2};
  }
  const cache=new Map();
  function dailyFor(key,date,pane){
    if(!cache.has(key)){
      const daily=[];
      for(let m=2.5;m<1440;m+=5)daily.push(calc(date,m,pane));
      cache.set(key,['WithoutB2','WithB2'].map(field=>{
        const fraction=field[0].toLowerCase()+field.slice(1);
        const curve=[],powerCurve=[];
        let hits=0,energy=0;
        for(let i=0;i<daily.length;i++){
          const sample=daily[i],power=sample['watts'+field];
          if(sample[fraction]>.001)hits++;
          energy+=power/12000;
          const j=Math.floor(i/2);
          curve[j]=(curve[j]??0)+sample[fraction]/2;
          powerCurve[j]=(powerCurve[j]??0)+power/2;
        }
        return {curve,powerCurve,hours:hits/12,energy};
      }));
      if(cache.size>12)cache.delete(cache.keys().next().value);
    }
    return cache.get(key);
  }
  return (date,minutes,include=true,aperture='front')=>{
    if(!paneNames.includes(aperture))aperture='front';
    const key=date+'/'+aperture,pane=paneFor(aperture);
    const now=calc(date,minutes,pane,true);
    const idx=Number(include);
    let pair;
    const daily=()=>pair??=dailyFor(key,date,pane);
    return {...now,
      get curve(){return daily()[idx]?.curve},
      get powerCurve(){return daily()[idx]?.powerCurve},
      get hours(){return daily()[idx]?.hours},
      get energy(){return daily()[idx]?.energy},
      include,aperture,percent:include?now.withB2:now.withoutB2,
      watts:include?now.wattsWithB2:now.wattsWithoutB2,
      get energyLost(){const totals=daily();return totals[0].energy-totals[1].energy},
      get lostMinutes(){const totals=daily();return Math.round((totals[0].hours-totals[1].hours)*60)},
      get sight(){
        if(idx!==0&&idx!==1)return undefined;
        return views[idx]??=lakeSight(site,ctx,idx?bodies:bodies.filter(q=>!q.neighbour),living,sign);
      },
    };
  };
}

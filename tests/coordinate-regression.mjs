import assert from 'node:assert/strict';
import {planSVG} from '../plan.js';
import {buildUnit,planGeometry} from '../shell.js';
import {B_LIVING_INPUT,LIVING_DATUM_B,SHAFT_B,balconyDatumB,intersectRect} from '../datum.js';

const eps=1e-6, near=(a,b,e=eps)=>assert.ok(Math.abs(a-b)<=e,`${a} != ${b}`);
const area=r=>(r[1]-r[0])*(r[3]-r[2]);
const attrs=(svg,name)=>[...svg.matchAll(new RegExp(`<rect x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)"[^>]* ${name}="([^"]+)"[^>]*>`,'g'))].map(m=>({r:m.slice(1,5).map(Number),id:m[5]}));
const project=(r,k,bottom)=>[r[0]*k,bottom-r[3]*k,(r[1]-r[0])*k,(r[3]-r[2])*k];
const compare=(actual,expected)=>actual.forEach((v,i)=>near(v,expected[i],1e-5));
function validate(type,options){
  const isB=type.includes('55B'),variant=type.endsWith('2'),accessible=type.includes('-H');
  const params={isB,variant,accessible,options,datumBInput:options.datumBInput,shaftB:options.shaftB};
  const actual=[];
  const unit=buildUnit({...params,photo:false,box:(w,h,d,x,y,z)=>{
    const userData={};actual.push({w,h,d,x,y,z,userData});return {userData};
  },blocker:()=>{},M:{},floors:[]});
  const plan=planGeometry(params);
  assert.deepEqual(unit.structuralWalls,plan.structuralWalls);
  const modelWalls=actual.filter(m=>m.userData.wall);
  const svg=planSVG(type,'거실',options);
  assert.ok(!svg.includes('${toX')&&!svg.includes('NaN')&&!svg.includes('undefined'));
  const k=(isB?756:653)/unit.width,bottom=isB?374:419;
  const sw=attrs(svg,'data-structural-wall');
  assert.equal(sw.length,modelWalls.length);
  modelWalls.forEach(({x,z,w,d},i)=>{
    assert.equal(Number(sw[i].id),i);
    compare(sw[i].r,project([x-w/2,x+w/2,z-d/2,z+d/2],k,bottom));
  });
  const windows=attrs(svg,'data-structural-opening');
  assert.equal(windows.length,unit.apertures.length);
  unit.apertures.forEach(({v,a,b,f,t},i)=>compare(windows[i].r,project(v?[f-t/2,f+t/2,a,b]:[a,b,f-t/2,f+t/2],k,bottom)));
  if(options.mirrored) assert.ok(svg.includes(`translate(${isB?756:653} 0) scale(-1 1)`));
  const tray=attrs(svg,'data-recess-projection');
  if(options.lighting==='direct')assert.equal(tray.length,0);
  else compare(tray[0].r,project([unit.tx-unit.tw/2,unit.tx+unit.tw/2,unit.tz-unit.td/2,unit.tz+unit.td/2],k,bottom));
  if(isB){
    const d=unit.livingDatumB;
    near(d.rightStruct-d.leftStruct,options.datumBInput?.structuralWidth??3.6);
    near(unit.windows[3].a,d.openingLeft);near(unit.windows[3].b,d.openingRight);
    const transform=svg.match(/data-living-sofa="true" transform="translate\(([-\d.]+) ([-\d.]+)\) scale\(([-\d.]+) ([-\d.]+)\)"/);
    assert.ok(transform);const [x,y,sx,sy]=transform.slice(1).map(Number);
    near(x/k,d.finishRight,1e-5);near((bottom-y)/k,2.63,1e-5);
    near(-sx*49/k,1.10,1e-5);near(sy*116/k,2.08,1e-5);
    const shaft=unit.structuralWalls.filter(w=>w.role==='shaft');assert.equal(shaft.length,1);
    const b=unit.balconyB,levels=attrs(svg,'data-balcony-level');
    assert.equal(levels.length,b.lowTiles.length+b.highTiles.length);
    [...b.lowTiles,...b.highTiles].forEach((r,i)=>compare(levels[i].r,project(r,k,bottom)));
    const trim=attrs(svg,'data-balcony-separator');
    assert.equal(trim.length,b.trimRects.length);
    b.trimRects.forEach((r,i)=>compare(trim[i].r,project(r,k,bottom)));
  }
  return unit;
}
let n=0;
for(const type of ['55A1','55A2','55A-H','55B1','55B2'])
for(const merged of [false,true])for(const mirrored of [false,true])
for(const kitchen of ['basic','upgrade'])for(const island of [false,true])
for(const entryDoor of [false,true])for(const pantry of ['basic','large'])
for(const dressing of [false,true]){
  validate(type,{merged,mirrored,kitchen,island,entryDoor,pantry,dressing,lighting:'indirect',fridgeStorage:true,storageOpen:true});n++;
}
const base=validate('55B1',{dressing:true});
const p={...B_LIVING_INPUT};
for(const [key,delta] of Object.entries({axisLeft:.025,leftWallThickness:.02,structuralWidth:.05,rightWallThickness:.025,leftFinishInset:.006,rightFinishInset:.007,openingWidth:.05,crossZ:.02,leftWallEndOffset:.015,rightWallStartZ:.01,rightWallEndZ:.025,trayWidth:.05,trayFrontOffset:.02,trayDepthB1:.035, rightAxisOffset:.02})){
  const u=validate('55B1',{dressing:true,datumBInput:{...p,[key]:p[key]+delta}});
  assert.notDeepEqual(u.livingDatumB,base.livingDatumB,key);
}
validate('55B2',{lighting:'direct',datumBInput:{trayDepthB2:2.24}});
validate('55B1',{shaftB:{...SHAFT_B,x0:SHAFT_B.x0+.02,x1:SHAFT_B.x1-.02,z0:SHAFT_B.z0+.02}});
const d=LIVING_DATUM_B;
near(d.rightStruct-d.leftStruct,3.6);near(d.axisRight-d.axisLeft,3.885);
near(d.openingRight-d.openingLeft,2.7);near(d.trayRearZ-d.leftWallEndZ,.035);
const b=balconyDatumB();
near(b.highTiles.reduce((a,r)=>a+area(r),0),.255);
for(const set of [[...b.lowTiles,...b.highTiles],b.trimRects,b.wet]){
 for(let i=0;i<set.length;i++)for(let j=i+1;j<set.length;j++)assert.equal(intersectRect(set[i],set[j]),null);
}
near(b.highLevel-b.lowLevel,.045); assert.equal(b.status,'provisional');
assert.equal(base.windows[1].low,1.2);assert.equal(base.windows[2].low,1.2);
near(base.footprint[0][3],6.465);
console.log(`PASS: ${n} plan/mesh-coordinate combinations; 18 datum/shaft/direct-light cases; levels, tray and openings.`);

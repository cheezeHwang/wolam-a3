import {pantryLayout} from './pantry.js';
import {B_UNIT,livingDatumB as makeLivingDatumB,SHAFT_B,balconyDatumB} from './datum.js';
import {photoWindow} from './outlook-window.js';
// Metres. Origin is the left end of the front datum. Depth increases towards the kitchen.
// Unit sheets 9/57/84/132/176 and the corresponding room elevations (July 2023).
export function buildUnit(c) {
  const {isB:B,accessible:H,variant,options:o,box,blocker,mat,M,shell,ceiling,floors}=c;
  const width=B?B_UNIT.width:12.72, depth=B?(variant?B_UNIT.depthB2:B_UNIT.depthB1):8.14;
  const livingDatumB=B?makeLivingDatumB(variant,c.datumBInput):null;
  const shaftB=B?(c.shaftB??SHAFT_B):null;
  const balconyB=B?balconyDatumB(shaftB,width):null;
  const doorWidth=H?1:.8, level=H?-.02:-.09;
  const baths=[
    B?{x0:7.20,x1:9.30,z0:4.61,z1:6.11,door:8.90,doorSide:'front',doorWidth,level}
     :{x0:11.11,x1:12.61,z0:3.55,z1:5.65,door:3.95+Number(H)*.10,doorSide:'left',doorWidth,level},
    {x0:B?1.74:1.79,x1:B?3.34:3.39,z0:B?4.61:4.42,z1:B?6.11:5.92,door:H?4.92:B?2.14:2.19,doorSide:H?'left':'front',doorWidth,level}
  ];
  const footprint=[],windows=[],apertures=[],structuralWalls=[];
  const detail=c.photo?photoWindow(c):null;
  const slab=(x0,x1,z0,z1,y=0,material=M.floor)=>{
    const w=x1-x0,d=z1-z0,x=(x0+x1)/2,z=(z0+z1)/2;
    const f=box(w,.115,d,x,y-.0575,z,material,shell,false);
    floors.push(f); footprint.push({x0,x1,z0,z1});
  };
  // Partition the floor at wet room boundaries, retaining the actual step to the finish.
  const pantry=pantryLayout(B,o.pantry,H);
  const f=pantry.foyer;
  const wet=baths.map(b=>[b.x0,b.x1,b.z0,b.z1,b.level]);
  if(!pantry.large)wet.push([pantry.left,pantry.right,pantry.front,pantry.rear,pantry.level]);
  wet.push([B?f.left-.50:pantry.large?pantry.face:pantry.right,B?pantry.left:f.right+.50,f.step,f.doorZ+.09,pantry.level]);
  wet.push(...(B?[...balconyB.wet,[12.66,width,5.4,depth,-.05]]:
    [[6.9,9.19,5.98,8.14,-.075],[0,2.75,6.5,8.14,-.05]]));
  const bRear=livingDatumB?.rearZ;
  const footprintRects=B?[[0,width,0,bRear],[12.6,width,bRear,depth]]:[[0,width,0,5.99],[0,9.19,5.99,8.14],[9.19,11.04,5.99,6.17],[11.04,width,5.99,6.465]];
  for(const r of footprintRects){
    const breaks=(axis,end)=>[r[axis],...new Set(wet.flatMap(q=>[q[axis],q[axis+1]]).filter(n=>n>r[axis]&&n<r[end])),r[end]].sort((a,b)=>a-b);
    const xs=breaks(0,1), zs=breaks(2,3);
    for(let i=1;i<xs.length;i++){
      let z0=zs[0],old;
      for(let j=1;j<=zs.length;j++){
        const finish=j===zs.length?null:wet.find(q=>xs[i-1]>=q[0]&&xs[i]<=q[1]&&zs[j-1]>=q[2]&&zs[j]<=q[3])?.[4]??0;
        if(j>1&&old!==finish){slab(xs[i-1],xs[i],z0,zs[j-1],old,old?M.stone:M.floor);z0=zs[j-1]}
        old=finish;
      }
    }
  }
  const rect=(x0,x1,z0,z1,y=0,role='wall')=>{
    if(x1-x0<.0001||z1-z0<.0001)return;
    structuralWalls.push({x0,x1,z0,z1,role});
    const w=x1-x0,d=z1-z0,x=(x1+x0)/2,z=(z1+z0)/2;
    box(w,2.40,d,x,1.10,z,M.walls,shell).userData.wall=true;
    box(w+.014,.082,d+.014,x,y+.041,z,M.white,shell);
    blocker(x,z,w,d);
  };
  const rail=(v,a,b,f,t,from,to,material,casts=true)=>{
    const part=box(v?t:b-a,to-from,v?b-a:t,v?f:(a+b)/2,(from+to)/2,v?(a+b)/2:f,material,shell,casts);
    if(from>=1.11||to>1.6&&from>0)part.userData.hideInOverview=true;
    return part;
  };
  const partition=(v,a,b,f,t=.12,doors=[])=>{
    const solid=(l,r)=>v?rect(f-t/2,f+t/2,l,r):rect(l,r,f-t/2,f+t/2);
    let last=a;
    for(const [center,span,h=2.3] of doors){
      const l=center-span/2,r=center+span/2;
      solid(last,l);
      if(h<2.3)rail(v,l,r,f,t,h,2.3,M.walls);
      for(const k of [l,r])rail(v,k-.026,k+.026,f,t+.028,0,h,M.white);
      rail(v,l,r,f,t+.032,h-.044,h,M.white);
      last=r;
    }
    solid(last,b);
  };
  const across=(...args)=>partition(false,...args), along=(x,a,b,...args)=>partition(true,a,b,x,...args);
  const glazing=(v,a,b,f,t,low,high,role='balcony',pane=role)=>{
    const center=(a+b)/2,len=b-a;
    if(role==='front')windows.push({a,b,low,high});
    const opening={v,a,b,f,t,low,high,role,pane};
    apertures.push(opening);
    rail(v,a,b,f,t,-.09,low,M.walls);
    if(high<2.30)rail(v,a,b,f,t,high,2.3,M.walls);
    if(detail)detail(opening,rail);
    else{
      rail(v,a,b,f,.014,low,high,M.glass,false);
      for(const x of [a,center,b])rail(v,x-.027,x+.027,f,.10,low,high,M.white);
      for(const y of [low,high])rail(v,a,b,f,.115,y-.023,y+.023,M.white);
      if(low<.4)rail(v,a,b,f,.075,.855,.895,M.white);
    }
    blocker(v?f:center,v?center:f,v?t:len,v?len:t);
  };
  const openings=B?[[.80,3.20],[4.20,5.70,1.2,2.3],[6.87,8.07,1.2,2.3],[livingDatumB.openingLeft,livingDatumB.openingRight],[13.615,14.415,1.10,2.10]]:
    [[variant?.80:.90,variant?3.20:3.30],[4.06,6.76],[7.78,9.28,1],[10.42,11.92,1]] // bed1 window: A2 only shifted -100 (plan p.84); A1/A-H p.9/57;
  const frontPanes=B?['bed1','bed2','bed3','living','balcony']:['bed1','living','bed2','bed3'];
  const frontT=B?livingDatumB.frontT:.465-(variant?.05:0);
  let prev=0;
  for(const [i,[a,b,low=.06,high=2.26]] of openings.entries()){
    rect(prev,a,0,frontT);
    glazing(false,a,b,frontT/2,frontT,low,low===1?2.2:high,'front',frontPanes[i]);prev=b;
  }
  rect(prev,width,0,frontT);
  rect(0,.10,0,B?bRear:8.14);
  const cross=B?livingDatumB.crossZ:3.45, cuts=B?[3.5,6.36,livingDatumB.leftWallCenter]:[7.3,9.86,12.72];
  along(3.5,frontT,B?4.55:4.36, .20,[[B?3.99:3.76,1]]);
  if(B)along(livingDatumB.leftWallCenter,frontT,livingDatumB.leftWallEndZ,livingDatumB.leftWallThickness);
  else along(7.30,frontT,cross+.06,.20);
  if(!o.merged)along(cuts[1],frontT,cross,.12);
  const dw=H?1:.90;
  const doors=B?[[6.30-dw/2,dw],[livingDatumB.leftOuter-dw/2,dw]]:[[7.40+dw/2,dw],[9.92+dw/2,dw]];
  across(cuts[0]+.10,B?livingDatumB.leftOuter:cuts[2]-.1,cross,.12,o.merged?[doors[B?1:0]]:doors);
  if(o.dressing){
    across(.1,B?1.67:1.72,B?4.54:4.36,.095,[[1.13,.90,2.2]]);
    rail(false,.12,.66,B?4.54:4.36,.10,0,2.25,M.taupe);
  }
  for(const b of baths){
    const {x0,x1,z0,z1,door,doorSide}=b;
    const cut=[[door,doorWidth,2.1]];
    along(x0-.07,z0-.115,z1,.14,doorSide==='left'?cut:[]);
    along(x1+.07,z0-.115,z1,.14);
    across(x0,x1,z0-.06,.12,doorSide==='front'?cut:[]);
    rect(x0-.14,x1+.14,z1,z1+.115);
  }
  // Recess for the exterior door and returns behind the shoe unit and pantry.
  const dl=f.doorX-f.doorWidth/2, dr=f.doorX+f.doorWidth/2;
  const xl=B?4.34:9.19, xr=B?7.06:10.97;
  rect(xl,dl,pantry.rear,f.doorZ,pantry.level);
  rect(dr,xr,pantry.rear,f.doorZ,pantry.level);
  rect(xl,xr,f.doorZ+.055,B?bRear:6.17,pantry.level);
  const sx=B?xl:f.right;
  rect(sx,sx+f.shoeDepth,pantry.hall,f.shoeZ-f.shoeWidth/2);
  if(B){
    rect(0,3.58,6.11,bRear);rect(3.41,4.34,4.47,bRear);
    rect(7.06,7.2,6.11,bRear);
    rect(7.13,12.72,6.11,bRear);rect(9.4,10.18,4.5,6.11);
    rect(livingDatumB.rightStruct,livingDatumB.rightOuter,livingDatumB.rightWallStartZ,livingDatumB.rightWallEndZ); // B living width 3,600 (2023 plan p.132/176); interior elev. 3,650 superseded
    across(12.7,14.48,2.53,.12,[[13.15,.9,2.1]]);
    rect(shaftB.x0,shaftB.x1,shaftB.z0,shaftB.z1,0,'shaft'); // AD/PD shaft, shared with plan.js void
    rect(shaftB.x1,width,0,3.76);
    glazing(true,3.76,4.96,(shaftB.x1+width)/2,width-shaftB.x1,1.08,1.48,'kitchen');
    rect(shaftB.x1,width,4.96,5.77);
    rect(12.61,12.8,5.42,depth);
    across(12.8,shaftB.x1,5.445,.16,[[13.20,.8,2.1]]);
    rect(shaftB.x1,width,6.77,depth);
    glazing(true,5.77,6.77,(shaftB.x1+width)/2,width-shaftB.x1,.08,2.26,'utility');
    rect(12.8,shaftB.x1,depth-.25,depth);
    rect(pantry.face,pantry.right,pantry.hall,pantry.front);
  }else{
    rect(12.61,width,0,6.465);
    rect(11,12.61,5.65,6.465);
    rect(10.97,11.04,5.65,6.17);
    rect(8.99,9.19,5.93,8.14);
    rect(6.9,9.19,5.91,6.04);
    along(6.90,6.02,7.97,.26,[[6.56,.90,2.1]]);
    rect(1.72,3.58,5.93,6.52);
    rect(2.67,3.61,6.50,7.89);
    across(.10,2.75,6.50,.20,[[1.26,.8,2.1]]);
    rect(0,.8,7.89,8.14);
    glazing(false,.8,1.8,8.015,.25,.09,2.25,'utility');
    rect(1.8,4.25,7.89,8.14);
    glazing(false,4.25,5.45,8.015,.25,1.055,1.555,'kitchen');
    rect(5.45,7.37,7.89,8.14);
    glazing(false,7.37,8.17,8.015,.25,1.08,2.08);
    rect(8.17,9.19,7.89,8.14);
    const h=pantry.corridor;
    if(h){
      const half=h.opening/2+h.jamb;
      rect(h.outer,h.left,h.face,h.rear);
      rect(h.left,h.center-half,h.face,h.front);
      rect(h.center+half,h.right,h.face,h.front);
    }
    rect(h?h.outer:pantry.outer,9.19,pantry.rear,5.91,pantry.large?0:pantry.level);
    if(!pantry.large){
      rect(pantry.outer,pantry.left,pantry.front,pantry.rear,pantry.level);
      rect(pantry.outer,pantry.face,pantry.hall,pantry.front);
    }
  }
  if(pantry.large){
    const cabinetBack=pantry.face-pantry.extraShoe.depth;
    rect(pantry.right,cabinetBack,pantry.corridor.face,pantry.rear);
    rect(cabinetBack,pantry.face,pantry.corridor.face,pantry.frameStart);
    rect(cabinetBack,9.19,pantry.rear,f.doorZ);
  }else{
    rect(B?pantry.face:pantry.right,B?pantry.left:pantry.face,pantry.front,pantry.frameStart,pantry.level);
  }
  // The recessed living-room ceiling is 100 mm above the 2,300 mm main plane.
  const tw=B?livingDatumB.trayWidth:2.4, td=B?livingDatumB.trayDepth:(variant?2.27:2.22);
  const tx=B?livingDatumB.trayX:5.40, tz=B?livingDatumB.trayZ:2.0; // ALIGN reference plane remains pending; preserve actual recess dimensions.
  const cap=(l,r,f,b,h=2.3)=>box(r-l,.105,b-f,(l+r)/2,h+.0525,(f+b)/2,M.white,ceiling,true);
  if(o.lighting==='direct'){
    cap(0,width,0,depth);
  }else{
    cap(0,tx-tw/2,0,depth);cap(tx+tw/2,width,0,depth);
    cap(tx-tw/2,tx+tw/2,0,tz-td/2);cap(tx-tw/2,tx+tw/2,tz+td/2,depth);
    cap(tx-tw/2,tx+tw/2,tz-td/2,tz+td/2,2.4);
  }
  return {width,depth,frontT,footprint:footprintRects,baths,windows,apertures,pantry,tx,tz,tw,td,livingDatumB,shaftB,balconyB,structuralWalls};
}

// A plan reads the same architecture constructor as the 3D walkthrough.
// Only geometry metadata is needed, so no THREE renderer/material/DOM is created.
export function planGeometry({isB,variant,accessible,options={},datumBInput,shaftB}) {
  return buildUnit({isB,variant,accessible,options,datumBInput,shaftB,photo:false,
    box:()=>({userData:{}}),blocker:()=>{},M:{},shell:null,ceiling:null,floors:[]});
}

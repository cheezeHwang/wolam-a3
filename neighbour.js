import {b2Entrances,datum,b2Point,b2Angle as northAngle,b2Scale as scale} from './levels.js';
import * as THREE from 'three';
import {grade} from './landscape.js';

export {b2Point};
export const b2Boundary=[
  [235,146],[278,157],[326,182],[393,238],[445,268],[496,268],
  [492,407],[482,457],[454,511],[414,552],[372,579],[318,593],[277,597],
  [267,563],[256,518],[269,481],[250,433],[272,413],[286,397],[282,368],
  [271,338],[249,310],[239,288]
];

// Core position and individual wing centres, plan bearings, widths and depths.
// Storey counts follow the offering schedule. Dimensions and roof profiles
// are estimates from the plan and the developer's brand concept imagery.
const towers=[
  [201,8,[309,550],[[295,536,36,13,10],[299,559,6,10.8,11],[315,561,6,10,11]]],
  [202,29,[304,447],[[327,437,-20,14.8,11.3],[316,460,-4,12,11],[297,460,-4,12,11],[289,433,39,13.6,11]]],
  [203,29,[304,300],[[328,295,-7,14.8,11.3],[312,313,18,12,11],[295,309,18,12,11],[292,280,40,13.6,11]]],
  [204,29,[277,217],[[299,201,-38,14.5,11],[283,231,18,12,11],[266,226,18,12,11],[266,193,45,14.1,11]]],
  [205,28,[426,309],[[439,290,-57,13.8,10.4],[442,316,48,10.2,10.6],[430,328,48,10.3,11],[406,306,21,13.5,10.7]]],
  [206,29,[420,393],[[429,371,-75,14.6,11],[439,398,-43,12,11],[426,411,-43,12,11],[399,401,-24,14.1,11]]],
  [207,26,[391,506],[[414,490,-22,14.5,11],[400,519,5,12,11],[383,518,5,12,11],[378,489,40,14.1,11]]]
];

const paths=[
  [6.5,[[455,448],[445,440],[422,448],[397,458],[374,452],[352,438],[346,413],[355,390],[381,373],[398,353],[418,350],[449,345],[484,350]]],
  [7,[[383,534],[368,532],[355,508],[360,480],[373,452],[350,439],[328,417],[302,408],[290,390],[294,362],[311,343],[330,325],[344,312],[359,303],[382,310],[416,328],[438,343]]],
  [5.4,[[318,566],[338,574],[360,566],[376,555],[383,534]]],
  [4.5,[[318,566],[286,568],[280,553],[280,532],[288,518],[306,509],[328,512],[355,508]]],
  [4.1,[[300,408],[285,422],[281,446],[284,468],[298,484],[323,486],[347,481],[360,480]]],
  [5.3,[[359,303],[354,284],[344,263],[325,241],[310,219],[297,179],[267,171],[248,183],[247,206],[248,231],[253,252],[278,258],[309,255],[344,263]]],
  [4.1,[[438,343],[450,369],[450,399],[446,420],[416,430],[389,427],[381,414],[388,397],[400,381],[419,350]]],
  [4,[[451,439],[451,466],[443,486],[427,506],[416,524],[400,528],[383,534]]],
  [3.2,[[450,345],[462,319],[465,286],[444,282],[414,286],[395,291],[382,310]]],
  [3.2,[[304,326],[305,300],[311,281],[326,282],[353,284]]],
  [3.1,[[281,257],[278,238],[278,223]]],
  [3.1,[[300,408],[307,425],[304,447]]],
  [2.7,[[355,509],[338,531],[309,550]]],
  [2.7,[[377,477],[386,487],[391,506]]],
  [2.7,[[449,345],[434,327],[426,309]]]
];

export function buildNeighbour(scene){
  const future=new THREE.Group();
  future.name='월암 디에트르 레이크파크 B2';
  scene.add(future);
  const material=(color,roughness=.84)=>new THREE.MeshStandardMaterial({color,roughness});
  const cube=new THREE.BoxGeometry();
  const slate=material(0x39495b), stone=material(0xd6d4cc), dark=material(0x292f37);
  const skirt=material(0x8a8a81), trim=material(0x999a92), paving=material(0xbbbab2);
  const turf=material(0x687f47), meadow=material(0x819260), sand=material(0xbfad8c);
  const rubber=material(0x7ba4ad), aqua=material(0x5598aa,.34), steel=material(0x6e7373);
  const glazing=material(0x557685,.28), timber=material(0x93734e);
  const foliage=material(0xffffff);
  const windows=new Map();
  function facade(floors,style){
    const key=floors+'-'+style;
    if(windows.has(key))return windows.get(key);
    const c=document.createElement('canvas');
    c.width=256;c.height=64;
    const ctx=c.getContext('2d');
    const [base,panel,lateral,panes]=[
      ['#c6c6bd','#e3e1d9','#3b4d60',[[16,94],[120,40],[174,64]]],
      ['#69727a','#c9c9c3','#344659',[[16,32],[69,55],[147,42],[196,44]]],
      ['#425364','#717f8b','#ced0cd',[[22,37],[68,40],[132,35],[173,50]]],
      ['#c8c9c2','#e1e0d8','#8d9495',[[21,42],[154,39],[201,33]]]
    ][style];
    ctx.fillStyle=base;ctx.fillRect(0,0,256,64);
    ctx.fillStyle=panel;ctx.fillRect(0,0,11,64);ctx.fillRect(241,0,15,64);
    ctx.fillStyle=lateral;ctx.fillRect(110,0,57,64);
    for(const [x,w] of panes){
      ctx.fillStyle='#62707a';ctx.fillRect(x-1,5,w+2,53);
      const glass=ctx.createLinearGradient(0,6,0,56);
      glass.addColorStop(0,'#33485e');glass.addColorStop(.42,'#8199a7');glass.addColorStop(1,'#536879');
      ctx.fillStyle=glass;ctx.fillRect(x,7,w,49);
      ctx.fillStyle='#aeb5b6';ctx.fillRect(x+w*.48,7,2,49);ctx.fillRect(x,42,w,2);
      ctx.fillStyle='#c3c4bd';ctx.fillRect(x-2,57,w+4,2);
    }
    ctx.fillStyle='#00000018';ctx.fillRect(0,62,256,2);
    const tex=new THREE.CanvasTexture(c);
    tex.colorSpace=THREE.SRGBColorSpace;tex.wrapT=THREE.RepeatWrapping;tex.repeat.y=floors;tex.anisotropy=4;
    const result=new THREE.MeshStandardMaterial({map:tex,roughness:.86});
    windows.set(key,result);
    return result;
  }
  function box(parent,x,y,z,w,h,d,mat,angle=0,id){
    const mesh=new THREE.Mesh(cube,mat);
    mesh.scale.set(w,h,d);mesh.position.set(x,y+h/2,z);mesh.rotation.y=-angle;
    mesh.castShadow=Boolean(id);mesh.receiveShadow=true;
    if(id)mesh.userData.neighbour=id;
    parent.add(mesh);
    return mesh;
  }
  function onPlan(name,u,v,angle=0){
    const [x,z]=b2Point(u,v), group=new THREE.Group();
    group.name=name;group.position.set(x,grade(x,z),z);
    group.rotation.y=-THREE.MathUtils.degToRad(angle)-northAngle;future.add(group);
    return group;
  }
  function foundation(parent,w,d,y,mat=skirt,id){
    const low=Math.min(...[-.5,.5].flatMap(i=>[-.5,.5].map(j=>{
      const {x,z}=new THREE.Vector3(w*i,0,d*j).applyAxisAngle(new THREE.Vector3(0,1,0),parent.rotation.y).add(parent.position);
      return grade(x,z)-parent.position.y;
    })));
    const bottom=Math.min(-.15,low-.25,y-.15);
    return box(parent,0,bottom,0,w,y-bottom,d,mat,0,id);
  }
  function lettering(parent,text,x,y,z,w,h,vertical=false){
    const c=document.createElement('canvas');c.width=256;c.height=128;
    const ctx=c.getContext('2d');
    ctx.font='600 76px sans-serif';ctx.fillStyle='#e6dcc7';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText(text,128,66,240);
    const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
    const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),
      new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}));
    mesh.position.set(x,y,z);if(vertical)mesh.rotation.z=-Math.PI/2;
    parent.add(mesh);
  }

  for(const [id,floors,[u,v],wings] of towers){
    const core=onPlan(id+'동',u,v,wings[1][2]);
    const base=core.position.y;
    const pitch=2.9, first=2.25, eave=first+floors*pitch;
    foundation(core,8.2,9.7,first,skirt,id);
    box(core,0,first,0,8.2,floors*pitch,9.7,[slate,stone,stone,dark,facade(floors,2),facade(floors,2)],0,id);
    box(core,0,eave,0,8.5,2.65,9.9,slate,0,id);
    box(core,0,eave+2.65,0,8.8,.34,10.2,stone,0,id);
    if([203,206,207].includes(id)){
      box(core,-2.1,eave+2.99,1,.12,1.6,.12,steel,0,id);
      box(core,-2.1,eave+4.37,1,.93,.09,.09,steel);
    }
    const nameWing=wings.length===3?2:0;
    wings.forEach(([wu,wv,bearing,w,d],i)=>{
      const wing=onPlan(id+'동 '+(i+1)+' 윙',wu,wv,bearing);
      const offset=base-wing.position.y;
      // Continue the common lift lobby into each dwelling. The double
      // return on the site plan is simplified to a short enclosed hall.
      const dx=wing.position.x-core.position.x,dz=wing.position.z-core.position.z;
      const span=Math.hypot(dx,dz);
      if(span>8){
        const link=onPlan(id+'동 연결홀',(u+wu)/2,(v+wv)/2,Math.atan2(wv-v,wu-u)*180/Math.PI);
        const bottom=base-link.position.y;
        foundation(link,span,4.4,first+bottom,skirt,id);
        box(link,0,first+bottom,0,span,floors*pitch,4.4,stone,0,id);
        box(link,0,eave+bottom,0,span,.46,4.48,slate,0,id);
      }
      foundation(wing,w,d,first+offset,skirt,id);
      box(wing,0,first+offset,0,w,floors*pitch,d,[
        facade(floors,3),facade(floors,2),stone,dark,facade(floors,i%2),facade(floors,1-i%2)
      ],0,id);
      box(wing,0,eave+offset,0,w+.18,.72,d+.18,stone,0,id);
      box(wing,-w*.30,eave+offset+.72,0,w*.29,.45,d*.94,slate,0,id);
      box(wing,-w*.29,first+offset,d*.502,w*.22,floors*pitch,.15,slate);
      box(wing,w*.46,first+offset,d*.504,.38,floors*pitch,.22,stone);
      if(i===nameWing){
        lettering(wing,String(id),-w*.29,first+offset+(id===201?7:18),d*.516,2.65,1.32);
        if(id!==201)lettering(wing,'Dêtre',-w*.29,eave+offset-6.9,d*.516,6.5,2.3,true);
      }
    });
    // Framed entrance garden at the common core.
    box(core,0,.16,5.9,4.1,2.38,.3,glazing);
    box(core,0,2.55,6.25,4.75,.27,2.7,stone);
    for(const x of [-2.18,2.18])box(core,x,.08,6.78,.24,2.47,.24,trim);
  }

  // Subdivided ground surfaces sample the same terrain as the A3 view and sun.
  function surface(name,points,mat,offset=.06,subdivisions=2){
    const contour=points.map(([u,v])=>new THREE.Vector2(...b2Point(u,v)));
    const pos=[];
    function triangle(a,b,c,n){
      if(n===0){
        // The drawing uses south up on this vector plane. Set the mesh normals upward.
        const ccw=(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x)>0;
        for(const {x,y} of (ccw?[a,c,b]:[a,b,c]))pos.push(x,grade(x,y)+offset,y);
        return;
      }
      const ab=a.clone().lerp(b,.5),bc=b.clone().lerp(c,.5),ca=c.clone().lerp(a,.5);
      triangle(a,ab,ca,n-1);triangle(ab,b,bc,n-1);
      triangle(ca,bc,c,n-1);triangle(ab,bc,ca,n-1);
    }
    for(const [a,b,c] of THREE.ShapeUtils.triangulateShape(contour,[]))
      triangle(contour[a],contour[b],contour[c],subdivisions);
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.computeVertexNormals();
    const mesh=new THREE.Mesh(g,mat);mesh.receiveShadow=true;mesh.name=name;future.add(mesh);
    return mesh;
  }
  const circle=(u,v,ru,rv,count=32)=>Array.from({length:count},(_,i)=>{
    const a=i/count*Math.PI*2;return [u+ru*Math.cos(a),v+rv*Math.sin(a)];
  });
  surface('디에트르 조경지',b2Boundary,turf,.075,5);
  const driveway=material(0x7a7f80);
  const driveways=[
    [7.1,[[471,444.3],[484,445.8],[497,447.5],[509,449]],driveway],
    [6.2,[[402,543],[406,550],[413,559],[421,567]],driveway]
  ];
  for(const [width,points,mat=paving] of [...paths,...driveways]){
    const curve=new THREE.CatmullRomCurve3(points.map(([u,v])=>new THREE.Vector3(u,0,v)),false,'centripetal');
    const steps=Math.ceil(curve.getLength()/3);
    const left=[],right=[];
    for(let i=0;i<=steps;i++){
      const p=curve.getPointAt(i/steps),t=curve.getTangentAt(i/steps).multiplyScalar(width/(2*scale));
      left.push([p.x-t.z,p.z+t.x]);right.unshift([p.x+t.z,p.z-t.x]);
    }
    surface(mat===driveway?'지하주차장 진입로':'단지 보행로',[...left,...right],mat,mat===driveway?.21:.155,2);
  }

  surface('중앙광장 포장',circle(357,354,28,28),paving,.16,3);
  surface('중앙광장 수경시설',circle(357,354,19.2,19.2),aqua,.23,3);
  surface('중앙광장 섬 포장',circle(357,354,13.2,13.2),stone,.30,3);
  const plaza=onPlan('중앙광장 정자',357,354);
  box(plaza,0,.32,0,4.4,.2,3.6,stone);
  box(plaza,0,2.95,0,4.95,.22,4.15,slate);
  for(const x of [-2,2])for(const z of [-1.6,1.6])box(plaza,x,.49,z,.14,2.46,.14,steel);
  for(const [u,v,ru,rv] of [[326,380,18,24],[389,273,19,19],[328,509,16,10]]){
    surface(v===509?'유아놀이터':'어린이놀이터',circle(u,v,ru,rv),rubber,.17,3);
    const yard=onPlan('놀이기구',u,v);
    box(yard,0,1,0,2.0,.2,1.7,timber);
    const roof=new THREE.Mesh(new THREE.ConeGeometry(1.85,1.12,4),slate);
    roof.position.y=2.93;roof.rotation.y=Math.PI/4;yard.add(roof);
    for(const x of [-.85,.85])for(const z of [-.69,.69])box(yard,x,.07,z,.13,2.35,.13,timber);
    const slide=box(yard,0,.54,1.75,.9,.12,2.35,steel);
    slide.rotation.x=-.48;
    box(yard,-2.9,.08,-1.6,2.35,.2,1.5,sand);
  }
  surface('주민운동시설',[[375,431],[415,430],[422,420],[422,448],[375,449]],meadow,.19,3);
  const sport=onPlan('주민운동시설 기구',398,439);
  for(const x of [-7,-3.5,0,3.5,7]){
    box(sport,x,.08,0,.12,1.42,.12,steel);
    box(sport,x,.96,0,.8,.13,.24,timber);
  }

  function pavilion(name,u,v,w,d,h,angle,ink){
    const hall=onPlan(name,u,v,angle);
    foundation(hall,w,d,.30,skirt,name);
    box(hall,0,.30,0,w,h,d,[stone,stone,trim,skirt,ink,ink],0,name);
    box(hall,0,h+.30,0,w+.56,.25,d+.52,stone,0,name);
    box(hall,0,h+.55,0,w-.15,.12,d-.13,slate);
    for(let x=-w/2+.2;x<w/2;x+=1.45)
      for(const z of [-d/2-.027,d/2+.027])box(hall,x,.33,z,.071,h-.02,.075,trim);
    return hall;
  }
  pavilion('티하우스',465,376,8.2,4.7,3.3,82,glazing);
  pavilion('어린이집',344,536,26,18,3.7,-3,timber);
  pavilion('경로당',448,459,9.1,6.6,3.1,-10,glazing);
  pavilion('207동 근린생활시설',432,514,12.2,7.1,2.9,-42,glazing);

  function gate(name,u,v,angle,w){
    const g=onPlan(name,u,v,angle);
    for(const x of [-w/2,w/2])box(g,x,-.4,0,1.02,3.7,1.28,stone);
    box(g,0,3.30,0,w+1.02,.55,1.28,slate);
    lettering(g,'Dêtre',0,3.57,.65,3.2,.52);
  }
  // Short entrance reveals only. The official notice identifies vehicle
  // access near 201, 206 and 207. Finishes and exact portal spans are inferred.
  b2Entrances.forEach(([x,z,a],i)=>{
    const entry=new THREE.Group();entry.name=i?'부출입구':'주출입구';
    entry.position.set(x,55.76-datum,z);entry.rotation.y=a;future.add(entry);
    const w=i?7.2:7.8,face=i?7.1:10.3;
    box(entry,0,0,-.95,w,4.7,.23,dark);
    box(entry,0,4.65,-.7,w+3.35,4.63,4.8,skirt);
    box(entry,0,9.28,-.7,w+3.63,.18,4.9,meadow);
    box(entry,0,4.54,1.91,w+.56,.36,.6,stone);
    box(entry,0,.025,face/2,w,.18,face+1.4,driveway);
    for(const side of [-1,1]){
      box(entry,side*(w/2+.91),-.2,-.85,1.96,9.48,5.06,stone);
      box(entry,side*(w/2+.99),-.1,4,1.65,8.92,5.7,skirt);
      box(entry,side*(w/2+.99),8.82,4,1.71,.18,5.75,meadow);
      box(entry,side*w/2,-.14,face,.68,4.2,1.35,stone);
      box(entry,side*w/2,.37,face+.69,.24,3.05,.064,trim);
    }
    box(entry,0,3.98,face,w+1.22,.87,1.64,slate);
    lettering(entry,'Dêtre',0,4.39,face+.84,3.33,.64);
  });
  gate('보행자 출입구',484,350,90,4.1);

  // Low planters frame the plaza and tea house. Model the fence in segments
  // so it follows the boundary grade and leaves both driveway openings clear.
  const planter=material(0x96958a);
  for(const [u,v,angle,w] of [[358,329,0,6],[377,363,70,4.7],
    [348,378,0,5],[467,394,82,7],[464,361,82,5],[331,548,0,4]]){
    const planterGroup=onPlan('화단',u,v,angle);
    box(planterGroup,0,.015,0,w,.44,1.6,planter);
    box(planterGroup,0,.44,0,w-.25,.21,1.27,meadow);
  }
  const rail=material(0x5b605a);
  const railPieces=[],wallPieces=[];
  for(const [u,v,a,b] of [[492,365,492,407],[492,407,487,427],[480,463,471,484],
    [471,484,454,511],[454,511,429,538],[429,538,418,548],
    [395,564,372,579],[372,579,318,593],[318,593,280,595]]){
    const [x,z]=b2Point(u,v),[tx,tz]=b2Point(a,b);
    const length=Math.hypot(tx-x,tz-z);
    const n=Math.ceil(length/3);
    const angle=Math.atan2(tz-z,tx-x);
    for(let i=0;i<n;i++){
      const f=(i+.5)/n, east=THREE.MathUtils.lerp(x,tx,f), south=THREE.MathUtils.lerp(z,tz,f);
      const y=grade(east,south);
      wallPieces.push([east,y-.11,south,length/n+.025,.38,.26,angle]);
      railPieces.push([east,y+.91,south,length/n+.025,.055,.06,angle]);
      const postX=east-Math.cos(angle)*length/n*.5, postZ=south-Math.sin(angle)*length/n*.5;
      railPieces.push([postX,grade(postX,postZ)+.22,postZ,.07,.74,.07,angle]);
    }
  }

  const dummy=new THREE.Object3D();
  for(const [pieces,mat] of [[wallPieces,skirt],[railPieces,rail]]){
    const fence=new THREE.InstancedMesh(cube,mat,pieces.length);
    pieces.forEach(([x,y,z,w,h,d,angle],i)=>{
      dummy.position.set(x,y+h/2,z);dummy.scale.set(w,h,d);dummy.rotation.y=-angle;
      dummy.updateMatrix();fence.setMatrixAt(i,dummy.matrix);
    });
    fence.receiveShadow=true;future.add(fence);
  }

  const trees=[];
  let seed=67381;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  for(let i=0;i<b2Boundary.length;i++){
    const [u,v]=b2Boundary[i],[a,b]=b2Boundary[(i+1)%b2Boundary.length];
    const steps=Math.round(Math.hypot(a-u,b-v)/7);
    for(let j=1;j<=steps;j++){
      const f=j/(steps+1),x=u+(a-u)*f,y=v+(b-v)*f;
      if(y>333&&y<361&&x>470||y>428&&y<462&&x>465||y>523&&y<548&&x>384&&x<417)continue;
      trees.push([x+(a-u)*.006-(b-v)*.085,y+(b-v)*.006+(a-u)*.085,3.4+random()*2.7,0]);
    }
  }
  for(const [u,v,ru,rv] of [[357,354,30,30],[322,378,22,26],[389,270,22,18],
    [346,463,15,33],[279,239,29,14],[461,397,12,22],[347,561,22,10]]){
    for(let i=0;i<12;i++){
      const a=i/12*Math.PI*2;
      if(i%5!==0)trees.push([u+ru*Math.cos(a),v+rv*Math.sin(a),2.5+random()*2.5,i%3===0?1:0]);
    }
  }
  const trunks=new THREE.InstancedMesh(new THREE.CylinderGeometry(.105,.17,1,5),timber,trees.length);
  const crowns=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),foliage,trees.length);
  const colors=[0x668449,0x58723e,0x7f9453,0x8d9858,0xbc8f9e];
  trees.forEach(([u,v,h,bloom],i)=>{
    const [x,z]=b2Point(u,v),y=grade(x,z);
    dummy.position.set(x,y+h*.25,z);dummy.scale.set(1,h*.50,1);dummy.updateMatrix();
    trunks.setMatrixAt(i,dummy.matrix);
    dummy.rotation.y=random()*6.28;
    dummy.position.set(x,y+h*.69,z);dummy.scale.set(h*.34,h*.39,h*.34);dummy.updateMatrix();
    crowns.setMatrixAt(i,dummy.matrix);
    crowns.setColorAt(i,new THREE.Color(colors[bloom?4:Math.floor(random()*4)]));
  });
  trunks.name='키 큰 수목 줄기';crowns.name='키 큰 수목 수관';
  trunks.receiveShadow=true;crowns.receiveShadow=true;
  future.add(trunks,crowns);
  return future;
}

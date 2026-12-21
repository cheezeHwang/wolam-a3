import * as THREE from 'three';
import {paintTrafficSignals} from './traffic-signals.js';
import {bounds,toWorld,m,river,streets,crossings,reserved} from './district-plan.js';

// Surface paint follows the same triangles as the terrain, including each bend
// and junction. Transparent areas preserve the colours of the surveyed relief.
let sheet;
function makeSheet(){
  const c=document.createElement('canvas');
  const scale=1.5;
  c.width=bounds.width*scale;c.height=bounds.height*scale;
  const p=c.getContext('2d');
  p.scale(scale,scale);p.translate(-bounds.left,-bounds.top);
  p.lineJoin=p.lineCap='round';
  const path=(pts,fill,width)=>{
    p.beginPath();pts.forEach(([x,y],i)=>i?p.lineTo(x,y):p.moveTo(x,y));
    if(width){p.strokeStyle=fill;p.lineWidth=width/m;p.stroke()}
    else {p.fillStyle=fill;p.closePath();p.fill()}
  };
  // History park, stream-side linear park and the pedestrian shopping precinct.
  path([[318,163],[364,129],[388,115],[420,170],[477,201],[518,201],[500,251],[383,216]],'#6c8e51');
  path([[331,161],[368,154],[392,192],[437,204],[475,232]],'#d2bd96',2.4);
  path([[504,283],[674,296],[668,604],[491,612]],'#b8b394');
  path([[502,403],[648,406],[652,595],[498,597]],'#c5b9a7');
  path([[503,624],[585,624],[575,791],[501,801]],'#769959');
  path([[736,343],[990,361],[991,537],[736,531]],'#ced1a5');
  path([[184,1227],[324,1214],[385,1224],[216,1349]],'#61894f');
  path([[200,1240],[318,1232],[228,1306]],'#4d979d');
  path([[530,530],[583,530],[583,590],[530,590]],'#676f70');
  for(let i=0;i<10;i++)for(let x of [533,570])path([[x,534+i*5.6],[x+10,534+i*5.6]],'#efead8',.22);
  path(river,'#649354',40);
  path(river,'#a9b976',25);
  path(river,'#97aa78',17);
  path(river,'#387d83',10);
  path(river,'#57a3ac',8);
  path(river,'#6eb5b6',4.4);
  const trail=river.map(([x,z],i)=>[x-23+(i%3)*2,z-7]);
  path(trail,'#dfc595',2.25);
  for(const [x,z] of river){
    for(let i=0;i<4;i++)path([[x-3+i,z+i*1.4],[x+1+i,z+i*1.4]],'#b6dbce',.28);
  }
  for(const [x,z,angle] of crossings){
    const dx=26*Math.cos(angle*Math.PI/180),dz=26*Math.sin(angle*Math.PI/180);
    path([[x-dx,z-dz],[x+dx,z+dz]],'#e7ddbd',6);
  }
  for(const [extra,color] of [[5.1,'#919285'],[4.4,'#c7c4b6'],[.65,'#e8e0cf'],[0,'#696f70']]){
    for(const [w,line] of streets)path(line,color,w+extra);
  }
  for(const [w,line] of streets){
    if(w<8)continue;
    path(line,'#dbbb6d',.32);
    if(w<14)continue;
    for(const sign of [-1,1]){
      const lane=line.map(([x,z],i)=>{
        const [a,b]=line[Math.max(0,i-1)],[u,v]=line[Math.min(line.length-1,i+1)];
        const f=sign*w*.265/m/Math.hypot(u-a,v-b);
        return [x-(v-b)*f,z+(u-a)*f];
      });
      p.setLineDash([5.5,8]);path(lane,'#e4e2d6',.25);p.setLineDash([]);
    }
  }
  // Keep junction interiors clear of linework and put the crossings outside.
  for(const [x,z,r,a] of [[503,399,15,2],[493,614,17,0],
    [317,206,14,43],[550,147,12,10],[487,897,14,10],[400,1025,12,-35],
    [594,404,9,0],[593,592,9,0],[560,911,10,11],[1030,329,10,0],[1183,329,10,0],[1362,329,10,0]]){
    p.save();p.translate(x,z);p.rotate(a*Math.PI/180);
    p.fillStyle='#696f70';p.fillRect(-r,-r,2*r,2*r);
    p.fillStyle='#e7e4da';
    for(let k=0;k<4;k++){
      if(!(x===503&&k===1)&&!(x===1030&&k===2)){
        for(let i=-r*.85;i<r*.85;i+=1.95)p.fillRect(i,r+.6,1,6);
      }
      p.rotate(Math.PI/2);
    }
    p.restore();
  }
  paintTrafficSignals(p);
  // Transparent perimeter prevents edge texels from extending across the DEM.
  p.resetTransform();
  p.clearRect(0,0,c.width,3);p.clearRect(0,c.height-3,c.width,3);
  p.clearRect(0,0,3,c.height);p.clearRect(c.width-3,0,3,c.height);
  return c;
}

export function terrainUV(positions){
  const uv=new Float32Array(2*positions.length/3);
  for(let i=0;i<uv.length/2;i++){
    const u=positions[i*3]/m+305,v=positions[i*3+2]/m+370;
    uv[i*2]=(u-bounds.left)/bounds.width;
    uv[i*2+1]=1-(v-bounds.top)/bounds.height;
  }
  return uv;
}

export function mapTerrain(material){
  sheet??=makeSheet();
  const tex=new THREE.CanvasTexture(sheet);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
  material.map=tex;
  material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>','').replace('#include <color_fragment>',`
      #include <color_fragment>
      vec4 planPaint = texture2D(map, vMapUv);
      diffuseColor.rgb = mix(diffuseColor.rgb, planPaint.rgb, planPaint.a);
    `);
  };
}

export function addDistrict({scene,box,paint,grade,trees,white,warm,stone,parapet,roof,glazing,trim}){
  const brick=paint(0xa8785e),blue=paint(0x586d7c),buff=paint(0xd5c5a7);
  const deck=paint(0xb8b4a6),tile=paint(0x536575),slate=paint(0x717777);
  const fascia=[paint(0xab674a),paint(0x35665a),paint(0x3a596e),paint(0xdfc48a)];
  let seq=0,seed=146;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const occupied=[];
  function place(u,v,angle=0){
    const [x,z]=toWorld([u,v]);
    const g=new THREE.Group();
    g.position.set(x,grade(x,z),z);g.rotation.y=-angle*Math.PI/180;
    scene.add(g);
    return (mat,x,y,z,w,h,d,cast=true)=>box(g,mat,x,y,z,w,h,d,cast);
  }
  // Building envelopes within the designated lots are examples; no tenant
  // signs, addresses or development commitments are implied.
  function block(u,v,w,d,n,angle=0,kind='shop'){
    const frame=place(u,v,angle),i=seq++,shop=kind==='shop',h=n*(shop?3.82:3.12);
    const wall=[white,warm,buff,parapet,brick][i%5],cap=shop?slate:roof;
    occupied.push([u,v,(Math.hypot(w,d)/2+1)/m]);
    frame(deck,0,-.7,0,w+1.4,1.72,d+1.4);
    const body=frame(wall,0,(h-1)/2,0,w,h+1,d);
    // Include the near, indicative commercial massing in the view rays.
    if(shop)body.userData.facility=true;
    frame(parapet,0,h+.15,0,w+.62,.38,d+.62);
    frame(cap,0,h+.36,0,w-.58,.07,d-.58,false);
    frame(wall,w*.22,h+1.05,d*.16,w*.26,1.55,d*.28);
    frame(blue,-w*.22,h+.68,-d*.15,w*.25,.39,d*.31);
    if(kind==='mass'){
      for(const side of [-1,1]){
        frame(blue,side*w*.27,h/2,d*.501,w*.23,h-.92,.1);
        frame(slate,side*w*.27,h/2,-d*.501,w*.23,h-.92,.1);
      }
      return;
    }
    for(const side of [-1,1]){
      for(let j=0;j<n;j++){
        const y=(j+.51)*h/n;
        frame(j===0?glazing:blue,side*(w/2+.03),y,0,.09,j?1.84:2.6,d-1.26);
        frame(blue,0,y,side*(d/2+.035),w-1.24,1.8,.09);
      }
      for(let col=-1;col<=1;col++){
        frame(wall,side*(w/2+.13),h*.5,col*d*.27,.23,h,.32);
        frame(wall,col*w*.27,h*.5,side*(d/2+.14),.34,h,.21);
      }
      if(shop){
        frame(fascia[i%4],side*(w/2+.38),3.52,0,.87,.74,d+.21);
        frame(parapet,side*(w/2+.65),3.12,0,1.52,.14,d+.33);
        frame(trim,side*(w/2+.13),1.53,0,.24,2.71,2.33);
      }
    }
  }
  // Commercial 1 and 2, commercial parking 2, neighbourhood retail 3.
  for(const args of [[550,333,18,21,5,6],[595,337,21,20,4,6],[641,344,14,18,3,6],
    [547,377,19,13,4,3],[595,381,22,12,3,2],[643,383,14,12,4],
    [554,445,26,16,4,1],[552,483,26,18,5,1],[552,515,25,10,3,1],
    [629,443,18,16,3],[627,487,17,18,4],[627,531,18,19,3],[628,571,19,15,3],
    [639,95,18,17,3,24],[674,103,14,17,4,24],[655,143,21,15,3,11],
    [280,1167,24,22,3,-6],[346,1150,23,19,3,-13]])block(...args);
  // Detached housing 1–3, public school and support lots.
  for(let j=0;j<7;j++){
    block(545,669+j*30,12,9,2,0,'house');block(610,666+j*30,10,9,2,0,'house');
  }
  for(let j=0;j<6;j++)block(492-j*9,940+j*22,13,8,2,29,'house');
  for(let j=0;j<9;j++)for(let k=0;k<3;k++){
    const u=1054+34*j+(j>=4?20:0);
    block(u,377+43*k,12,11,2+(j+k)%2,0,'house');
  }
  block(854,408,81,14,4,0,'school');block(773,457,13,42,3,0,'school');
  block(933,457,13,42,3,0,'school');
  const field=place(852,484),turf=paint(0x759457),track=paint(0xb97854);
  field(track,0,.26,0,55,.32,27,false);field(turf,0,.46,0,49,.15,22,false);
  for(let i=-1;i<2;i++)field(white,i*23,.55,0,.16,.025,21,false);
  for(const z of [-10.4,10.4])field(white,0,.55,z,46,.025,.14,false);
  for(const [u,v,w,d] of [[699,1060,38,25],[771,1064,27,32],[755,1160,57,29],[620,1215,42,32],[551,1306,45,33],[996,1020,53,38],[1098,1081,46,40]])block(u,v,w,d,4,9,'school');
  // Context silhouettes in A1, A2 and B1. Heights are intentionally schematic.
  for(const [u,v,a] of [[470,-94,26],[545,-46,26],[623,-113,30],[679,-210,35],[749,-246,33],[803,-351,37],[690,-312,36],[1003,-88,-15],[1080,-108,-15],[1177,-83,-15],[1268,-111,-15],[1046,-204,-12],[1130,-183,-12],[1043,-575,21],[1136,-674,21],[1198,-749,21],[1209,222,17],[1289,227,24],[1330,154,18]]){
    block(u,v,29,13,15,a,'mass');
  }
  for(const [u,v,angle] of crossings){
    const bridge=place(u,v,angle),wide=v===298?19:v===924?13:6;
    const floor=wide>10?1.48:1.04;
    bridge(warm,0,floor-.46,0,28,.71,wide+.4);
    bridge(slate,0,floor-.04,0,28,.17,wide);
    for(let j=-1;j<=1;j++){
      bridge(parapet,j*10,-.4,0,1.6,2.5,wide-.7);
      if(wide>10)bridge(j?white:buff,0,floor+.056,j*wide*.265,27.85,.024,.15,false);
    }
    for(const s of [-1,1]){
      for(let i=-6;i<=6;i++)bridge(blue,i*2.19,floor+.55,s*(wide/2-.2),.105,1.1,.11);
      bridge(blue,0,floor+1.07,s*(wide/2-.2),27.3,.08,.09);
    }
  }
  if(!trees)return;
  function plant(u,v,h){
    const [x,z]=toWorld([u,v]);
    if(x<104&&z>-142&&z<383||reserved(x,z,1.5)||occupied.some(([a,b,r])=>(u-a)**2+(v-b)**2<r*r))return;
    if(u>748&&u<959&&v>370&&v<526)return;
    trees.push([x,z,h,rand()]);
  }
  for(let i=1;i<river.length;i++){
    const [x,z]=river[i-1],[a,b]=river[i],len=Math.hypot(a-x,b-z);
    for(let j=4;j<len;j+=11+rand()*8)for(const side of [-1,1]){
      const d=side*(14+rand()*8);
      plant(x+((a-x)*j-(b-z)*d)/len,z+((b-z)*j+(a-x)*d)/len,2.5+rand()*3);
    }
  }
  // Woodland on the protected hills outside the planned plots.
  for(const [u,v,ru,rv,n] of [[1016,741,182,186,580],[1005,55,180,158,420],[390,-213,160,102,255],[545,75,38,100,82],[267,13,102,62,85],[184,578,72,26,47]]){
    for(let i=0;i<n;i++){
      const angle=rand()*2*Math.PI,rad=Math.sqrt(rand());
      plant(u+ru*rad*Math.cos(angle),v+rv*rad*Math.sin(angle),3.9+rand()*5.4);
    }
  }
  for(const [u,v,w,d,n] of [[205,-65,286,180,100],[400,148,96,47,40],[700,38,40,118,24],[551,644,25,45,12],[788,551,92,280,89],[191,1234,181,50,28]]){
    for(let i=0;i<n;i++)plant(u+rand()*w,v+rand()*d,2.6+rand()*3.6);
  }
}

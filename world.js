import {addCommunity} from './community.js';
import {datum,axis,wx,wz,storey,firstRise,groundEL,floorEL,westRoad,northRoad,eastRoad,roadX,crossStreets,gates,gateLevel,rampLevel,deckX} from './levels.js';
import {addLandscape,grade} from './landscape.js';
import {buildNeighbour} from './neighbour.js';
import * as THREE from 'three';

// Registered to the LH site layout. Last column lists lines left-to-right in plan view.
const plan = {
  301: [[577,864,80,0,16,[2,1]],[498,848,86,50,18,[4,3]]],
  302: [[587,710,80,0,16,[2,1]],[505,695,86,45,19,[4,3]]],
  303: [[587,552,80,0,16,[2,1]],[505,541,86,45,20,[4,3]]],
  304: [[418,424,126,45,26,[4,3,2]],[481,430,40,-45,18,[1]]],
  305: [[149,247,80,0,29,[4,3]],[222,280,80,45,23,[2,1]]],
  306: [[243,427,126,45,29,[4,3,2]],[302,430,40,-45,29,[1]]],
  307: [[241,581,80,45,27,[2,1]]],
  308: [[345,677,126,45,23,[4,3,2]],[409,684,40,-45,19,[1]]],
};
// Structural overview sheets list 2,800 mm from slab to slab in all eight towers.

for(const [id,shortFloors] of [[304,18],[308,19]]){
  const [x,z,,a,n]=plan[id][0],d=Math.SQRT1_2;
  plan[id].splice(0,1,[x-23*d,z-23*d,80,a,n,[4,3]],[x+40*d,z+40*d,46,a,shortFloors,[2]]);
}
// Each wing is specified in site-plan coordinates, along with its bearing and floor count.
export function buildBlocks(scene, renderer, omit=null) {
  const paint = (color) => new THREE.MeshStandardMaterial({color, roughness:.93});
  const white = paint(0xdfd9cb);
  const warm = paint(0xb8ae99);
  const charcoal = paint(0x494b45);
  const stone = paint(0x777760);
  const parapet = paint(0xd1c8b6);
  const roof = paint(0x747d78);
  const asphalt = paint(0x666d6e);
  const walk = paint(0xaaa393);
  const grass = paint(0x718a46);
  const asphaltMark = paint(0xcab47f);
  const pavingMark = paint(0xd2d2bd);
  const beds = paint(0x7b6546);


  let seed = 9334;
  const random = () => ((seed = (1664525*seed + 1013904223) >>> 0) / 4294967296);
  const cube = new THREE.BoxGeometry();
  const box = (parent, material, x,y,z, w,h,d,cast=true) => {
    const mesh = new THREE.Mesh(cube, material);
    mesh.position.set(x,y,z);
    mesh.scale.set(w,h,d);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  // Drape the lane markings, walks and paving over the same triangles that
  // the sightline calculation reads. Batch strips by material for WebGL.
  const strips=new Map();
  function ribbon(arr,width,y,material,lateral=0){
    if(!strips.has(material))strips.set(material,{vertices:[],indices:[]});
    const {vertices,indices}=strips.get(material);
    const path=arr.map(([x,z])=>new THREE.Vector2(wx(x),wz(z)));
    const edge=path.map((v,i)=>{
      const d=path[Math.min(i+1,path.length-1)].clone().sub(path[Math.max(0,i-1)]).normalize();
      return new THREE.Vector2(-d.y,d.x).multiplyScalar(width/2);
    });
    const cols=Math.ceil(width/1.25);
    const point=new THREE.Vector2(),side=new THREE.Vector2();
    for(let i=1;i<path.length;i++){
      const count=Math.ceil(path[i-1].distanceTo(path[i])/1.15);
      for(let j=0;j<=count;j++){
        point.lerpVectors(path[i-1],path[i],j/count);
        side.lerpVectors(edge[i-1],edge[i],j/count);
        for(let c=0;c<=cols;c++){
          const offset=2*c/cols-1+2*lateral/width;
          const x=point.x+side.x*offset,z=point.y+side.y*offset;
          const k=vertices.length/3;
          vertices.push(x,grade(x,z)+.048+y,z);
          if(j&&c)indices.push(k-cols-2,k,k-1,k,k-cols-2,k-cols-1);
        }
      }
    }
  }
  const border = [[121,137],[210,184],[300,263],[368,331],[430,367],[637,420],[656,447],[645,593],[628,646],[626,886],[571,906],[555,956],[538,968],[451,904],[418,845],[384,773],[290,660],[263,650],[200,670],[176,657],[170,578],[121,553],[110,522],[140,441],[138,394],[94,373],[92,208]];

  ribbon([...border,border[0]],1.2,.06,walk);

  for(const [line,width] of [[northRoad,18],[eastRoad,18],[westRoad,21],...crossStreets.map((line,i)=>[line,i===0?9:13])]){
    for(const sign of [-1,1])ribbon(line,1.5,.014,walk,sign*(width/2+.75));
    ribbon(line,width,.024,asphalt);
    ribbon(line,.15,.053,asphaltMark);
    for(const offset of [-width*.27,width*.27]) {
      for(let i=1;i<line.length;i++){
        const a = new THREE.Vector2(...line[i-1]);
        const b = new THREE.Vector2(...line[i]);
        const d = b.clone().sub(a).normalize();
        const n = new THREE.Vector2(-d.y,d.x).multiplyScalar(offset/axis);
        const len = a.distanceTo(b);
        for(let k=9;k<len-13;k+=23){
          const p = a.clone().addScaledVector(d,k).add(n);
          ribbon([p.toArray(),p.clone().addScaledVector(d,10).toArray()],.14,.058,pavingMark);
        }
      }
    }
  }
  // Two independent entrances. The roads finish outside the portals.
  for(const path of Object.values(gates)){
    const width=path===gates.east?12.4:8.2;
    ribbon(path,width,.12,asphalt);
    ribbon(path,.13,.16,asphaltMark);
    for(const side of [-1,1])ribbon(path,1.25,.14,walk,(width/2+.62)*side);
  }
  // Egress markers and peripheral crosswalks at the two east junctions.
  for(const [x,z] of [[702,558],[699,637],[687,918],[688,997]]){
    for(let i=-7;i<=7;i++)ribbon([[x+i*3.5,z-6],[x+i*3.5,z+6]],.51,.115,pavingMark);
  }
  ribbon([[365,360],[393,393],[440,465],[542,551],[559,599],[629,623],[628,761],[601,886],[560,903]],3.7,.03,walk);
  function gateway(x,z,y,angle){
    const gate=new THREE.Group();
    gate.position.set(wx(x),y-datum,wz(z));gate.rotation.y=angle;scene.add(gate);
    for(const side of [-1,1]){
      box(gate,stone,side*4.57,2.06,0,.68,4.12,2.6);
      box(gate,charcoal,side*4.57,1.32,1.32,.55,2.64,.10);
      box(gate,pavingMark,side*4.57,1,1.40,.47,.13,.04);
    }
    box(gate,charcoal,0,3.97,0,10.3,.52,3.35);
    box(gate,white,0,4.31,0,10.4,.16,3.46);
    box(gate,stone,0,.135,1.4,.49,.27,3.39);
  }
  gateway(305,290,64,2.54);
  // Gate #1 beside the street. Structural sheets 437–439 give a 12.49 m
  // opening, a 5.5 m booth and beams at +62.40 and +63.55.
  function local(x,z,el,a){
    const frame=new THREE.Group();
    frame.position.set(wx(x),el-datum,wz(z));frame.rotation.y=a;
    scene.add(frame);
    return (material,...args)=>box(frame,material,...args);
  }
  const glazing=paint(0x456369),trim=paint(0x77654f);
  const gate=local(629,957,gateLevel,Math.PI/2);
  for(const side of [-1,1]){
    gate(stone,side*7.92,3.25,0,1.08,6.5,1.91);
    gate(parapet,side*7.92,3.25,1,.77,6.5,.13);
    gate(trim,side*7.92,3.25,1.1,.24,6.5,.08);
    gate(stone,side*6.9,.33,0,1.77,.3,5.4);
    gate(white,side*3.14,1.05,-1.55,5.46,.09,.13);
    gate(charcoal,side*5.91,.64,-1.55,.35,1.02,.43);
  }
  gate(warm,-7.54,1.6,-1.4,2.5,3.1,5.5);
  gate(glazing,-7.54,1.98,-1.4,2.54,1.47,5.54);
  gate(white,-7.54,3.15,-1.4,2.95,.31,5.86);
  gate(charcoal,0,6.36,0,18.75,.32,2.21);
  gate(parapet,0,7.02,0,18.75,1.15,2.31);
  gate(trim,0,6.61,1.18,18.75,.14,.08);
  gate(white,0,7.62,0,18.92,.13,2.4);
  gate(stone,0,.26,0,.71,.28,5.45);
  // The driveway stays outside. Only the recessed mouth beneath the deck is shown.
  const mouth=local(594,957,rampLevel,Math.PI/2);
  mouth(charcoal,0,2.31,-1.77,12.7,4.62,.25);
  for(const side of [-1,1]){
    mouth(parapet,side*8.42,4.06,1.93,3.92,7.86,.18);
    for(let i=0;i<5;i++)mouth(stone,side*(6.81+i*.77),4.06,2.05,.13,7.73,.18);

  }
  for(const side of [-1,1]){
    mouth(warm,side*8.49,4.05,-.76,4.52,8.1,5.3);
    mouth(parapet,side*6.44,2.33,1.91,.52,4.66,.29);
  }
  mouth(stone,0,6.35,-.76,12.5,3.55,5.3);
  mouth(parapet,0,6.72,1.94,12.75,2.6,.24);
  for(let i=-8;i<=8;i++)mouth(stone,i*.77,6.73,2.06,.13,2.52,.16);
  mouth(white,0,4.65,2.11,13.65,.32,1.46);
  mouth(grass,0,8.14,-.76,21.52,.15,5.34);
  mouth(parapet,0,8.33,1.9,21.62,.41,.36);
  mouth(asphalt,0,.07,-.67,12.5,.16,3.98);

  // Simplified frontages. Local +Z points out of the deck toward the lower plaza.
  function frontage(x,z,angle,length,bottom,top,n,planted=false){
    const face=local(x,z,bottom,angle), h=top-bottom, pitch=length/n;
    face(warm,0,h/2-.38,0,length,h+.68,5.2);
    face(stone,0,.19,2.65,length,.54,.29);
    face(parapet,0,h-.27,2.69,length+.06,.54,1.01);
    face(grass,0,h-.01,0,length,.1,5.36);
    face(white,0,h+.21,2.54,length,.45,.23);
    if(planted){
      face(beds,0,h+.17,1.75,length-.3,.22,1.05);
      face(grass,0,h+.38,1.75,length-.39,.35,.97);
    }
    face(pavingMark,0,.035,3.34,length,.11,1.7,false);
    const head=Math.min(3.96,h-1);
    for(let i=0;i<n;i++){
      const u=-length/2+pitch*(i+.5);
      face(glazing,u,head/2+.35,2.64,pitch-.43,head,.18);
      face(white,u,head/2+.35,2.77,.10,head,.14);
      face(parapet,u,head+.45,2.86,pitch-.15,.22,.68);
      face(trim,u,head-.22,2.75,pitch-.43,.11,.1);
      if(h>6)face(stone,u,h-1.22,2.63,pitch-.34,.75,.13);
    }
  }
  // Street shops below 301 and 302 (429–431).
  frontage(636,703,Math.PI/2,112*axis,56.99,64,8);
  frontage(636,826,Math.PI/2,134*axis,56.55,64,9);
  frontage(615,905,.59,17.7,55.95,64,4);
  const corner=local(641,894,55.88,.30);
  corner(parapet,0,4.14,0,1.65,8.28,2.34);
  corner(stone,0,4.04,1.20,.82,7.89,.18);
  ribbon([[649,655],[649,755],[649,886],[648,898],[606,927],[606,934]],1.72,.10,walk);
  addCommunity({local,frontage,ribbon,paint,white,warm,charcoal,stone,parapet,roof,walk,
    grass,pavingMark,beds,glazing,trim});
  ribbon([[151,253],[162,346],[202,359],[257,436],[234,444]],3.0,.045,walk);
  ribbon([[462,571],[472,642],[504,722],[479,776],[513,815],[581,862]],3.0,.045,walk);
  ribbon([[142,463],[199,516],[238,546],[249,535]],2.4,.047,walk);
  ribbon([[350,619],[368,693],[424,754],[480,776],[594,785]],2.4,.047,walk);
  ribbon([[391,434],[423,420],[501,430],[549,488],[559,599],[506,683]],2.6,.05,walk);
  ribbon([[503,815],[521,900],[559,931],[566,940]],2.1,.052,walk);
  ribbon([[68,606],[103,686],[168,706],[245,697],[308,734],[354,792],[379,863],[446,962],[548,1005]],2.4,.02,walk);
  ribbon([[68,663],[102,748],[200,780],[257,834],[286,924],[383,1012]],1.7,.02,walk);

  for(const [material,{vertices,indices}] of strips){
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    geo.setIndex(indices);geo.computeVertexNormals();
    const strip=new THREE.Mesh(geo,material);
    strip.receiveShadow=true;
    scene.add(strip);
  }
  function facade(bays, underside, rear) {
    const canvas = document.createElement('canvas');
    canvas.width = 192*bays;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = underside ? '#797466' : '#aaa18e';
    ctx.fillRect(0,0,canvas.width,128);
    for(let bay=0;bay<bays;bay++) {
      const x = 192*bay;
      ctx.fillStyle = rear ? '#d1cbbb' : '#dcd5c3';
      ctx.fillRect(x,0,192,128);
      ctx.fillStyle = '#aaa392';
      ctx.fillRect(x+19,0,144,128);
      ctx.fillStyle = '#60685e';
      ctx.fillRect(x+26,13,124,91);
      const glass = ctx.createLinearGradient(x,14,x+100,114);
      glass.addColorStop(0, '#6c898f');
      glass.addColorStop(.55, '#475f62');
      glass.addColorStop(1, '#35474b');
      ctx.fillStyle = glass;
      ctx.fillRect(x+30,16,116,84);
      ctx.fillStyle = 'rgba(208,221,220,.19)';
      ctx.fillRect(x+34,18,15,80);
      ctx.fillRect(x+124,18,19,80);
      ctx.fillStyle = '#a7a9a0';
      ctx.fillRect(x+88,15,3,85);
      ctx.fillRect(x+30,61,116,2);
      ctx.fillStyle = '#706f62';
      ctx.fillRect(x+24,106,129,5);
      ctx.fillStyle = '#b9b39f';
      ctx.fillRect(x+19,112,144,12);
      ctx.fillStyle = '#a99e8a';
      ctx.fillRect(x+167,0,3,128);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return tex;
  }

  const front = facade(5,false,false);
  const back = facade(5,false,true);
  const end = facade(2,false,true);
  const pick = [];
  const anchors = {};
  const selectable = {};
  const buildingHeight = storey;
  for(const [key,segments] of Object.entries(plan)) {
    const id = Number(key);
    selectable[id] = [];
    for(const segment of segments) {
      if(segment===omit)continue;
      const [x,z,l,rot,n]=segment;
      const group = new THREE.Group();
      group.position.set(wx(x),groundEL(id)-datum,wz(z));
      group.rotation.y = -THREE.MathUtils.degToRad(rot);
      scene.add(group);
      const w = axis*l;
      const d = 8.14;
      const base = firstRise;
      const h = buildingHeight*n;
      function elevation(map){
        const tex = map.clone();
        tex.repeat.y = n;
        tex.needsUpdate = true;
        const surface = new THREE.MeshStandardMaterial({map:tex,color:0xffffff,roughness:.78});
        selectable[id].push(surface);
        return surface;
      }
      const face = elevation(front);
      const rear = elevation(back);
      const ends = elevation(end);
      const body = box(group,[ends,ends,roof,stone,face,rear],0,base+h/2,0,w,h,d);
      body.userData.dong = id;
      pick.push(body);
      box(group,charcoal,0,base/2,0,w+.3,base,d+.35);
      for(const side of [-1,1]){
        for(const xAt of [-.46,-.18,.2,.46]){
          box(group,white,w*xAt,base+h/2, side*(d/2+.075),.30,h,.20);
        }
      }
      box(group,warm, 0,base+h+.38,0,w+.35,.76,d+.3);
      box(group,roof,0,base+h+.8,0,w-.58,.13,d-.7);
      for(const side of [-1,1]) {
        box(group,parapet,0,base+h+1.05,side*(d/2-.15),w,.48,.28);
        box(group,parapet,side*(w/2-.12),base+h+1.05,0,.28,.48,d);
      }
      box(group,white,-w*.18,base+h+1.85,-d*.15,w*.24,2.15,d*.43);
      box(group,roof,-w*.18,base+h+2.96,-d*.15,w*.24+.2,.24,d*.43+.25);
      box(group,white,w*.28,base+h+1.38,d*.18,1.25,1.1,1.0);
      box(group,walk,0,.07,d/2,w+2,.14,5,false);
      box(group,charcoal,.8,1.2,d/2+.65,2.55,2.4,.7);
      box(group,parapet,.8,2.55,d/2+1.24,3.4,.3,2.6);
      if(!anchors[id] || anchors[id].y < group.position.y+base+h+1){
        anchors[id] = new THREE.Vector3(wx(x),group.position.y+base+h+1,wz(z));
      }
    }
  }

  for(const [x,z,angle] of [[150,343,.4],[409,754,-.2],[217,525,-.3]]){
    const group = new THREE.Group();
    group.position.set(wx(x),grade(wx(x),wz(z)),wz(z));
    group.rotation.y = angle;
    scene.add(group);
    const play = paint(z===525 ? 0x56957c : 0x599998);
    const borderPaint = paint(0xb7b38e);
    const accent = paint(0xd88b44);
    box(group,borderPaint,0,.07,0,17,.14,11,false);
    box(group,play,0,.15,0,15.5,.13,9.5,false);
    if(z===525){
      for(const k of [-1,1]){
        box(group,pavingMark,7.15*k,.23,0,.12,.035,8.8,false);
        box(group,pavingMark,0,.23,4.35*k,14.3,.035,.12,false);
      }
      box(group,pavingMark,0,.23,0,.12,.035,8.7,false);
      for(const k of [-1,1]) box(group,charcoal,6.6*k,1.0,0,.14,1.85,2.4);
      continue;
    }
    for(const [dx,dz] of [[-3,-1.7],[3,1.4]]){
      box(group,warm,dx,1,dz,2.5,.24,2.5);
      box(group,accent,dx,2.65,dz,2.9,.32,2.8);
      for(const cx of [-1,1]) for(const cz of [-1,1]) {
        box(group,charcoal,dx+cx*.9,1.35,dz+cz*.9,.12,2.7,.12);
      }
      const slope = box(group,accent,dx,1,dz+2.27,1.0,.17,2.75);
      slope.rotation.x = .56;
    }
  }


  for(const [x,z,length,rot] of [[598,592,17,.1],[598,754,17,.1],[548,912,11,0],[143,291,12,1.4],[538,470,12,0]]) {
    const group = new THREE.Group();
    group.position.set(wx(x),grade(wx(x),wz(z)),wz(z));
    group.rotation.y = rot;
    scene.add(group);
    box(group,beds,0,.2,0,length,.4,2.2);
    box(group,grass,0,.43,0,length-.3,.15,1.85,false);
    for(const offset of [-.38,0,.38]) box(group,warm,length*offset,.65,1.8,2.1,.16,.62);
  }

  const treePositions = [];
  const byBuildings = Object.values(plan).flat();
  function plant(x,z,s){
    if(z>110&&z<990&&Math.abs(x-roadX(z))<42)return;
    if(wz(z)>100&&wz(z)<356&&Math.abs(wx(x))<85)return;
    if(x>578 && x<710 && Math.abs(z-957)<38)return;
    if(x>620&&x<666&&z>621&&z<918)return;
    if(x+z>763&&x+z<1085&&z-x>38&&z-x<321)return;
    if(z>345&&z<660&&Math.abs(x-deckX(z))<42)return;
    if(x>275&&x<372&&Math.abs(z+1.4*(x-346)-232)<34)return;
    treePositions.push([wx(x),wz(z),s,random()]);
  }
  for(let i=0;i<390;i++){
    const x = 97+random()*541;
    const z = 145+random()*817;
    const inside = border.reduce((state,a,index) => {
      const b = border[(index+1)%border.length];
      return ((a[1]>z)!==(b[1]>z)) && x < (b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0] ? !state : state;
    },false);
    if(!inside || byBuildings.some(([px,pz])=>Math.hypot(x-px,z-pz)<51)) continue;
    if([[150,343],[409,754],[453,579],[217,525],[369,520]].some(([px,pz])=>Math.hypot(x-px,z-pz)<42)) continue;
    plant(x,z,1.7+random()*2.1);
  }
  for(let i=0;i<1050;i++) {
    const x = -450+random()*1550, z = -380+random()*1790;
    if(x>49 && x<728 && z>108 && z<989){
      const west = 111 + Math.max(0,z-585)*1.15;
      if(x>west || z<645) continue;
    }
    if([northRoad,eastRoad,westRoad,...crossStreets,...Object.values(gates)].some(line => line.some(([px,pz],index) => {
      if(!index) return false;
      const [ax,az] = line[index-1];
      const dx = px-ax, dz = pz-az;
      const fraction = THREE.MathUtils.clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz),0,1);
      return Math.hypot(x-ax-fraction*dx,z-az-fraction*dz)<(line===westRoad ? 42 : 37);
    }))) continue;
    const woodland = Math.sin(x*.008+Math.cos(z*.012)) + .7*Math.sin(z*.011);
    if(woodland<-.45 && random()<.69) continue;
    plant(x,z,2.8+random()*4.9);
  }

  for(const [ax,az,bx,bz] of [[104,55,315,170],[444,271,649,340],[752,451,726,882],[75,660,75,970],[183,686,319,699],[427,892,541,977]]) {
    const count = Math.floor(Math.hypot(bx-ax,bz-az)/17);
    for(let i=0;i<count;i++) {
      const t = i/count;
      plant(ax+(bx-ax)*t+(random()-.5)*6,az+(bz-az)*t+(random()-.5)*6,2.7+random()*2.5);
    }
  }
  // Approximate the canopy visible in the drone footage separately from the ground.
  for(let z=270;z<705;z+=10+random()*4){
    const limit=z<385?88:z<500?126:z<555?108:z<579?121:z<655?164:176;
    const wooded=Math.min(1,Math.max(0,(z-355)/210));
    for(let x=roadX(z)+49+random()*8;x<limit-4;x+=12+random()*9)
      plant(x,z+random()*7,2.6+1.8*wooded+random()*(1.9+2*wooded));
  }
  // Small planted groups along the two walks. Keep the central roofs clear.
  for(const [s,t] of [[675,93],[710,98],[742,92],[688,228],[724,230],[743,238],
      [761,249],[780,262],[794,271],[785,283],[817,249],[841,237],[857,244],
      [846,278],[858,312],[897,261],[902,271],[947,279],[963,281],[950,213],
      [928,210],[902,210],[829,89],[828,122],[829,157],[963,101],[985,105],
      [1007,106],[1030,110],[1072,136],[1073,165],[1003,213],[1030,216]]){
    treePositions.push([wx((s-t)/2),wz((s+t)/2),2.3+(s%6)*.27,(t%8)/8]);
  }
  const crown = new THREE.IcosahedronGeometry(1,1);
  const trunk = new THREE.CylinderGeometry(.095,.18,1,5);
  const canopy = new THREE.InstancedMesh(crown,paint(0xffffff),treePositions.length*3);
  const stems = new THREE.InstancedMesh(trunk,paint(0x645940),treePositions.length);
  const leaf = new THREE.Color();
  const instance = new THREE.Object3D();
  const treeColors = [0x718740,0x677b37,0x485b26,0x567339,0x76854a,0x53652e,0x828d44,0x516645];
  for(let i=0;i<treePositions.length;i++){
    const [x,z,s,hue] = treePositions[i];
    const base=grade(x,z)-.10;
    instance.position.set(x,base+s*.37,z);
    instance.scale.set(.67+s*.085,s*.74,.67+s*.085);
    instance.updateMatrix();
    stems.setMatrixAt(i,instance.matrix);
    for(let j=0;j<3;j++){
      instance.position.set(x+(j-1)*s*.23,base+s*(j===1?.94:.76),z+(random()-.5)*s*.46);
      instance.scale.set(s*.37,s*(.35+random()*.18),s*.33);
      instance.rotation.set(random()*.5,random()*Math.PI,random()*.4);
      instance.updateMatrix();
      const index = i*3+j;
      canopy.setMatrixAt(index,instance.matrix);
      canopy.setColorAt(index,leaf.set(treeColors[Math.floor(hue*treeColors.length)]).multiplyScalar(.84+random()*.35));
    }
    instance.rotation.set(0,0,0);
  }
  canopy.castShadow = true;
  canopy.receiveShadow = true;
  scene.add(stems,canopy);

  const carPaints = [paint(0xd5d5cc),paint(0x393e44),paint(0x8c7770),paint(0xa1aead)];
  for(const [i,x,z,angle] of [[0,695,627,1.62],[1,700,747,1.61],[2,705,499,1.65],[3,223,166,.58],[4,279,183,.65],[5,490,342,.4],[6,601,366,.24],[7,27,676,1.54],[8,8,397,1.55],[9,683,920,1.56]]){
    const car = new THREE.Group();
    car.position.set(wx(x),grade(wx(x),wz(z))+.08,wz(z));
    car.rotation.y = -angle;
    scene.add(car);
    box(car,carPaints[i%4],0,.49,0,4,.67,1.7);
    box(car,carPaints[i%4],-.19,.94,0,1.95,.47,1.53);
    for(const side of [-1,1]){
      box(car,charcoal,-.2,.95,side*.783,1.62,.26,.037);
      box(car,charcoal,1.18,.29,side*.8,.57,.47,.21);
      box(car,charcoal,-1.18,.29,side*.8,.57,.47,.21);
    }
  }

  // Batch static facade trim, street furniture and playground pieces by material.
  scene.updateMatrixWorld(true);
  const boxBatches = new Map();
  scene.traverse(object => {
    if(object.userData.facility || !object.isMesh || object.geometry!==cube || Array.isArray(object.material)) return;
    const key = object.material.uuid+'-'+object.castShadow;
    if(!boxBatches.has(key)) boxBatches.set(key,[]);
    boxBatches.get(key).push(object);
  });
  for(const batch of boxBatches.values()) {
    if(batch.length<2) continue;
    const mesh = new THREE.InstancedMesh(cube,batch[0].material,batch.length);
    mesh.castShadow = batch[0].castShadow;
    mesh.receiveShadow = true;
    batch.forEach((object,index) => {
      mesh.setMatrixAt(index,object.matrixWorld);
      object.removeFromParent();
    });
    scene.add(mesh);
  }


  addLandscape(scene);
  const future=buildNeighbour(scene);
  return {front,back,end,pick,anchors,selectable,future};
}

// Convert the selected wing and line on the site plan into a local apartment coordinate system.
export function windowScene(parent, renderer, dong, floor, ho) {
  const line=Number(ho)%100;
  const wings=plan[dong]||plan[306];
  const wing=wings.find(w=>w[5].includes(line))||wings[0];
  const [x,z,len,bearing,,lines]=wing;
  const angle=THREE.MathUtils.degToRad(bearing);
  const offset=((Math.max(0,lines.indexOf(line))+.5)/lines.length-.5)*len;
  const spotX=(x-372+Math.cos(angle)*offset)*axis;
  const spotZ=(z-550+Math.sin(angle)*offset)*axis;
  const height=floorEL(dong,floor)-datum;
  const context=new THREE.Group();
  const {future}=buildBlocks(context,renderer,wing);
  context.traverse(o=>{
    if(o.isMesh){o.castShadow=!!(o.userData.dong||o.userData.neighbour||o.userData.facility);o.receiveShadow=false}
  });
  context.position.set(-spotX,-height,-spotZ);
  const frame=new THREE.Group();
  frame.rotation.y=angle;
  frame.add(context);parent.add(frame);

  // Walk the exact oriented meshes used in the scene, including B2's separate wings.
  frame.updateMatrixWorld(true);
  const bodies=[];
  context.traverse(o=>{
    if(!o.userData.dong&&!o.userData.neighbour&&!o.userData.facility)return;
    const center=o.getWorldPosition(new THREE.Vector3());
    const side=new THREE.Vector3(1,0,0).transformDirection(o.matrixWorld);
    bodies.push({x:center.x,z:center.z,top:center.y+o.scale.y/2,
      a:o.scale.x/2,b:o.scale.z/2,c:side.x,s:-side.z,neighbour:o.userData.neighbour});
  });
  return {bodies,bearing:180+bearing,angle,spotX,spotZ,height,groundEL:groundEL(dong),future};
}

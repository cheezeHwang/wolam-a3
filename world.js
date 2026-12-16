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
const axis=.318, storey=2.80;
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

  const wx = (x) => (x-372)*axis;
  const wz = (z) => (z-550)*axis;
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
  const points = (arr) => arr.map(([x,z]) => new THREE.Vector2(wx(x),-wz(z)));
  const polygon = (arr, y, material) => {
    const mesh = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(points(arr))), material);
    mesh.rotation.x = -Math.PI/2;
    mesh.position.y = y;
    mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
  };
  const ribbon = (arr, width, y, material) => {
    const shape = arr.map(([x,z])=>new THREE.Vector2(x,z));
    const edges = shape.map((point,i) => {
      const delta = shape[Math.min(i+1,shape.length-1)].clone().sub(shape[Math.max(0,i-1)]).normalize();
      return new THREE.Vector2(-delta.y,delta.x).multiplyScalar(width/(2*axis));
    });
    polygon([...shape.map((p,i)=>p.clone().add(edges[i]).toArray()),
      ...shape.map((p,i)=>p.clone().sub(edges[i]).toArray()).reverse()], y,material);
  };

  const groundTextureCanvas = document.createElement('canvas');
  groundTextureCanvas.width = groundTextureCanvas.height = 256;
  const gc = groundTextureCanvas.getContext('2d');
  gc.fillStyle = '#829953';
  gc.fillRect(0,0,256,256);
  for(let i=0;i<4800;i++){
    gc.fillStyle = ['#748c46','#91a365','#819457','#687e3f'][i%4];
    gc.globalAlpha = .2+random()*.27;
    gc.fillRect(random()*256,random()*256,1+random()*5,1+random()*3);
  }
  const groundTexture = new THREE.CanvasTexture(groundTextureCanvas);
  groundTexture.colorSpace = THREE.SRGBColorSpace;
  groundTexture.wrapS = groundTexture.wrapT = THREE.RepeatWrapping;
  groundTexture.repeat.set(22,22);
  const meadow = new THREE.Mesh(new THREE.PlaneGeometry(252,510),new THREE.MeshStandardMaterial({map:groundTexture, color:0xe1e5c6}));
  meadow.rotation.x = -Math.PI/2;
  meadow.receiveShadow = true;
  meadow.position.set(0,-.2,82);
  scene.add(meadow);

  const border = [[121,137],[210,184],[300,263],[368,331],[430,367],[637,420],[656,447],[645,593],[651,710],[643,897],[632,968],[538,968],[451,904],[418,845],[384,773],[290,660],[263,650],[200,670],[176,657],[170,578],[121,553],[110,522],[140,441],[138,394],[94,373],[92,208]];
  polygon(border,0,grass);
  ribbon([...border,border[0]],1.2,.06,walk);

  const northRoad = [[-800,-360],[-260,-84],[-90,-7],[95,87],[204,145],[285,205],[355,278],[421,326],[532,364],[654,391],[731,385],[831,321],[960,265],[1240,41],[1650,-10]];
  const eastRoad = [[966,-918],[820,-412],[773,-145],[730,170],[715,300],[703,416],[692,542],[682,702],[677,893],[680,1070],[728,1220],[795,1615],[600,1980]];
  const westRoad = [[11,-850],[38,-140],[40,128],[45,353],[51,550],[54,862],[56,1110],[67,1270],[94,1700],[891,2100]];
  for(const [line,width] of [[northRoad,15],[eastRoad,15],[westRoad,9]]){
    ribbon(line,width+3,.005,walk);
    ribbon(line,width,.012,asphalt);
    ribbon(line,.15,.018,asphaltMark);
    for(const offset of [-width*.27,width*.27]) {
      for(let i=1;i<line.length;i++){
        const a = new THREE.Vector2(...line[i-1]);
        const b = new THREE.Vector2(...line[i]);
        const d = b.clone().sub(a).normalize();
        const n = new THREE.Vector2(-d.y,d.x).multiplyScalar(offset/axis);
        const len = a.distanceTo(b);
        for(let k=9;k<len-13;k+=23){
          const p = a.clone().addScaledVector(d,k).add(n);
          ribbon([p.toArray(),p.clone().addScaledVector(d,10).toArray()],.14,.019,pavingMark);
        }
      }
    }
  }
  ribbon([[347,288],[318,335],[379,397],[441,466],[542,551],[559,599],[629,623],[628,761],[601,886],[602,944],[680,947]],4.1,.028,asphalt);
  ribbon([[151,253],[162,346],[202,359],[257,436],[305,490],[351,515],[420,574],[472,642],[504,722],[479,776],[513,815],[581,862]],3.0,.045,walk);
  ribbon([[142,463],[199,516],[256,583],[299,620],[368,693],[424,754],[480,776],[594,785]],2.4,.047,walk);
  ribbon([[279,571],[328,524],[374,468],[423,420],[501,430],[549,488],[559,599],[506,683]],2.6,.05,walk);
  ribbon([[503,815],[521,900],[585,944],[603,945]],2.1,.052,walk);
  ribbon([[60,606],[103,686],[168,706],[245,697],[308,734],[354,792],[379,863],[446,962],[548,1005]],2.4,.02,walk);
  ribbon([[68,663],[102,748],[200,780],[257,834],[286,924],[383,1012]],1.7,.02,walk);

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
      group.position.set(wx(x),0,wz(z));
      group.rotation.y = -THREE.MathUtils.degToRad(rot);
      scene.add(group);
      const w = axis*l;
      const d = 8.14;
      const base = 2.0;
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
      if(!anchors[id] || anchors[id].y < base+h+1){
        anchors[id] = new THREE.Vector3(wx(x),base+h+1,wz(z));
      }
    }
  }

  for(const [x,z,angle] of [[150,343,.4],[409,754,-.2],[453,579,.5],[217,525,-.3]]){
    const group = new THREE.Group();
    group.position.set(wx(x),0,wz(z));
    group.rotation.y = angle;
    scene.add(group);
    const play = paint(z===579 ? 0x56957c : 0x599998);
    const borderPaint = paint(0xb7b38e);
    const accent = paint(0xd88b44);
    box(group,borderPaint,0,.07,0,17,.14,11,false);
    box(group,play,0,.15,0,15.5,.13,9.5,false);
    if(z===579){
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

  const amenity = new THREE.Group();
  amenity.position.set(wx(369),0,wz(520));
  amenity.rotation.y = -.82;
  scene.add(amenity);
  box(amenity,warm,0,1.55,0,25,3.1,15);
  box(amenity,charcoal,0,2,7.54,19,1.65,.2);
  box(amenity,parapet,0,3.3,0,25.6,.4,15.8);
  box(amenity,roof,0,3.57,0,23,.18,13.8);
  box(amenity,grass,-2,3.7,0,16,.2,10.9);
  for(const x of [-10,-7,-4,-1,2,5,8,11]) box(amenity,white,x,1.95,7.73,.14,1.85,.16);

  for(const [x,z,length,rot] of [[598,592,17,.1],[598,754,17,.1],[573,914,14,0],[143,291,12,1.4],[385,598,12,.9],[538,470,12,0]]) {
    const group = new THREE.Group();
    group.position.set(wx(x),0,wz(z));
    group.rotation.y = rot;
    scene.add(group);
    box(group,beds,0,.2,0,length,.4,2.2);
    box(group,grass,0,.43,0,length-.3,.15,1.85,false);
    for(const offset of [-.38,0,.38]) box(group,warm,length*offset,.65,1.8,2.1,.16,.62);
  }

  const treePositions = [];
  const byBuildings = Object.values(plan).flat();
  function plant(x,z,s){
    if(wz(z)>100&&wz(z)<356&&Math.abs(wx(x))<85)return;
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
    if([northRoad,eastRoad,westRoad].some(line => line.some(([px,pz],index) => {
      if(!index) return false;
      const [ax,az] = line[index-1];
      const dx = px-ax, dz = pz-az;
      const fraction = THREE.MathUtils.clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz),0,1);
      return Math.hypot(x-ax-fraction*dx,z-az-fraction*dz)<(line===westRoad ? 24 : 37);
    }))) continue;
    const woodland = Math.sin(x*.008+Math.cos(z*.012)) + .7*Math.sin(z*.011);
    if(woodland<-.45 && random()<.69) continue;
    plant(x,z,2.8+random()*4.9);
  }

  for(const [ax,az,bx,bz] of [[104,68,315,243],[400,300,649,370],[721,451,700,882],[75,660,75,970],[183,686,319,699],[427,892,541,977]]) {
    const count = Math.floor(Math.hypot(bx-ax,bz-az)/17);
    for(let i=0;i<count;i++) {
      const t = i/count;
      plant(ax+(bx-ax)*t+(random()-.5)*6,az+(bz-az)*t+(random()-.5)*6,2.7+random()*2.5);
    }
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
    const base=Math.max(-40,grade(x,z)+.3);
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
  for(const [i,x,z,angle] of [[0,679,627,1.55],[1,694,747,1.6],[2,680,499,1.65],[3,223,166,.58],[4,279,212,.68],[5,490,348,.36],[6,601,377,.24],[7,49,676,1.58],[8,47,397,1.55],[9,683,920,1.56]]){
    const car = new THREE.Group();
    car.position.set(wx(x),.03,wz(z));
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
    if(!object.isMesh || object.geometry!==cube || Array.isArray(object.material)) return;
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
  const height=2+(Number(floor)-1)*storey;
  const context=new THREE.Group();
  const {future}=buildBlocks(context,renderer,wing);
  context.traverse(o=>{
    if(o.isMesh){o.castShadow=!!(o.userData.dong||o.userData.neighbour);o.receiveShadow=false}
  });
  context.position.set(-spotX,-height,-spotZ);
  const frame=new THREE.Group();
  frame.rotation.y=angle;
  frame.add(context);parent.add(frame);

  // Walk the exact oriented meshes used in the scene, including B2's separate wings.
  frame.updateMatrixWorld(true);
  const bodies=[];
  context.traverse(o=>{
    if(!o.userData.dong&&!o.userData.neighbour)return;
    const center=o.getWorldPosition(new THREE.Vector3());
    const side=new THREE.Vector3(1,0,0).transformDirection(o.matrixWorld);
    bodies.push({x:center.x,z:center.z,top:center.y+o.scale.y/2,
      a:o.scale.x/2,b:o.scale.z/2,c:side.x,s:-side.z,neighbour:o.userData.neighbour});
  });
  return {bodies,bearing:180+bearing,angle,spotX,spotZ,height,future};
}

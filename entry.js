import { fixtureMaterials, tiledFloor } from './fixture-materials.js';
import { detailLaundry, pantryDetails } from './service-detail.js';
import { balconyDatumB } from './datum.js';

// Fixed fittings from the unit drawings. Coordinates are measured from the front-left corner.
export function addEntry(ctx) {
  const {THREE, box, cylinder, sphere, upholstered, mat, M, furniture, blocker, isB, pantry, photo} = ctx;
  const finishes = photo ? fixtureMaterials(ctx) : null;
  const enamel = finishes?.white ?? mat(0xe5e4db, .45);
  const oak = M.oak || mat(0xbca58a);
  const closed = mat(0xe3ded4, .57);
  const liner = mat(0xf1ebe0, .88);
  const dark = mat(0x333738, .61);
  const chrome = finishes?.chrome ?? mat(0xaeb2b2, .3, .64);
  const doorSteel = mat(0x918b80, .48, .35);
  const gasket = mat(0x34302d);
  const display = mat(0x202b30, .23);
  const bin = mat(0xaeaa9c);
  const amber = mat(0xc08760);
  const stageRack = photo ? pantryDetails(ctx) : null;

  const place = (x, z, angle = 0) => {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    group.rotation.y = angle;
    furniture.add(group);
    return {
      group,
      round: (w,h,d,px,y,pz,m,radius) => {
        const part = upholstered(w,h,d,px,y,pz,m,radius);
        group.add(part);
        return part;
      },
      torus: (r,t,px,y,pz,m) => {
        const part = new THREE.Mesh(new THREE.TorusGeometry(r,t,7,48),m);
        part.position.set(px,y,pz);
        part.castShadow=true;
        part.receiveShadow=true;
        group.add(part);
        return part;
      },
      box: (w,h,d,px,y,pz,m) => box(w,h,d,px,y,pz,m,group),
      ball: (px,y,pz,rx,ry,rz,m) => sphere(px,y,pz,rx,ry,rz,m,group),
      disc: (radius, depth, px, y, pz, m) => {
        const part = cylinder(radius,radius,depth,px,y,pz,m,group);
        part.rotation.x = Math.PI / 2;
        return part;
      }
    };
  };
  const high = (part) => { part.userData.hideInOverview = true; };
  const {foyer:f,level,hall,dir}=pantry;
  const {doorX:entryX,doorZ:entryZ,doorWidth,shoeX,shoeZ,shoeWidth:w,shoeDepth:d}=f;
  const entry=place(entryX,entryZ,Math.PI);
  for(const sign of [-1,1]){
    high(entry.box(.04,2.20,.11,sign*(doorWidth/2-.02),level+1.10,0,gasket));
  }
  high(entry.box(doorWidth,.048,.11,0,level+2.176,0,gasket));
  high(entry.box(doorWidth,2.30-level-2.20,.11,0,(2.30+level+2.20)/2,0,M.walls));
  high(entry.box(doorWidth-.078,2.15,.062,0,level+1.08,.014,doorSteel));
  high(entry.box(doorWidth-.14,2.08,.008,0,level+1.08,.048,doorSteel));
  entry.box(doorWidth,.018,.11,0,level+.009,0,chrome);
  // D-2 hinges at the low-X jamb on both plans and swings out into the common hall.
  const latchX=.17-doorWidth/2;
  entry.box(.073,.248,.030,latchX,1.038,.067,display);
  entry.box(.120,.024,.025,latchX+.042,1.005,.093,chrome);
  entry.disc(.014,.012,0,1.515,.056,gasket);
  high(entry.box(.174,.039,.043,-latchX*.72,2.04,.07,chrome));
  high(entry.box(.165,.013,.025,-latchX*.43,2.07,.08,gasket));
  blocker(entryX,entryZ,doorWidth,.11);

  // The 300 mm engineered stone tread sits flush with the hall.
  box(f.span,.02,.30,f.x,-.009,hall+.15,liner);
  box(f.span,-level,.02,f.x,level/2,f.step-.009,liner);
  // Continue the 600 mm porcelain modules through the lowered entry finish.
  const grout=mat(0xbab3a8);
  const floorLeft=isB||pantry.large?f.left:pantry.left, floorRight=isB?pantry.right:f.right;
  if(photo){
    tiledFloor(ctx,finishes.stone.foyer,.60,f.left,f.right,hall,hall+.30,0);
    tiledFloor(ctx,finishes.stone.foyer,.60,isB ? f.left-.15 : pantry.face,
      isB ? pantry.face : f.right+.15,f.step,f.doorZ+.07,level);
    if(!pantry.large)tiledFloor(ctx,finishes.stone.foyer,.60,pantry.left,pantry.right,pantry.front,pantry.rear,level);
  }else{
    for(let x=pantry.face+dir*.02;x>floorLeft&&x<floorRight;x+=dir*.60){
      box(.003,.001,pantry.rear-f.step,x,level+.0003,(pantry.rear+f.step)/2,grout,furniture,false);
    }
    for(let x=pantry.face-dir*.58;x>floorLeft&&x<floorRight;x-=dir*.60){
      box(.003,.001,pantry.rear-pantry.front,x,level+.0003,(pantry.rear+pantry.front)/2,grout,furniture,false);
    }
    box(floorRight-floorLeft,.001,.003,(floorLeft+floorRight)/2,level+.0003,f.step+.60,grout,furniture,false);
  }
  const shoes=place(shoeX,shoeZ,-dir*Math.PI/2);
  blocker(shoeX,shoeZ,d,w);
  // Open plinth, 60 mm end fillers, three PET leaves, full centre mirror.
  const bottom=level+.25;
  high(shoes.box(w,2.30-bottom,d-.024,0,(2.30+bottom)/2,-.012,liner));
  shoes.box(w,.018,d,0,bottom+.009,0,liner);
  shoes.box(w,bottom-level,.02,0,level+(bottom-level)/2,-.237,photo ? dark : closed);
  if(photo){
    const strip = new THREE.MeshStandardMaterial({color:0xffedc9,emissive:0xffbd70,emissiveIntensity:1.6,roughness:.5});
    shoes.box(w-.088,.006,.016,0,bottom-.009,.103,strip);
    const bounce=new THREE.PointLight(0xffca8f,.55,.84,2);
    bounce.position.set(0,bottom-.12,.28);
    shoes.group.add(bounce);
  }
  for(const side of [-1,1]){
    high(shoes.box(.06,1.98,.024,side*(w/2-.03),bottom+.99,.238,liner));
  }
  high(shoes.box(w,2.30-bottom-1.98,.024,0,(2.30+bottom+1.98)/2,.238,liner));
  const widths=isB?[.35,.34,.34]:[.35,.35,.36];
  let start=-w/2+.06;
  for(const [i,width] of widths.entries()){
    const x=start+width/2;
    high(shoes.box(width-.004,1.976,.020,x,bottom+.99,.236,closed));
    if(i===1){
      if(photo)high(shoes.box(width-.006,1.974,.006,x,bottom+.99,.2475,finishes.trim));
      const mirror=shoes.box(width-(photo?.019:.006),1.974-(photo?.013:0),.003,x,bottom+.99,photo?.252:.2475,M.mirror);
      high(mirror);
    }
    if(i===(isB?2:0)){
      for(const offset of [-.012,.012])shoes.box(.007,1.97,.012,start+(isB?0:width)+offset,bottom+.99,.252,chrome);
    }
    start+=width;
  }

  if(pantry.extraShoe){
    const {x,z,width,depth}=pantry.extraShoe;
    const cabinet=place(x,z,Math.PI/2);
    blocker(x,z,depth,width);
    cabinet.box(width,2.30-level,depth-.02,0,(2.30+level)/2,-.01,liner);
    for(const side of [-1,1]){
      cabinet.box(width/2-.014,2.22,.019,side*width/4,level+1.12,depth/2-.01,closed);
      cabinet.box(.012,.22,.027,side*.038,1.02,depth/2+.014,chrome);
    }
  }

  // Sale notice lists the optional partition, but supplies no hardware dimensions.
  // This illustrative three-track screen stacks on the cabinet side.
  const screen=[];
  if(ctx.options.entryDoor&&!ctx.accessible){
    const trim=photo ? finishes.trim : mat(0x635b50,.38,.4),track=hall+.066;
    const pane=photo ? new THREE.MeshPhysicalMaterial({color:0xe1ddd0,roughness:.56,
      metalness:.05,opacity:.58,transparent:true,depthWrite:false}) : M.glass;
    const run=f.span-.05, panel=(run+.046)/3;
    for(const x of [f.left+.0125,f.right-.0125]){
      box(.025,2.30,.108,x,1.15,track,trim);
      blocker(x,track,.025,.108);
    }
    blocker(f.x+dir*(run-panel)/2,track,panel,.10);
    high(box(f.span,.063,.108,f.x,2.2685,track,trim));
    box(f.span,.007,.108,f.x,.004,track,chrome);
    for(let i=0;i<3;i++){
      const leaf=new THREE.Group();
      leaf.position.z=track+(i-1)*.033;
      furniture.add(leaf);
      screen.push({leaf,stack:f.x+dir*(run-panel)/2,shift:dir*i*(panel-.023)});
      for(const sign of [-1,1]){
        box(.023,2.226,.028,sign*(panel-.023)/2,1.122,0,trim,leaf);
        box(panel-.046,.037,.028,0,1.122+sign*1.0945,0,trim,leaf);
      }
      box(panel-.046,2.152,.007,0,1.122,0,pane,leaf,false);
      box(panel-.046,.016,.022,0,.35,0,trim,leaf);
      if(i===2)box(.019,.32,.072,-dir*(panel/2-.017),1.04,0,trim,leaf);
    }
  }

  // Local +X faces out of an A entry store. Rotate 90° for the corridor
  // and reflect for B. Collision boxes remain in apartment coordinates.
  function fitStore(store,across=false){
    const {face,dir,leaf,opening,jamb,center,level,racks}=store;
    const door=new THREE.Group();
    door.position.set(across?center:face,0,across?face:center);
    if(across)door.rotation.y=Math.PI/2;
    door.scale.x=dir;
    furniture.add(door);
    const stop=(x,z,w,d)=>across?blocker(center+z,face-x,d,w):blocker(face+dir*x,center+z,w,d);
    const hinges=[];
    for(const side of [-1,1]){
      const stile=side*(opening+jamb)/2;
      box(.12,2.29,jamb,-.06,level+1.145,stile,liner,door);
      stop(-.06,stile,.12,jamb);
      const hingeZ=side*leaf;
      const pivot=new THREE.Group();
      pivot.position.z=hingeZ;
      door.add(pivot);
      hinges.push({pivot,side});
      box(leaf-.002,across?2.19:2.20,.019,leaf/2,level+(across?1.107:1.112),0,closed,pivot);
      box(leaf-.007,.014,.021,leaf/2,level+.02,0,oak,pivot);
      stop(leaf/2,hingeZ,leaf,.023);
      for(const y of [.16,1.11,2.06]){
        cylinder(.009,.009,.054,0,level+y,hingeZ,chrome,door);
      }
      const pull=leaf-.026;
      box(.012,.15,.016,pull,1.02,side*.033,chrome,pivot);
      for(const y of [.95,1.09])box(.012,.011,.028,pull,y,side*.021,chrome,pivot);
    }
    high(box(.12,.06,opening,-.06,level+2.26,0,liner,door));
    high(box(.12,2.30-level-2.29,opening+2*jamb,-.06,(2.30+level+2.29)/2,0,M.walls,door));
    // Modular system racks. Bay footprints are shared with the plan and navigation.
    for(const [x0,z0,w,d,facing,tall] of racks){
      const x=x0+w/2,z=z0+d/2;
      const rack=place(x,z,facing*Math.PI/2);
      const sideFacing=Math.abs(facing)===1;
      const width=sideFacing?d:w, depth=sideFacing?w:d;
      blocker(x,z,w,d);
      for(const side of [-1,1]){
        for(const front of [-1,1]){
          rack.box(.014,2.10,.019,side*(width/2-.009),level+1.05,front*(depth/2-.022),chrome);
        }
      }
      for(const [i,height] of [.06,.57,1.08,1.59,2.10].entries()){
        if(tall&&i<3)continue;
        const y=height+level;
        rack.box(width-.002,.018,depth,0,y,0,liner);
        if(i===4||width<.3)continue;
        const count=width>.75?2:1;
        for(let k=0;k<count;k++){
          const mid=(k+.5-count/2)*width/count;
          if(photo){
            stageRack(rack,width/count,depth,y,mid,i,k);
          }else if((i+k)%2===0){
            const size=width/count*.71;
            rack.box(size,.18,depth*.75,mid,y+.10,0,i===0?bin:amber);
            rack.box(size+.012,.016,depth*.77,mid,y+.19,0,liner);
            rack.box(.065,.020,.006,mid,y+.122,depth*.38,dark);
          }else{
            for(let j=0;j<2;j++){
              const jar=mid+(j-.5)*.146;
              rack.box(.116,.167,.145,jar,y+.092,-.024,i===1?enamel:oak);
              rack.box(.118,.017,.147,jar,y+.184,-.024,chrome);
            }
          }
        }
      }
    }
    const centerX=across&&!pantry.large?center:(store.left+store.right)/2;
    const centerZ=across?(store.front+store.rear)/2:center;
    cylinder(.072,.072,.023,centerX,2.284,centerZ,M.light,ctx.ceiling);
    const pantryLight=new THREE.PointLight(0xffefda,photo ? 1.8 : .33,1.83,1.7);
    pantryLight.position.set(centerX,2.09,centerZ);
    ctx.ceiling.add(pantryLight);

    return (x,z,open)=>{
      const outward=across?face-z:(x-face)*dir;
      const lateral=Math.abs((across?x:z)-center);
      const depth=across?store.rear-face:store.right-store.left+.12;
      const distance=Math.max(lateral-leaf,outward-.78,-outward-depth);
      const shut=open?0:THREE.MathUtils.smoothstep(distance,.07,.58);
      for(const {pivot,side} of hinges)pivot.rotation.y=side*shut*Math.PI/2;
    };
  }
  const entryDoor=pantry.large?null:fitStore(pantry);
  const corridorDoor=pantry.corridor&&fitStore(pantry.corridor,true);
  ctx.positionPantryDoors=(x,z,overview)=>{
    if(screen.length){
      const distance=Math.max(Math.abs(x-f.x)-f.span/2,Math.abs(z-hall-.066));
      const shut=overview?0:THREE.MathUtils.smoothstep(distance,.21,.51);
      for(const {leaf,stack,shift} of screen)leaf.position.x=stack-shift*shut;
    }
    entryDoor?.(x,z,overview);
    corridorDoor?.(x,z,overview);
  };

  // The two folding shelves share a pair of vertical carriers above the washer.
  const washerX = isB ? 14.03 : 8.55;
  const washerZ = isB ? .93 : 7.10;
  const washer = place(washerX,washerZ,-Math.PI/2);
  blocker(washerX,washerZ,.71,.63);
  const balconyB=isB?(ctx.balconyB??balconyDatumB()):null;
  const washerLevel=isB?balconyB.levelAt(washerX,washerZ):-.075;
  if(!photo){
    const machineStart=washer.group.children.length;
    washer.box(.616,.854,.647,0,.444,0,enamel);
    washer.box(.597,.806,.021,0,.444,.327,enamel);
    washer.box(.610,.061,.628,0,.047,-.006,dark);
    washer.box(.223,.026,.015,-.163,.781,.345,chrome);
    washer.box(.174,.043,.015,.168,.791,.345,display);
    washer.disc(.044,.019,.005,.781,.345,chrome);
    washer.disc(.232,.027,0,.438,.343,gasket);
    washer.disc(.209,.029,0,.438,.356,chrome);
    washer.disc(.185,.018,0,.438,.376,display);
    const washerWindow = mat(0x4e646c,.14,.42);
    washer.ball(0,.441,.383,.16,.156,.018,washerWindow);
    washer.ball(.009,.382,.394,.111,.049,.007,mat(0x71858a,.36));
    washer.box(.018,.086,.010,.196,.445,.383,chrome);
    if(isB)for(const part of washer.group.children.slice(machineStart))part.position.y+=washerLevel;
  }
  for (const x of [-.36,.36]) {
    high(washer.box(.024,1.04,.030,x,1.664,-.335,chrome));
    washer.box(.022,.048,.38,x,1.428,-.113,chrome);
    high(washer.box(.022,.048,.38,x,1.879,-.113,chrome));
  }
  for (const y of [1.46,1.91]) {
    const board = washer.box(.76,.025,.43,0,y,-.115,liner);
    if (y>1.8) high(board);
  }
  const folded = M.linen || liner;
  for (let i=0;i<3;i++) {
    washer.box(.256,.023,.219,-.163,1.487+i*.023,-.075,i===1 ? oak : folded);
  }
  if(photo){
    washer.round(.118,.185,.100,.223,1.566,-.11,mat(0x98a699,.46),.025);
    washer.round(.073,.019,.072,.223,1.665,-.11,enamel,.007);
    washer.box(.072,.070,.001,.223,1.558,-.059,liner);
    washer.round(.072,.151,.081,.355,1.551,-.14,mat(0xc6ad8d,.48),.009);
    washer.round(.047,.021,.044,.355,1.630,-.14,mat(0x6a655b,.43),.004);
  }else{
    washer.box(.13,.198,.12,.223,1.576,-.11,mat(0xb8c3b7));
    washer.box(.066,.019,.072,.223,1.685,-.11,enamel);
  }
  for (const x of [-.14,.14]) {
    washer.disc(.023,.023,x,1.078,-.310,chrome);
    washer.box(.075,.015,.024,x,1.084,-.295,x<0 ? mat(0x43698d) : amber);
  }

  const condenserX = isB ? 14.13 : 1.49;
  const condenserZ = isB ? 6.36 : 7.59;
  const unit = place(condenserX,condenserZ,isB ? -Math.PI/2 : Math.PI);
  blocker(condenserX,condenserZ,isB ? .43 : .95,isB ? .95 : .43);
  if(photo){
    const service=finishes.stone.service;
    const {width,depth}=ctx;
    if(isB){
      for(const tile of balconyB.lowTiles)tiledFloor(ctx,service,.30,...tile,balconyB.lowLevel);
      for(const tile of balconyB.highTiles)tiledFloor(ctx,service,.30,...tile,balconyB.highLevel);
      const h=balconyB.highLevel-balconyB.lowLevel,y=(balconyB.highLevel+balconyB.lowLevel)/2;
      for(const [x0,x1,z0,z1] of balconyB.trimRects)
        box(x1-x0,h,z1-z0,(x0+x1)/2,y,(z0+z1)/2,finishes.trim,furniture,false);
      tiledFloor(ctx,service,.30,12.80,width,5.53,depth,-.05);
    }else{
      tiledFloor(ctx,service,.30,6.91,9.19,6.04,8.14,-.075);
      tiledFloor(ctx,service,.30,0,2.67,6.60,8.14,-.05);
    }
    detailLaundry(ctx,washer,unit,finishes,washerLevel,-.05);
    return;
  }
  for (const x of [-.33,.33]) unit.box(.092,.064,.44,x,.039,0,dark);
  unit.box(.936,.684,.421,0,.409,0,enamel);
  unit.box(.876,.617,.025,0,.412,.219,chrome);
  unit.disc(.252,.02,-.128,.42,.239,dark);
  const blade = mat(0x686e70,.56);
  for (let i=0;i<5;i++) {
    const angle = 2*Math.PI*i/5;
    const fan = unit.box(.179,.062,.011,-.128+Math.cos(angle)*.108,.42+Math.sin(angle)*.108,.252,blade);
    fan.rotation.z = angle+.38;
  }
  unit.disc(.055,.016,-.128,.42,.267,chrome);
  for (let i=-9;i<=9;i++) {
    const y = i*.024;
    unit.box(2*Math.sqrt(.239**2-y**2),.006,.014,-.128,.42+y,.274,enamel);
  }
  for (const x of [-.221,-.128,-.035]) unit.box(.009,.435,.009,x,.419,.282,enamel);
  for (let i=0;i<10;i++) unit.box(.161,.009,.011,.294,.237+i*.027,.241,dark);
  unit.box(.100,.043,.008,.283,.609,.241,liner);
}

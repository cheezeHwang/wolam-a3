import {addFridgeStorage} from './fridge-storage.js';
import {addBasin} from './photo-basin.js';
import {addDining,addSettings} from './photo-dining.js';
import {addStillLife} from './photo-kitchen-decor.js';
import {addPhotoFridge} from './photo-fridge.js';

export function addKitchen({THREE, box, cylinder, sphere, upholstered, roundedGeometry, interiorTextures, mat, M, ceiling, furniture, blocker, isB, accessible, photo, options = {}}) {
  const upgraded = !accessible && options.kitchen === 'upgrade';
  const withStorage=!accessible && !upgraded && options.fridgeStorage;
  const upper = mat(photo?0xefede8:0xf3f0e9, photo?.43:.48);
  const base = mat(photo?0xe8e5df:0xede9e1, photo?.49:.56);
  const shadow = mat(0x71675d, .65);
  const countertop = photo ? mat(0xffffff,.31) : withStorage ? mat(0x99958d,.39) : upgraded ? M.stone : mat(0xe3dbcc,.40);
  const tile = mat(photo ? 0xc8c5bf : withStorage ? 0x8f8880 : 0xeae4da, .43);
  if(photo){
    const quartz=interiorTextures.get('quartz-countertop',()=>quartzMap(THREE));
    countertop.color.set(withStorage?0xffffff:upgraded?0xf3f1ee:0xfbf9f2);
    countertop.map=quartz;
    tile.map=quartz;
  }
  const grout = mat(0xc9bdaf, .85);
  const steel = mat(0xa8aca9, .29, .60);
  const chrome = mat(0xcbd2ce, .19, .68);
  const graphite = mat(0x303337, .32);
  const glass = mat(0x252b2d, .19, .35);
  const ceramic = mat(0xeae4d7, .50);
  const green = mat(0x849080, .67);
  const clay = mat(0xb87457, .74);
  const rail = photo ? mat(0x3d3935,.49) : shadow;
  const strip = photo ? new THREE.MeshStandardMaterial({
    color:0xfff8ec,roughness:.35,emissive:0xffe7ba,emissiveIntensity:1.75
  }) : M.light;

  // Each run uses a local axis along the cabinets, with its front facing out from the wall.
  function cabinetFrame(x, z, angle = 0) {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    group.rotation.y = angle;
    furniture.add(group);
    return {
      group,
      box: (w,h,d,u,y,v,material) => box(w,h,d,u,y,v,material,group),
      round(w,h,d,u,y,v,material,radius=.004) {
        const mesh=new THREE.Mesh(roundedGeometry(w,h,d,2,radius),material);
        mesh.position.set(u,y,v);
        mesh.castShadow=mesh.receiveShadow=true;
        group.add(mesh);
        return mesh;
      },
      cylinder: (top,bottom,h,u,y,v,material) => cylinder(top,bottom,h,u,y,v,material,group),
      obstacle(u,v,w,d) {
        const rotated = angle !== 0;
        blocker(x + Math.cos(angle)*u + Math.sin(angle)*v,
          z - Math.sin(angle)*u + Math.cos(angle)*v, rotated ? d : w, rotated ? w : d);
      },
    };
  }

  function doors(run, widths, bottom, height, face, finish) {
    const span=widths.reduce((sum,width)=>sum+width,0);
    if(photo)run.box(span-.002,height-.003,.003,span/2,bottom+height/2,face+.007,shadow);
    let u = 0;
    for (const w of widths) {
      if(photo){
        run.round(w-.004,height-.004,.021,u+w/2,bottom+height/2,face,finish,.0022);
        run.box(w-.027,.008,.009,u+w/2,bottom+.003,face+.001,rail);
      }else{
        run.box(w-.007,height-.006,.021,u+w/2,bottom+height/2,face,finish);
        run.box(Math.min(w*.58,.31),.013,.012,u+w/2,bottom+.042,face-.014,shadow);
      }
      u += w;
    }
  }

  function splash(run, length, aperture) {
    const rows = [[.87,1.165],[1.165,1.465],[1.465,1.59]];
    if (!aperture) run.box(length,.72,.012,length/2,1.23,.002,grout);
    if(photo){
      const bands=aperture
        ? [[0,aperture.left,.87,1.59],[aperture.right,length,.87,1.59],
           [aperture.left,aperture.right,.87,aperture.low],[aperture.left,aperture.right,aperture.high,1.59]]
        : [[0,length,.87,1.59]];
      for(const [a,b,c,d] of bands)run.box(b-a,d-c,.017,(a+b)/2,(c+d)/2,-.004,tile);
      if(aperture)run.box(aperture.right-aperture.left,.016,.069,(aperture.left+aperture.right)/2,aperture.low,-.017,upper);
    }
    for (const [low,high] of photo?[]:rows) {
      for (let left=0;left<length;left+=.6) {
        const right=Math.min(left+.6,length);
        const bands = aperture && right>aperture.left && left<aperture.right
          ? [[left,Math.max(left,aperture.left),low,high],
             [Math.min(right,aperture.right),right,low,high],
             [Math.max(left,aperture.left),Math.min(right,aperture.right),low,Math.min(high,aperture.low)],
             [Math.max(left,aperture.left),Math.min(right,aperture.right),Math.max(low,aperture.high),high]]
          : [[left,right,low,high]];
        for (const [a,b,c,d] of bands) {
          if (b-a>.008 && d-c>.008) run.box(b-a-.003,d-c-.003,.014,(a+b)/2,(c+d)/2,-.003,tile);
        }
      }
    }
    const socket = length-.15;
    run.box(.093,.057,.011,socket,1.19,-.015,upper);
    for (const dx of [-.027,.027]) {
      run.box(.027,.033,.007,socket+dx,1.19,-.022,ceramic);
      for (const pin of [-.006,.006]) run.box(.0035,.010,.002,socket+dx+pin,1.19,-.027,shadow);
    }
  }

  function countertopRun(run, length, sink) {
    run.box(length,.103,.54,length/2,.052,-.29,shadow);
    run.obstacle(length/2,-.326,length,.65);
    if (sink === undefined) {
      run.box(length,.726,.615,length/2,.466,-.323,base);
      if(photo)run.round(length,.024,.65,length/2,.858,-.325,countertop,.0025);
      else run.box(length,.040,.65,length/2,.85,-.325,countertop);
      return;
    }
    const left = sink-.33;
    const right = sink+.33;
    const thickness=photo?.024:.04, topY=.87-thickness/2;
    run.box(left,thickness,.65,left/2,topY,-.325,countertop);
    run.box(length-right,thickness,.65,(length+right)/2,topY,-.325,countertop);
    for (const [low,high] of [[-.65,-.54],[-.13,0]]) {
      run.box(.66,thickness,high-low,sink,topY,(low+high)/2,countertop);
    }
    // The base cabinet needs a well below the opening in the counter.
    run.box(left,.726,.615,left/2,.466,-.323,base);
    run.box(length-right,.726,.615,(length+right)/2,.466,-.323,base);
    if(photo){
      run.box(.66,.562,.615,sink,.384,-.323,base);
      run.box(.660,.17,.082,sink,.757,-.582,base);
      run.box(.660,.17,.112,sink,.757,-.07,base);
      run.box(.66,.016,.109,sink,.838,-.055,rail);
      run.box(.66,.016,.022,sink,.838,-.64,rail);
      for(const side of [-1,1])run.box(.012,.016,.414,sink+side*.326,.838,-.335,rail);
      addBasin({THREE,run,sink,mat});
      return;
    }
    run.box(.66,.52,.615,sink,.36,-.323,base);
    run.box(.657,.202,.085,sink,.727,-.58,base);
    run.box(.653,.198,.105,sink,.727,-.065,base);
    for (const dx of [-.327,.327]) {
      run.box(.022,.009,.438,sink+dx,.871,-.335,steel);
      run.box(.019,.133,.404,sink+dx*.97,.802,-.335,steel);
    }
    for (const v of [-.537,-.133]) {
      run.box(.67,.009,.018,sink,.871,v,steel);
      run.box(.635,.133,.018,sink,.802,v,steel);
    }
    run.box(.636,.012,.39,sink,.737,-.335,steel);
    run.cylinder(.035,.035,.006,sink+.16,.746,-.30,graphite);
    run.cylinder(.022,.022,.009,sink+.16,.748,-.30,chrome);
    const arc = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sink,.872,-.114), new THREE.Vector3(sink,1.09,-.114),
      new THREE.Vector3(sink,1.135,-.188), new THREE.Vector3(sink,1.083,-.252),
      new THREE.Vector3(sink,1.057,-.253),
    ]);
    run.group.add(new THREE.Mesh(new THREE.TubeGeometry(arc,24,.011,10,false),chrome));
    run.cylinder(.027,.027,.018,sink,.879,-.114,chrome);
    run.box(.056,.013,.012,sink+.042,.96,-.114,chrome);
  }

  function drawer(run, u, w, rows) {
    const h = .726 / rows;
    if(photo)run.box(w-.001,.716,.003,u,.461,-.632,shadow);
    for (let i=0;i<rows;i++) {
      if(photo){
        run.round(w-.004,h-.015,.023,u,.099+h*(i+.5),-.637,base,.003);
        run.box(w-.034,.010,.013,u,.096+h*(i+1),-.633,rail);
      }else{
        run.box(w-.007,h-.006,.022,u,.103+h*(i+.5),-.638,base);
        run.box(Math.min(.26,w*.54),.013,.013,u,.103+h*(i+1)-.035,-.655,shadow);
      }
    }
  }

  function hob(run, u) {
    if(photo){
      run.round(.587,.011,.482,u,.876,-.359,glass,.004);
      for(const [x,z,r] of [[-.136,-.241,.091],[.128,-.396,.094],[-.126,-.49,.076]]){
        const rim=new THREE.Mesh(new THREE.RingGeometry(r-.0016,r,45),steel);
        rim.rotation.x=-Math.PI/2;rim.position.set(u+x,.883,z);run.group.add(rim);
      }
      for(let i=0;i<5;i++)run.box(.011,.001,.002,u-.138+.019*i,.883,-.565,steel);
      for(const [x,z,scale] of [[.13,-.396,1],[-.128,-.247,.75]]){
        const profile=[[0,0],[.079,0],[.101,.018],[.107,.115],[.108,.123],[.112,.124],
          [.113,.13],[.086,.138],[.028,.143],[0,.143]].map(([r,y])=>new THREE.Vector2(r*scale,y*scale));
        const pot=new THREE.Mesh(new THREE.LatheGeometry(profile,32),ceramic);
        pot.position.set(u+x,.882,z);pot.castShadow=pot.receiveShadow=true;run.group.add(pot);
        run.cylinder(.021*scale,.017*scale,.019*scale,u+x,.882+.148*scale,z,M.oak);
        for(const side of [-1,1])run.round(.041*scale,.012,.039*scale,u+x+side*.11*scale,.882+.106*scale,z,ceramic);
      }
      run.box(.616,.035,.342,u,1.563,-.174,upper);
      run.box(.592,.005,.006,u,1.546,-.344,steel);
      run.box(.421,.005,.019,u,1.541,-.274,strip);
      return;
    }
    run.box(.564,.014,.465,u,.877,-.369,glass);
    for (const [dx,dz,r] of [[-.131,.10,.076],[.114,-.105,.085],[.124,.10,.061]]) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(r-.002,r,32),steel);
      ring.rotation.x=-Math.PI/2;
      ring.position.set(u+dx,.885,-.369+dz);
      run.group.add(ring);
      run.cylinder(r*.46,r*.48,.015,u+dx,.893,-.369+dz,steel);
      run.cylinder(r*.32,r*.38,.012,u+dx,.904,-.369+dz,graphite);
      run.box(r*2.2,.012,.012,u+dx,.909,-.369+dz,graphite);
      run.box(.012,.012,r*2.2,u+dx,.909,-.369+dz,graphite);
    }
    for (let i=0;i<3;i++) {
      const uDial = u+(i-1)*.074;
      run.cylinder(.015,.015,.016,uDial,.893,-.575,graphite);
    }
    run.cylinder(.090,.070,.104,u+.114,.956,-.474,ceramic);
    run.cylinder(.093,.090,.014,u+.114,1.017,-.474,ceramic);
    run.cylinder(.019,.017,.020,u+.114,1.033,-.474,M.oak);
    for (const side of [-1,1]) run.box(.047,.018,.025,u+.114+side*.090,.987,-.474,ceramic);
    run.box(.588,.044,.331,u,1.577,-.168,steel);
    run.box(.367,.005,.023,u,1.551,-.274,M.light);
  }

  const length = isB ? 2.585 : 3.125;
  const run = isB ? cabinetFrame(14.40,5.275,Math.PI/2) : cabinetFrame(3.59,7.88);
  const sink = isB ? .78 : 1.15;
  const aperture = photo
    ? isB ? {left:.315,right:1.515,low:1.08,high:1.48}
      : {left:.66,right:1.86,low:1.055,high:1.555}
    : isB
    ? {left:.27,right:1.51,low:1.00,high:1.47}
    : {left:.65,right:1.86,low:1.00,high:1.47};
  countertopRun(run,length,sink);
  splash(run,length,aperture);
  const lower = isB ? [.305,.90,.60,.60,.18] : [.65,.13,.90,.60,.60,.245];
  let u=0;
  for (const [i,w] of lower.entries()) {
    const drawerIndex=lower.length-2;
    if (options.dishwasher && i===drawerIndex-1) {
      run.box(w-.009,.723,.025,u+w/2,.466,-.639,steel);
      run.box(w-.030,.069,.012,u+w/2,.780,-.656,graphite);
      run.box(w*.61,.012,.016,u+w/2,.733,-.661,chrome);
      run.box(.041,.015,.007,u+w*.72,.780,-.665,M.light);
    } else {
      drawer(run,u+w/2,w,i===drawerIndex ? 3 : 1);
    }
    u+=w;
  }
  run.box(length,.70,.282,length/2,1.94,-.151,upper);
  doors(run,isB ? [.415,.415,.415,.415,.465,.46] : [.33,.365,.37,.39,.375,.385,.455,.455],
    1.59,.70,-.303,upper);
  run.box(length,photo?.010:.012,photo?.019:.022,length/2,1.581,photo?-.239:-.26,strip);
  hob(run,isB ? 2.07 : 2.56);
  if(photo){
    const staging=new THREE.Group();
    staging.scale.x=isB?.60:1;
    staging.position.x=isB?.028:0;
    run.group.add(staging);
    addStillLife({THREE,run:{group:staging},mat});
  }else{
    run.box(.19,.265,.023,length-.12,1.006,-.098,M.oak).rotation.z=-.08;
    run.cylinder(.041,.035,.115, sink+.40,.929,-.140,green);
    run.cylinder(.017,.017,.028, sink+.40,.995,-.140,chrome);
  }

  const bayWidth = 1.135;
  const bayCount = upgraded ? 1 : 2;
  const bankLength = bayWidth * bayCount;

  // Illustration only. The carcass and door faces sit inside the clear opening.
  function refrigerator(frame,u,drawers) {
    if(photo){
      addPhotoFridge({THREE,frame,u,drawers,finish:M.appliance,mat});
      return;
    }
    const width=.96, finish=M.appliance, edge=mat(0x87847c,.44,.26);
    const panel=(x,w,bottom,top)=>{
      frame.box(w,top-bottom,.07,x,(top+bottom)/2,-.708,finish);
      frame.box(w-.009,.006,.003,x,top-.005,-.744,chrome);
      frame.box(w-.008,.009,.003,x,bottom+.005,-.744,edge);
    };
    frame.box(width-.052,.083,.604,u,.0415,-.38,graphite);
    frame.box(width,1.804,.637,u,.981,-.354,edge);
    frame.box(width-.012,1.788,.03,u,.98,-.683,graphite);
    for(const side of [-1,1]){
      const x=u+side*width/4;
      panel(x,width/2-.011,.851,1.88);
      if(!drawers)panel(x,width/2-.011,.086,.809);
    }
    if(drawers){
      panel(u,width-.011,.086,.416);
      panel(u,width-.011,.451,.809);
    }
    frame.box(width-.027,.011,.02,u,.831,-.705,steel);
    frame.box(.094,.193,.006,u+.124,1.37,-.746,glass);
    for(const y of [1.42,1.396,1.315])frame.box(.041,.005,.002,u+.124,y,-.75,M.light);
    for(let i=-9;i<=9;i++)frame.box(.019,.028,.014,u+i*.04,.047,-.686,edge);
  }

  function refrigeratorBays(frame) {
    const depth = .73;
    const jamb = .028;
    frame.obstacle(bankLength/2,-.376,bankLength,.752);
    const fridgeCount=withStorage?1:bayCount, fridgeLength=bayWidth*fridgeCount;
    frame.box(fridgeLength,.330,depth-.022,fridgeLength/2,2.125,-(depth-.022)/2,upper);
    doors(frame,Array(fridgeCount).fill(bayWidth),1.96,.33,-depth+.011,upper);
    frame.box(fridgeLength,1.96,.025,fridgeLength/2,.98,-.0125,base);
    for (let i=0;i<=fridgeCount;i++) {
      const u = Math.min(fridgeLength-jamb/2,Math.max(jamb/2,i*bayWidth));
      frame.box(jamb,1.96,depth,u,.98,-depth/2,upper);
    }
    for(let i=0;i<fridgeCount;i++)refrigerator(frame,(i+.5)*bayWidth,i===1);
    if(withStorage)addFridgeStorage(frame,bayWidth,options.storageOpen,{THREE,box,cylinder,mat,photo});
  }

  function worktopReturn(frame, length, upperLength, widths) {
    countertopRun(frame,length);
    splash(frame,length);
    frame.box(upperLength,.70,.282,upperLength/2,1.94,-.151,upper);
    doors(frame,widths,1.59,.70,-.303,upper);
    frame.box(upperLength,photo?.010:.012,photo?.019:.022,upperLength/2,1.581,photo?-.239:-.26,strip);
    const lowerWidth = length / widths.length;
    widths.forEach((_,i) => drawer(frame,lowerWidth*(i+.5),lowerWidth,1));
  }

  if (isB) {
    refrigeratorBays(cabinetFrame(10.24,6.19));
    if (upgraded) {
      worktopReturn(cabinetFrame(10.24+bayWidth,6.19),bayWidth,bayWidth,[bayWidth/2,bayWidth/2]);
    }
  } else {
    const bankStart = 4.495;
    refrigeratorBays(cabinetFrame(3.59,bankStart,-Math.PI/2));
    const returnStart = bankStart+bankLength;
    const length = 7.23-returnStart;
    const upperLength = 7.575-returnStart;
    const doorCount = upgraded ? 4 : 2;
    worktopReturn(cabinetFrame(3.59,returnStart,-Math.PI/2),length,upperLength,
      Array(doorCount).fill(upperLength/doorCount));
  }

  let islandForSettings;
  if (!accessible && options.island) {
    const islandLength = isB ? 1.50 : 1.35;
    const island = isB ? cabinetFrame(12.01,3.24,-Math.PI/2)
      : cabinetFrame(5.33,5.90);
    islandForSettings=island;
    island.obstacle(islandLength/2,-.30,islandLength,.60);
    island.box(islandLength-.034,.724,.55,islandLength/2,.46,-.30,base);
    if(photo){
      island.round(islandLength,.024,.60,islandLength/2,.858,-.30,countertop,.003);
      island.box(islandLength-.032,.012,.567,islandLength/2,.838,-.30,rail);
    }else island.box(islandLength,.040,.60,islandLength/2,.85,-.30,countertop);
    island.box(islandLength-.043,.103,.48,islandLength/2,.052,-.30,shadow);
    doors(island,[islandLength*.52,islandLength*.48],.103,.727,-.584,base);
    for (const p of [.25,.75]) island.box(islandLength*.5-.009,.724,.025,islandLength*p,.467,-.019,upper);
  }

  const looseStart=furniture.children.length;
  const tableX = isB ? 11.00 : accessible ? 5.53 : 5.79;
  const tableZ = isB ? 4.06 : accessible ? 5.04 : 4.55;
  const tableLength = accessible ? 1.39 : 1.28;
  const tableWidth = .77;
  if(photo){
    const table={THREE,mat,furniture,tableX,tableZ,tableLength,tableWidth,top:countertop,blocker};
    addDining(table);
    addSettings(table);
  }else{
    box(tableWidth,.043,tableLength,tableX,.737,tableZ,M.oak);
    box(tableWidth-.115,.086,tableLength-.125,tableX,.674,tableZ,M.oak);
    blocker(tableX,tableZ,tableWidth,tableLength,true);
    for (const side of [-1,1]) {
      for (const end of [-1,1]) {
        const x = tableX+side*.566;
        const z = tableZ+end*.321;
        box(.046,.714,.046,tableX+side*.306,.357,tableZ+end*(tableLength/2-.075),M.oak);
        upholstered(.385,.067,.365,x,.444,z,ceramic,.032);
        upholstered(.070,.283,.365,x+side*.173,.610,z,ceramic,.031).rotation.z=side*.08;
        for (const a of [-1,1]) {
          for (const b of [-1,1]) {
            cylinder(.017,.013,.413,x+a*.141,.207,z+b*.132,M.oak).rotation.z=-a*.06;
          }
        }
        const setting = tableX+side*.206;
        box(.255,.006,.267,setting,.762,z,end===1?green:M.linen);
        cylinder(.100,.088,.019,setting,.774,z,ceramic);
        cylinder(.076,.061,.021,setting,.790,z,upper);
        box(.009,.009,.117,setting+side*.113,.778,z,steel);
      }
    }

    cylinder(.067,.083,.128,tableX,.823,tableZ,clay);
    for (const [dx,dz,h] of [[-.068,.019,.27],[.061,-.05,.29],[-.02,-.04,.21],[.036,.047,.26]]) {
      const stem=cylinder(.0027,.003,h,tableX+dx*.44,.873+h*.48,tableZ+dz*.44,green);
      stem.rotation.z=-dx*5;
      stem.rotation.x=dz*5;
      sphere(tableX+dx,.873+h,tableZ+dz,.019,.026,.014,ceramic);
    }
  }
  for(const part of furniture.children.slice(looseStart))part.userData.loose=true;
  if(photo){
    if(islandForSettings)addSettings({THREE,mat,furniture,tableX,tableZ,tableLength,tableWidth,island:islandForSettings,dining:false});
    const line = new THREE.Group();
    ceiling.add(line);
    const lineZ=isB?4.10:6.89;
    const lineX=isB?13.48:5.17;
    const track=box(.032,.018,1.05,lineX,2.288,lineZ,rail,line,false);
    const lens=box(.019,.004,1.022,lineX,2.277,lineZ,strip,line,false);
    if(!isB)track.rotation.y=lens.rotation.y=Math.PI/2;
    return;
  }
  const pendant = new THREE.Group();
  ceiling.add(pendant);
  box(.144,.021,.09,tableX,2.285,tableZ,M.oak,pendant);
  for (const dz of [-.21,.21]) {
    cylinder(.004,.004,.365,tableX,2.092,tableZ+dz,graphite,pendant);
    cylinder(.067,.117,.121,tableX,1.849,tableZ+dz,ceramic,pendant);
    cylinder(.091,.092,.008,tableX,1.784,tableZ+dz,M.light,pendant);
  }
}

// Mineral aggregate at countertop scale, with a deterministic mix of grain sizes.
function quartzMap(THREE){
  const canvas=document.createElement('canvas');
  const size=768;
  canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d');
  const image=ctx.createImageData(size,size);
  let seed=8735;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(let i=0;i<image.data.length;i+=4){
    const shade=151+26*(random()-.5)+15*(random()-.5);
    image.data[i]=shade+4;
    image.data[i+1]=shade+2;
    image.data[i+2]=shade;
    image.data[i+3]=255;
  }
  ctx.putImageData(image,0,0);
  for(let i=0;i<21000;i++){
    const x=random()*size,y=random()*size,r=.32+2.6*random()**4;
    ctx.fillStyle=i%3?'rgba(35,32,29,.23)':'rgba(245,242,232,.64)';
    ctx.beginPath();
    ctx.moveTo(x-r,y);
    ctx.lineTo(x+.22*r,y-.75*r);
    ctx.lineTo(x+r,y+.11*r);
    ctx.lineTo(x+.17*r,y+.8*r);
    ctx.closePath();
    ctx.fill();
  }
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=8;
  return map;
}

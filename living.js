import {addPhotoLounge,artworkHaloTexture,artworkHaloMaterial} from './photo-lounge.js';
import {LIVING_DATUM_B} from './datum.js';

export function addLiving(ctx) {
  if(ctx.photo){
    addPhotoLounge(ctx);
    return;
  }
  const {THREE,box,cylinder,upholstered,mat,M,furniture,blocker,isB,variant,livingX,plant,curtain,interiorTextures}=ctx;
  const left = isB ? 1.66 : -2.53;
  const right = isB ? 4.61 : .68;
  const white = mat(0xf0eeea,.83);
  const ivory = mat(0xf3f0e8,1);
  ivory.map = M.linen.map;
  const green = mat(0x243e35,1);
  const rose = mat(0xab7770,1);
  green.map = rose.map = M.linen.map;

  const sofaX = right-.44;
  const sofaOffset = isB ? (variant?-.07:-.12) : (variant?.05:0); // B chaise end z=2.63 both variants, 610 clear of island z=3.24
  const seats = [-3.60,-2.93,-2.26].map(z=>z+sofaOffset);
  const lengths = [.69,.69,.79]; // frame-included AABB B 2,080 / A 2,160 (armrest), depth 1,100
  const depths = [.80,.80,1.075];
  const sofaBase = mat(0xb5b2a8,.97);
  const sofaStart = furniture.children.length;
  seats.forEach((z,i) => {
    const d = depths[i];
    const x = sofaX-(d-.82)*.48;
    upholstered(d-.04,.15,lengths[i]-.015,x,.118,z,sofaBase,.065);
    upholstered(d,.27,lengths[i],x,.261,z,ivory,.11);
    upholstered(d+.025,.15,lengths[i]-.006,x,.433,z,ivory,.073);
    upholstered(.22,.36,lengths[i]-.012,right-.178,.636,z,ivory,.11).rotation.z=-.11;
  });
  upholstered(.75,.24,.15,sofaX+.02,.544,isB?-3.81+sofaOffset:-3.95+sofaOffset,ivory,.073);
  blocker(sofaX,-3.26+sofaOffset,.86,1.40);
  blocker(sofaX-.15,-2.26+sofaOffset,1.18,.78);
  for(const [z,dye,roll] of [[-3.67,green,.23],[-3.33,white,-.24],[-2.25,rose,.28]]){
    const p = upholstered(.145,.364,.35,right-.355,.665,z+sofaOffset,dye,.07);
    p.rotation.set(roll,0,.26);
  }
  const botanicalMap=interiorTextures.get('decorative-pillow',()=>{
    const botanical = document.createElement('canvas');
    botanical.width=botanical.height=128;
    const bot = botanical.getContext('2d');
    bot.fillStyle='#e3e0d3';
    bot.fillRect(0,0,128,128);
    bot.lineWidth=2.5;
    bot.strokeStyle='#374c3c';
    bot.beginPath();
    bot.moveTo(18,138);
    bot.quadraticCurveTo(50,64,115,-3);
    bot.stroke();
    for(let i=0;i<7;i++){
      const x = 24 + i*11, y = 112-i*15;
      bot.fillStyle = i%2 ? '#687660' : '#355041';
      bot.beginPath();
      bot.ellipse(x+(i%2?-9:14),y-5,21,5.4,i%2?1.08:-.48,0,2*Math.PI);
      bot.fill();
    }
    const botanicalMap=new THREE.CanvasTexture(botanical);
    botanicalMap.colorSpace=THREE.SRGBColorSpace;
    return botanicalMap;
  });
  const botMaterial=mat(0xffffff,1);botMaterial.map=botanicalMap;
  const print=box(.003,.275,.26,right-.443,.662,-3.33+sofaOffset,botMaterial,furniture,false);
  print.rotation.set(-.24,0,.26);
  const sofaGroup=new THREE.Group(); for(const part of furniture.children.slice(sofaStart))sofaGroup.add(part); sofaGroup.updateMatrixWorld(true); const sofaBounds=new THREE.Box3().setFromObject(sofaGroup,true); const sofaSize=sofaBounds.getSize(new THREE.Vector3()); const sofaSy=.811/sofaSize.y; sofaGroup.scale.y=sofaSy; sofaGroup.position.y=.009-sofaBounds.min.y*sofaSy; furniture.add(sofaGroup);

  const centerStart=furniture.children.length;
  const rug=mat(0xd4d1ca,1);
  rug.map=M.rug.map;
  box(isB?2.02:2.22,.014,2.12,livingX-.04,.011,-2.92+(isB?sofaOffset+.26:sofaOffset),rug,furniture,false);
  const tableX=livingX-.28, tableZ=-2.88+(isB?sofaOffset+.26:sofaOffset);
  const tableTop=mat(0xeeebe3,.74);
  const table= cylinder(.39,.39,.037,tableX,.375,tableZ,tableTop);
  table.scale.z=1.24;
  cylinder(.161,.208,.345,tableX,.171,tableZ,tableTop).scale.z=1.24;
  blocker(tableX,tableZ,.78,.95,false,'center');
  box(.216,.018,.15,tableX-.105,.404,tableZ+.066,green).rotation.y=.20;
  box(.196,.011,.145,tableX-.103,.418,tableZ+.065,white).rotation.y=.20;
  cylinder(.046,.052,.105,tableX+.145,.444,tableZ-.185,mat(0xc5aa8b,.82));
  cylinder(.032,.032,.001,tableX+.145,.498,tableZ-.185,M.charcoal);
  plant(livingX-.94,-3.87,.58);
  for(const part of furniture.children.slice(centerStart))part.userData.livingAnchor='center';

  const artX=right-.045, artY=1.27, artZ=isB?-3.025+(variant?.05:0):-2.945+(variant?.05:0); // sofa AABB centre
  const printMap=interiorTextures.get('living-print',()=>{
    const canvas=document.createElement('canvas');
    canvas.width=650;canvas.height=284;
    const c=canvas.getContext('2d');
    c.fillStyle='#e9e7de';c.fillRect(0,0,650,284);
    function draw(color,path){
      c.beginPath();
      path(c);
      c.closePath();
      c.fillStyle=color;
      c.fill();
    }
    draw('#dbd8ce',p=>{p.moveTo(0,68);p.bezierCurveTo(244,64,270,198,350,278);p.lineTo(0,284);});
    draw('#9b9182',p=>{p.moveTo(488,0);p.bezierCurveTo(484,61,390,67,415,99);p.bezierCurveTo(350,143,539,185,650,228);p.lineTo(650,0);});
    draw('#737e71',p=>{p.moveTo(318,249);p.bezierCurveTo(401,245,501,272,517,284);p.bezierCurveTo(448,271,369,266,318,249);});
    const printMap=new THREE.CanvasTexture(canvas);
    printMap.colorSpace=THREE.SRGBColorSpace;
    return printMap;
  });
  const art=mat(0xffffff,.93);art.map=printMap;
  const frame=mat(0x635749,.63);
  const frameWidth=1.60, frameHeight=.68;
  const artGroup=new THREE.Group();
  furniture.add(artGroup);
  artGroup.position.set(artX,artY,artZ);
  artGroup.rotation.y=-Math.PI/2;
  artGroup.userData.hideInOverview=true;
  box(frameWidth,frameHeight,.029,0,0,0,frame,artGroup,false);
  box(frameWidth-.026,frameHeight-.026,.002,0,0,.016,art,artGroup,false);

  const auraMap=interiorTextures.get('living-print-aura',()=>artworkHaloTexture(THREE));
  const auraMaterial=artworkHaloMaterial(THREE,auraMap);
  const auraMesh=new THREE.Mesh(new THREE.PlaneGeometry(1.91,.96),auraMaterial);
  auraMesh.position.z=-.024;
  artGroup.add(auraMesh);

  const curtainStart=furniture.children.length;
  curtain(left+.047,-4.08,.37,2.38);
  for(const part of furniture.children.slice(curtainStart))part.userData.livingAnchor='left';
  curtain(right-.31,-4.08,.31,2.38);

}

// Porcelain tiles per art-wall detail sheets I-065, I-115, I-165, I-215 and I-265.
export function addLivingMediaWall({THREE,box,mat,M,isB,accessible,variant,frontT,options,shell,furniture,photo,interiorTextures,livingDatumB=LIVING_DATUM_B}){
  const wall = isB ? livingDatumB.leftStruct : 3.60;
  const start = frontT;
  // Match the tile edge to the bedroom door casing (A) or corridor opening (B).
  const end = isB ? livingDatumB.leftWallEndZ : 3.234;
  const top = 2.30;
  const wide = options.wideTile;
  const tileWidth = wide ? .60 : .80;
  const tileHeight = wide ? 1.20 : .40;
  const face = isB?livingDatumB.finishLeft:wall+.015;
  const grout = mat(0xb0aba1,.91);
  box(.011,top,end-start,wall+.005,top/2,(start+end)/2,grout,shell,false);

  // Decorative sheet on the sofa side, within the actual partition.
  const sofaWall=isB?livingDatumB.rightStruct:7.20;
  const sofaEnd=isB?livingDatumB.rightWallEndZ:3.39;
  const sheet=mat(photo?0xe9e4de:0xe1ded7,.80);
  const reveal=mat(0xc3bfb9,.86);
  box(.014,top,sofaEnd-start,sofaWall-.005,top/2,(start+sofaEnd)/2,sheet,shell,false);
  const sheetWidth=(sofaEnd-start)/(isB?3:4);
  for(let z=start+sheetWidth;z<sofaEnd-.01;z+=sheetWidth){
    box(.001,top,.002,isB?livingDatumB.finishRight:sofaWall-.013,top/2,z,reveal,shell,false);
  }

  // Tile-scale aggregate and soft tonal variation, using a deterministic texture.
  const tileMap=interiorTextures.get(`living-wall-tile/${Boolean(wide)}`,()=>{
    const tileCanvas=document.createElement('canvas');
    tileCanvas.width=wide?512:1024;
    tileCanvas.height=wide?1024:512;
    const grain=tileCanvas.getContext('2d');
    const base=grain.createLinearGradient(0,0,tileCanvas.width,tileCanvas.height);
    base.addColorStop(0,'#d8d3c9');
    base.addColorStop(.53,'#e5e0d8');
    base.addColorStop(1,'#d9d5cd');
    grain.fillStyle=base;
    grain.fillRect(0,0,tileCanvas.width,tileCanvas.height);
    let seed=8723;
    const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    for(let i=0;i<12500;i++){
      const x=random()*tileCanvas.width,y=random()*tileCanvas.height;
      grain.fillStyle=i%3===0?'rgba(255,250,241,.28)':'rgba(87,76,62,.12)';
      grain.fillRect(x,y,.45+random()*2,.35+random()*1.35);
    }
    const tileMap=new THREE.CanvasTexture(tileCanvas);
    tileMap.colorSpace=THREE.SRGBColorSpace;
    tileMap.anisotropy=8;
    return tileMap;
  });
  const tiles=[0xffffff,0xfaf9f6,0xf8f6f2,0xfdfcf9].map(color=>{
    const material=mat(color,.73);
    material.map=tileMap;
    return material;
  });

  const frontCut=isB?(variant?.645:.595):accessible?.505:.455;
  const intendedStart=wide?start:end-2.4-frontCut;
  const firstJoint=wide?start+(end-start-3*tileWidth)/2:end-2.4;
  const columns=[start];
  for(let z=firstJoint;z<end-.01;z+=tileWidth)columns.push(z);
  columns.push(end);
  const courses=wide?[0,top-tileHeight,top]:[0,.30,.70,1.10,1.50,1.90,top];
  for(let row=0;row<courses.length-1;row++){
    for(let col=0;col<columns.length-1;col++){
      const left=columns[col],right=columns[col+1];
      const bottom=courses[row],upper=courses[row+1];
      const joint=.002;
      const geometry=new THREE.PlaneGeometry(right-left-joint,upper-bottom-joint);
      const uv=geometry.attributes.uv;
      const tileLeft=col===0?intendedStart:left;
      for(let i=0;i<uv.count;i++){
        const u=(left-tileLeft+(1-uv.getX(i))*(right-left))/tileWidth;
        const v=uv.getY(i)*(upper-bottom)/tileHeight;
        uv.setXY(i,(row+col)%2?1-u:u,row%2?1-v:v);
      }
      const tile=new THREE.Mesh(geometry,tiles[(row*3+col)%tiles.length]);
      tile.receiveShadow=true;
      tile.rotation.y=Math.PI/2;
      tile.position.set(face,(bottom+upper)/2,(left+right)/2);
      shell.add(tile);
    }
  }

  const outlet = mat(0xeceae4,.48);
  const fittingsZ=(start+end)/2;
  box(.010,.081,.145,face+.006,.495,fittingsZ,outlet,shell,false);
  for(const z of [-.045,0,.045]){
    box(.003,.034,.032,face+.012,.495,fittingsZ+z,grout,shell,false);
    for(const pin of [-.007,.007]){
      box(.001,.005,.004,face+.014,.496,fittingsZ+z+pin,M.charcoal,shell,false);
    }
  }
  box(.022,.125,.195,face+.012,1.50,end-.4,outlet,shell,false);
  box(.004,.077,.128,face+.025,1.516,end-.41,M.charcoal,shell,false);
  box(.005,.008,.018,face+.026,1.46,end-.403,grout,shell,false);

  const tvW=isB?1.40:1.54, tvZ=fittingsZ;
  const bezel=mat(0x111218,.33);
  box(.045,tvW*.565,tvW,face+.028,1.28,tvZ,bezel,furniture,false);
  const screenMap=interiorTextures.get('living-tv',()=>{
    const screenCanvas=document.createElement('canvas');
    screenCanvas.width=512;screenCanvas.height=288;
    const sc=screenCanvas.getContext('2d');
    const gradient=sc.createLinearGradient(0,0,512,288);
    gradient.addColorStop(0,'#24282d');gradient.addColorStop(.31,'#15171c');gradient.addColorStop(.68,'#0c1015');gradient.addColorStop(1,'#1a1d22');
    sc.fillStyle=gradient;sc.fillRect(0,0,512,288);
    sc.fillStyle='rgba(197,216,231,.045)';sc.fillRect(54,0,52,288);sc.fillRect(116,0,8,288);
    const screenMap=new THREE.CanvasTexture(screenCanvas);
    screenMap.colorSpace=THREE.SRGBColorSpace;
    return screenMap;
  });
  const screenMaterial=photo
    ? new THREE.MeshPhysicalMaterial({color:0x27292d,roughness:.16,metalness:.34,clearcoat:1,clearcoatRoughness:.09,map:screenMap})
    : new THREE.MeshBasicMaterial({map:screenMap,toneMapped:false});
  const screen=new THREE.Mesh(new THREE.PlaneGeometry(tvW-.014,tvW*.565-.014),screenMaterial);
  if(photo){
    screen.userData.noPhotoBatch=true;
  }
  screen.position.set(face+.053,1.28,tvZ);
  screen.rotation.y=Math.PI/2;
  furniture.add(screen);

}

// Ceiling fittings share the slab's coordinates, independent of the furniture scale.
export function addLivingCeiling({THREE,box,cylinder,mat,ceiling,options,tx:trayX,tz:trayZ,tw:trayWidth,td:trayDepth,photo,interiorTextures}){
  const white=mat(photo?0xf5f1eb:0xf1f0ec,.62);
  function light(x,y,z,color,intensity,range) {
    const glow=new THREE.PointLight(color,intensity,range,1.8);
    glow.position.set(x,y,z);
    ceiling.add(glow);
  }
  if(options.lighting==='direct'){
    const lens=new THREE.MeshStandardMaterial({color:0xffffff,emissive:0xfff9ec,emissiveIntensity:2.6});
    const trim=mat(0xc1c2c1,.35,.3);
    box(.59,.019,.95,trayX,2.29,trayZ,trim,ceiling,false);
    box(.62,.038,.99,trayX,2.265,trayZ,white,ceiling,false);
    for(const z of [trayZ-.32,trayZ,trayZ+.32]){
      box(.586,.017,.304,trayX,2.239,z,lens,ceiling,false);
    }
    light(trayX,2.14,trayZ,0xfff6e8,photo?1.75:2.45,4.3);
    return {fan:null};
  }

  const led = new THREE.MeshStandardMaterial({color:0xffe2b0,emissive:0xffc16b,emissiveIntensity:2.3});
  const washMap=interiorTextures.get('living-cove',()=>{
    const washCanvas=document.createElement('canvas');
    washCanvas.width=256;washCanvas.height=64;
    const wash=washCanvas.getContext('2d');
    const washGradient=wash.createLinearGradient(0,0,0,64);
    washGradient.addColorStop(0,'rgba(255,208,138,.59)');
    washGradient.addColorStop(.23,'rgba(255,204,133,.24)');
    washGradient.addColorStop(1,'rgba(255,198,110,0)');
    wash.fillStyle=washGradient;
    wash.fillRect(0,0,256,64);
    const washMap=new THREE.CanvasTexture(washCanvas);
    washMap.colorSpace=THREE.SRGBColorSpace;
    return washMap;
  });
  const washMat=new THREE.MeshBasicMaterial({map:washMap,transparent:true,depthWrite:false,toneMapped:false});
  function coveEdge(length,x,z,rotation) {
    const edge = new THREE.Group();
    edge.position.set(x,0,z);edge.rotation.y=rotation;ceiling.add(edge);
    box(length,.031,.096,0,2.311,-.026,white,edge,false);
    box(length,.015,.022,0,2.33,-.07,led,edge,false);
    const glow=new THREE.Mesh(new THREE.PlaneGeometry(length,.305),washMat);
    glow.rotation.x=Math.PI/2;
    glow.position.set(0,2.397,-.154);
    edge.add(glow);
  }
  coveEdge(trayWidth,trayX,trayZ+trayDepth/2,0);
  coveEdge(trayWidth,trayX,trayZ-trayDepth/2,Math.PI);
  coveEdge(trayDepth-.15,trayX+trayWidth/2,trayZ,Math.PI/2);
  coveEdge(trayDepth-.15,trayX-trayWidth/2,trayZ,-Math.PI/2);

  const spotFace=new THREE.MeshStandardMaterial({color:0xfff6df,emissive:0xffe4b6,emissiveIntensity:1.75});
  for(const side of [-1,1]){
    const x=trayX+side*(trayWidth/2+.24);
    for(const z of [trayZ-.74,trayZ+.74]){
      cylinder(.048,.048,.012,x,2.296,z,white,ceiling);
      cylinder(.035,.035,.004,x,2.288,z,spotFace,ceiling);
      light(x-side*.42,2.17,z,0xffdda5,.50,2.8);
    }
  }
  if(photo){
    const detail=mat(0x474541,.46,.21);
    const grilleZ=trayZ-trayDepth/2-.118;
    box(1.18,.026,.182,trayX,2.279,grilleZ,white,ceiling,false);
    box(1.035,.004,.062,trayX,2.264,grilleZ+.037,detail,ceiling,false);
    for(let i=0;i<5;i++)box(1.046,.003,.002,trayX,2.265,grilleZ-.052+i*.012,detail,ceiling,false);
    const bezel=mat(0xc8c5bf,.56,.18);
    for(const dx of [-.83,.83])for(const dz of [-.74,.74])for(const pair of [-.057,.057]){
      cylinder(.038,.038,.007,trayX+dx+pair,2.396,trayZ+dz,bezel,ceiling);
      cylinder(.032,.033,.004,trayX+dx+pair,2.389,trayZ+dz,spotFace,ceiling);
    }
  }
  if(!options.fanInstalled)return {fan:null};

  const coolWhite=mat(photo?0xece9e2:0xe4e7e5,.56);
  const lower=mat(photo?0xcfcac0:0xc0c6c5,.57);
  cylinder(.083,.054,.18,trayX,2.310,trayZ,white,ceiling);
  cylinder(.105,.094,.073,trayX,2.188,trayZ,coolWhite,ceiling);
  cylinder(.078,.070,.017,trayX,2.145,trayZ,lower,ceiling);
  const blade=new THREE.Shape();
  blade.moveTo(.077,-.037);
  blade.bezierCurveTo(.239,-.043,.480,-.093,.596,-.049);
  blade.bezierCurveTo(.700,-.01,.716,.092,.616,.127);
  blade.bezierCurveTo(.479,.166,.213,.095,.071,.040);
  blade.closePath();
  const bladeGeometry=new THREE.ExtrudeGeometry(blade,{depth:.012,bevelEnabled:true,bevelSize:.004,bevelThickness:.004,bevelSegments:2,steps:1,curveSegments:12});
  const fan=new THREE.Group();
  fan.position.set(trayX,2.187,trayZ);
  ceiling.add(fan);
  for(let i=0;i<3;i++){
    const arm=new THREE.Group();
    arm.rotation.y=.35+i*Math.PI*2/3;
    fan.add(arm);
    const mesh=new THREE.Mesh(bladeGeometry,coolWhite);
    mesh.rotation.x=Math.PI/2;
    arm.add(mesh);
  }

  return {fan};
}

import {configureTerrain} from './landscape.js';
export {configureTerrain};
import { addEntry } from './entry.js';
import {finishFor} from './fridge-finish.js';
import { addKitchen } from './kitchen.js';
import { displayFurniture } from './decor.js';
import { buildUnit } from './shell.js';
import { addBaths } from './baths.js';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { finishPhotoMaterials } from './photo-materials.js';
import { setupPhotoLighting, createFixtureLighting } from './photo-lighting.js';
import { batchPhotoBoxes } from './photo-batching.js';
import { mountPhotoStick } from './photo-stick.js';
import { geometryCache, useInteriorTextures, isSharedInteriorTexture } from './interior-resources.js';
import {createInteriorSession,disposeScene} from './interior-session.js';
export {createInteriorSession};

const clamp = THREE.MathUtils.clamp;

// Perf marks for photo-entry loading (target: first frame within 2s).
export function perfMark(name) {
  const perf = window.__wolamPerf ??= {marks: {}, start: performance.now()};
  perf.marks[name] = Math.round((performance.now() - perf.start) * 10) / 10;
  return perf.marks[name];
}
const PALETTE = {walls:0xf2f0ec, warm:0xf8f3e9, white:0xfffaf0, linen:0xd5c6ab, walnut:0x795742, oak:0xb88f60, taupe:0xa68e77, green:0x546749, charcoal:0x37352f, brass:0xb39460, tile:0xc6bfb3, blue:0xc3ccd4};

export function createInterior(container, settings={}, session){
  const ownsSession=!session;
  session??=createInteriorSession(container,settings);
  try {
    const generator=buildInteriorGenerator(container,settings,session,ownsSession);
    let step=generator.next();
    while(!step.done)step=generator.next();
    return step.value;
  }catch(error){
    session.dispose();
    throw error;
  }
}

// Async entry path: the same generator build, but each stage yield lets
// the caller paint a loading percentage before the next blocking chunk.
// Cancellation (token.cancelled or shouldCancel()) abandons the partial
// scene and resolves null instead of returning a model.
export async function createInteriorAsync(container, settings={}, session, hooks={}){
  if(session&&!session.renderer&&(session.onStage||session.shouldCancel||session.afterPaint||session.token||session.cancelToken)){
    hooks=session;session=undefined;
  }
  const ownsSession=!session;
  session??=createInteriorSession(container,settings);
  const cancelled=()=>Boolean(hooks.token?.cancelled||hooks.cancelToken?.cancelled||hooks.shouldCancel?.());
  const afterPaint=hooks.afterPaint||(()=>new Promise(resolve=>{
    if(document.hidden){resolve();return}
    let frames=0;const fallback=setTimeout(resolve,100);
    const tick=()=>{if(++frames>=2){clearTimeout(fallback);resolve()}else requestAnimationFrame(tick)};
    requestAnimationFrame(tick);
  }));
  const generator=buildInteriorGenerator(container,settings,session,ownsSession);
  try{
    let step=generator.next();
    while(!step.done){
      const stage=step.value;
      perfMark(`${settings.photo?'photo':'basic'}-stage-${stage}`);
      await hooks.onStage?.(stage);
      if(cancelled())throw Object.assign(new Error('interior build cancelled'),{cancelled:true});
      await afterPaint();
      if(cancelled())throw Object.assign(new Error('interior build cancelled'),{cancelled:true});
      step=generator.next();
    }
    return step.value;
  }catch(error){
    try{generator.return()}catch{}
    if(error?.cancelled){
      if(ownsSession)session.dispose();else session.releaseScene();
      return null;
    }
    session.dispose();
    throw error;
  }
}

function* buildInteriorGenerator(container, {type, dong, floor, ho, options, mirrored=false, onRoomChange, photo=false, quality=2, onPerformance, motion=true, lowerRoad=false, initialFurniture=true, initialFan=false, initialNight=false, initialSun=null, initialRoom='거실'}, session, ownsSession) {
  perfMark(photo ? 'photo-build-start' : 'build-start');
  let photoQuality = quality === 0 || quality === 1 ? quality : 2;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xd4e2eb);
  scene.fog = new THREE.Fog(0xe1e9ed, 55, 240);
  const camera = new THREE.PerspectiveCamera(66, 1, .045, 3500);
  const {renderer,canvas,sun}=session;
  session.setMode(photo);
  const furniture = new THREE.Group(), shell = new THREE.Group(), ceiling = new THREE.Group(), outdoors = new THREE.Group();
  scene.add(shell, furniture, ceiling, outdoors);
  const interiorTextures = useInteriorTextures(renderer);
  const cleanups=[];
  session.attachScene(()=>{
    for(const cleanup of cleanups)cleanup();
    scene.remove(outdoors,sun,sun.target);
    scene.environment=null;
    const release=disposeScene(scene,isSharedInteriorTexture);
    return ()=>{
      release();
      interiorTextures.dispose();
    };
  });
  const obstacles = [];
  const floors = [];
  const mat = (color, roughness=.82, metalness=0) => new THREE.MeshStandardMaterial({color, roughness, metalness});
  const materials = Object.fromEntries(Object.entries(PALETTE).map(([key, value])=>[key,mat(value)]));
  const M=materials;
  const initialFinish=finishFor(options?.fridgeFinish);
  M.appliance=mat(initialFinish.color,.34,initialFinish.metal);
  M.brass.metalness = .68;
  M.brass.roughness = .30;
  const texture = (kind) => interiorTextures.get(kind, () => {
    const size=kind==='wood'?512:256; const cvs=document.createElement('canvas'); cvs.width=cvs.height=size; const scale=size/512;
    const c=cvs.getContext('2d'); c.scale(scale,scale);
    let seed=979;
    const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    c.fillStyle=kind==='wood'?'#e6e2db':kind==='rug'?'#d9cfbc':kind==='linen'?'#e9e4d8':'#ddd6c9'; c.fillRect(0,0,512,512);
    for(let i=0;i<3800;i++){
      const x=random()*512,y=random()*512;
      c.globalAlpha=random()*(kind==='rug'?.40:kind==='linen'?.26:.12);
      c.fillStyle=random()<.5?'#533c26':'#fff7e4';
      c.fillRect(x,y,kind==='wood'?random()*125+2:random()*4+1,kind==='wood'?.6:random()*3+1);
    }
    c.globalAlpha=1;
    if(kind==='linen'){
      for(let px=0;px<512;px+=3){
        c.fillStyle='rgba(105,81,59,.13)';c.fillRect(px,0,1,512);
        c.fillStyle='rgba(253,249,237,.19)';c.fillRect(0,px,512,1);
      }
    }
    if(kind==='wood'){
      for(let r=0;r<6;r++){
        const shade=random()>.5?'#8d6e4f':'#fce6c3';
        c.fillStyle=shade; c.globalAlpha=.053; c.fillRect(0,r*85.33,512,85.33);
        c.globalAlpha=.27; c.fillStyle='#7a6d60';c.fillRect(0,r*85.33,512,1.2);
        c.fillRect((r*137)%512,r*85.33,1.8,85.33);
      }
    }
    const map=new THREE.CanvasTexture(cvs);
    map.colorSpace=THREE.SRGBColorSpace; map.wrapS=map.wrapT=THREE.RepeatWrapping; map.anisotropy=8;
    map.repeat.set(kind==='wood'?3:2,kind==='wood'?8:2);
    return map;
  });
  M.floor=mat(0xfcfbf7);
  if(!photo){
    M.floor.map=texture('wood');
    M.rug=mat(0xe9e0d0); M.rug.map=texture('rug');
  }
  M.linen.map=texture('linen');M.linen.roughness=.97;
  M.stone=mat(0xe1dbd3); M.stone.map=texture('stone');
  M.glass=new THREE.MeshPhysicalMaterial({color:0xb9d3de,transparent:true,opacity:.16,roughness:.08,metalness:.08,depthWrite:false,side:THREE.DoubleSide});
  M.mirror=new THREE.MeshStandardMaterial({color:0xb9c9cc,roughness:.16,metalness:.38});
  M.light = new THREE.MeshStandardMaterial({color:0xfff8e1,emissive:0xffe1a3,emissiveIntensity:.65});
  if(photo)finishPhotoMaterials(M,renderer,interiorTextures);
  const boxGeometry=geometryCache((w,h,d)=>new THREE.BoxGeometry(w,h,d));
  const roundedGeometry=geometryCache((w,h,d,segments,radius)=>new RoundedBoxGeometry(w,h,d,segments,radius));
  const cylinderGeometry=geometryCache((rt,rb,h)=>new THREE.CylinderGeometry(rt,rb,h,24));
  const sphereGeometry=new THREE.SphereGeometry(1,20,14);
  const contactGeometry=geometryCache((w,d)=>new THREE.PlaneGeometry(w,d));
  const box=(w,h,d,x,y,z,material,parent=furniture,shadow=true)=>{
    const obj=new THREE.Mesh(boxGeometry(w,h,d),material);
    obj.position.set(x,y,z); obj.castShadow=shadow; obj.receiveShadow=true; parent.add(obj);
    return obj;
  };
  const upholstered=(w,h,d,x,y,z,material,radius=.065)=>{
    const obj=new THREE.Mesh(roundedGeometry(w,h,d,2,radius),material);
    obj.position.set(x,y,z);obj.castShadow=true;obj.receiveShadow=true;furniture.add(obj);return obj;
  };
  const sphere=(x,y,z,sx,sy,sz,material,parent=furniture)=>{
    const obj=new THREE.Mesh(sphereGeometry,material);obj.position.set(x,y,z);obj.scale.set(sx,sy,sz);obj.castShadow=true;obj.receiveShadow=true;parent.add(obj);return obj;
  };
  const cylinder=(rt,rb,h,x,y,z,material,parent=furniture)=>{
    const obj=new THREE.Mesh(cylinderGeometry(rt,rb,h),material);
    obj.position.set(x,y,z);obj.castShadow=true;obj.receiveShadow=true;parent.add(obj);return obj;
  };
  const blocker=(x,z,w,d,movable=false)=>obstacles.push({x,z,w,d,movable});
  const sharedLeaf=mat(0x69764d), sharedCurtain=mat(0xeee7da);
  const sharedTones=[mat(0xbd9474),mat(0xa8a68a),mat(0x686d5e)];
  const plant=(x,z,s=1)=>{
    const p=new THREE.Group();p.position.set(x,0,z);p.scale.setScalar(s);furniture.add(p);
    cylinder(.17,.135,.27,0,.135,0,M.stone,p);cylinder(.151,.151,.016,0,.258,0,M.walnut,p);
    for(let i=0;i<9;i++){
      const a=i*2.4, t=.35+(i%5)*.108;
      const origin=new THREE.Vector3(Math.cos(a)*.032,.24,Math.sin(a)*.032);
      const end=new THREE.Vector3(Math.cos(a)*t*.28,.27+t,Math.sin(a)*t*.28);
      const delta=end.clone().sub(origin);
      const middle=origin.clone().lerp(end,.5);
      const stem=cylinder(.003,.006,delta.length(),middle.x,middle.y,middle.z,M.green,p);
      stem.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());
      const leaf=sphere(end.x, end.y+.057, end.z,.068,.116,.017,i%3===0?sharedLeaf:M.green,p);
      leaf.rotation.set(Math.cos(a)*.53,a,Math.sin(a)*.67);
    }
  };
  const curtain=(x,z,w,h=2.4)=>{
    const light=sharedCurtain;
    for(let k=0;k<w/.064;k++){
      const drape=cylinder(.044,.049,h,x+k*.064,h/2+.06,z+(k%2)*.024,light);
      drape.scale.z=.64;drape.userData.hideInOverview=true;
    }
  };
  const artwork=(x,y,z,w,h,rotation=0,pattern=0)=>{
    const p=new THREE.Group();p.position.set(x,y,z);p.rotation.y=rotation;p.userData.hideInOverview=true;furniture.add(p);
    box(w,h,.036,0,0,0,M.walnut,p);
    box(w-.042,h-.043,.007,0,0,.021,M.white,p);
    const tones=sharedTones;
    for(let i=0;i<4;i++){
      const blob=sphere(Math.sin(i*1.6+pattern)*w*.23,Math.cos(i*1.7)*h*.217,.029,w*(.12+i*.013),h*(.075+i*.016),.004,tones[(i+pattern)%3],p);
      blob.rotation.z=i*1.35;
    }
  };
  const isB = String(type).includes('55B');
  const accessible = String(type).includes('55A-H');
  const variant = String(type).endsWith('2');

  options??={lighting:'indirect',fanInstalled:true,kitchen:accessible?'basic':'upgrade',island:!accessible,wardrobe:accessible?'none':'vanity',dressing:!accessible,builtIn:!accessible,dishwasher:!accessible};
  const ctx={THREE,box,cylinder,sphere,upholstered,roundedGeometry,interiorTextures,mat,M,ceiling,furniture,shell,blocker,isB,variant,accessible,plant,artwork,curtain,floors,options,photo,quality:photoQuality,mirrored};
  Object.assign(ctx,buildUnit(ctx));
  const {width,depth,footprint,baths}=ctx;
  const L=-width/2,R=width/2,frontZ=-depth/2,rearZ=depth/2;
  const sign=mirrored?-1:1;
  const X=x=>sign*(x-width/2), Z=z=>depth/2-z;
  const roomView=(name,x,z,tx,ty,tz,fov=76,height=1.53)=>({name,px:X(x),pz:Z(z),look:[X(tx),ty,Z(tz)],height,fov});
  const [b1,b2]=baths;
  const p=ctx.pantry, corridor=p.corridor;
  const merged=Boolean(options.merged);
  const rooms3D=[
    // Same living-room viewpoint in both modes so the room does not
    // appear to change size when switching photorealistic/3D.
    isB?roomView('거실',10.42,3.93,ctx.tx+.55,1.18,1.05,76):roomView('거실',ctx.tx-.45,4.34,ctx.tx+.55,1.18,1.05,76), // outside both modes' blocker union: no nearestOpen shift
    isB?roomView('주방',11.60,3.12,13.27,1.20,5.02,82):roomView('주방',5.75,3.52,5.17,1.09,7.84,65,1.44),
    isB ? roomView('냉장고장',11.83,3.68,options.fridgeStorage?11.94:11.36,1.15,5.57,78,1.36)
      : roomView('냉장고장',6.10,6.22,4.13,1.13,options.fridgeStorage?6.20:5.56,78,1.36),
    roomView('침실1',1.08,3.35,2.05,.91,1.6,73),
    ...(merged ? [
      isB ? roomView('침실2',7.93,3.08,6.06,1.06,1.46,80,1.46)
        : roomView('침실2',7.94,3.08,9.87,1.06,1.45,80,1.46),
    ] : [
      isB ? roomView('침실2',5.04,2.50,4.96,1.06,1.15,77,1.47) : roomView('침실2',7.92,3.07,8.85,1.03,1.19,76),
      isB ? roomView('침실3',7.94,3.03,7.32,1.01,1.14,80) : roomView('침실3',10.32,2.76,11.19,1.04,1.29,77,1.47),
    ]),
    isB?roomView('현관',5.385,3.72,5.385,1.02,5.92,84,1.40):roomView('현관',9.86,3.75,9.86,1.02,5.82,84,1.40),
    isB?roomView('욕실1',b1.door,b1.z0+.10,7.96,1,6.03,86,1.41)
      :roomView('욕실1',11.22,b1.door,12.22,.99,4.77,84,1.4),
    isB?roomView('발코니',13.09,1.59,14.06,1,.88,86,1.39):roomView('발코니',7.24,6.50,8.62,.88,7.15,84,1.44),
    roomView('드레스룸',1.14,4.02,.78,1.15,5.89,81),
    accessible?roomView('욕실2',b2.x0+.10,b2.door,3,1.08,5.27,85,1.45)
      :roomView('욕실2',b2.door,b2.z0+.105,b2.x1-.43,1,b2.z1-.31,83,1.39),
    ...(corridor?[roomView('복도 팬트리',corridor.center,corridor.face-.72,corridor.center,1.05,corridor.rear,84,1.31)]:[]),
    ...(!p.large?[roomView('현관 팬트리',p.face+p.dir*.68,p.center,p.face-p.dir*1.05,1.05,p.center-.04,84,1.31)]:[]),
    isB?roomView('실외기실',13.11,5.79,14.06,.83,6.51,85,1.39):roomView('실외기실',.80,6.90,1.66,.84,7.76,85,1.37),
  ];
  const fittings=new THREE.Group();scene.add(fittings);
  const {fan}=displayFurniture(ctx,obstacles,fittings);
  for(const fn of [addKitchen,addEntry,addBaths]){
    const from=furniture.children.length;
    fn(ctx);
    const fixed=furniture.children.slice(from).filter(part=>!part.userData.loose);
    if(fixed.length)fittings.add(...fixed);
  }
  for(const [x,z] of isB?[[4,4],[7.8,4],[5.4,5.08],[13.15,1.1]]:[[7.3,4.02],[10.29,4.05],[9.87,5.2],[7.6,7.02]]){
    cylinder(.072,.072,.03,x,2.276,z,M.light,ceiling);
  }
  // Contact shadows underneath the furniture and along low walls.
  const shadeMap=interiorTextures.get('furniture-shadow',()=>{
    const size=64, data=new Uint8Array(size*size*4);
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const dx=Math.abs(x/(size-1)-.5)*2, dy=Math.abs(y/(size-1)-.5)*2;
      const edge=Math.max(dx,dy);
      const alpha=Math.max(0,Math.min(1,(1-edge)/.45));
      const i=(y*size+x)*4;
      data[i]=0x34;data[i+1]=0x26;data[i+2]=0x18;data[i+3]=Math.round(255*alpha*alpha*(3-2*alpha));
    }
    const map=new THREE.DataTexture(data,size,size);
    map.magFilter=THREE.LinearFilter;map.minFilter=THREE.LinearFilter;
    map.colorSpace=THREE.SRGBColorSpace;map.needsUpdate=true;
    return map;
  });
  const shadeMat=new THREE.MeshBasicMaterial({map:shadeMap,transparent:true,opacity:photo?.19:.24,depthWrite:false});
  for(const o of obstacles){
    if(o.w<.19||o.d<.19)continue;
    const plane=new THREE.Mesh(contactGeometry(o.w*1.35+.12,o.d*1.35+.12),shadeMat);
    plane.position.set(o.x,.023,o.z);plane.rotation.x=-Math.PI/2;
    (o.movable?furniture:fittings).add(plane);
  }
  let spin=false; furniture.visible=Boolean(initialFurniture);

  for(const group of [shell,fittings,furniture,ceiling]){
    group.position.set(X(0),0,depth/2);group.scale.set(sign,1,-1);
  }
  for(const obj of obstacles){obj.x=X(obj.x);obj.z=Z(obj.z)}
  if(photo)batchPhotoBoxes([fittings,furniture,ceiling],M.mirror,floors);
  for(const get of [boxGeometry,roundedGeometry,cylinderGeometry,contactGeometry])get.clear();
  yield 'geometry';
  // Photo resources are initialized synchronously before the first frame
  // so the entry frame already has the final environment, AO renderer,
  // irradiance lighting and fixtures (no dark-to-bright stage change).
  const renderSize=new THREE.Vector2();
  const ahead=new THREE.Vector3();
  const photoCtx={...ctx,apertures:ctx.apertures||ctx.windows};
  let environment, photoRenderer, photoLighting, fixtures;
  if(photo){
    environment=session.getPhotoEnvironment();
    perfMark('photo-env-ready');
    photoRenderer=session.getPhotoRenderer();
    perfMark('photo-renderer-ready');
    yield 'env';
    photoLighting=setupPhotoLighting(scene,environment,photoCtx,sign,[shell,fittings,furniture,ceiling]);
    fixtures=createFixtureLighting(scene,[fittings,furniture,ceiling]);
    perfMark('photo-lighting-ready');
    yield 'lighting';
  }
  // Resolves after the first rendered frame (or on context loss/dispose)
  // so callers can keep the loading indicator up until the scene is visible.
  let settleReady;
  // Resolves true only when a first frame actually rendered; false on
  // first-render exception, context loss or dispose before that.
  const ready=new Promise(resolve=>{settleReady=resolve;});
  let readySettled=false;
  const settleFirstFrame=(rendered=false)=>{
    if(readySettled)return;
    readySettled=true;
    settleReady(Boolean(rendered));
  };
  const windowCenters=(ctx.apertures||[]).map(({a,b,f,v,pane})=>({
    x:X(v?f:(a+b)/2),z:Z(v?(a+b)/2:f),halfWidth:(b-a)/2,pane
  }));
  if(mirrored)ctx.windows=ctx.windows.map(q=>({...q,a:width-q.b,b:width-q.a}));
  const {site,world,paintSky}=session.getWorld(dong,floor,ho,lowerRoad,photo);
  outdoors.add(world);
  site.updateTraffic(0);
  const roomWindows={
    거실:['living'], 주방:['kitchen','living'], 냉장고장:['kitchen','living'],
    침실1:['bed1'], 침실2:merged?['bed2','bed3']:['bed2'], 침실3:['bed3'],
    발코니:['balcony','utility'], 실외기실:['utility'], 드레스룸:['utility'],
  };
  const trafficInterval=window.matchMedia('(pointer: coarse)').matches?100:83;
  let trafficElapsed=0, trafficStart=performance.now(), nextTrafficCheck=0;
  const solar=session.getSolar(ctx);
  scene.fog.near=40;scene.fog.far=2760;
  const hemisphere=new THREE.HemisphereLight(0xeaf6ff,0xd9d2c9,2.18);
  scene.add(hemisphere);
  session.setShadowSize(photo?[1024,1536,2048][photoQuality]:2048);
  sun.shadow.normalBias=photo?.010:.011;sun.shadow.bias=photo?-.000016:-.000015;
  scene.add(sun,sun.target);
  const fill=new THREE.DirectionalLight(0xffffff,.42);fill.position.set(-3,4,5);scene.add(fill);
  perfMark(photo?'photo-world-ready':'world-ready');
  yield 'world';
  const pos = new THREE.Vector3();
  const desired = new THREE.Vector3();
  let activeRoom=rooms3D[0], overview=false, orbit=-.29, tilt=.85, distance=17.6;
  let yaw=0, pitch=-.065, targetYaw=0, targetPitch=-.065, targetFov=66;
  let lastTime=performance.now(), disposed=false, animation, dirty=true, hasRendered=false;
  let photoBuffersInUse=photo, releasePhotoBuffersFrame;
  const keys=new Set();
  const stick=new THREE.Vector2();
  const moveStick=photo?mountPhotoStick(container,{onMove:(x,y)=>{
    stick.set(x,y).clampLength(0,1);dirty=true;
  }}):null;
  cleanups.push(()=>moveStick?.dispose());
  const pointer=new THREE.Vector2();
  const ray=new THREE.Raycaster();
  let drag;
  const trackedTouches=new Map();
  let pinchDistance=0;
  let travel=[];
  let measuredFrames=0, measuredStart=0, lastRender=0, measured=false;
  let run;
  const lightWhite = new THREE.Color(0xfff0d8);
  const overhead = new THREE.Color(0xf1f5ff), bounce = new THREE.Color(0xded4c5);
  const artificial = new THREE.Color(0xffd6a1);
  const sky = new THREE.Color();
  const dusk = new THREE.Color(0xf0ba87), blue = new THREE.Color(0xd4e2eb);

  camera.rotation.order='YXZ';

  const resize=()=>{
    const w=container.clientWidth||640,h=container.clientHeight||410;
    if(photo){
      const maxDpr=[1,1.55,2.25][photoQuality], pixels=[730000,1100000,1650000][photoQuality];
      const ratio=Math.min(window.devicePixelRatio,maxDpr,Math.sqrt(pixels/(w*h)));
      if(ratio!==renderer.getPixelRatio())renderer.setPixelRatio(ratio);
    }
    camera.aspect=w/h;camera.updateProjectionMatrix();
    renderer.getSize(renderSize);
    if(renderSize.x!==w||renderSize.y!==h)renderer.setSize(w,h,false);
    dirty=true;
  };
  const observer=new ResizeObserver(resize);
  cleanups.push(()=>observer.disconnect());
  observer.observe(container);resize();
  session.onRestore(()=>{hasRendered=false;resize();});

  const isWalkable=(x,z)=>{
    if(x<L+.16||x>R-.16||z<frontZ+.18||z>rearZ-.15)return false;
    if(!footprint.some(([a,b,l,r])=>x*sign>=a-width/2&&x*sign<=b-width/2&&z<=Z(l)&&z>=Z(r)))return false;
    return !obstacles.some(o=>(furniture.visible||!o.movable)&&Math.abs(x-o.x)<o.w/2+.125&&Math.abs(z-o.z)<o.d/2+.125);
  };
  const nearestOpen=(x,z)=>{
    if(isWalkable(x,z))return [x,z];
    for(let r=.10;r<1;r+=.10)for(let i=0;i<18;i++){
      const xx=x+Math.cos(i*Math.PI/9)*r,zz=z+Math.sin(i*Math.PI/9)*r;
      if(isWalkable(xx,zz))return [xx,zz];
    }
    return [x,z];
  };
  const moveBy=(dx,dz)=>{
    if(isWalkable(desired.x+dx,desired.z))desired.x+=dx;
    if(isWalkable(desired.x,desired.z+dz))desired.z+=dz;
  };
  const routes=(x,z)=>{
    const spacing=.16;
    const cell=(x,z)=>[Math.round((x-L)/spacing),Math.round((z-frontZ)/spacing)];
    const world=([x,z])=>[L+x*spacing,frontZ+z*spacing];
    const start=cell(desired.x,desired.z);
    const queue=[start];
    const connected=new Map([[start.join(','),null]]);
    for(let i=0;i<queue.length;i++){
      const current=queue[i];
      const [cx,cz]=world(current);
      if(Math.hypot(cx-x,cz-z)<spacing*1.12){
        const route=[current];
        let previous=current;
        while((previous=connected.get(previous.join(','))))route.unshift(previous);
        return route.slice(1).map(world);
      }
      for(const [dx,dz] of [[0,1],[0,-1],[1,0],[-1,0]]){
        const next=[current[0]+dx,current[1]+dz],key=next.join(',');
        if(connected.has(key)||!isWalkable(...world(next)))continue;
        queue.push(next);connected.set(key,current);
      }
    }
    return [];
  };
  const findRoom=room=>rooms3D.find(r=>r.name.replace(/\s/g,'')===String(room).replace(/\s/g,''));
  const jump=(room,instant=false)=>{
    const target=findRoom(room)||
      (merged&&String(room).replace(/\s/g,'')==='침실3'?findRoom('침실2'):rooms3D[0]);
    activeRoom=target; travel=[];dirty=true;
    const [x,z]=nearestOpen(target.px,target.pz);
    const height=target.height??1.55;
    desired.set(x,height,z);
    pos.copy(desired);
    const [tx,ty,tz]=target.look;
    yaw=targetYaw=Math.atan2(x-tx,z-tz);
    pitch=targetPitch=Math.atan2(ty-height,Math.hypot(tx-x,tz-z));
    targetFov=target.fov??66;camera.fov=targetFov;camera.updateProjectionMatrix();
    if(instant)camera.position.copy(pos);
    onRoomChange?.(target.name);
  };
  const zoom=(factor)=>{
    dirty=true;
    if(overview)distance=clamp(distance*factor,7.1,32);
    else targetFov=clamp(targetFov*factor,24,86);
  };
  const setOverview=(value)=>{
    overview=Boolean(value);dirty=true;
    moveStick?.setOverview(overview);
    renderer.shadowMap.needsUpdate=true;
    ceiling.visible=!overview;
    outdoors.visible=!overview;
    renderer.clippingPlanes=overview?[new THREE.Plane(new THREE.Vector3(0,-1,0),1.12)]:[];
    for(const group of [furniture,fittings])group.traverse(o=>{if(o.userData.hideInOverview)o.visible=!overview;});
    shell.traverse(o=>{
      if(o.userData.hideInOverview){o.visible=!overview;return;}
      if(!o.isMesh)return;
      const h=o.geometry.parameters?.height;
      if(o.userData.wall){o.scale.y=overview?.46:1;o.position.y=overview?.452:1.10;}
      else if(o.material===M.glass||o.position.y>1.35)o.visible=!overview;
    });
    if(overview)scene.background.set(0xe3d9ca);else scene.background.copy(scene.fog.color);
    illuminate();
  };

  let night=Boolean(initialNight),lastSun=solar('2026-10-15',720);
  if(initialSun){
    const [date,minutes,include=true,aperture='front']=initialSun;
    site.future.visible=include;
    lastSun=solar(date,minutes,include,aperture);
  }
  function illuminate(){
    const {dx,dy,dz,altitude,percent}=lastSun;
    const dark=night||altitude<0;
    const day=night?0:clamp((altitude+6)/25,0,1);
    const warmth=clamp(altitude/32,0,1);
    sun.position.set(dx*560,dy*560+1,dz*560);
    sun.target.position.set(0,1,0);
    sun.intensity=dark||lastSun.screened?0:1.4+Math.sqrt(dy)*2.55;
    sun.color.set(0xffac5e).lerp(new THREE.Color(0xfff0d5),warmth);
    hemisphere.intensity=.77+day*(.99+percent*.0048);
    fill.intensity=1.13-day*.78;
    fill.color.set(0xffca8c).lerp(new THREE.Color(0xffffff),day);
    M.light.emissiveIntensity=dark?3:.65;
    if(photo){
      sun.intensity = dark || lastSun.screened ? 0 : .99 + Math.sqrt(Math.max(dy,0))*1.76;
      sun.color.set(0xffb16d).lerp(lightWhite,warmth);
      hemisphere.color.copy(artificial).lerp(overhead,day);
      hemisphere.groundColor.copy(bounce);
      hemisphere.intensity = overview ? 1.95 : .63 + day * .22;
      fill.intensity = overview ? .58 : .13 + (1.-day)*.15;
      photoLighting?.illuminate({daylight:day,night:dark,cutaway:overview});
    }
    sky.set(0x253252).lerp(dusk,Math.min(day*3,1)).lerp(blue,day);
    paintSky(sky,day,lastSun);
    scene.fog.color.copy(sky);
    if(!overview)scene.background.copy(sky);
    renderer.shadowMap.needsUpdate=true;dirty=true;
  }
  const setNight=value=>{if(night===Boolean(value))return;night=Boolean(value);illuminate()};
  const setSun=(date,minutes,include=true,aperture='front')=>{
    site.future.visible=include;
    lastSun=solar(date,minutes,include,aperture);
    night=false;illuminate();return lastSun;
  };
  function viewLake(){
    if(overview)setOverview(false);
    jump('거실',true);
    const v=lastSun.sight;
    const [x,z]=nearestOpen(v.x,v.z);
    pos.set(x,v.y,z);desired.copy(pos);
    yaw=targetYaw=v.yaw;pitch=targetPitch=v.pitch;
    targetFov=camera.fov=32;camera.updateProjectionMatrix();dirty=true;
  }
  function seesWindow(){
    const panes=roomWindows[activeRoom.name];
    if(!panes||Math.abs(pitch)>.70)return false;
    const fx=-Math.sin(yaw),fz=-Math.cos(yaw);
    const viewWidth=Math.tan(THREE.MathUtils.degToRad(camera.fov/2))*camera.aspect;
    return windowCenters.some(({x,z,halfWidth,pane})=>{
      if(!panes.includes(pane))return false;
      const dx=x-pos.x,dz=z-pos.z,d=Math.hypot(dx,dz);
      const forward=dx*fx+dz*fz;
      const lateral=Math.abs(dx*fz-dz*fx);
      return d<4.3&&forward>d*.25&&lateral<forward*viewWidth+halfWidth;
    });
  }
  illuminate();
  const update=(now)=>{
    if(disposed)return;
    const dt=Math.min((now-lastTime)/1000,.09);
    lastTime=now;
    animation=requestAnimationFrame(update);
    if(session.contextLost){settleFirstFrame(false);return;}
    if(spin&&fan&&!overview){fan.rotation.y+=dt*3.8;dirty=true}
    const portraitAdjustment=clamp((1.15-camera.aspect)*24,0,16);
    const fov=overview?47:Math.min(91,targetFov+portraitAdjustment);
    const lensMoving=Math.abs(camera.fov-fov)>.05;
    const moving=!overview&&(keys.size||stick.lengthSq()||travel.length||pos.distanceToSquared(desired)>.000001||Math.abs(yaw-targetYaw)>.0005||Math.abs(pitch-targetPitch)>.0005);
    const activeFrame=dirty||lensMoving||moving||Boolean(run);
    const trafficEnabled=motion&&site.updateTraffic&&!overview&&!document.hidden;
    const checkTraffic=!activeFrame&&trafficEnabled&&now>=nextTrafficCheck;
    const trafficFrame=checkTraffic&&seesWindow();
    if(checkTraffic)nextTrafficCheck=now+trafficInterval;
    if(!activeFrame){
      if(measuredStart&&now-lastRender>1200){
        if(measured)onPerformance?.({fps:0,frames:0,seconds:0,quality:photoQuality});
        measured=false;measuredFrames=measuredStart=0;
      }
      if(!trafficFrame)return;
    }
    dirty=false;
    if(overview){
      const fit=distance*Math.max(.88,1.17/camera.aspect);
      camera.position.set(Math.sin(orbit)*Math.cos(tilt)*fit,Math.sin(tilt)*fit,Math.cos(orbit)*Math.cos(tilt)*fit);
      camera.lookAt(0,.35,0);
    }else{
      const speed=dt*2.15;
      const lateral=clamp((keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0)+stick.x,-1,1);
      const forward=clamp((keys.has('w')||keys.has('arrowup')?1:0)-(keys.has('s')||keys.has('arrowdown')?1:0)+stick.y,-1,1);
      if(lateral||forward){
        travel=[];
        moveBy((Math.cos(yaw)*lateral-Math.sin(yaw)*forward)*speed,(-Math.sin(yaw)*lateral-Math.cos(yaw)*forward)*speed);
      }
      if(travel.length){
        const [x,z]=travel[0],dx=x-desired.x,dz=z-desired.z,d=Math.hypot(dx,dz);
        if(d<.045)travel.shift();
        else moveBy(dx*Math.min(speed/d,1),dz*Math.min(speed/d,1));
      }
      const smooth=1-Math.exp(-dt*16);
      pos.lerp(desired,smooth);
      yaw+=(targetYaw-yaw)*smooth;pitch+=(targetPitch-pitch)*smooth;
      camera.position.copy(pos);camera.rotation.set(pitch,yaw,0);
      if(travel.length||keys.size||stick.lengthSq()){
        const near=rooms3D.reduce((best,r)=>Math.hypot(r.px-pos.x,r.pz-pos.z)+.10<Math.hypot(best.px-pos.x,best.pz-pos.z)?r:best,activeRoom);
        if(near&&near!==activeRoom){activeRoom=near;onRoomChange?.(near.name);}
      }
    }
    if(lensMoving){camera.fov=fov;camera.updateProjectionMatrix();}
    if(run){
      const elapsed=now-run.start;
      const t=clamp(elapsed/run.duration,0,1), wave=Math.sin(t*Math.PI*2);
      camera.position.copy(run.position);
      camera.position.x+=Math.cos(run.yaw)*.10*wave;
      camera.position.z-=Math.sin(run.yaw)*.10*wave;
      camera.rotation.set(run.pitch+.038*Math.sin(t*Math.PI*4),run.yaw+.42*wave,0);
      run.frames++;
    }
    if(trafficEnabled&&(trafficFrame||(activeFrame&&seesWindow()))){
      site.updateTraffic((trafficElapsed+Math.max(0,now-trafficStart))/1000);
      nextTrafficCheck=now+trafficInterval;
    }
    ctx.positionPantryDoors(pos.x*sign+width/2,depth/2-pos.z,overview);
    try{
    if(photoRenderer){
      renderer.getDrawingBufferSize(renderSize);
      camera.getWorldDirection(ahead).multiplyScalar(1.65).add(camera.position);
      fixtures?.(camera.position,ahead,overview);
      photoRenderer.render(scene,camera,photoQuality,overview);
      if(photoQuality&&!overview)photoBuffersInUse=true;
      else if(photoBuffersInUse&&!releasePhotoBuffersFrame&&!run){
        // Let the first frame through before releasing buffers, and keep them if the view switches back.
        releasePhotoBuffersFrame=requestAnimationFrame(()=>{
          releasePhotoBuffersFrame=undefined;
          if(!run&&(!photoQuality||overview)){
            session.releasePhotoBuffers();
            photoBuffersInUse=false;
          }
        });
      }
    }
    else renderer.render(scene,camera);
    if(!hasRendered){
      perfMark(photo ? 'photo-first-frame' : 'first-frame');
      settleFirstFrame(true);
    }
    }catch(error){
      if(!hasRendered)settleFirstFrame(false);
      throw error;
    }
    hasRendered=true;
    session.releaseRetired();
    if(run&&now-run.start>=run.duration){
      const seconds=(now-run.start)/1000;
      run.resolve({fps:run.frames/seconds,frames:run.frames,seconds,quality:photoQuality});
      if(run.cutaway)setOverview(true);
      run=null;dirty=true;
    }
    if(onPerformance&&activeFrame){
      lastRender=now;
      if(!measuredStart)measuredStart=now;
      const seconds=(now-measuredStart)/1000;
      measuredFrames++;
      if(seconds>=.8){
        onPerformance({fps:(measuredFrames-1)/seconds,frames:measuredFrames-1,seconds,quality:photoQuality});
        measured=true;measuredFrames=1;measuredStart=now;
      }
    }
  };
  const touchDistance=()=>{
    const [first,second]=trackedTouches.values();
    return second?Math.hypot(second.x-first.x,second.y-first.y):0;
  };
  const down=e=>{
    if(e.button!==0)return;
    if(e.pointerType==='touch'){
      trackedTouches.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(trackedTouches.size>1){
        canvas.setPointerCapture(e.pointerId);
        pinchDistance=touchDistance();
        drag=null;
        return;
      }
    }
    canvas.focus({preventScroll:true});
    canvas.setPointerCapture(e.pointerId);
    drag={x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,id:e.pointerId};
    canvas.style.cursor='grabbing';
  };
  const move=e=>{
    if(trackedTouches.has(e.pointerId)){
      trackedTouches.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(trackedTouches.size>1){
        const distance=touchDistance();
        if(pinchDistance>4&&distance>4)zoom(pinchDistance/distance);
        pinchDistance=distance;
        return;
      }
    }
    if(!drag||e.pointerId!==drag.id)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    drag.x=e.clientX;drag.y=e.clientY;dirty=true;
    if(overview){orbit-=dx*.007;tilt=clamp(tilt+dy*.007,.26,1.53);}
    else{targetYaw+=dx*.0045;targetPitch=clamp(targetPitch+dy*.0041,-1.08,1.04);}
  };
  const up=e=>{
    trackedTouches.delete(e.pointerId);
    if(trackedTouches.size<2)pinchDistance=0;
    if(!drag)canvas.style.cursor='grab';
    if(!drag||e.pointerId!==drag.id)return;
    const tapped=e.type==='pointerup'&&Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)<6;
    drag=null;canvas.style.cursor='grab';
    if(!tapped)return;
    const rect=canvas.getBoundingClientRect();
    pointer.set((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);
    ray.setFromCamera(pointer,camera);
    const point=ray.intersectObjects(floors)[0]?.point;
    if(!point)return;
    if(overview){
      const closest=rooms3D.reduce((best,r)=>Math.hypot(r.px-point.x,r.pz-point.z)<Math.hypot(best.px-point.x,best.pz-point.z)?r:best);
      setOverview(false);jump(closest.name);
    }else{
      const [x,z]=nearestOpen(point.x,point.z);
      travel=routes(x,z);
    }
  };
  const wheel=e=>{e.preventDefault();zoom(e.deltaY>0?1.08:.925);};
  const keyDown=e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||document.querySelector('dialog[open]')||/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName))return;
    const key=e.key.toLowerCase();
    if(!['w','a','s','d','arrowup','arrowleft','arrowdown','arrowright'].includes(key))return;
    if(overview)return;
    e.preventDefault();keys.add(key);
  };
  const keyUp=e=>keys.delete(e.key.toLowerCase());
  const blur=()=>{keys.clear();stick.set(0,0);};
  const input=new AbortController(), {signal}=input;
  cleanups.push(()=>{
    disposed=true;
    settleFirstFrame(false);
    cancelAnimationFrame(animation);
    cancelAnimationFrame(releasePhotoBuffersFrame);
    if(run){run.resolve(null);run=null;}
    input.abort();
    const captures=new Set(trackedTouches.keys());
    if(drag)captures.add(drag.id);
    for(const id of captures)if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);
  });
  canvas.addEventListener('pointerdown',down,{signal});canvas.addEventListener('pointermove',move,{signal});
  canvas.addEventListener('pointerup',up,{signal});canvas.addEventListener('pointercancel',up,{signal});
  canvas.addEventListener('wheel',wheel,{passive:false,signal});
  window.addEventListener('keydown',keyDown,{signal});window.addEventListener('keyup',keyUp,{signal});window.addEventListener('blur',blur,{signal});
  spin=Boolean(initialFan&&fan);
  jump(initialRoom,true);
  perfMark(photo ? 'photo-scene-built' : 'scene-built');
  animation=requestAnimationFrame(update);
  yield 'scene';

  return {
    ready,
    getSun(){return lastSun;},
    rooms:rooms3D.map(({name,px,pz})=>({name,x:clamp((px-L)/(R-L),0,1),y:clamp((pz-frontZ)/(rearZ-frontZ),0,1)})),
    getView(){return {x:pos.x,y:pos.y,z:pos.z,yaw,pitch,targetFov,orbit,tilt,distance,overview,merged,room:activeRoom.name}},
    restoreView(v){
      if(typeof v.overview==='boolean'&&overview!==v.overview)setOverview(v.overview);
      jump(v.room,true);
      const bedroomChanged=activeRoom.name==='침실2'&&typeof v.merged==='boolean'&&v.merged!==merged;
      const pantryRemoved=!findRoom(v.room)&&String(v.room).endsWith('팬트리');
      if((findRoom(v.room)||pantryRemoved)&&!bedroomChanged){
        const [x,z]=nearestOpen(v.x,v.z);
        if(isWalkable(x,z)){
          pos.set(x,v.y,z);desired.copy(pos);
          yaw=targetYaw=v.yaw;pitch=targetPitch=v.pitch;targetFov=camera.fov=v.targetFov;
          camera.position.copy(pos);camera.rotation.set(pitch,yaw,0);
        }
      }
      orbit=v.orbit;tilt=v.tilt;distance=v.distance;camera.updateProjectionMatrix();dirty=true;
    },
    viewWall(){
      this.restoreView({...this.getView(),room:'거실',x:X(isB?11.75:6.65),z:Z(2.32),
        y:1.46,yaw:sign*1.755,pitch:-.083,targetFov:61});
    },
    configureTerrain,go:jump, zoom, viewLake, setOverview, setNight,setSun,setFan(value){const next=Boolean(value&&fan);if(next===spin)return;spin=next;dirty=true;},
    setMotion(value){
      const enabled=Boolean(value);
      if(enabled===motion)return;
      const now=performance.now();
      if(motion)trafficElapsed+=now-trafficStart;
      else trafficStart=now;
      motion=enabled;dirty=true;
    },
    setQuality(value){
      if(!photo||![0,1,2].includes(value)||value===photoQuality)return;
      photoQuality=value;
      session.setShadowSize([1024,1536,2048][value]);
      renderer.shadowMap.needsUpdate=true;
      resize();
    },
    benchmark(duration=10000){
      if(run)return run.promise;
      const cutaway=overview;
      if(cutaway)setOverview(false);
      let resolve;
      const promise=new Promise(done=>{resolve=done;});
      run={promise,resolve,duration:Math.max(1000,duration),start:performance.now(),frames:0,
        cutaway,position:pos.clone(),yaw,pitch};
      dirty=true;
      return promise;
    },
    setFridgeFinish(key){
      const finish=finishFor(key);
      M.appliance.color.set(finish.color);
      M.appliance.metalness=finish.metal;
      dirty=true;
    },
    setFurniture(value){
      if(furniture.visible===Boolean(value)&&(!value||isWalkable(pos.x,pos.z)))return;
      furniture.visible=Boolean(value);
      if(value&&!isWalkable(pos.x,pos.z))jump(activeRoom.name);
      renderer.shadowMap.needsUpdate=true;dirty=true;
    },
    reset(){distance=17.6;orbit=-.29;tilt=.85;targetFov=66;jump('거실');},
    dispose(rebuild=false){
      if(disposed)return;
      if(ownsSession)session.dispose();
      else session.releaseScene(rebuild);
    },
  };
}

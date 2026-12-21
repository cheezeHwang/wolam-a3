// CPU geometry regression, not a WebGL performance test.
// Node 24+, npm install --no-save @napi-rs/canvas (or pass its absolute module path).
import assert from 'node:assert/strict';
import {registerHooks,createRequire} from 'node:module';
const require=createRequire(import.meta.url);
registerHooks({resolve(specifier,context,next){
  if(specifier==='three'||specifier.startsWith('three/addons/')){
    const file=specifier==='three'?'assets/three.module.min.js':'assets/'+specifier.slice(6);
    return {url:new URL('../'+file,import.meta.url).href,shortCircuit:true};
  }
  return next(specifier,context);
}});
const {createCanvas}=require(process.argv[2]||'@napi-rs/canvas');
globalThis.document={createElement:()=>createCanvas(1,1)};
const THREE=await import('../assets/three.module.min.js');
const {RoundedBoxGeometry}=await import('../assets/addons/geometries/RoundedBoxGeometry.js');
const {buildUnit}=await import('../shell.js');
const {displayFurniture}=await import('../decor.js');
const {addKitchen}=await import('../kitchen.js');
const {addEntry}=await import('../entry.js');
const {planSVG}=await import('../plan.js');
const {artworkHaloTexture,artworkHaloMaterial}=await import('../photo-lounge.js');
const mm=x=>Math.round(x*1000);
const vmm=v=>v.toArray().map(mm);
const eq=(a,b)=>Math.abs(a-b)<1e-6;
const halo=artworkHaloTexture(THREE),hm=artworkHaloMaterial(THREE,halo);
assert.deepEqual([halo.image.width,halo.image.height,halo.anisotropy,hm.opacity,hm.depthWrite],[640,320,8,1,false]);
function run(type,photo,datumBInput={}){
 const isB=type.includes('55B'),variant=type.endsWith('2'),accessible=type.includes('-H');
 const shell=new THREE.Group(),ceiling=new THREE.Group(),floors=[],furniture=new THREE.Group(),fittings=new THREE.Group(),obs=[];
 const mat=(color=0xffffff,roughness=.8,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
 const M=new Proxy({}, {get:()=>mat()}),cache=new Map();
 const interiorTextures={get:(k,fn)=>{if(!cache.has(k))cache.set(k,fn());return cache.get(k)}};
 const mesh=(g,x,y,z,m,p=furniture)=>{const s=new THREE.Mesh(g,m);s.position.set(x,y,z);p.add(s);return s};
 const box=(w,h,d,x,y,z,m,p=furniture)=>mesh(new THREE.BoxGeometry(w,h,d),x,y,z,m,p);
 const cylinder=(rt,rb,h,x,y,z,m,p=furniture)=>mesh(new THREE.CylinderGeometry(rt,rb,h,24),x,y,z,m,p);
 const sphere=(x,y,z,rx,ry,rz,m,p=furniture)=>{const s=mesh(new THREE.SphereGeometry(1,12,8),x,y,z,m,p);s.scale.set(rx,ry,rz);return s};
 const upholstered=(w,h,d,x,y,z,m,r=.065)=>mesh(new RoundedBoxGeometry(w,h,d,2,r),x,y,z,m);
 const options={lighting:'indirect',pantry:'basic',dressing:true,kitchen:'upgrade',island:true,builtIn:true,wardrobe:'vanity'};
 const ctx={THREE,isB,variant,accessible,datumBInput,options,photo,box,cylinder,sphere,upholstered,roundedGeometry:(w,h,d,r)=>new RoundedBoxGeometry(w,h,d,2,r),mat,M,shell,ceiling,floors,furniture,plant:()=>{},curtain:()=>{},artwork:()=>{},blocker:(x,z,w,d,movable=false)=>obs.push({x,z,w,d,movable}),interiorTextures};
 Object.assign(ctx,buildUnit(ctx));displayFurniture(ctx,obs,fittings);
 const sofa=photo?furniture.children[0].children.find(o=>o.isGroup&&Math.abs(o.scale.x-1)>1e-6&&Math.abs(o.scale.z-1)>1e-6):furniture.children.find(o=>o.isGroup)?.children.find(o=>o.isGroup);
 assert.ok(sofa);furniture.updateMatrixWorld(true);
 const bb=new THREE.Box3().setFromObject(sofa,true);
 const right=isB?mm(ctx.livingDatumB.finishRight):7188;
 assert.deepEqual(vmm(bb.min),[right-1100,9,isB?550:620]);
 assert.deepEqual(vmm(bb.max),[right,820,isB?2630:2780]);
 assert.deepEqual(vmm(bb.getSize(new THREE.Vector3())),[1100,811,isB?2080:2160]);
 if(isB){
  addKitchen(ctx);furniture.updateMatrixWorld(true);
  const ig=furniture.children.find(o=>o.isGroup&&eq(o.position.x,12.01)&&eq(o.position.z,3.24));
  assert.ok(ig);
  assert.equal(mm(new THREE.Box3().setFromObject(ig,true).min.z-bb.max.z),610);
  const svg=planSVG(type,'거실',{...options,datumBInput});
  const transform=svg.match(/data-living-sofa="true" transform="translate\(([-\d.]+) ([-\d.]+)\) scale\(([-\d.]+) ([-\d.]+)\)"/);
  assert.ok(transform);
  const k=756/ctx.width,[x,y,sx,sy]=transform.slice(1).map(Number);
  const actual=[bb.min.x,bb.max.x,bb.min.z,bb.max.z];
  const projection=[(x+sx*49)/k,x/k,(374-y-sy*116)/k,(374-y)/k];
  actual.forEach((v,i)=>assert.ok(Math.abs(v-projection[i])<=.001,JSON.stringify({type,photo,datumBInput,actual,projection})));
  if(photo){
   addEntry(ctx);
   const tiles=furniture.children.filter(m=>m.geometry?.type==='PlaneGeometry'&&m.position.x>12&&m.position.z<3&&[ctx.balconyB.lowLevel+.0009,ctx.balconyB.highLevel+.0009].some(y=>eq(m.position.y,y)));
   const rects=[...ctx.balconyB.lowTiles,...ctx.balconyB.highTiles];
   assert.equal(tiles.length,rects.length);
   rects.forEach(([x0,x1,z0,z1],i)=>{
     const tile=tiles[i];assert.ok(eq(tile.position.x,(x0+x1)/2)&&eq(tile.position.z,(z0+z1)/2));
     assert.ok(eq(tile.geometry.parameters.width,x1-x0)&&eq(tile.geometry.parameters.height,z1-z0));
   });
  }
 }
 return [vmm(bb.min),vmm(bb.max)];
}
for(const t of ['55A1','55A2','55A-H','55B1','55B2'])for(const p of [false,true])run(t,p);
for(const t of ['55B1','55B2'])for(const p of [false,true]){
 assert.equal(run(t,p,{structuralWidth:3.65})[1][0],12358);
 assert.equal(run(t,p,{axisLeft:8.645})[1][0],12333);
 assert.equal(run(t,p,{rightFinishInset:.022,leftFinishInset:.025})[1][0],12298);
}
console.log('PASS: 10 real Three.js geometry cases + 12 mutation cases; sofas, island, tile meshes, halo metadata.');

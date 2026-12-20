import {mapTerrain,terrainUV} from './district.js';
import {regionalGrade,reserved} from './district-plan.js';
import {axis,datum,gradedY,northZ,roadX,wx,wz} from './levels.js';
import * as THREE from 'three';
import {terrainSize as N,cell,elevations} from './elevation.js';
import {collectInstances,addInstanceTiles} from './spatial-instances.js';

// East = +X, south = +Z. The A3 plan centre is approximately 37.30966, 126.95933.
// Registration uses the north–south road, the park between A3/B2 and the east intersection.
// Approximate water elevation 38 m and vertical datum 65 m. Shore is simplified from imagery.
export const waterY=38-datum;
const shore=[[364,322],[374,311],[379,332],[390,327],[404,318],[410,338],[413,358],[424,372],[429,394],[422,431],[427,460],[423,469],[435,489],[433,505],[352,502],[355,479],[334,465],[339,449],[354,446],[359,412],[353,401],[356,376],[354,355],[366,348]]
 .map(([x,z])=>[(x-527.4)*7.60,(z-374.5)*7.60]);
function inLake(x,z){
  if(x<-1480||x>-685||z<-500||z>1000)return false;
  let inside=false;
  for(let i=0,j=shore.length-1;i<shore.length;j=i++){
    const [a,b]=shore[i],[c,d]=shore[j];
    if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)inside=!inside;
  }
  return inside;
}
const half=(N-1)/2;
const terrain=new Float32Array(N*N);
for(let j=0;j<N;j++)for(let i=0;i<N;i++){
  const idx=i+j*N,x=(i-half)*cell,z=(j-half)*cell;
  const h=elevations.charCodeAt(idx)-datum;
  const t=THREE.MathUtils.smoothstep(Math.max(Math.abs(x)-92,Math.abs(z-232)-105),0,54);
  terrain[idx]=inLake(x,z)?waterY-3:regionalGrade(x,z,THREE.MathUtils.lerp(-.12,h,t));
}
function coarse(x,z){
  const i=THREE.MathUtils.clamp(half+x/cell,0,N-1.001),j=THREE.MathUtils.clamp(half+z/cell,0,N-1.001);
  const u=i%1,v=j%1,k=Math.floor(i)+Math.floor(j)*N;
  return (terrain[k]*(1-u)+terrain[k+1]*u)*(1-v)+(terrain[k+N]*(1-u)+terrain[k+N+1]*u)*v;
}
// The local 1.52 m grid is used by both rendering and ray tests.
// Its outer vertices meet the coarse triangle edges at the original elevation.
const rx=14,rz=13,southCells=30,step=cell/10,nx=20*rx+1,nz=10*(rz+southCells)+1;
export const gridStep=step;
const local=new Float32Array(nx*nz);
let grid,scenery,lowerRoad,lakePaint;
const northwestX=wx(6),northwestZ=wz(45);
function northwesternRoadbed(x,z,base,lower){
  const {smoothstep,lerp}=THREE.MathUtils;
  const reach=(1-smoothstep(Math.abs(x-northwestX),30,44))*
    (1-smoothstep(Math.abs(z-northwestZ),27,36));
  if(reach===0)return base;
  // Keep each road's longitudinal levels. Across the crossing, use the
  // centreline elevation through the carriageway and blend into the banks.
  const westX=wx(roadX(z/axis+550));
  const westDistance=Math.abs(x-westX);
  const northZAtX=wz(northZ(x/axis+372));
  const northX=x+(z-northZAtX)*.45/(1+.45**2);
  const northZAtProjection=wz(northZ(northX/axis+372));
  const northDistance=Math.hypot(x-northX,z-northZAtProjection);
  const west=1-smoothstep(westDistance,12.8,25);
  const north=1-smoothstep(northDistance,11.3,23.5);
  if(!west&&!north)return base;
  const westLevel=west?gradedY(westX,z,coarse(westX,z),lower):0;
  const northLevel=north?gradedY(northX,northZAtProjection,coarse(northX,northZAtProjection),lower):0;
  // Prefer the closest centreline where the two road corridors overlap.
  const westShare=west/(.6+westDistance**2),northShare=north/(.6+northDistance**2);
  const centre=(westShare*westLevel+northShare*northLevel)/(westShare+northShare);
  return lerp(base,centre,reach*Math.max(west,north));
}

export function configureTerrain(lower){
  if(lowerRoad===lower)return;
  lowerRoad=lower;
  grid=scenery=undefined;
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
    const x=(i-rx*10)*step,z=(j-rz*10)*step;
    const base=gradedY(x,z,coarse(x,z),lower);
    local[j*nx+i]=northwesternRoadbed(x,z,base,lower);
  }
}
configureTerrain(false);
export const terrainMode=()=>lowerRoad;
export function grade(x,z){
  if(Math.abs(x)>=rx*cell||z<=-rz*cell||z>=southCells*cell)return coarse(x,z);
  const i=Math.min(nx-1.000001,x/step+rx*10),j=Math.min(nz-1.000001,z/step+rz*10);
  const u=i%1,v=j%1,k=Math.floor(i)+Math.floor(j)*nx;
  return u+v<=1?local[k]*(1-u-v)+local[k+1]*u+local[k+nx]*v:
    local[k+nx+1]*(u+v-1)+local[k+1]*(1-v)+local[k+nx]*(1-u);
}
export const waterPoints=[];
for(let z=-445;z<=975;z+=40)for(let x=-1440;x<=-710;x+=42){
  if(inLake(x,z)&&grade(x,z)<waterY-1)waterPoints.push([x,z]);
}

// Preserve the shared normals across tile edges. The tiles can then use
// smaller indices and be culled independently in the camera and shadow passes.
function makeGrid(){
  const positions=new Float32Array((N*N+nx*nz)*3),colors=new Float32Array(positions.length);
  const coarseFaces=(N-1)**2-2*rx*(rz+southCells);
  const indices=new Uint32Array(6*(coarseFaces+(nx-1)*(nz-1)));
  const color=new THREE.Color();
  let index=0;
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){
    const k=i+j*N,x=(i-half)*cell,z=(j-half)*cell,h=terrain[k];
    positions[3*k]=x;positions[3*k+1]=h;positions[3*k+2]=z;
    const noise=Math.sin(91.4*i+47.8*j)*.04+Math.sin(i*1.8-j*.24)*.043;
    color.set(h<=waterY-1?0x478285:h>2?0x54714b:h>-12?0x748753:0x8b965f);
    color.multiplyScalar(1+noise+.10*Math.cos(i*.4)*Math.sin(j*.31));
    color.toArray(colors,3*k);
    if(i<N-1&&j<N-1&&!localCell(i,j))face(indices,k,N);
  }
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
    const k=j*nx+i,x=(i-rx*10)*step,z=(j-rz*10)*step,h=local[k];
    const a=N*N+k;
    positions[3*a]=x;positions[3*a+1]=h;positions[3*a+2]=z;
    const slope=Math.abs(h-local[k-(i?1:0)])/step;
    color.set(slope>.24?0x597442:h>4.1?0x6a8449:0x7f9353);
    color.multiplyScalar(.96+.038*Math.sin(i*79.2+j*12.48)+.055*Math.cos(i*.2)*Math.sin(j*.29));
    color.toArray(colors,3*a);
    if(i<nx-1&&j<nz-1)face(indices,a,nx);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.BufferAttribute(positions,3));
  geo.setIndex(new THREE.BufferAttribute(indices,1));
  geo.computeVertexNormals();
  const normals=geo.attributes.normal.array;
  const tiles=[];
  tileGrid(N,N,0,62,true);
  tileGrid(nx,nz,N*N,70,false);
  return tiles;

  function localCell(i,j){return i>=half-rx&&i<half+rx&&j>=half-rz&&j<half+southCells}
  function face(target,k,width){
    target[index++]=k;target[index++]=k+width;target[index++]=k+1;
    target[index++]=k+1;target[index++]=k+width;target[index++]=k+width+1;
  }
  function tileGrid(width,height,offset,step,coarse){
    for(let z=0;z<height-1;z+=step)for(let x=0;x<width-1;x+=step){
      const w=Math.min(step,width-x-1),d=Math.min(step,height-z-1),stride=w+1;
      const tilePositions=new Float32Array(3*stride*(d+1));
      const tileColors=new Float32Array(tilePositions.length),tileNormals=new Float32Array(tilePositions.length);
      const tileFaces=coarse?w*d-
        Math.max(0,Math.min(x+w,half+rx)-Math.max(x,half-rx))*
        Math.max(0,Math.min(z+d,half+southCells)-Math.max(z,half-rz)):w*d;
      const tileIndices=new Uint16Array(tileFaces*6);
      index=0;
      for(let j=0;j<=d;j++){
        const start=3*(offset+x+(z+j)*width),end=start+3*stride,row=3*j*stride;
        tilePositions.set(positions.subarray(start,end),row);
        tileColors.set(colors.subarray(start,end),row);
        tileNormals.set(normals.subarray(start,end),row);
        if(j===d)break;
        for(let i=0;i<w;i++)if(!coarse||!localCell(x+i,z+j))face(tileIndices,j*stride+i,stride);
      }
      const tileBounds=new THREE.BufferGeometry();
      tileBounds.setAttribute('position',new THREE.BufferAttribute(tilePositions,3));
      tileBounds.computeBoundingSphere();
      tiles.push({position:tilePositions,color:tileColors,normal:tileNormals,uv:terrainUV(tilePositions),
        indices:tileIndices,sphere:tileBounds.boundingSphere});
    }
  }
}
export function addLandscape(group){
  const groundMaterial=new THREE.MeshLambertMaterial({vertexColors:true});
  mapTerrain(groundMaterial);
  for(const {position,color,normal,uv,indices,sphere} of grid??=makeGrid()){
    const geo=new THREE.BufferGeometry();
    // Give each scene its own GPU resources while sharing the immutable values.
    geo.setAttribute('position',new THREE.BufferAttribute(position,3));
    geo.setAttribute('color',new THREE.BufferAttribute(color,3));
    geo.setAttribute('normal',new THREE.BufferAttribute(normal,3));
    geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));
    geo.setIndex(new THREE.BufferAttribute(indices,1));
    geo.boundingSphere=sphere;
    const ground=new THREE.Mesh(geo,groundMaterial);
    ground.receiveShadow=true;group.add(ground);
  }
  const lakeGeo=new THREE.ShapeGeometry(new THREE.Shape(shore.map(([x,z])=>new THREE.Vector2(x,-z))));
  lakeGeo.rotateX(-Math.PI/2);
  lakePaint??=paintLake();
  const tex=new THREE.CanvasTexture(lakePaint.canvas);tex.colorSpace=THREE.SRGBColorSpace;
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(1/600,1/910);
  const lake=new THREE.Mesh(lakeGeo,new THREE.MeshLambertMaterial({map:tex,side:THREE.DoubleSide}));
  lake.position.y=waterY;group.add(lake);

  const trees=new THREE.IcosahedronGeometry(1,0),clusters=new THREE.IcosahedronGeometry(1,1),roofs=new THREE.BoxGeometry();
  scenery??=landscapeInstances(trees,clusters,roofs,lakePaint.seed);
  const material=new THREE.MeshLambertMaterial();
  addInstanceTiles(group,trees,material,scenery.trees);
  addInstanceTiles(group,clusters,material,scenery.clusters);
  addInstanceTiles(group,roofs,material,scenery.roofs);
}

function paintLake(){
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=512;
  const c=canvas.getContext('2d');
  const gradient=c.createLinearGradient(0,0,0,512);
  gradient.addColorStop(0,'#287f96');gradient.addColorStop(.53,'#358db4');gradient.addColorStop(1,'#31709a');
  c.fillStyle=gradient;c.fillRect(0,0,512,512);
  let seed=875;
  const random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
  for(let i=0;i<5200;i++){
    c.fillStyle=i%2?'#eaffff':'#295f77';c.globalAlpha=random()*.23;
    c.fillRect(random()*512,random()*512,.4+random()*1.6,2+random()*17);
  }
  return {canvas,seed};
}

function landscapeInstances(treeGeometry,clusterGeometry,roofGeometry,seed){
  const random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
  // Distant tree crowns follow the topography instead of forming a wall at a fixed distance.
  const trees=collectInstances(450,12500,true);
  // Break up nearby crowns into clusters. Distant stands use one small mesh per tree.
  const clusters=collectInstances(185,5400,true);
  const treeColors=[0x4a7042,0x69874d,0x51734a,0x3e6442,0x648146];
  const clusterColors=[0x3c6338,0x59703e,0x4d7242,0x3c6343,0x547444];
  let nearCount=0;
  const t=new THREE.Object3D(),col=new THREE.Color();
  let count=0;
  for(let i=0;i<21500&&count<12500;i++){
    const x=random()*3000-1900,z=random()*3000-1500,h=grade(x,z);
    if(x>-160&&x<685&&z>-707&&z<669){
      if(reserved(x,z,5))continue;
      if(x>-135&&x<530&&z>-261&&z<388)continue;
    }
    if((Math.abs(x)<143&&z>-170&&z<340)||inLake(x,z)||h<waterY+1)continue;
    if(h<-11&&random()>.37)continue;
    const s=3+random()*5;
    if(Math.hypot(x,z)<530&&nearCount+3<=5400){
      for(let j=0;j<3;j++){
        const a=i*4.81+j*2.094;
        t.position.set(x+s*.39*Math.sin(a),h+s*(j?.65:.83),z+s*.39*Math.cos(a));
        t.scale.set(s*.68,s*(j?.72:.86),s*.62);
        t.rotation.y=a;t.updateMatrix();
        clusters.add(t.matrix,col.set(clusterColors[i%5]).multiplyScalar(j?.81:1.06));
        nearCount++;
      }
      continue;
    }
    t.position.set(x,h+s*.52,z);t.scale.set(s*1.12,s,s*1.2);
    t.rotation.y=random()*6;t.updateMatrix();
    trees.add(t.matrix,col.set(treeColors[i%5]).multiplyScalar(.8+random()*.3));
    count++;
  }
  // Abstract low-rise context east of the rail line and on the far shore.
  const roofs=collectInstances(450,380,true);
  const roofColors=[0xcac9bd,0xb6b3a9,0xaca99d,0xc2c6bf];
  count=0;
  for(let i=0;i<1800&&count<380;i++){
    const x=random()*2900-1800,z=random()*3200-1600,h=grade(x,z);
    if((x>-160&&x<680&&z>-644&&z<670)||inLake(x,z)||h<waterY+1||h>-8||(x>-230&&x<270&&Math.abs(z)<430))continue;
    const size=6+random()*11,high=4+random()*8;
    t.position.set(x,h+high*.35,z);t.scale.set(size,high,size*.76);
    t.rotation.y=(random()-.5)*.34;t.updateMatrix();
    roofs.add(t.matrix,col.set(roofColors[i%4]));
    count++;
  }
  return {trees:trees.pack(treeGeometry),clusters:clusters.pack(clusterGeometry),roofs:roofs.pack(roofGeometry)};
}

import {mapTerrain} from './district.js';
import {regionalGrade,reserved} from './district-plan.js';
import {datum,gradedY} from './levels.js';
import * as THREE from 'three';
import {terrainSize as N,cell,elevations} from './elevation.js';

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
let grid,lowerRoad;
export function configureTerrain(lower){
  if(lowerRoad===lower)return;
  lowerRoad=lower;
  grid=undefined;
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
    const x=(i-rx*10)*step,z=(j-rz*10)*step;
    local[j*nx+i]=gradedY(x,z,coarse(x,z),lower);
  }
}
configureTerrain(false);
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

// Shared geometry data is immutable. Each renderer owns its buffer objects.

function makeGrid(){
  const positions=[],colors=[],indices=[];
  const color=new THREE.Color();
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){
    const k=i+j*N,x=(i-half)*cell,z=(j-half)*cell,h=terrain[k];
    positions.push(x,h,z);
    const noise=Math.sin(91.4*i+47.8*j)*.04+Math.sin(i*1.8-j*.24)*.043;
    color.set(h<=waterY-1?0x478285:h>2?0x54714b:h>-12?0x748753:0x8b965f);
    color.multiplyScalar(1+noise+.10*Math.cos(i*.4)*Math.sin(j*.31));
    colors.push(color.r,color.g,color.b);
    if(i>=half-rx&&i<half+rx&&j>=half-rz&&j<half+southCells)continue;
    if(i<N-1&&j<N-1)indices.push(k,k+N,k+1,k+1,k+N,k+N+1);
  }
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
    const k=j*nx+i,x=(i-rx*10)*step,z=(j-rz*10)*step,h=local[k];
    positions.push(x,h,z);
    const slope=Math.abs(h-local[k-(i?1:0)])/step;
    color.set(slope>.24?0x597442:h>4.1?0x6a8449:0x7f9353);
    color.multiplyScalar(.96+.038*Math.sin(i*79.2+j*12.48)+.055*Math.cos(i*.2)*Math.sin(j*.29));
    colors.push(color.r,color.g,color.b);
    const a=N*N+k;
    if(i<nx-1&&j<nz-1)indices.push(a,a+nx,a+1,a+1,a+nx,a+nx+1);
  }
  return [new Float32Array(positions),new Float32Array(colors),new Uint32Array(indices)];
}
export function addLandscape(group){
  const [xyz,rgb,tris]=grid??=makeGrid();
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.BufferAttribute(xyz,3));
  geo.setAttribute('color',new THREE.BufferAttribute(rgb,3));
  geo.setIndex(new THREE.BufferAttribute(tris,1));
  geo.computeVertexNormals();
  const ground=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({vertexColors:true}));
  mapTerrain(geo,ground.material);
  ground.receiveShadow=true;group.add(ground);
  const lakeGeo=new THREE.ShapeGeometry(new THREE.Shape(shore.map(([x,z])=>new THREE.Vector2(x,-z))));
  lakeGeo.rotateX(-Math.PI/2);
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
  const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(1/600,1/910);
  const lake=new THREE.Mesh(lakeGeo,new THREE.MeshLambertMaterial({map:tex,side:THREE.DoubleSide}));
  lake.position.y=waterY;group.add(lake);
  // Distant tree crowns follow the topography instead of forming a wall at a fixed distance.
  const trees=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),new THREE.MeshLambertMaterial(),12500);
  // Break up nearby crowns into clusters. Distant stands use one small mesh per tree.
  const clusters=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),new THREE.MeshLambertMaterial(),5400);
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
        clusters.setMatrixAt(nearCount,t.matrix);
        clusters.setColorAt(nearCount++,col.set([0x3c6338,0x59703e,0x4d7242,0x3c6343,0x547444][i%5]).multiplyScalar(j?.81:1.06));
      }
      continue;
    }
    t.position.set(x,h+s*.52,z);t.scale.set(s*1.12,s,s*1.2);
    t.rotation.y=random()*6;t.updateMatrix();
    trees.setMatrixAt(count,t.matrix);
    trees.setColorAt(count++,col.set([0x4a7042,0x69874d,0x51734a,0x3e6442,0x648146][i%5]).multiplyScalar(.8+random()*.3));
  }
  trees.count=count;clusters.count=nearCount;group.add(trees,clusters);
  // Abstract low-rise context east of the rail line and on the far shore.
  const roofs=new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshLambertMaterial(),380);
  count=0;
  for(let i=0;i<1800&&count<380;i++){
    const x=random()*2900-1800,z=random()*3200-1600,h=grade(x,z);
    if((x>-160&&x<680&&z>-644&&z<670)||inLake(x,z)||h<waterY+1||h>-8||(x>-230&&x<270&&Math.abs(z)<430))continue;
    const size=6+random()*11,high=4+random()*8;
    t.position.set(x,h+high*.35,z);t.scale.set(size,high,size*.76);
    t.rotation.y=(random()-.5)*.34;t.updateMatrix();
    roofs.setMatrixAt(count,t.matrix);roofs.setColorAt(count++,col.set([0xcac9bd,0xb6b3a9,0xaca99d,0xc2c6bf][i%4]));
  }
  roofs.count=count;group.add(roofs);
}

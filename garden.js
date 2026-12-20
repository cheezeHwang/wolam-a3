import * as THREE from 'three';
import {mapPoint,drawingPoint,pads,walks,lowPaths,highPaths,clearStrips,shelters,recycling,playgrounds,courts} from './circulation.js';
import {axis,wx,wz,datum} from './levels.js';
import {grade,gridStep,terrainMode} from './landscape.js';

const radians=Math.PI/180, m=.376, left=150, top=65, width=512,height=640;
const lanes=[...highPaths,...lowPaths];
function stroke(c,points,w,color){
  c.beginPath();
  c.moveTo(...points[0]);
  for(let i=1;i<points.length-1;i++){
    const [x,y]=points[i], [u,v]=points[i+1];
    c.quadraticCurveTo(x,y,(x+u)*.5,(y+v)*.5);
  }
  c.lineTo(...points.at(-1));c.lineWidth=w;c.strokeStyle=color;c.stroke();
}
function place(c,u,v,a,fn){
  c.save();c.translate(u,v);c.rotate(a*radians);fn();c.restore();
}
function paving(){
  const canvas=document.createElement('canvas');
  canvas.width=width*4;canvas.height=height*4;
  const c=canvas.getContext('2d',{willReadFrequently:true});
  c.scale(4,4);c.translate(-left,-top);c.lineJoin=c.lineCap='round';
  for(const [u,v,L,a] of clearStrips)place(c,u,v,a,()=>{
    c.fillStyle='#a9bd76';c.fillRect(-L/2,-7.5,L,15);
    c.strokeStyle='#d0d997';c.lineWidth=.38;c.setLineDash([1.9,1.4]);
    for(let i=0;i<3;i++){
      const x=-L/2+i*L/3;
      c.beginPath();c.moveTo(x,-7);c.lineTo(x+L/3,7);
      c.moveTo(x,7);c.lineTo(x+L/3,-7);c.stroke();
    }
  });
  for(const [lines,w,color] of [[walks,6.7,'#999888'],[walks,5.3,'#d2cbb9'],
    [lanes,17.6,'#939486'],[lanes,16.3,'#e3dfcf'],[lanes,14.8,'#c4c5bc']]){
    for(const points of lines)stroke(c,points,w,color);
  }
  // Paver joints on the broad pedestrian paths.
  c.save();c.globalCompositeOperation='source-atop';
  c.fillStyle='#726f661f';
  for(let v=top;v<top+height;v+=2.75)c.fillRect(left,v,width,.22);
  for(let u=left;u<left+width;u+=5.5)c.fillRect(u,top,.22,height);
  c.restore();
  // Different finishes at the north gate approach and the central crossings.
  for(const route of [[[397,193],[386,211],[388,229],[404,251]],[[497,376],[514,394],[600,394]]]){
    stroke(c,route,12.1,'#ac8876');stroke(c,route,10.1,'#838e94');
  }
  for(const [u,v,a,L] of [[441,291,45,44],[471,331,-45,42],[432,376,-45,45]]){
    place(c,u,v,a,()=>{
      c.fillStyle='#d6b774';c.fillRect(-L/2,-7.8,L,15.6);
      for(let i=0;i<L-1;i+=5){
        c.fillStyle=i%10?'#c2a271':'#ebe2be';c.fillRect(i-L/2,-7.7,2.9,15.4);
      }
    });
  }
  for(const [u,v,a] of [[424,275,45],[486,312,-45],[447,360,-45],[512,393,45],[505,520,45]]){
    place(c,u,v,a,()=>{c.fillStyle='#f8f4e3';for(let k=-3;k<=3;k++)c.fillRect(-4,k*2-.6,8,1.13);});
  }
  // All sixteen standby bays use the same six-by-twelve metre symbol.
  for(const [,u,v,a] of pads)place(c,u,v,a,()=>{
    c.fillStyle='#696f70';c.fillRect(-6/m,-3/m,12/m,6/m);
    c.lineWidth=.55;c.strokeStyle='#ffcf54';c.strokeRect(-15.6,-7.6,31.2,15.2);
    c.fillStyle='#ffcf54';
    for(let x=-15;x<14;x+=2.18)for(const y of [-7.45,5.9]){
      c.beginPath();c.moveTo(x,y);c.lineTo(x+.94,y);c.lineTo(x+1.54,y+1.45);c.lineTo(x+.60,y+1.45);c.fill();
    }
  });
  const mask=document.createElement('canvas');mask.width=width;mask.height=height;
  const ctx=mask.getContext('2d');ctx.drawImage(canvas,0,0,width,height);
  const alpha=ctx.getImageData(0,0,width,height).data;
  const maskData=new Uint8Array(width*height);
  for(let i=0;i<maskData.length;i++)maskData[i]=alpha[4*i+3]>25;
  return {canvas,occupied:(u,v)=>maskData[(Math.round(v)-top)*width+Math.round(u)-left]};
}
let artwork,surface;
function addSurface(scene){
  artwork??=paving();
  const tex=new THREE.CanvasTexture(artwork.canvas);
  tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
  // Match the terrain triangle diagonals, including the split-level courts.
  const geo=new THREE.BufferGeometry(),mode=terrainMode();
  if(!surface||surface.mode!==mode){
    const count=132,rows=228,stride=count+1;
    const pos=new Float32Array(3*rows*stride),uv=new Float32Array(2*rows*stride);
    const idx=new Uint16Array(6*count*(rows-1));
    let e=0;
    for(let j=0;j<rows;j++)for(let i=0;i<stride;i++){
      const x=(i-count/2)*gridStep,z=(j-125)*gridStep,k=j*stride+i;
      const [u,v]=drawingPoint(x/axis+372,z/axis+550);
      pos[k*3]=x;pos[k*3+1]=grade(x,z)+.045;pos[k*3+2]=z;
      uv[k*2]=(u-left)/width;uv[k*2+1]=1-(v-top)/height;
      if(j<rows-1&&i<count){
        idx[e++]=k;idx[e++]=k+stride;idx[e++]=k+1;
        idx[e++]=k+1;idx[e++]=k+stride;idx[e++]=k+stride+1;
      }
    }
    geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
    geo.setIndex(new THREE.BufferAttribute(idx,1));
    geo.computeVertexNormals();geo.computeBoundingSphere();
    surface={mode,pos,uv,idx,normals:geo.attributes.normal.array,sphere:geo.boundingSphere};
  }else{
    geo.setAttribute('position',new THREE.BufferAttribute(surface.pos,3));
    geo.setAttribute('normal',new THREE.BufferAttribute(surface.normals,3));
    geo.setIndex(new THREE.BufferAttribute(surface.idx,1));
    geo.boundingSphere=surface.sphere;
  }
  geo.setAttribute('uv',new THREE.BufferAttribute(surface.uv,2));
  const mesh=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({map:tex,alphaTest:.45,roughness:1}));
  mesh.receiveShadow=true;scene.add(mesh);
  // Share a high-resolution stencil rather than rasterizing lettering per bay.
  const stencil=document.createElement('canvas');stencil.width=768;stencil.height=320;
  const ink=stencil.getContext('2d');
  ink.font='800 112px Pretendard,sans-serif';ink.textAlign='center';ink.fillStyle='#fff1b5';
  ink.fillText('소방차',384,137);ink.fillText('전용구역',384,265);
  const print=new THREE.CanvasTexture(stencil);print.colorSpace=THREE.SRGBColorSpace;print.anisotropy=4;
  const label=new THREE.MeshStandardMaterial({map:print,transparent:true,depthWrite:false});
  const labels=new THREE.InstancedMesh(new THREE.PlaneGeometry(9.6,4.12).rotateX(-Math.PI/2),label,pads.length);
  pads.forEach(([,u,v,a],i)=>{
    const [x,z]=mapPoint(u,v),px=wx(x),pz=wz(z);
    labels.setMatrixAt(i,new THREE.Matrix4().makeRotationY(-a*radians).setPosition(px,grade(px,pz)+.083,pz));
  });
  labels.receiveShadow=true;scene.add(labels);
}
const zone=(u,v,a=0)=>{const [x,z]=mapPoint(u,v);return [x,z,datum+grade(wx(x),wz(z)),-a*radians]};
export function addGarden({scene,local,paint,white,steel,roof,timber,trim,plan,trees}){
  addSurface(scene);
  const green=paint(0x576b53),metal=paint(0x929f9c),glass=paint(0x66807f);
  for(const [u,v,a] of shelters){
    const stand=local(...zone(u,v,a));
    stand(metal,0,.09,0,9.7,.19,2.24,false);
    for(const x of [-4.48,-1.48,1.48,4.48])stand(steel,x,1.15,-.66,.12,2.3,.12);
    stand(glass,0,2.26,0,9.86,.12,2.48).rotation.x=.11;
    stand(timber,0,2.15,1.2,9.86,.22,.12);
    for(let i=-6;i<=6;i++)stand(white,i*.69,.4,0,.06,.51,.96,false);
  }
  for(const [u,v] of recycling){
    const shed=local(...zone(u,v,45));
    shed(trim,0,1,0,4.32,2,3.47);shed(green,0,2.12,0,4.68,.26,3.86);
    for(let j=-1;j<=1;j++)shed(j===0?metal:roof,1.33*j,.83,1.78,1.2,1.65,.14);
  }
  if(!trees)return;
  // Reserve planted areas beside rather than on fire lanes and safety pads.
  const bounds=[[176,87],[201,39],[286,85],[326,123],[395,189],[525,224],[644,250],[629,633],[603,680],[517,689],[427,607],[391,536],[325,469],[310,429],[241,465],[231,376],[194,365],[184,323],[205,232],[170,209]];
  const footprints=Object.values(plan).flat();
  let seed=845;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const planted=new Map();
  // Any two accepted crowns can conflict only in the same or a touching cell.
  const cell=10;
  const cellKey=(u,v)=>u+':'+v;
  function available(u,v,size){
    if(!bounds.reduce((inside,[a,b],i)=>{
      const [c,d]=bounds[(i+1)%bounds.length];
      return (b>v)!==(d>v)&&u<(c-a)*(v-b)/(d-b)+a?!inside:inside;
    },false))return false;
    const [x,z]=mapPoint(u,v),s=x+z,t=z-x;
    if((s>793&&s<961&&t>70&&t<229)||(s>888&&s<963&&t>209&&t<283)||
      (s>970&&s<1068&&t>106&&t<205)||(s>870&&s<958&&t>275&&t<393))return false;
    if((u>317&&u<410&&v<212)||(u>550&&v>625)||(u>615&&v>440))return false;
    for(const [a,b,l,deg] of footprints){
      const c=Math.cos(deg*radians),sn=Math.sin(deg*radians);
      if(Math.abs((x-a)*c+(z-b)*sn)<l/2+5&&Math.abs((z-b)*c-(x-a)*sn)<20)return false;
    }
    for(const [a,b,d,n] of [...playgrounds,...courts]){
      const c=Math.cos(d*radians),sn=Math.sin(d*radians);
      if(Math.abs((u-a)*c+(v-b)*sn)<(n===1?24:a===562?21:27)&&Math.abs((v-b)*c-(u-a)*sn)<(n===3?21:18))return false;
    }
    if(recycling.some(([a,b])=>Math.hypot(a-u,b-v)<10))return false;
    if(shelters.some(([a,b,d])=>Math.abs((u-a)*Math.cos(d*radians)+(v-b)*Math.sin(d*radians))<16&&Math.abs((v-b)*Math.cos(d*radians)-(u-a)*Math.sin(d*radians))<6))return false;
    if(Math.abs(grade(wx(x)+1,wz(z))-grade(wx(x)-1,wz(z)))>.65)return false;
    const r=Math.ceil(1.2*size);
    for(let i=-r;i<=r;i+=r)for(let j=-r;j<=r;j+=r)if(artwork.occupied(u+i,v+j))return false;
    const i=Math.floor(u/cell),j=Math.floor(v/cell);
    for(let b=j-1;b<=j+1;b++)for(let a=i-1;a<=i+1;a++){
      const near=planted.get(cellKey(a,b));
      if(near?.some(([x,y,k])=>(u-x)**2+(v-y)**2<((size+k)*1.06)**2))return false;
    }
    return true;
  }
  function plant(u,v,size){
    if(!available(u,v,size))return;
    const [x,z]=mapPoint(u,v);
    const key=cellKey(Math.floor(u/cell),Math.floor(v/cell));
    if(!planted.has(key))planted.set(key,[]);
    planted.get(key).push([u,v,size]);trees.push([wx(x),wz(z),size,random()]);
  }
  for(const [u,v,du,dv,n] of [[205,83,12,-1,7],[285,102,9,8,8],[437,212,12,2,14],[540,266,11,1,7],[617,302,0,12,29],[246,300,8,-1,10],[265,188,-2,9,8],[498,367,9,7,10],[518,517,10,-1,9],[482,598,8,8,9]]){
    for(let i=0;i<n;i++)plant(u+i*du,v+i*dv,2.8+random()*1.1);
  }
  // Group the trees along the perimeter and line the open edges of the paths.
  for(const route of [bounds,...walks,...lanes]){
    for(let i=1;i<route.length;i++){
      const [x,y]=route[i-1],[a,b]=route[i],dx=a-x,dy=b-y,len=Math.hypot(dx,dy);
      for(let at=2;at<len;at+=6+random()*3){
        for(const side of [-1,1]){
          const offset=side*((lanes.includes(route)?12:7)+random()*2);
          plant(x+(dx*at-dy*offset)/len,y+(dy*at+dx*offset)/len,2.2+random()*1.92);
        }
      }
    }
  }
  for(let i=0;i<4500;i++)plant(174+random()*469,65+random()*591,2.05+random()*2.19);
  for(let i=0;i<3700;i++)plant(174+random()*469,65+random()*591,.63+random()*.77);
}

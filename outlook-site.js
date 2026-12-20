import * as THREE from 'three';
import {units} from './data.js';
import {datum,firstRise,groundEL,storey,wx,wz} from './levels.js';
import {waterY} from './landscape.js';

export function wingBays(dong,wing){
  const lines=wing[5];
  const widths=lines.map(line=>units[dong]?.[line]?.[2].startsWith('55B')?14.71:12.72);
  const total=widths.reduce((sum,w)=>sum+w,0);
  let edge=-total/2;
  return lines.map((line,j)=>{
    const width=widths[j],center=edge+width/2;
    edge+=width;
    const [first=1,,type]=units[dong]?.[line]??[];
    const depth=type==='55B1'?7.265:type==='55B2'?7.24:8.14;
    return {line,width,center,first,depth};
  });
}

// Rebuild the omitted wing around the toured home so nearby units and floor
// slabs remain visible without burying the interior behind its own facade.
export function hostWing(context,dong,floor,line,wing,bays,{front,back}){
  const group=new THREE.Group();
  group.position.set(wx(wing[0]),groundEL(dong)-datum,wz(wing[1]));
  group.rotation.y=-THREE.MathUtils.degToRad(wing[3]);
  context.add(group);
  const concrete=new THREE.MeshStandardMaterial({color:0xb7b6aa,roughness:.89});
  const roof=new THREE.MeshStandardMaterial({color:0x7e847d,roughness:.86});
  const cube=new THREE.BoxGeometry();
  const top=firstRise+wing[4]*storey;
  const part=(x,w,lo,hi,d,materials)=>{
    if(hi-lo<.07)return;
    const mesh=new THREE.Mesh(cube,materials);
    mesh.position.set(x,(lo+hi)/2,0);
    mesh.scale.set(w,hi-lo,d);
    mesh.userData.dong=+dong;
    group.add(mesh);
  };
  function exterior(source,floors,offset){
    const map=source.clone();
    map.repeat.set(1,floors);
    map.offset.y=offset;
    map.needsUpdate=true;
    return new THREE.MeshStandardMaterial({map,roughness:.79});
  }
  function stack(x,w,lo,hi,d){
    if(hi-lo<.07)return;
    const n=(hi-lo)/storey,offset=(lo-firstRise)/storey;
    part(x,w,lo,hi,d,[concrete,concrete,roof,concrete,exterior(front,n,offset),exterior(back,n,offset)]);
  }
  for(const bay of bays){
    const {center,width,first,depth}=bay,base=firstRise+(first-1)*storey;
    const ours=bay.line===line;
    const cut=firstRise+(floor-1)*storey;
    part(center,width-.045,0,firstRise,depth,concrete);
    if(ours){
      stack(center,width-.055,base,cut-.12,depth);
      stack(center,width-.055,cut+2.43,top,depth);
    }else stack(center,width-.075,base,top,depth);
  }
}

export function photoOutlook(context){
  const daylight={value:1},sun={value:new THREE.Vector3(0,1,0)};
  const shaded=new Map();
  context.traverse(mesh=>{
    if(!mesh.isMesh)return;
    if(mesh.geometry.type==='ShapeGeometry'&&Math.abs(mesh.position.y-waterY)<1e-4){
      const material=mesh.material.clone();
      shaded.set(mesh.material,material);
      material.onBeforeCompile=shader=>{
        shader.uniforms.outlookDay=daylight;
        shader.uniforms.outlookSun=sun;
        shader.vertexShader='varying vec3 shorePoint;\n'+shader.vertexShader.replace(
          '#include <worldpos_vertex>','#include <worldpos_vertex>\nshorePoint=(modelMatrix*vec4(transformed,1.)).xyz;');
        shader.fragmentShader='uniform float outlookDay;\nuniform vec3 outlookSun;\nvarying vec3 shorePoint;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
          vec3 view=normalize(cameraPosition-shorePoint);
          vec3 wave=normalize(vec3(.017*sin(shorePoint.x*.81+shorePoint.z*.49),1.,.026*sin(shorePoint.z*1.21-.19*shorePoint.x)));
          float horizon=pow(1.-max(0.,dot(view,wave)),4.);
          float gleam=pow(max(0.,dot(reflect(-outlookSun,wave),view)),55.)*smoothstep(-.015,.12,outlookSun.y);
          outgoingLight=mix(outgoingLight*.64,mix(vec3(.011,.021,.032),vec3(.27,.45,.56),outlookDay),.33+.50*horizon);
          outgoingLight+=gleam*vec3(.74,.62,.43)*outlookDay*.52;
          #include <opaque_fragment>`);
      };
      material.customProgramCacheKey=()=> 'outlook-lake';
      return;
    }
    if(!mesh.userData.dong&&!mesh.userData.neighbour)return;
    for(const original of [mesh.material].flat()){
      if(!original?.map||!original.isMeshStandardMaterial||shaded.has(original))continue;
      const material=original.clone();
      shaded.set(original,material);
      material.onBeforeCompile=shader=>{
        shader.uniforms.outlookDay=daylight;
        shader.vertexShader='varying vec3 facadePoint;\n'+shader.vertexShader.replace(
          '#include <worldpos_vertex>','#include <worldpos_vertex>\nfacadePoint=(modelMatrix*vec4(transformed,1.)).xyz;');
        shader.fragmentShader='uniform float outlookDay;\nvarying vec3 facadePoint;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
          #include <emissivemap_fragment>
          vec2 bay=floor(vec2(facadePoint.x*.51+facadePoint.z*.31,(facadePoint.y+.15)/2.8));
          float lit=step(.77,fract(sin(dot(bay,vec2(73.13,11.29)))*14285.87));
          float glass=smoothstep(.006,.046,diffuseColor.b-diffuseColor.r)*smoothstep(.034,.09,diffuseColor.g);
          totalEmissiveRadiance+=lit*glass*pow(1.-outlookDay,3.)*vec3(.62,.40,.18);
        `);
      };
      material.customProgramCacheKey=()=> 'outlook-facade';
    }
  });
  const variants=[];
  context.traverse(mesh=>{
    if(!mesh.isMesh)return;
    const original=mesh.material;
    const photos=Array.isArray(original)
      ? original.map(material=>shaded.get(material)??material)
      : shaded.get(original);
    if(photos&&(!Array.isArray(original)||photos.some((material,i)=>material!==original[i]))){
      variants.push({mesh,original,photos});
    }
  });
  return {
    enable(value){
      for(const {mesh,original,photos} of variants)mesh.material=value?photos:original;
    },
    paint(day,{dx,dy,dz}){
      daylight.value=day;
      sun.value.set(dx,dy,dz);
    },
    dispose(){
      for(const {mesh,original} of variants)mesh.material=original;
      for(const material of shaded.values())material.dispose();
    }
  };
}

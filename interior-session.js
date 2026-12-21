import * as THREE from 'three';
import {addSky} from './sky.js';
import {sunshine} from './sun.js';
import {windowScene} from './world.js';
import {createPhotoEnvironment} from './photo-lighting.js';
import {createPhotoRenderer} from './photo-renderer.js';

export function disposeScene(root, keepTexture=()=>false){
  const materials=new Set(), textures=new Set(), geometries=new Set();
  root.traverse(object=>{
    if(object.geometry)geometries.add(object.geometry);
    if(object.isInstancedMesh)object.dispose();
    if(Array.isArray(object.material)){
      for(const material of object.material)materials.add(material);
    }else if(object.material){
      materials.add(object.material);
    }
  });
  for(const geometry of geometries)geometry.dispose();
  return ()=>{
    for(const material of materials){
      for(const texture of Object.values(material)){
        if(texture?.isTexture&&!keepTexture(texture))textures.add(texture);
      }
      material.dispose();
    }
    for(const texture of textures)texture.dispose();
  };
}

export function createInteriorSession(container,{photo=false}={}){
  const renderer=new THREE.WebGLRenderer({
    antialias:true,alpha:false,powerPreference:photo?'high-performance':'default'
  });
  const canvas=renderer.domElement;
  canvas.style.cssText='display:block;width:100%;height:100%;touch-action:none;cursor:grab;outline:none';
  canvas.tabIndex=0;
  container.append(canvas);
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;
  renderer.outputColorSpace=THREE.SRGBColorSpace;

  const sun=new THREE.DirectionalLight(0xffebcd,2.15);
  sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-9,right:9,top:9,bottom:-9,near:.4,far:850});
  let unitKey, world, site, skies=new Map(), solarKey, solar;
  let environment, photoRenderer, previouslyPhoto;
  let activeDispose, activeRestore, retiredDispose, disposed=false, contextLost=false;

  function releaseWorld(){
    if(!world)return;
    world.removeFromParent();
    site?.dispose();
    disposeScene(world)();
    world=site=solar=solarKey=unitKey=undefined;
    skies.clear();
  }
  function releaseRetired(){
    retiredDispose?.();
    retiredDispose=undefined;
  }
  function releasePhotoBuffers(){
    photoRenderer?.releaseBuffers();
  }
  function onContextLost(){contextLost=true;}
  function onContextRestored(){
    contextLost=false;
    if(environment)createPhotoEnvironment(renderer,environment);
    renderer.shadowMap.needsUpdate=true;
    activeRestore?.();
  }
  canvas.addEventListener('webglcontextlost',onContextLost);
  canvas.addEventListener('webglcontextrestored',onContextRestored);

  return {
    renderer,canvas,sun,
    get contextLost(){return contextLost;},
    releasePhotoBuffers,
    setMode(value){
      if(previouslyPhoto&&!value)releasePhotoBuffers();
      previouslyPhoto=value;
      if(!value){
        const ratio=Math.min(window.devicePixelRatio,1.65);
        if(ratio!==renderer.getPixelRatio())renderer.setPixelRatio(ratio);
      }
      renderer.toneMapping=value?THREE.NeutralToneMapping:THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure=value?.84:1.06;
      renderer.clippingPlanes=[];
      renderer.shadowMap.needsUpdate=true;
      canvas.style.cursor='grab';
      canvas.setAttribute('aria-label',`${value?'사진 모드':'3D'} 모델하우스. 드래그하여 둘러보고 바닥을 눌러 이동합니다.`);
    },
    getWorld(dong,floor,ho,lowerRoad,photo){
      const key=`${dong}/${floor}/${ho}/${lowerRoad}`;
      if(key!==unitKey){
        releaseWorld();
        world=new THREE.Group();
        site=windowScene(world,renderer,dong,floor,ho);
        unitKey=key;
      }
      const paintOutlook=site.setPhoto(photo);
      if(!skies.has(photo)){
        const group=new THREE.Group();
        const paint=addSky(group,{...site,photo,paintOutlook});
        skies.set(photo,{group,paint});
        world.add(group);
      }
      for(const [mode,sky] of skies)sky.group.visible=mode===photo;
      world.visible=true;
      return {world,site,paintSky:skies.get(photo).paint};
    },
    getSolar({width,depth,frontT,apertures,mirrored}){
      const key=JSON.stringify([width,depth,frontT,apertures,mirrored]);
      if(key!==solarKey){
        solar=sunshine(site,{width,depth,frontT,apertures,mirrored});
        solarKey=key;
      }
      return solar;
    },
    // Split so the PMREM environment (the expensive part) and the AO
    // renderer can be created at different stages of photo entry.
    getPhotoEnvironment(){
      environment??=createPhotoEnvironment(renderer);
      return environment.texture;
    },
    getPhotoRenderer(){
      photoRenderer??=createPhotoRenderer(renderer);
      return photoRenderer;
    },
    getPhotoResources(){
      return {environment:this.getPhotoEnvironment(),photoRenderer:this.getPhotoRenderer()};
    },
    setShadowSize(size){
      if(sun.shadow.mapSize.x===size&&sun.shadow.mapSize.y===size)return;
      sun.shadow.dispose();
      sun.shadow.map=sun.shadow.mapPass=null;
      sun.shadow.mapSize.setScalar(size);
    },
    attachScene(dispose){
      activeDispose=dispose;
    },
    onRestore(callback){
      activeRestore=callback;
    },
    releaseScene(rebuild=false){
      const dispose=activeDispose;
      activeDispose=activeRestore=undefined;
      releaseRetired();
      retiredDispose=dispose?.();
      if(!rebuild)releaseRetired();
    },
    releaseRetired,
    dispose(){
      if(disposed)return;
      disposed=true;
      this.releaseScene();
      releaseWorld();
      sun.shadow.dispose();
      environment?.dispose();
      photoRenderer?.dispose();
      canvas.removeEventListener('webglcontextlost',onContextLost);
      canvas.removeEventListener('webglcontextrestored',onContextRestored);
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    }
  };
}

export {configureTerrain} from './landscape.js';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

import {createSiteRenderer} from './site-renderer.js';
import {createFlight} from './flight.js';
import {addTraffic} from './traffic.js';
import {addPedestrians} from './pedestrians.js';
import {buildBlocks} from './world.js';

export function createSite(container, {dong, onSelect, onProject, pose, view, motion=true} = {}) {
  const scene = new THREE.Scene();
  // The district stays in world coordinates while the camera and the separate
  // traffic scene move. Keep the identity transform from invalidating its tree.
  scene.matrixAutoUpdate=false;
  scene.background = new THREE.Color(0xadc6b6);
  scene.fog = new THREE.FogExp2(0xb5c7b2, .00025);
  const renderer = new THREE.WebGLRenderer({antialias:true, alpha:false});
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  Object.assign(renderer.domElement.style, {display:'block', width:'100%', height:'100%', touchAction:'none'});
  container.append(renderer.domElement);

  const camera = new THREE.OrthographicCamera(-140,140,100,-100,.1,3200);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = .12;
  controls.minPolarAngle = .01;
  controls.maxPolarAngle = 1.48;
  controls.autoRotateSpeed = .65;
  controls.minZoom = .115;
  controls.maxZoom = 5;
  controls.rotateSpeed = .6;
  controls.zoomSpeed = .7;
  controls.screenSpacePanning = true;
  scene.add(new THREE.HemisphereLight(0xf0f6ff,0x85856f,2.0));
  const sun = new THREE.DirectionalLight(0xffe9cd, 2.65);
  sun.position.set(-155,215,-95);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {left:-155,right:155,top:155,bottom:-155,near:1,far:430});
  sun.shadow.mapSize.set(2048,2048);
  sun.shadow.normalBias = .25;
  sun.shadow.bias = -.00015;
  sun.shadow.radius = 3;
  scene.add(sun);

  const {front,back,end,pick,anchors,selectable}=buildBlocks(scene,renderer);
  const actors=new THREE.Scene();
  const cars=addTraffic(actors);
  const walkers=addPedestrians(actors);
  const paintScene=createSiteRenderer(renderer,scene,actors);
  const canvas=renderer.domElement;
  canvas.tabIndex=0;
  const flight=createFlight(scene,canvas);
  let flying=false,top=false,moving=motion,elapsed=pose?.elapsed??0;
  const distance=1190;
  const projected = new THREE.Vector3();
  let width, height;
  function fit() {
    width = Math.max(container.clientWidth,1);
    height = Math.max(container.clientHeight,1);
    const aspect = width/height;
    const usable = Math.max(height*.55,height-175);
    const span = Math.max(285/aspect,174*height/usable);
    camera.left = -span*aspect/2;
    camera.right = span*aspect/2;
    camera.top = span/2;
    camera.bottom = -span/2;
    camera.updateProjectionMatrix();
    renderer.setSize(width,height,false);
    flight.fit(width,height);
  }
  function positionCamera() {
    const polar=top?.01:.91,bearing=top?0:-.99;
    const scale=Math.min((width-36)/208,Math.max(height*.48,height-144)/264);
    const center=top?new THREE.Vector3(1,3,10+(width<791?-27:0)/scale):new THREE.Vector3(0,30,0);
    controls.target.copy(center);
    camera.position.set(
      center.x + distance*Math.sin(polar)*Math.sin(bearing),
      center.y + distance*Math.cos(polar),
      center.z + distance*Math.sin(polar)*Math.cos(bearing),
    );
    camera.zoom=top?scale*(camera.top-camera.bottom)/height:1;
    camera.updateProjectionMatrix();
    controls.update();
  }
  function select(next) {
    for(const [id,materials] of Object.entries(selectable)){
      for(const material of materials) material.color.set(Number(id)===Number(next) ? 0xffe9c4 : 0xffffff);
    }
    requestRender = true;
  }
  function project(activeCamera) {
    if(!onProject) return;
    onProject(Object.entries(anchors).map(([id,point])=>{
      projected.copy(point).project(activeCamera);
      const x=(projected.x*.5+.5)*width,y=(.5-projected.y*.5)*height;
      const hidden=Math.abs(projected.z)>1||x<0||x>width||y<0||y>height+140;
      return {dong:Number(id),x,y,hidden};
    }));
  }
  let requestRender = true;
  let frame;
  let down;
  const raycaster = new THREE.Raycaster();
  function onDown(event) {
    if(!flying&&event.button===0) down = [event.clientX,event.clientY];
  }
  function onUp(event) {
    if(flying || !down || event.button!==0) return;
    const drag = Math.hypot(event.clientX-down[0],event.clientY-down[1]);
    down = null;
    if(drag>6) return;
    const bounds = renderer.domElement.getBoundingClientRect();
    raycaster.setFromCamera(new THREE.Vector2(
      2*(event.clientX-bounds.left)/width-1,
      1-2*(event.clientY-bounds.top)/height,
    ),camera);
    const hit = raycaster.intersectObjects(pick,false)[0];
    if(hit) {
      select(hit.object.userData.dong);
      onSelect?.(hit.object.userData.dong);
    }
  }
  function invalidate() {
    requestRender = true;
  }
  const resize = new ResizeObserver(() => {
    fit();
    invalidate();
  });
  resize.observe(container);
  controls.addEventListener('change',invalidate);
  renderer.domElement.addEventListener('pointerdown',onDown);
  renderer.domElement.addEventListener('pointerup',onUp);
  function setView(key,stored){
    top=key==='#garden';flying=key==='#drone';
    down=null;
    controls.autoRotate=false;
    controls.enabled=!flying;
    canvas.setAttribute('aria-label',flying?'드론 뷰. WASD 이동, Q 하강, E 상승, 방향키로 둘러보기':'월암 A3 3D 단지');
    fit();
    flight.setActive(flying,stored?.flight);
    if(!flying||!stored)positionCamera();
    if(stored){
      controls.target.copy(stored.target);
      controls.autoRotate=stored.rotate&&!flying;
      camera.position.copy(stored.position);
      camera.zoom=stored.zoom;
      camera.updateProjectionMatrix();
      controls.update();
    }
    invalidate();
  }
  setView(view,pose);
  select(dong);
  let previous=0,lastDraw=-Infinity;
  function animate(now) {
    frame=requestAnimationFrame(animate);
    const dt=previous?Math.min((now-previous)/1000,.16):0;
    previous=now;
    if(document.hidden)return;
    if(flying){
      if(flight.update(dt))invalidate();
    }else controls.update(dt);
    // Slow the idle street animation down to 24 fps. User input and camera
    // moves can still render on every display refresh.
    if(moving)elapsed+=dt;
    if(!requestRender&&(!moving||now-lastDraw<1000/24-1))return;
    const current=flying?flight.camera:camera;
    cars(elapsed);walkers(elapsed);
    paintScene.render(current,requestRender);
    if(requestRender)project(current);
    lastDraw=now;
    requestRender=false;
  }
  frame=requestAnimationFrame(animate);

  return {
    select,setView,
    getPose(){return {top,rotate:controls.autoRotate,target:controls.target.clone(),position:camera.position.clone(),
      zoom:camera.zoom,flight:flying?flight.pose():null,elapsed}},
    zoom(factor){
      if(flying){flight.zoom(factor);return}
      camera.zoom=THREE.MathUtils.clamp(camera.zoom*factor,controls.minZoom,controls.maxZoom);
      camera.updateProjectionMatrix();
      invalidate();
    },
    reset(){
      if(flying)flight.reset();else positionCamera();
      invalidate();
    },
    setMotion(enabled){moving=enabled;invalidate()},
    setRotate(enabled){
      controls.autoRotate=enabled&&!flying;
      invalidate();
    },
    dispose(){
      cancelAnimationFrame(frame);
      resize.disconnect();
      controls.dispose();
      flight.dispose();
      renderer.domElement.removeEventListener('pointerdown',onDown);
      renderer.domElement.removeEventListener('pointerup',onUp);
      const geometries = new Set();
      const materials = new Set();
      const textures = new Set([front,back,end]);
      paintScene.dispose();
      for(const root of [scene,actors])root.traverse(object => {
        if(!object.isMesh) return;
        geometries.add(object.geometry);
        for(const material of [object.material].flat()){
          materials.add(material);
          if(material.map) textures.add(material.map);
        }
        if(object.isInstancedMesh) object.dispose();
      });
      for(const geometry of geometries) geometry.dispose();
      for(const material of materials) material.dispose();
      for(const texture of textures) texture.dispose();
      sun.shadow.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}

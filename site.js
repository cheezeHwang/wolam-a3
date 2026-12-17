export {configureTerrain} from './landscape.js';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

import {addFireEngine} from './engine.js';
import {buildBlocks} from './world.js';

export function createSite(container, {dong, onSelect, onProject, pose, engine=true} = {}) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xadc6b6);
  scene.fog = new THREE.FogExp2(0xb5c7b2, .00075);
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

  const camera = new THREE.OrthographicCamera(-140,140,100,-100,.1,1450);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = .12;
  controls.minPolarAngle = .01;
  controls.maxPolarAngle = 1.48;
  controls.autoRotateSpeed = .65;
  controls.minZoom = .38;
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
  const truck=addFireEngine(scene);
  truck.visible=engine;
  const distance = 380;
  const approach=location.hash;
  const mobile=innerWidth<791;
  // [target in metres, azimuth, polar angle, zoom]
  const views={
    '#fire':[[65,-1,17],.24,.41,5],
    '#south':[[96,-5,248],1.42,.82,mobile?.92:1.04],
    '#west':[[-26,mobile?39:24,-16],-1.70,1.09,1],
    '#east':[[72,mobile?37:19,31],1.41,1.09,1],
    '#north':[[0,mobile?38:22,-62],2.81,1.09,1],
    '#gate':[[82,-2,120],1.05,1.20,4],
    '#decks':[[4,5,1],1.1,.37,mobile?2.32:2.07],
    '#cafe':[[-22,3,17],1.82,.55,4.05],
    '#north-stair':[[-27,3,-79],2.57,.9,4]
  };
  const [target,azimuth,angle,zoom]=views[approach]||[[0,30,0],-.99,.91,1];
  const orbitTarget=new THREE.Vector3(...target);
  let top = approach==='#garden';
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
  }
  function positionCamera() {
    const polar=top ? .01 : angle, bearing=top ? 0 : azimuth;
    const scale=Math.min((width-36)/212,Math.max(height*.48,height-278)/(innerWidth<791?245:264));
    const center=top?new THREE.Vector3(1,3,10+(innerWidth<791?17:36)/scale):orbitTarget;
    controls.target.copy(center);
    camera.position.set(
      center.x + distance*Math.sin(polar)*Math.sin(bearing),
      center.y + distance*Math.cos(polar),
      center.z + distance*Math.sin(polar)*Math.cos(bearing),
    );
    camera.zoom=top?scale*(camera.top-camera.bottom)/height:zoom;
    camera.updateProjectionMatrix();
    controls.update();
  }
  function select(next) {
    for(const [id,materials] of Object.entries(selectable)){
      for(const material of materials) material.color.set(Number(id)===Number(next) ? 0xffe9c4 : 0xffffff);
    }
    requestRender = true;
  }
  function project() {
    if(!onProject) return;
    onProject(Object.entries(anchors).map(([id,point]) => {
      projected.copy(point).project(camera);
      return {dong:Number(id),x:(projected.x*.5+.5)*width,y:(.5-projected.y*.5)*height};
    }));
  }
  let requestRender = true;
  let frame;
  let down;
  const raycaster = new THREE.Raycaster();
  function onDown(event) {
    if(event.button===0) down = [event.clientX,event.clientY];
  }
  function onUp(event) {
    if(!down || event.button!==0) return;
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
  fit();
  positionCamera();
  if(pose){
    top=pose.top;
    controls.target.copy(pose.target);
    controls.autoRotate=pose.rotate;
    camera.position.copy(pose.position);
    camera.zoom=pose.zoom;
    camera.updateProjectionMatrix();
    controls.update();
  }
  select(dong);
  function animate() {
    controls.update();
    if(requestRender){
      renderer.render(scene,camera);
      project();
      requestRender = false;
    }
    frame = requestAnimationFrame(animate);
  }
  frame = requestAnimationFrame(animate);

  return {
    select,
    getPose(){return {top,rotate:controls.autoRotate,target:controls.target.clone(),position:camera.position.clone(),zoom:camera.zoom}},
    zoom(factor){
      camera.zoom = THREE.MathUtils.clamp(camera.zoom*factor,controls.minZoom,controls.maxZoom);
      camera.updateProjectionMatrix();
      invalidate();
    },
    reset(){
      top = approach==='#garden';
      positionCamera();
      invalidate();
    },
    setTop(enabled){
      top = enabled;
      positionCamera();
      invalidate();
    },
    setEngine(enabled){
      truck.visible=enabled;
      renderer.shadowMap.needsUpdate=true;
      invalidate();
    },
    setRotate(enabled){
      controls.autoRotate = enabled;
      invalidate();
    },
    dispose(){
      cancelAnimationFrame(frame);
      resize.disconnect();
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown',onDown);
      renderer.domElement.removeEventListener('pointerup',onUp);
      const geometries = new Set();
      const materials = new Set();
      const textures = new Set([front,back,end]);
      scene.traverse(object => {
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

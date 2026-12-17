import * as THREE from 'three';
import {grade} from './landscape.js';
import {addSky} from './sky.js';

const clamp=THREE.MathUtils.clamp;
const tau=Math.PI*2;
const directions=['북','북동','동','남동','남','남서','서','북서'];
const flightKeys=new Set(['KeyA','KeyD','KeyW','KeyS','KeyQ','KeyE','ShiftLeft','ShiftRight',
  'ArrowUp','ArrowDown','ArrowLeft','ArrowRight']);

// A padded, oriented footprint per building wing. Keep flights clear of the
// same A3, B2 and community volumes used by the sight-line calculation.
function buildingBounds(scene){
  const walls=[],center=new THREE.Vector3(),side=new THREE.Vector3();
  scene.updateMatrixWorld(true);
  scene.traverse(part=>{
    if(!part.isMesh||!(part.userData.dong||part.userData.neighbour||part.userData.facility))return;
    part.getWorldPosition(center);
    side.set(1,0,0).transformDirection(part.matrixWorld);
    const w=part.scale.x/2+1.8,d=part.scale.z/2+1.8;
    walls.push({x:center.x,z:center.z,c:side.x,s:side.z,w,d,r:w+d,
      bottom:center.y-part.scale.y/2-1.6,top:center.y+part.scale.y/2+3.8});
  });
  return (x,y,z)=>{
    for(const box of walls){
      if(y>box.top||y<box.bottom)continue;
      const u=x-box.x,v=z-box.z;
      if(Math.abs(u)>box.r||Math.abs(v)>box.r)continue;
      if(Math.abs(u*box.c+v*box.s)<box.w&&Math.abs(v*box.c-u*box.s)<box.d)return true;
    }
    return false;
  };
}

export function createFlight(scene,canvas){
  const camera=new THREE.PerspectiveCamera(53,1,.24,4800);
  const sky=new THREE.Group(),colour=new THREE.Color(0xd0e7ee);
  const blocked=buildingBounds(scene);
  const light=new THREE.Vector3(-155,215,-95).normalize();
  addSky(sky,{angle:0,height:0})(colour,1,{dx:light.x,dy:light.y,dz:light.z});
  scene.add(sky);
  sky.visible=false;
  const fog=scene.fog;
  const haze=new THREE.FogExp2(colour,.0008);
  const pos=camera.position;
  const keys=new Set(), pointers=new Map(),velocity=new THREE.Vector3();
  const $=id=>document.getElementById(id);
  const stick=$('moveStick'),knob=$('stickKnob'),hud=$('flightHud');
  const binds=new AbortController();
  const listen=(el,type,cb,options={})=>el.addEventListener(type,cb,{...options,signal:binds.signal});
  let active=false,ready=false,heading=0,pitch=0,aim=0,tilt=0,zoom=1;
  let pad=null,sx=0,sy=0,up=0,priorPinch=0,heightPointer=null;
  let riseHeld=false;
  let lastReadout='',lastBearing;
  const canFly=()=>active&&!document.querySelector('dialog[open]')&&!document.hidden;
  function fit(w,h){
    camera.aspect=w/h;
    camera.fov=clamp(53+28*(1-camera.aspect),51,73);
    camera.updateProjectionMatrix();
  }
  function readout(){
    const bearing=Math.round(heading*360/tau%360+360)%360;
    if(lastBearing!==bearing){
      $('headingArrow').style.transform='rotate('+bearing+'deg)';
      $('headingText').textContent=directions[Math.round(bearing/45)%8]+' '+String(bearing).padStart(3,'0')+'°';
      lastBearing=bearing;
    }
    const h=Math.round(pos.y-grade(pos.x,pos.z)),v=Math.round(velocity.length()*3.6);
    const key=[h,v,camera.zoom.toFixed(1)].join('/');
    if(lastReadout===key)return;
    $('flightHeight').textContent=h+' m';
    $('flightSpeed').textContent=v+' km/h';
    $('flightZoom').textContent=camera.zoom.toFixed(1)+'×';
    lastReadout=key;
  }
  function orient(){
    camera.rotation.set(pitch,-heading,0,'YXZ');
    camera.updateMatrixWorld();
    readout();
  }
  function clearPad(){
    pad=null;sx=sy=0;
    knob.style.transform='';
    stick.classList.remove('held');
  }
  function clearAltitude(){
    heightPointer=null;up=0;
    hud.querySelectorAll('[data-rise]').forEach(b=>b.classList.remove('held'));
  }
  function release(){
    clearPad();clearAltitude();pointers.clear();keys.clear();priorPinch=0;
    velocity.set(0,0,0);canvas.classList.remove('looking');
  }
  function reset(){
    release();
    const portrait=camera.aspect<.9;
    pos.set(...(portrait?[-179,209,165]:[-197,155,106]));
    const target=new THREE.Vector3(0,portrait?26:22,4);
    const delta=target.sub(pos);
    heading=aim=Math.atan2(delta.x,-delta.z);
    pitch=tilt=Math.atan2(delta.y,Math.hypot(delta.x,delta.z));
    camera.zoom=zoom=1;
    camera.updateProjectionMatrix();
    orient();ready=true;
  }
  function setActive(value,pose){
    release();active=value;sky.visible=value;scene.fog=value?haze:fog;
    if(!active)return;
    if(pose){
      pos.copy(pose.position);heading=aim=pose.heading;pitch=tilt=pose.pitch;
      zoom=camera.zoom=pose.zoom;camera.updateProjectionMatrix();
      ready=true;
    }
    if(!ready)reset();
    orient();
  }
  function lens(factor){
    zoom=clamp(zoom*factor,.72,3.5);
  }

  // Ground-relative controls allow independent looking, travelling and
  // changing altitude. Substeps prevent a slow frame from skipping a wall.
  function move(dt){
    const n=Math.max(1,Math.ceil(velocity.length()*dt/.8));
    const {x,y,z}=velocity,step=dt/n;
    for(let i=0;i<n;i++){
      const a=clamp(pos.x+x*step,-540,540),b=clamp(pos.z+z*step,-540,580);
      const c=clamp(pos.y+y*step,grade(pos.x,pos.z)+2.5,420);
      if(!blocked(pos.x,c,pos.z))pos.y=c;
      const xa=Math.max(pos.y,grade(a,pos.z)+2.5);
      if(!blocked(a,xa,pos.z)){pos.x=a;pos.y=xa}
      const zb=Math.max(pos.y,grade(pos.x,b)+2.5);
      if(!blocked(pos.x,zb,b)){pos.z=b;pos.y=zb}
    }
  }
  const held=key=>Number(keys.has(key));
  function update(dt){
    if(!active)return false;
    if(!canFly()){release();return false}
    const turn=dt*1.09/Math.max(1,zoom*.7);
    aim+=(held('ArrowRight')-held('ArrowLeft'))*turn;
    tilt=clamp(tilt+(held('ArrowUp')-held('ArrowDown'))*turn,-1.565,1.46);
    const a=1-Math.exp(-14*dt);
    const looking=Math.abs(heading-aim)+Math.abs(tilt-pitch)>.00002;
    heading+=(aim-heading)*a;pitch+=(tilt-pitch)*a;
    const focusing=Math.abs(camera.zoom-zoom)>.0001;
    if(focusing){camera.zoom+=(zoom-camera.zoom)*a;camera.updateProjectionMatrix()}
    const h=pos.y-grade(pos.x,pos.z);
    const rate=Math.min(30,5+h*.157)*(keys.has('ShiftLeft')||keys.has('ShiftRight')?2.15:1);
    const strafe=sx+held('KeyD')-held('KeyA'),forward=sy+held('KeyW')-held('KeyS');
    if(up)riseHeld=true;
    const rise=clamp(up+held('KeyE')-held('KeyQ'),-1,1);
    const mag=rate/Math.max(1,Math.hypot(strafe,forward));
    const sin=Math.sin(heading),cos=Math.cos(heading);
    const vx=(strafe*cos+forward*sin)*mag,vz=(strafe*sin-forward*cos)*mag;
    const ease=1-Math.exp(-9*dt);
    velocity.x+=(vx-velocity.x)*ease;
    velocity.z+=(vz-velocity.z)*ease;
    velocity.y+=(rise*rate*.77-velocity.y)*ease;
    const moving=velocity.lengthSq()>.0001;
    if(moving)move(dt);
    else velocity.set(0,0,0);
    if(moving||looking||focusing)orient();
    return moving||looking||focusing;
  }

  const pinch=()=>{
    const [a,b]=pointers.values();
    return a&&b?Math.hypot(a.x-b.x,a.y-b.y):0;
  };
  listen(canvas,'pointerdown',e=>{
    if(!canFly()||e.button!==0)return;
    canvas.focus({preventScroll:true});
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    priorPinch=pinch();canvas.classList.add('looking');
  });
  listen(canvas,'pointermove',e=>{
    const p=pointers.get(e.pointerId);
    if(!active||!p)return;
    const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
    if(pointers.size>1){
      const d=pinch();
      if(priorPinch>3&&d>3)lens(d/priorPinch);
      priorPinch=d;return;
    }
    const sensitivity=2.35/Math.max(340,Math.min(690,canvas.clientWidth))/zoom;
    aim+=dx*sensitivity;
    tilt=clamp(tilt-dy*sensitivity,-1.565,1.46);
  });
  function endLook(e){
    if(!pointers.delete(e.pointerId))return;
    priorPinch=pinch();
    if(!pointers.size)canvas.classList.remove('looking');
  }
  for(const ev of ['pointerup','pointercancel','lostpointercapture'])listen(canvas,ev,endLook);
  listen(canvas,'wheel',e=>{
    if(!canFly())return;
    e.preventDefault();
    const dy=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?300:1);
    lens(Math.exp(-clamp(dy,-240,240)*.00185));
  },{passive:false});
  listen(window,'keydown',e=>{
    if(!canFly()||!flightKeys.has(e.code)||e.ctrlKey||e.metaKey||e.altKey)return;
    if(e.target.closest?.('input,textarea,select,[contenteditable]'))return;
    e.preventDefault();keys.add(e.code);
  });
  listen(window,'keyup',e=>keys.delete(e.code));
  listen(window,'blur',release);
  listen(document,'visibilitychange',release);

  // Pointer capture keeps the stick engaged while a second finger pans.
  function steer(e){
    if(pad!==e.pointerId)return;
    const rect=stick.getBoundingClientRect(),r=rect.width*.355;
    let x=(e.clientX-rect.left-rect.width/2)/r,y=(e.clientY-rect.top-rect.height/2)/r;
    const length=Math.max(1,Math.hypot(x,y));x/=length;y/=length;
    sx=x;sy=-y;knob.style.transform='translate('+x*r*.8+'px,'+y*r*.8+'px)';
  }
  listen(stick,'pointerdown',e=>{
    if(!canFly()||pad!==null)return;
    e.preventDefault();pad=e.pointerId;stick.setPointerCapture(pad);
    stick.classList.add('held');steer(e);
  });
  listen(stick,'pointermove',steer);
  for(const ev of ['pointerup','pointercancel','lostpointercapture'])
    listen(stick,ev,e=>{if(e.pointerId===pad)clearPad()});
  for(const b of hud.querySelectorAll('[data-rise]')){
    listen(b,'pointerdown',e=>{
      if(!canFly()||heightPointer!==null)return;
      riseHeld=false;
      heightPointer=e.pointerId;b.setPointerCapture(e.pointerId);b.classList.add('held');up=+b.dataset.rise;
    });
    for(const ev of ['pointerup','pointercancel','lostpointercapture'])
      listen(b,ev,e=>{if(e.pointerId===heightPointer)clearAltitude()});
    listen(b,'click',e=>{
      // A quick tap can start and end between animation frames.
      if(canFly()&&(e.detail===0||!riseHeld))velocity.y=+b.dataset.rise*16;
    });
  }
  return {camera,fit,reset,update,setActive,zoom:lens,
    pose:()=>({position:pos.clone(),pitch,heading,zoom}),
    dispose(){release();binds.abort()}};
}

import * as THREE from 'three';
import {addTrafficLamps} from './traffic-lamps.js';
import {carDistance,fadeDistance,trafficLanes,trafficTime} from './traffic-motion.js';
import {grade} from './landscape.js';

const pavement=.06;
const colors=[0xf3eee4,0x354852,0x9fa7aa,0x355d78,0x9c4944,0x6c7460,0x363534,
  0x6d232c,0xded3bd,0x376073,0x4c535e,0xa78160,0xecedf0,0x5a5c54];

function shell(rings) {
  const positions=[], indices=[];
  for (const [y,left,right,front,rear] of rings) {
    const corners = [[-left,rear+.14],[-left+.14,rear],[right-.14,rear],[right,rear+.14],
      [right,front-.14],[right-.14,front],[-left+.14,front],[-left,front-.14]];
    for (const [x,z] of corners) positions.push(x,y,z);
  }
  for(let row=1;row<rings.length;row++) {
    for(let i=0;i<8;i++) {
      const a=(row-1)*8+i,b=(row-1)*8+(i+1)%8;
      indices.push(a,a+8,b,b,a+8,b+8);
    }
  }
  const top=(rings.length-1)*8;
  for(let i=1;i<7;i++) indices.push(top,top+i+1,top+i);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setIndex(indices);
  const flat = geometry.toNonIndexed();
  flat.computeVertexNormals();
  geometry.dispose();
  return flat;
}

function combine(geometries) {
  const positions=[], normals=[];
  for (const geometry of geometries) {
    const source = geometry.index ? geometry.toNonIndexed() : geometry;
    positions.push(...source.attributes.position.array);
    normals.push(...source.attributes.normal.array);
    source.dispose();
    if (source!==geometry) geometry.dispose();
  }
  const joined = new THREE.BufferGeometry();
  joined.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  joined.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
  return joined;
}

function fadeInstances(material) {
  material.onBeforeCompile = shader => {
    shader.vertexShader = 'attribute float trafficOpacity; varying float vTrafficOpacity;\n'+
      shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nvTrafficOpacity = trafficOpacity;');
    shader.fragmentShader = 'varying float vTrafficOpacity;\n'+shader.fragmentShader
      .replace('#include <alphatest_fragment>', `#include <alphatest_fragment>
        if (vTrafficOpacity < 1.0) {
          vec2 pixel = floor(gl_FragCoord.xy);
          float threshold = fract(52.9829189 * fract(dot(pixel, vec2(.06711056, .00583715))));
          if (vTrafficOpacity <= threshold) discard;
        }`);
  };
}

export function addTraffic(scene) {
  const lanes = trafficLanes();
  const cars = lanes.flatMap(drive=>drive.cars.map((_,slot)=>({drive,slot})));
  const group = new THREE.Group();
  group.name = 'Perimeter road traffic';
  scene.add(group);
  const updateLamps=addTrafficLamps(group);
  const opacity = new THREE.InstancedBufferAttribute(new Float32Array(cars.length),1)
    .setUsage(THREE.DynamicDrawUsage);
  const parts = [];
  function batch(geometry,material) {
    geometry.setAttribute('trafficOpacity',opacity);
    fadeInstances(material);
    const batch = new THREE.InstancedMesh(geometry,material,cars.length);
    batch.frustumCulled = false;
    batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    group.add(batch);
    parts.push(batch);
    return batch;
  }
  const paint = new THREE.MeshStandardMaterial({color:0xffffff,metalness:.18,roughness:.42});
  const glass = new THREE.MeshStandardMaterial({color:0x233b47,metalness:.35,roughness:.23});
  const rubber = new THREE.MeshStandardMaterial({color:0x242525,roughness:.88});
  const chrome = new THREE.MeshStandardMaterial({color:0x9da5a6,metalness:.48,roughness:.45});
  const lamp = new THREE.MeshStandardMaterial({color:0xf2f4e8,emissive:0x696b62,emissiveIntensity:.35});
  const tail = new THREE.MeshStandardMaterial({color:0xffffff,emissive:0x36080d,emissiveIntensity:.4});
  const box = (x,y,z,w,h,d) => new THREE.BoxGeometry(w,h,d).translate(x,y,z);
  const body=batch(combine([
    shell([[.24,.82,.82,2.02,-2.02],[.43,.91,.91,2.19,-2.13],[.76,.89,.89,2.1,-2.06],
      [.89,.80,.80,1.84,-1.88]]),
    shell([[1.30,.64,.64,.33,-1.09],[1.40,.59,.59,.22,-1.02]]),
    box(-.95,.98,.66,.22,.10,.21),box(.95,.98,.66,.22,.10,.21)
  ]),paint);
  batch(shell([[.84,.82,.82,1.12,-1.61],[1.30,.64,.64,.33,-1.09],
    [1.34,.60,.60,.27,-1.05]]),glass);
  const wheels = [], hubs = [];
  for(const x of [-1,1]) for(const z of [-1.32,1.31]) {
    wheels.push(new THREE.CylinderGeometry(.34,.34,.22,12).rotateZ(Math.PI/2).translate(x*.84,.34,z));
    hubs.push(new THREE.CylinderGeometry(.192,.192,.025,10).rotateZ(Math.PI/2).translate(x*.96,.34,z));
  }
  batch(combine([...wheels,box(0,.48,2.17,.91,.17,.07)]),rubber);
  batch(combine(hubs),chrome);
  batch(combine([-1,1].map(x=>box(x*.65,.67,2.13,.29,.12,.085))),lamp);
  const tailLights=batch(combine([-1,1].map(x=>box(x*.65,.65,-2.08,.27,.13,.085))),tail);
  const blink=new Uint8Array(cars.length).fill(255);
  const tint=new THREE.Color();
  const bodystyles=new Int16Array(cars.length).fill(-1);

  const shadowGeo = new THREE.PlaneGeometry(2.72,5.1).rotateX(-Math.PI/2);
  shadowGeo.setAttribute('trafficOpacity',opacity);
  const shadowMaterial = new THREE.ShaderMaterial({
    transparent:true, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-1, polygonOffsetUnits:-1,
    vertexShader:`attribute float trafficOpacity; varying vec2 vUv; varying float vOpacity;
      void main() {
        vUv = uv; vOpacity = trafficOpacity;
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position,1.);
      }`,
    fragmentShader:`varying vec2 vUv; varying float vOpacity;
      void main() {
        float d = length(abs(vUv-.5)*vec2(1.8,1.75));
        gl_FragColor = vec4(.02,.024,.024,vOpacity*.38*(1.-smoothstep(.26,.92,d)));
      }`
  });
  const shadows = new THREE.InstancedMesh(shadowGeo,shadowMaterial,cars.length);
  shadows.frustumCulled = false;
  shadows.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  group.add(shadows);

  const transform = new THREE.Object3D();
  const p=new THREE.Vector3(), ahead=new THREE.Vector3(), behind=new THREE.Vector3();
  const up=new THREE.Vector3(0,1,0), direction=new THREE.Vector3();
  const right=new THREE.Vector3(), normal=new THREE.Vector3();
  const orientation=new THREE.Matrix4();

  function update(elapsedSeconds) {
    const time=trafficTime(elapsedSeconds);
    updateLamps(elapsedSeconds);
    let count=0,changed=false,repainted=false;
    cars.forEach(({drive,slot},i) => {
      const {curve,length}=drive;
      const d=carDistance(drive,slot,time);
      const edge=Math.min(d,length-d);
      if(edge<=0)return;
      const instance=count++;
      const color=i%colors.length;
      if(bodystyles[instance]!==color){
        bodystyles[instance]=color;repainted=true;
        body.setColorAt(instance,tint.setHex(colors[color]));
      }
      const braking=Number(d>fadeDistance&&d<length-fadeDistance&&
        carDistance(drive,slot,trafficTime(elapsedSeconds+.1))-d<.48);
      if(blink[instance]!==braking){
        blink[instance]=braking;changed=true;
        tailLights.setColorAt(instance,tint.setHex(braking?0xff2826:0x932529));
      }
      opacity.setX(instance,THREE.MathUtils.smoothstep(edge,0,fadeDistance));
      curve.getPointAt(d/length,p);
      curve.getPointAt(Math.min(d+1.32,length)/length,ahead);
      curve.getPointAt(Math.max(d-1.32,0)/length,behind);
      ahead.y=grade(ahead.x,ahead.z);
      behind.y=grade(behind.x,behind.z);
      direction.subVectors(ahead,behind).normalize();
      right.crossVectors(up,direction).normalize();
      normal.crossVectors(direction,right);
      transform.quaternion.setFromRotationMatrix(orientation.makeBasis(right,normal,direction));
      transform.position.set(p.x,(ahead.y+behind.y)/2+pavement,p.z);
      const profile = (i*5)%7;
      transform.scale.set(profile===0?1.08:.96+(i%3)*.035, profile===0?1.18:.95+(i%3)*.055,
        profile===0?1.08:.91+(i%4)*.045);
      transform.updateMatrix();
      shadows.setMatrixAt(instance,transform.matrix);
      for (const mesh of parts) mesh.setMatrixAt(instance,transform.matrix);
    });
    if(changed)tailLights.instanceColor.needsUpdate=true;
    if(repainted)body.instanceColor.needsUpdate=true;
    opacity.needsUpdate = true;
    for(const mesh of [...parts,shadows]){
      mesh.count=count;
      mesh.instanceMatrix.needsUpdate=true;
    }
  }
  update(0);
  return update;
}

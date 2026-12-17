import * as THREE from 'three';
import {westRoad, northRoad, eastRoad, wx, wz} from './levels.js';
import {grade} from './landscape.js';

const cycle = 140;
const fps = 4;
const slots = cycle * fps;
const pavement = .06;
const fadeDistance = 22;
const laneOffset = 2.65;
const colors = [0xf3eee4, 0x354852, 0x9fa7aa, 0x355d78, 0x9c4944, 0x6c7460, 0x363534];

function lane(path, reverse) {
  const center = path.map(([x,z]) => new THREE.Vector3(wx(x),0,wz(z)));
  if (reverse) center.reverse();
  const points = center.map((p,i) => {
    const dir = center[Math.min(i+1,center.length-1)].clone()
      .sub(center[Math.max(0,i-1)]).normalize();
    return p.clone().add(new THREE.Vector3(-dir.z,0,dir.x).multiplyScalar(laneOffset));
  });
  const knots = [points[0]];
  for (let i=1; i<points.length-1; i++) {
    for (const neighbor of [points[i-1],points[i+1]]) {
      const delta = neighbor.clone().sub(points[i]);
      knots.push(points[i].clone().add(delta.setLength(Math.min(5,delta.length()*.4))));
    }
  }
  knots.push(points.at(-1));
  const curve = new THREE.CatmullRomCurve3(knots);
  curve.arcLengthDivisions = 1600;
  return curve;
}

function makeSchedule() {
  const roadways = [
    [westRoad, 11.2, 6], [northRoad, 10, 5], [eastRoad, 8, 4]
  ];
  const cars = [];
  const lanes = roadways.flatMap(([path,speed,count],road) => [false,true].map(reverse => {
    const curve = lane(path,reverse);
    const length = curve.getLength();
    const samples = Array.from({length:slots}, (_,tick) => {
      const d = tick*speed/fps;
      return d<length ? curve.getPointAt(d/length) : null;
    });
    return {road,curve,length,speed,count,samples};
  }));
  for (let index=0; index<lanes.length; index++) {
    const drive = lanes[index];
    for (let i=0; i<drive.count; i++) {
      // Pick departure times once, with clearance at conflicting junctions.
      const target = Math.round((i+.21*index)*slots/drive.count) % slots;
      for (let shift=0; shift<slots; shift++) {
        const start = (target+shift)%slots;
        const conflict = cars.some(other => {
          if (drive === other.drive) {
            const gap = Math.abs(start-other.start);
            return Math.min(gap,slots-gap)<11*fps;
          }
          if (drive.road === other.drive.road) return false;
          return drive.samples.some((point,tick) => {
            const next = other.drive.samples[(tick+start-other.start+slots)%slots];
            return point && next && point.distanceToSquared(next)<49;
          });
        });
        if (conflict) continue;
        cars.push({drive,start});
        break;
      }
    }
  }
  return cars;
}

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
  const cars = makeSchedule();
  const group = new THREE.Group();
  group.name = 'Perimeter road traffic';
  scene.add(group);
  const opacity = new THREE.InstancedBufferAttribute(new Float32Array(cars.length),1)
    .setUsage(THREE.DynamicDrawUsage);
  const parts = [];
  function batch(geometry,material,painted=false) {
    geometry.setAttribute('trafficOpacity',opacity);
    fadeInstances(material);
    const batch = new THREE.InstancedMesh(geometry,material,cars.length);
    batch.frustumCulled = false;
    batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    group.add(batch);
    parts.push(batch);
    if(painted) cars.forEach((_,i)=>batch.setColorAt(i,new THREE.Color(colors[i%colors.length])));
  }
  const paint = new THREE.MeshStandardMaterial({color:0xffffff,metalness:.18,roughness:.42});
  const glass = new THREE.MeshStandardMaterial({color:0x233b47,metalness:.35,roughness:.23});
  const rubber = new THREE.MeshStandardMaterial({color:0x242525,roughness:.88});
  const chrome = new THREE.MeshStandardMaterial({color:0x9da5a6,metalness:.48,roughness:.45});
  const lamp = new THREE.MeshStandardMaterial({color:0xf2f4e8,emissive:0x696b62,emissiveIntensity:.35});
  const tail = new THREE.MeshStandardMaterial({color:0xb01f24,emissive:0x690c10,emissiveIntensity:.48});
  const box = (x,y,z,w,h,d) => new THREE.BoxGeometry(w,h,d).translate(x,y,z);
  batch(combine([
    shell([[.24,.82,.82,2.02,-2.02],[.43,.91,.91,2.19,-2.13],[.76,.89,.89,2.1,-2.06],
      [.89,.80,.80,1.84,-1.88]]),
    shell([[1.30,.64,.64,.33,-1.09],[1.40,.59,.59,.22,-1.02]]),
    box(-.95,.98,.66,.22,.10,.21),box(.95,.98,.66,.22,.10,.21)
  ]),paint,true);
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
  batch(combine([-1,1].map(x=>box(x*.65,.65,-2.08,.27,.13,.085))),tail);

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
    cars.forEach(({drive,start},i) => {
      const {curve,length,speed} = drive;
      const seconds = ((elapsedSeconds-start/fps)%cycle+cycle)%cycle;
      const d = Math.min(seconds*speed,length);
      const edge = Math.min(d,length-d);
      opacity.setX(i,THREE.MathUtils.smoothstep(edge,0,fadeDistance));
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
      shadows.setMatrixAt(i,transform.matrix);
      for (const mesh of parts) mesh.setMatrixAt(i,transform.matrix);
    });
    opacity.needsUpdate = true;
    shadows.instanceMatrix.needsUpdate = true;
    for (const mesh of parts) mesh.instanceMatrix.needsUpdate = true;
  }
  update(0);
  return update;
}

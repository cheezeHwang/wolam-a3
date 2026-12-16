import * as THREE from 'three';
import {ridges} from './horizon.js';

// Sky and distant elevations share the same north vector as the sunlight rays.
export function addSky(outdoors,{angle,height}){
  const uniforms={
    horizon:{value:new THREE.Color()},zenith:{value:new THREE.Color()},
    sunDir:{value:new THREE.Vector3()},glow:{value:0}
  };
  const sky=new THREE.Mesh(new THREE.SphereGeometry(3390,44,24),new THREE.ShaderMaterial({
    side:THREE.BackSide,depthWrite:false,toneMapped:false,uniforms,
    vertexShader:`
      varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform vec3 horizon,zenith,sunDir;
      uniform float glow;
      varying vec3 ray;
      void main(){
        vec3 n=normalize(ray);
        float h=max(n.y,0.);
        float alignment=max(0.,dot(n,sunDir));
        vec3 color=mix(horizon,zenith,1.-exp(-5.4*h));
        color+=vec3(1.,.87,.65)*glow*(.24*pow(alignment,18.)+.42*pow(alignment,360.)+1.65*smoothstep(.999979,.999995,alignment));
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`
  }));
  sky.renderOrder=-3;
  outdoors.add(sky);
  const bands=ridges.map((pairs,j)=>{
    const geom=new THREE.BufferGeometry(),verts=[],idx=[];
    const n=pairs.length/2,r=3000+j*180;
    const slope=k=>{
      const i=2*((k+n)%n);
      return (pairs[i+1]-height-1.53)/pairs[i];
    };
    for(let k=0;k<=n;k++){
      const a=k*2*Math.PI/n;
      const line=(slope(k-2)+2*slope(k-1)+4*slope(k)+2*slope(k+1)+slope(k+2))/10;
      const x=Math.sin(a)*r,z=-Math.cos(a)*r;
      verts.push(x,1.53+line*r,z,x,-245,z);
      const i=2*k;
      if(k<n)idx.push(i,i+1,i+2,i+1,i+3,i+2);
    }
    geom.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
    geom.setIndex(idx);
    const m=new THREE.MeshBasicMaterial({side:THREE.DoubleSide,fog:false,toneMapped:false});
    const layer=new THREE.Mesh(geom,m);
    layer.rotation.y=angle;
    layer.renderOrder=j?-2:-1;
    outdoors.add(layer);
    return m.color;
  });
  const blue=new THREE.Color(0x5b9fd9),midnight=new THREE.Color(0x101832);
  const ridge=new THREE.Color(0x5b8290),shadow=new THREE.Color(0x121c31);
  return (color,day,{dx,dy,dz})=>{
    uniforms.sunDir.value.set(dx,dy,dz);
    uniforms.glow.value=day>0&&dy>-.012?1:0;
    uniforms.horizon.value.copy(color);
    uniforms.zenith.value.copy(midnight).lerp(blue,day);
    bands[0].copy(shadow).lerp(ridge,day).lerp(color,.44);
    bands[1].copy(bands[0]).lerp(color,.57);
  };
}

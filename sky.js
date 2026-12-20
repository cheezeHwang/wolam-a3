import * as THREE from 'three';
import {ridges} from './horizon.js';

// Sky and distant elevations share the same north vector as the sunlight rays.
export function addSky(outdoors,{angle,height,photo,paintOutlook}){
  const uniforms={
    horizon:{value:new THREE.Color()},zenith:{value:new THREE.Color()},
    sunDir:{value:new THREE.Vector3()},glow:{value:0},daylight:{value:0},angle:{value:angle}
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
      uniform float glow,daylight,angle;
      varying vec3 ray;
      ${photo?`
      float hash(vec2 p) {
        vec3 r=fract(p.xyx*vec3(.1031,.1030,.0973));
        r+=dot(r,r.yzx+33.33);
        return fract((r.x+r.y)*r.z);
      }
      float noise(vec2 p) {
        vec2 i=floor(p),f=fract(p);
        vec2 u=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),
                   mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),u.x),u.y);
      }
      float clouds(vec2 p){
        mat2 turn=mat2(.84,.54,-.54,.84);
        return .55*noise(p)+.27*noise(turn*p*2.02+5.)
             +.12*noise(turn*p*4.+13.)+.06*noise(turn*p*8.1-3.);
      }`:``}
      void main(){
        vec3 n=normalize(ray);
        float h=max(n.y,0.);
        float alignment=max(0.,dot(n,sunDir));
        vec3 color=mix(horizon,zenith,1.-exp(-5.4*h));
        ${photo?`
        vec2 north=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*n.xz;
        vec2 ground=north/(.16+.84*h);
        float field=clouds(ground*vec2(2.9,4.3)+vec2(10.5,-7.));
        float curl=clouds(ground*vec2(6.4,8.1)+vec2(-19.,4.));
        float opacity=smoothstep(.53,.735,field+.052*curl)*smoothstep(.004,.10,h);
        float silver=clamp(.64+alignment*.51-field*.34,0.,1.);
        vec3 cloud=mix(vec3(.33,.40,.48),vec3(.94,.91,.85),silver);
        vec3 dusk=mix(vec3(.041,.049,.082),vec3(.55,.25,.133),pow(alignment,4.)*glow);
        color=mix(color,mix(dusk,cloud,daylight),opacity*.82);
        vec2 starGrid=vec2(atan(n.x,n.z)+3.142,n.y)*vec2(207.,185.);
        vec2 cell=floor(starGrid);
        float star=1.-smoothstep(.018,.127,length(fract(starGrid)-.2-.60*vec2(hash(cell+5.),hash(cell-9.))));
        color+=vec3(.59,.72,1.)*star*step(.993,hash(cell))*.24
          *(1.-smoothstep(0.,.12,daylight))*smoothstep(.11,.37,h)*(1.-opacity);
        `:``}
        color+=vec3(1.,.87,.65)*glow*(.24*pow(alignment,18.)+.42*pow(alignment,360.)+1.65*smoothstep(.999979,.999995,alignment));
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`
  }));
  sky.renderOrder=photo?2:-3;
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
    layer.renderOrder=photo?1:j?-2:-1;
    outdoors.add(layer);
    return m.color;
  });
  const blue=new THREE.Color(photo?0x6aa2d6:0x5b9fd9),midnight=new THREE.Color(photo?0x0c1428:0x101832);
  const ridge=new THREE.Color(0x5b8290),shadow=new THREE.Color(0x121c31);
  return (color,day,{dx,dy,dz})=>{
    uniforms.sunDir.value.set(dx,dy,dz);
    uniforms.glow.value=day>0&&dy>-.012?1:0;
    uniforms.daylight.value=day;
    uniforms.horizon.value.copy(color);
    uniforms.zenith.value.copy(midnight).lerp(blue,day);
    bands[0].copy(shadow).lerp(ridge,day).lerp(color,.44);
    bands[1].copy(bands[0]).lerp(color,.57);
    paintOutlook?.(day,{dx,dy,dz});
  };
}

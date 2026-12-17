import * as THREE from 'three';

// Keep the district's colour and depth while the camera is still. Replaying
// depth lets a moving car pass behind a tree or tower without redrawing the
// entire district for every step a pedestrian takes.
export function createSiteRenderer(renderer,scene,actors){
  const gl=renderer.getContext();
  const supported=renderer.extensions.has('EXT_color_buffer_float');
  const samples=supported&&gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA16F,gl.SAMPLES)?.includes(4)?4:0;
  const depthTexture=new THREE.DepthTexture(1,1,THREE.UnsignedIntType);
  const target=new THREE.WebGLRenderTarget(1,1,{
    depthTexture,type:THREE.HalfFloatType,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter
  });
  const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({
    uniforms:{base:{value:target.texture},depthImage:{value:depthTexture}},
    depthFunc:THREE.AlwaysDepth,
    vertexShader:`
      varying vec2 coord;
      void main(){
        coord=uv;
        gl_Position=vec4(position.xy,0.,1.);
      }`,
    fragmentShader:`
      varying vec2 coord;
      uniform sampler2D base;
      uniform highp sampler2D depthImage;
      void main(){
        gl_FragColor=texture2D(base,coord);
        gl_FragDepth=texture2D(depthImage,coord).x;
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));
  quad.frustumCulled=false;quad.renderOrder=-100;
  actors.add(quad);
  for(const o of scene.children){
    if(!o.isLight)continue;
    const light=o.clone();light.castShadow=false;actors.add(light);
  }
  const size=new THREE.Vector2();
  return {
    render(camera,changed){
      actors.fog=scene.fog;
      renderer.getDrawingBufferSize(size);
      const count=size.x*size.y;
      const cache=supported&&count<4000000;
      quad.visible=cache;
      if(cache){
        if(changed||size.x!==target.width||size.y!==target.height){
          target.samples=count<=1350000?samples:0;
          target.setSize(size.x,size.y);
          renderer.setRenderTarget(target);
          renderer.render(scene,camera);
          renderer.setRenderTarget(null);
        }
        renderer.render(actors,camera);
      }else{
        renderer.render(scene,camera);
        renderer.autoClear=false;
        renderer.render(actors,camera);
        renderer.autoClear=true;
      }
    },
    dispose(){target.dispose()}
  };
}

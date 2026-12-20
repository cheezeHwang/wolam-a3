import * as THREE from 'three';

export function createPhotoReflectionTarget(renderer) {
  return new THREE.WebGLRenderTarget(1,1,{
    type: renderer.extensions.has('EXT_color_buffer_float')?THREE.HalfFloatType:THREE.UnsignedByteType,
    depthBuffer:true, minFilter:THREE.LinearFilter, magFilter:THREE.LinearFilter
  });
}

export function photoReflections(scene, renderer, camera, groups, mirrorMaterial, reflected) {
  const mirroredCamera = new THREE.PerspectiveCamera();
  const active = {value:0}, reflection = {value:reflected.texture};
  const offset = {value:new THREE.Vector4()};
  const viewProjection = {value:new THREE.Matrix4()};
  const direction = new THREE.Vector3();
  const forward = new THREE.Vector3();
  const clipping = new THREE.Plane();
  const frustum = new THREE.Frustum();
  const reflectionMeshes = [], materials = new Set();

  for (const group of groups) group.traverse(mesh=>{
    if(!mesh.isMesh || mesh.userData.noReflection || !(mesh.material===mirrorMaterial || mesh.userData.photoMirror))return;
    const material = mesh.material;
    const bounds = new THREE.Box3();
    mesh.geometry.computeBoundingBox();
    const local = mesh.geometry.boundingBox;
    const extent = local.getSize(new THREE.Vector3());
    const axis = extent.x<extent.y && extent.x<extent.z ? 'x' : extent.y<extent.z ? 'y' : 'z';
    reflectionMeshes.push({mesh,bounds,local,axis,center:new THREE.Vector3(),normal:new THREE.Vector3()});
    if(materials.has(material)||!material.isMeshStandardMaterial)return;
    materials.add(material);
    const original = material.onBeforeCompile.bind(material), key = material.customProgramCacheKey();
    material.customProgramCacheKey = () => `${key}|photo-reflector`;
    material.onBeforeCompile = (shader, renderer) => {
      original(shader, renderer);
      Object.assign(shader.uniforms,{photoMirrorActive:active,photoMirrorMap:reflection,
        photoMirrorPlane:offset,photoMirrorVP:viewProjection});
      shader.fragmentShader = `
        uniform float photoMirrorActive;
        uniform sampler2D photoMirrorMap;
        uniform vec4 photoMirrorPlane;
        uniform mat4 photoMirrorVP;
      `+shader.fragmentShader.replace('#include <opaque_fragment>', `
        if(photoMirrorActive > .001 && abs(dot(vPhotoWorld,photoMirrorPlane.xyz)+photoMirrorPlane.w)<.035){
          vec4 mirrorClip = photoMirrorVP * vec4(vPhotoWorld,1.);
          vec2 mirrorUV = mirrorClip.xy / mirrorClip.w * .5 + .5;
          if(mirrorClip.w>0. && all(greaterThan(mirrorUV,vec2(0.))) && all(lessThan(mirrorUV,vec2(1.)))){
            vec3 mirroredScene = texture2D(photoMirrorMap,mirrorUV).rgb;
            outgoingLight = mix(outgoingLight,mirroredScene * vec3(.91,.94,.94),photoMirrorActive);
          }
        }
        #include <opaque_fragment>
      `);
    };
  });

  return {
    render(quality,overview,width,height) {
      active.value=0;
      if(!quality||overview||!reflectionMeshes.length)return;
      scene.updateMatrixWorld(true);
      camera.updateMatrixWorld(true);
      frustum.setFromProjectionMatrix(viewProjection.value.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      camera.getWorldDirection(forward);
      let candidate, score=-Infinity;
      for(const part of reflectionMeshes){
        const {mesh,bounds,local,center,normal,axis}=part;
        let visible=true;
        for(let parent=mesh;parent;parent=parent.parent)visible=visible&&parent.visible;
        if(!visible)continue;
        bounds.copy(local).applyMatrix4(mesh.matrixWorld);
        if(!frustum.intersectsBox(bounds))continue;
        bounds.getCenter(center);
        direction.subVectors(center,camera.position);
        const distance=direction.length();
        if(distance<.18||distance>(quality===2?4.2:2.7))continue;
        const rating=direction.normalize().dot(forward)-distance*.13;
        if(rating<score)continue;
        normal.set(0,0,0);
        normal[axis]=1;
        normal.transformDirection(mesh.matrixWorld);
        if(normal.dot(direction)>0)normal.negate();
        candidate=part;score=rating;
      }
      if(!candidate)return;
      const {center,normal}=candidate;
      mirroredCamera.copy(camera,false);
      mirroredCamera.position.copy(camera.position).sub(center).reflect(normal).add(center);
      mirroredCamera.up.set(0,1,0).applyQuaternion(camera.quaternion).reflect(normal);
      mirroredCamera.lookAt(forward.reflect(normal).add(mirroredCamera.position));
      mirroredCamera.updateMatrixWorld(true);
      viewProjection.value.multiplyMatrices(mirroredCamera.projectionMatrix,mirroredCamera.matrixWorldInverse);
      clipping.setFromNormalAndCoplanarPoint(normal,center);
      offset.value.set(normal.x,normal.y,normal.z,clipping.constant);
      clipping.constant-=.017;
      const ratio=Math.min(quality===2?.74:.52,600/Math.max(width,height));
      const w=Math.max(1,Math.round(width*ratio)),h=Math.max(1,Math.round(height*ratio));
      if(w!==reflected.width||h!==reflected.height)reflected.setSize(w,h);
      const previous = renderer.clippingPlanes;
      const shadowUpdate = renderer.shadowMap.needsUpdate;
      renderer.shadowMap.needsUpdate=false;
      renderer.clippingPlanes=[clipping];
      reflection.value=null;
      try{
        renderer.setRenderTarget(reflected);
        renderer.render(scene,mirroredCamera);
      }finally{
        renderer.setRenderTarget(null);
        renderer.clippingPlanes=previous;
        renderer.shadowMap.needsUpdate=shadowUpdate;
        reflection.value=reflected.texture;
      }
      active.value=candidate.mesh.userData.photoReflection??.94;
    }
  };
}

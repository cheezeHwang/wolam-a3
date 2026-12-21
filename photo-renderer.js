import * as THREE from 'three';

export function createPhotoRenderer(renderer) {
  const gl = renderer.getContext();
  const floatColor = renderer.extensions.has('EXT_color_buffer_float');
  const type = floatColor ? THREE.HalfFloatType : THREE.UnsignedByteType;
  const samples = gl.getInternalformatParameter(gl.RENDERBUFFER,floatColor?gl.RGBA16F:gl.RGBA8,gl.SAMPLES);
  const supportedSamples = samples?.includes(4)?4:0;
  const target = new THREE.WebGLRenderTarget(1, 1, {
    type,
    depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType),
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    generateMipmaps: false
  });
  const quad = new THREE.BufferGeometry();
  quad.setAttribute('position', new THREE.Float32BufferAttribute([-1,-1,0, 3,-1,0, -1,3,0], 3));
  const uniforms = {
    colorMap: {value: target.texture},
    depthMap: {value: target.depthTexture},
    inverseProjection: {value: null},
    projection: {value: null},
    pixel: {value: new THREE.Vector2(1, 1)},
    highQuality: {value: true},
  };
  const material = new THREE.ShaderMaterial({
    uniforms, depthTest: false, depthWrite: false,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = position.xy * .5 + .5;
        gl_Position = vec4(position.xy,0.,1.);
      }`,
    fragmentShader: `
      uniform sampler2D colorMap;
      uniform highp sampler2D depthMap;
      uniform mat4 inverseProjection, projection;
      uniform vec2 pixel;
      uniform bool highQuality;
      varying vec2 vUv;
      vec3 at(vec2 uv) {
        float d = texture2D(depthMap,uv).x;
        vec4 view = inverseProjection * vec4(uv * 2. - 1., d * 2. - 1., 1.);
        return view.xyz / view.w;
      }
      float horizon(vec2 shift, vec3 p, vec3 n, float radius) {
        vec3 delta = at(vUv + shift) - p;
        float distanceToSample = length(delta);
        float bias = .024 + distanceToSample * .145;
        return max(0.,dot(n,delta) - bias) / max(distanceToSample,.001)
            * (1. - smoothstep(radius * .16,radius,distanceToSample));
      }
      void main() {
        vec3 color = texture2D(colorMap,vUv).rgb;
        vec3 p = at(vUv);
        if (p.z > -15. && p.z < -.024) {
          vec3 dx1 = p - at(vUv - vec2(pixel.x,0.));
          vec3 dx2 = at(vUv + vec2(pixel.x,0.)) - p;
          vec3 dy1 = p - at(vUv - vec2(0.,pixel.y));
          vec3 dy2 = at(vUv + vec2(0.,pixel.y)) - p;
          vec3 n = normalize(cross(abs(dx1.z)<abs(dx2.z)?dx1:dx2,abs(dy1.z)<abs(dy2.z)?dy1:dy2));
          float radius = .46;
          vec2 projected = vec2(projection[0][0],projection[1][1]) * radius * .5 / -p.z;
          float ao = 0.;
          const vec2 kernel[8] = vec2[8](vec2(1.,0.), vec2(.707,.707), vec2(0.,1.), vec2(-.707,.707),
            vec2(-1.,0.), vec2(-.707,-.707), vec2(0.,-1.), vec2(.707,-.707));
          for(int i=0;i<8;i++){
            vec2 shift = projected * kernel[i];
            float outer = horizon(shift * .67,p,n,radius);
            float inner = horizon(shift * .25,p,n,radius);
            ao += max(outer, inner);
            if(highQuality) {
              vec2 diagonal = mat2(.92388,.38268,-.38268,.92388) * kernel[i] * projected;
              ao += max(horizon(diagonal * .44,p,n,radius),horizon(diagonal * .13,p,n,radius));
            }
          }
          float contact = clamp(ao * (highQuality ? .098 : .196),0.,.42);
          float luminance = dot(color,vec3(.2126,.7152,.0722));
          color *= 1. - contact * (1. - .22 * smoothstep(.85,1.8,luminance));
        }
        gl_FragColor = vec4(color,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  // Projection parameters only change with fov/aspect/near/far; cache the
  // last values so steady frames skip uniform matrix uploads.
  let projKey = '';
  function projParams(camera) {
    const e = camera.projectionMatrix.elements;
    const key = [e[0], e[5], e[10], e[14]].join('/');
    if (key !== projKey) {
      projKey = key;
      uniforms.inverseProjection.value = camera.projectionMatrixInverse;
      uniforms.projection.value = camera.projectionMatrix;
    }
    return uniforms;
  }
  const scene = new THREE.Scene();
  const screen = new THREE.Mesh(quad, material);
  screen.frustumCulled = false;
  scene.add(screen);
  const screenCamera = new THREE.Camera();
  const size = new THREE.Vector2();

  return {
    projParams,
    render(interior, camera, quality, cutaway) {
      if (!quality || cutaway) {
        renderer.render(interior, camera);
        return;
      }
      projParams(camera);
      renderer.getDrawingBufferSize(size);
      if (target.width !== size.x || target.height !== size.y) {
        target.samples = size.x*size.y<=1300000?supportedSamples:0;
        target.setSize(size.x, size.y);
        uniforms.pixel.value.set(1 / size.x, 1 / size.y);
      }
      uniforms.highQuality.value = quality === 2;
      renderer.setRenderTarget(target);
      try {
        renderer.render(interior, camera);
      } finally {
        renderer.setRenderTarget(null);
      }
      renderer.render(scene, screenCamera);
    },
    releaseBuffers() {
      projKey = '';
      target.setSize(1, 1);
      uniforms.inverseProjection.value = uniforms.projection.value = null;
    },
    dispose() {
      target.dispose();
      quad.dispose();
      material.dispose();
    }
  };
}

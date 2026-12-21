import * as THREE from 'three';

function randomSequence(seed) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
}

function makeTexture(canvas, renderer, color = true) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return texture;
}

function woodTextures(renderer) {
  const width = 1024, height = 512;
  function surface() {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const pen = canvas.getContext('2d');
    return {canvas, pen, image:pen.createImageData(width, height)};
  }
  const color = surface(), relief = surface();
  const diffuseData = color.image.data, reliefData = relief.image.data;
  const random = randomSequence(6741);
  const offsets = [113, 397, 731, 193, 479, 819, 341, 589];
  const boards = offsets.map(() => Array.from({length: 3}, () => (random() - .5) * 10));
  const rows = Array.from({length: height}, () => [random() * Math.PI * 2, random(), random()]);
  const boardCurve = new Float64Array(width);
  // Hoisted trig tables: sin(x*k + a) via angle addition per row.
  const sin016 = new Float64Array(width), cos016 = new Float64Array(width);
  const sin014 = new Float64Array(width), cos014 = new Float64Array(width);
  for (let x = 0; x < width; ++x) {
    sin016[x] = Math.sin(x * .016); cos016[x] = Math.cos(x * .016);
    sin014[x] = Math.sin(x * .014); cos014[x] = Math.cos(x * .014);
  }
  for (let y = 0; y < height; ++y) {
    const row = y >> 6;
    const edge = y % 64;
    const [phase, line, wander] = rows[y];
    const cosWander = Math.cos(wander), sinWander = Math.sin(wander);
    const cosPhase = Math.cos(phase), sinPhase = Math.sin(phase);
    const yFlow = y * .7;
    if (edge === 0) {
      for (let x = 0; x < width; ++x) boardCurve[x] = .72 * Math.cos(x * .007 + row);
    }
    for (let x = 0; x < width; ++x) {
      const across = (x + offsets[row]) & 1023;
      const base = 201 + boards[row][across > 706 ? 1 : 0];
      const flow = Math.sin(yFlow + .95 * (sin016[x] * cosWander + cos016[x] * sinWander) + boardCurve[x]);
      const grain = 2.6 * flow + (line - .5) * (1.8 + 2.6 * (sin014[x] * cosPhase + cos014[x] * sinPhase)) + (random() - .5) * 2.8;
      const cut = edge === 0 || across === 0 || across === 706;
      const joint = edge === 1 || edge === 63 || across === 1 || across === 707 || across === 705;
      const diffuse = base + grain - (cut ? 24 : joint ? 8 : 0);
      const bump = 129 + grain * 2 - (cut ? 36 : joint ? 8 : 0);
      const at = (y * width + x) * 4;
      diffuseData[at] = diffuse + 7;
      diffuseData[at + 1] = diffuse + 5;
      diffuseData[at + 2] = diffuse;
      diffuseData[at + 3] = 255;
      reliefData[at] = reliefData[at + 1] = reliefData[at + 2] = bump;
      reliefData[at + 3] = 255;
    }
  }
  color.pen.putImageData(color.image, 0, 0);
  relief.pen.putImageData(relief.image, 0, 0);
  return [makeTexture(color.canvas, renderer), makeTexture(relief.canvas, renderer, false)];
}

function mappedFloor(material) {
  material.customProgramCacheKey = () => 'photo-floor-world-planks';
  material.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec2 vPlankUV;\n' + shader.vertexShader
      .replace('#include <project_vertex>', `
        #include <project_vertex>
        vec4 plankVertex = vec4(transformed,1.);
        #ifdef USE_INSTANCING
          plankVertex = instanceMatrix * plankVertex;
        #endif
        vec3 plankPoint = (modelMatrix * plankVertex).xyz;
        vPlankUV = vec2(plankPoint.z / 2.38, plankPoint.x / .96);
        `);
    shader.fragmentShader = 'varying vec2 vPlankUV;\n' + shader.fragmentShader
      .replace('#include <map_fragment>', 'diffuseColor *= texture2D(map, vPlankUV);')
      .replace('#include <bumpmap_pars_fragment>', THREE.ShaderChunk.bumpmap_pars_fragment.replaceAll('vBumpMapUv', 'vPlankUV'));
  };
}

export function finishPhotoMaterials(M, renderer, interiorTextures) {
  M.walls.color.setHex(0xeeeae3);
  M.white.color.setHex(0xf4f3ef);
  M.warm.color.setHex(0xeee8de);
  M.linen.color.setHex(0xe4d9c7);
  M.walnut.color.setHex(0x73553d);
  [M.floor.map, M.floor.bumpMap] = interiorTextures.get('photo-floor', () => woodTextures(renderer));
  M.floor.bumpScale = .0022;
  M.floor.roughness = .48;
  M.floor.color.setHex(0xffffff);
  M.floor.envMapIntensity = .8;
  mappedFloor(M.floor);
  M.linen.bumpMap = M.linen.map;
  M.linen.bumpScale = .006;
  M.stone.bumpMap = M.stone.map;
  M.stone.bumpScale = .0013;
  M.stone.roughness = .60;
  M.brass.color.setHex(0xb6a078);
  M.brass.metalness = .87;
  M.appliance.envMapIntensity = 1.15;
  M.glass.color.setHex(0xa5bcca);
  M.glass.opacity = .065;
  M.glass.roughness = .07;
  M.glass.metalness = .30;
  M.glass.envMapIntensity = 1.05;
  M.mirror.color.setHex(0xe2e7e8);
  M.mirror.roughness = .047;
  M.mirror.metalness = .95;
}

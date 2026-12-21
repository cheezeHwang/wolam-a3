import * as THREE from 'three';

function reflectionProbe() {
  const width = 256, height = 128;
  const pixels = new Uint16Array(width * height * 4);
  const half = THREE.DataUtils.toHalfFloat;
  const opaque = half(1);
  for (let y = 0; y < height; ++y) {
    const elevation = y / height;
    for (let x = 0; x < width; ++x) {
      const angle = x / width;
      let red = 1, green = .956, blue = .886;
      let value = elevation < .42 ? .30 : .19 + .32 * elevation;
      const bay = Math.min(Math.abs(angle - .245), Math.abs(angle - .754));
      if (bay < .11 && elevation > .36 && elevation < .715) {
        value = elevation > .52 ? 2.4 : 1.38;
        red = .83; green = .934; blue = 1;
        if (bay < .008 || (elevation > .475 && elevation < .49)) value = .33;
      }
      if (elevation > .77 && elevation < .795 && Math.cos(angle * 6.2832 * 2) > .33) value = 4.4;
      if (elevation > .841 && elevation < .86 && Math.cos(angle * 6.2832 * 3) > .81) value = 7.5;
      const i = (y * width + x) * 4;
      pixels[i] = half(value * red);
      pixels[i + 1] = half(value * green);
      pixels[i + 2] = half(value * blue);
      pixels[i + 3] = opaque;
    }
  }
  const map = new THREE.DataTexture(pixels, width, height, THREE.RGBAFormat, THREE.HalfFloatType);
  map.mapping = THREE.EquirectangularReflectionMapping;
  map.needsUpdate = true;
  return map;
}

// Aperture/lamp data is passed as uniforms (fixed-size arrays) instead of
// being baked into the shader source, so one compiled program is shared
// across unit types and options instead of recompiling per signature.
export const MAX_PHOTO_WINDOWS = 16;
export const MAX_PHOTO_LAMPS = 12;

export function buildApertureData(glazing, width, depth, sign, frontT) {
  const centers = [], axes = [], sizes = [];
  for (const aperture of (glazing || []).slice(0, MAX_PHOTO_WINDOWS)) {
    const {a, b, low, high} = aperture;
    const along = (a + b) / 2;
    const across = aperture.f ?? frontT / 2;
    const x = sign * ((aperture.v ? across : along) - width / 2);
    const z = depth / 2 - (aperture.v ? along : across);
    const direction = aperture.v ? [-sign * Math.sign(across - width / 2), 0] : [0, Math.sign(across - depth / 2)];
    centers.push(new THREE.Vector3(x, (low + high) / 2, z));
    axes.push(new THREE.Vector2(direction[0], direction[1]));
    sizes.push(new THREE.Vector2(b - a, high - low));
  }
  while (centers.length < MAX_PHOTO_WINDOWS) {
    centers.push(new THREE.Vector3());
    axes.push(new THREE.Vector2(0, 1));
    sizes.push(new THREE.Vector2());
  }
  return {centers, axes, sizes, count: Math.min((glazing || []).length, MAX_PHOTO_WINDOWS)};
}

export function buildLampData(lampPoints, width, depth, sign) {
  const positions = [], params = [];
  for (const [x, y, z, strength, range] of lampPoints.slice(0, MAX_PHOTO_LAMPS)) {
    positions.push(new THREE.Vector3((x - width / 2) * sign, y, depth / 2 - z));
    params.push(new THREE.Vector2(strength, range));
  }
  while (positions.length < MAX_PHOTO_LAMPS) {
    positions.push(new THREE.Vector3());
    params.push(new THREE.Vector2());
  }
  return {positions, params, count: Math.min(lampPoints.length, MAX_PHOTO_LAMPS)};
}

export function createPhotoEnvironment(renderer, target) {
  const probe = reflectionProbe();
  const pmrem = new THREE.PMREMGenerator(renderer);
  try {
    return pmrem.fromEquirectangular(probe, target);
  } finally {
    pmrem.dispose();
    probe.dispose();
  }
}

export function setupPhotoLighting(scene, environment, ctx, sign, objects) {
  const {width, depth, windows, frontT, isB, baths, pantry} = ctx;
  scene.environment = environment;
  const day = {value: 1}, overview = {value: 0}, emit = {value: 0.8};
  const materials = new Set();

  // Glazing can also register side and rear apertures through this list.
  const apertures = buildApertureData(ctx.apertures || windows, width, depth, sign, frontT);
  const lampPoints = [
    ...baths.map(bath => [(bath.x0 + bath.x1) / 2, 2.14, (bath.z0 + bath.z1) / 2, .40, .70]),
    [ctx.tx, 2.14, isB ? 4.56 : 6.51, .38, 1.36],
    [pantry.foyer.doorX, 2.15, pantry.foyer.doorZ - .46, .32, .67],
    [(ctx.tx + (isB ? 7.75 : 9.33)) / 2, 2.16, 4.02, .31, 1.23],
    [1.02, 2.14, 5.18, .35, .74],
    [isB ? 13.72 : 7.99, 2.14, isB ? 1.22 : 7.05, .32, .70],
    [isB ? 13.63 : 1.26, 2.14, isB ? 6.33 : 7.30, .23, .65],
  ];
  if (pantry.corridor) lampPoints.push([pantry.corridor.center,2.14,pantry.corridor.rear-.22,.36,.60]);
  const lamps = buildLampData(lampPoints, width, depth, sign);
  const uniforms = {
    photoDay: day, photoOverview: overview, photoLamps: emit,
    photoWindowCenter: {value: apertures.centers},
    photoWindowAxis: {value: apertures.axes},
    photoWindowSize: {value: apertures.sizes},
    photoWindowCount: {value: apertures.count},
    photoLampPosition: {value: lamps.positions},
    photoLampParams: {value: lamps.params},
    photoLampCount: {value: lamps.count},
  };

  for (const object of objects) object.traverse(mesh => {
    if (!mesh.isMesh) return;
    for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      if (!material?.isMeshStandardMaterial || materials.has(material)) continue;
      materials.add(material);
      const original = material.onBeforeCompile.bind(material);
      const key = material.customProgramCacheKey();
      material.customProgramCacheKey = () => `${key}|photo-irradiance-v2`;
      material.onBeforeCompile = (shader, renderer) => {
        original(shader, renderer);
        Object.assign(shader.uniforms, uniforms);
        shader.vertexShader = 'varying vec3 vPhotoWorld;\n' + shader.vertexShader.replace('#include <project_vertex>', `
          #include <project_vertex>
          vec4 photoVertex = vec4(transformed,1.);
          #ifdef USE_INSTANCING
            photoVertex = instanceMatrix * photoVertex;
          #endif
          vPhotoWorld = (modelMatrix * photoVertex).xyz;
        `);
        shader.fragmentShader = `
          varying vec3 vPhotoWorld;
          uniform float photoDay, photoOverview, photoLamps;
          uniform vec3 photoWindowCenter[${MAX_PHOTO_WINDOWS}];
          uniform vec2 photoWindowAxis[${MAX_PHOTO_WINDOWS}];
          uniform vec2 photoWindowSize[${MAX_PHOTO_WINDOWS}];
          uniform int photoWindowCount;
          uniform vec3 photoLampPosition[${MAX_PHOTO_LAMPS}];
          uniform vec2 photoLampParams[${MAX_PHOTO_LAMPS}];
          uniform int photoLampCount;
          vec3 photoNormal;
          vec3 irradianceFill = vec3(0.);
          void windowBounce(vec3 windowCenter, vec2 axis, float width, float height) {
            vec3 line = windowCenter - vPhotoWorld;
            float d = -dot(line.xz, axis);
            if (d < 0. || d > 8.) return;
            float offset = abs(dot(line.xz, vec2(-axis.y,axis.x)));
            float spread = 1. - smoothstep(width * .48, width * .5 + .27 + d * .07, offset);
            float falloff = (width * height + .76) / (width * height + .76 + .80 * d * d);
            float cosine = max(0.,dot(photoNormal, normalize(line + vec3(0.,.35,0.))));
            float bounce = .34 + .12 * max(-photoNormal.y,0.);
            irradianceFill += vec3(.90,.966,1.) * photoDay * (bounce + .80 * cosine) * falloff * spread;
          }
          void ceilingBounce(vec3 lamp, float watts, float radius) {
            vec3 delta = lamp - vPhotoWorld;
            float edge = 1. - smoothstep(radius * .45, radius + .28, length(delta.xz));
            float theta = max(0.,dot(photoNormal,normalize(delta)));
            float falloff = 1. / (1. + .24 * abs(delta.y));
            irradianceFill += vec3(1.,.89,.74) * photoLamps * watts * edge * falloff * (.52 + .60 * theta);
          }
        ` + shader.fragmentShader.replace('#include <lights_fragment_end>', `
          photoNormal = inverseTransformDirection(normal, viewMatrix);
          if (photoOverview < .5) {
            for (int i = 0; i < ${MAX_PHOTO_WINDOWS}; i++) {
              if (i >= photoWindowCount) break;
              windowBounce(photoWindowCenter[i], photoWindowAxis[i], photoWindowSize[i].x, photoWindowSize[i].y);
            }
            for (int i = 0; i < ${MAX_PHOTO_LAMPS}; i++) {
              if (i >= photoLampCount) break;
              ceilingBounce(photoLampPosition[i], photoLampParams[i].x, photoLampParams[i].y);
            }
            irradiance += irradianceFill;
          }
          #include <lights_fragment_end>
        `);
      };
      material.needsUpdate=true;
    }
  });

  return {
    illuminate({daylight, night, cutaway}) {
      day.value = daylight * 1.62;
      emit.value = night ? 2.0 : 1.28;
      overview.value = Number(cutaway);
      scene.environmentIntensity = night ? .32 : .57 + daylight * .22;
    }
  };
}

export const PHOTO_FIXTURE_SLOTS = 6;

export function createFixtureLighting(scene, parts) {
  for (const part of parts) part.updateWorldMatrix(true, true);
  const fixtures = [];
  for (const part of parts) part.traverse(object => {
    if (!object.isPointLight) return;
    object.visible = false;
    fixtures.push({
      position: object.getWorldPosition(new THREE.Vector3()), color: object.color,
      intensity: object.intensity, distance: object.distance, decay: object.decay, parent:part,
      rank:0
    });
  });
  // Fixed slot count: the point-light count in every shader program stays
  // constant, so entering photo mode never triggers a program recompile
  // just because a unit type has fewer fixtures.
  const fixedSlots = Array.from({length: PHOTO_FIXTURE_SLOTS}, () => {
    const light = new THREE.PointLight();
    light.intensity = 0;
    scene.add(light);
    return light;
  });
  let lastKey = '';
  function refresh(position, cameraTarget, overview) {
    // Skip the sort/rewrite when the camera has not moved enough for the
    // fixture ranking to change.
    const key = [overview ? 1 : 0,
      Math.round(position.x * 4), Math.round(position.y * 4), Math.round(position.z * 4),
      Math.round(cameraTarget.x * 4), Math.round(cameraTarget.y * 4), Math.round(cameraTarget.z * 4),
      fixtures.reduce((sum, fixture) => sum + (fixture.parent.visible ? 1 : 0), 0)].join('/');
    if (key === lastKey) return;
    lastKey = key;
    for (const fixture of fixtures) {
      const distance = Math.min(position.distanceToSquared(fixture.position),cameraTarget.distanceToSquared(fixture.position)+.8);
      fixture.rank = fixture.parent.visible ? fixture.intensity / (1 + distance) : -1;
    }
    fixtures.sort((a,b)=>b.rank-a.rank);
    for (let i=0;i<fixedSlots.length;i++) {
      const light=fixedSlots[i], fixture=fixtures[i];
      if (!fixture) { light.intensity = 0; continue; }
      light.position.copy(fixture.position);
      light.color.copy(fixture.color);
      light.distance=fixture.distance;
      light.decay=fixture.decay;
      light.intensity=overview||fixture.rank<0?0:fixture.intensity;
    }
  }
  refresh.fixedSlots = fixedSlots;
  return refresh;
}

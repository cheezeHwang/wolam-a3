// Periodic mineral noise and beveled grout baked together at physical tile scale.
const cache = new WeakMap();

const stoneFinishes = {
  bath: [[98,95,91], .30, .0037, 13, .79, .00048],
  bathWall: [[205,199,191], .30, 0, 9, .64, .00029],
  foyer: [[214,205,191], .60, .0036, 13, .56, .00057],
  service: [[166,162,154], .30, .004, 18, .76, .0008],
};

function stoneSurfaces(THREE) {
  const surfaces = Object.values(stoneFinishes).map(([base, size, joint, spread]) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 256;
    const pen = canvas.getContext('2d');
    const image = pen.createImageData(256, 256);
    return {canvas, pen, image, base, spread, edge:joint / size * 128, groutTone:base[0] < 120 ? 32 : -13};
  });
  const random = (x, y, salt) => {
    const n = Math.imul(x + salt, 374761393) + Math.imul(y, 668265263);
    return ((Math.imul(n ^ (n >>> 13), 1274126177) >>> 0) / 4294967296) - .5;
  };
  function field(count) {
    const grid = Float64Array.from({length:count * count}, (_, i) => random(i % count, Math.floor(i / count), count));
    const ease = t => t * t * (3 - 2 * t);
    const steps = Array.from({length:256}, (_, i) => {
      const a = i * count / 256;
      const cell = Math.floor(a);
      return {cell, next:(cell + 1) % count, weight:ease(a - cell)};
    });
    return (x, y) => {
      const {cell:i, next:k, weight:u} = steps[x];
      const {cell:j, next:l, weight:v} = steps[y];
      return (1-v) * ((1-u)*grid[j*count+i] + u*grid[j*count+k]) +
        v*((1-u)*grid[l*count+i] + u*grid[l*count+k]);
    };
  }
  const cloud = field(4), pebble = field(16), fine = field(48);
  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 256; x++) {
      const offset = 4 * (y * 256 + x);
      // Fine-grained satin porcelain, with a faint undertone below the aggregate.
      const dust = random(x,y,79);
      const aggregate = cloud(x,y)*.8 + pebble(x,y)*.34 + dust*.31;
      const undertone = 1.6 * fine(x,y);
      const distance = Math.min(x, y, 255-x, 255-y);
      for (const {image, base, spread, edge, groutTone} of surfaces) {
        const tone = spread * aggregate + undertone;
        const grout = distance < edge ? groutTone + dust*5 : distance < edge+1 ? -5 : 0;
        for (let c = 0; c < 3; c++) image.data[offset+c] = base[c] + tone + grout;
        image.data[offset+3] = 255;
      }
    }
  }
  return surfaces.map(({canvas, pen, image}) => {
    pen.putImageData(image, 0, 0);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.anisotropy = 6;
    return map;
  });
}

export function fixtureMaterials(ctx) {
  if (cache.has(ctx)) return cache.get(ctx);
  const {THREE, mat, interiorTextures} = ctx;
  const maps = interiorTextures.get('fixture-stone', () => stoneSurfaces(THREE));
  const stone = Object.fromEntries(Object.entries(stoneFinishes).map(([name, [, , , , roughness, bumpScale]], index) => {
    const material = mat(0xffffff, roughness);
    material.map = material.bumpMap = maps[index];
    material.bumpScale = bumpScale;
    return [name, material];
  }));
  const finishes = {stone, chrome:mat(0xd7d7d4,.23,.72), black:mat(0x373431,.54),
    trim:mat(0x282928,.41,.27), white:mat(0xf4f0e8,.44)};
  cache.set(ctx, finishes);
  return finishes;
}

export function tiledFloor(ctx, material, size, x0, x1, z0, z1, level, parent = ctx.furniture) {
  const {THREE} = ctx;
  if (x1 <= x0 || z1 <= z0) return;
  const geometry = new THREE.PlaneGeometry(x1-x0, z1-z0);
  const uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, (x0+uv.getX(i)*(x1-x0))/size, (z0+(1-uv.getY(i))*(z1-z0))/size);
  }
  const floor = new THREE.Mesh(geometry, material);
  floor.rotation.x = -Math.PI/2;
  floor.position.set((x0+x1)/2, level+.0009, (z0+z1)/2);
  floor.receiveShadow = true;
  parent.add(floor);
}

// A low-opacity gradient adds contact around fittings in areas outside the sun's shadow pass.
export function fixtureContact(ctx, parent, w, d, x, y, z, opacity=.28) {
  const {THREE, interiorTextures} = ctx;
  const contactMap = interiorTextures.get('fixture-shadow', () => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 64;
    const pen = canvas.getContext('2d');
    const gradient = pen.createRadialGradient(32,32,8,32,32,32);
    gradient.addColorStop(0,'rgba(29,24,19,.94)');
    gradient.addColorStop(.48,'rgba(29,24,19,.50)');
    gradient.addColorStop(1,'rgba(29,24,19,0)');
    pen.fillStyle = gradient;
    pen.fillRect(0,0,64,64);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    return map;
  });
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(w,d), new THREE.MeshBasicMaterial({
    map:contactMap, opacity, transparent:true, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-1,
  }));
  shadow.position.set(x,y+.0013,z);
  shadow.rotation.x=-Math.PI/2;
  parent.add(shadow);
  return shadow;
}

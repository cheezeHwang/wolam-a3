const textureSeeds = new WeakMap();

export function addCoffee({ THREE, box, mat, interiorTextures, furniture, blocker, x, z }) {
  const table = new THREE.Group();
  table.name = 'Ivory marble coffee table';
  table.position.set(x, .014, z);
  furniture.add(table);
  blocker(x, z, .56, 1.24, true);

  let seed = 38607;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const tau = Math.PI * 2;

  function texture(name, width, height, paint) {
    const map = interiorTextures.get(`coffee/${name}`, () => {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      paint(canvas.getContext('2d'), width, height);
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = 8;
      textureSeeds.set(texture, seed);
      return texture;
    });
    // The floral geometry and textures consume the same random sequence.
    seed = textureSeeds.get(map);
    return map;
  }

  function add(geometry, material, parent = table) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function slab(rings, contour, segments, uv) {
    const positions = [], indices = [], uvs = [];
    function vertex(x, y, z) {
      positions.push(x, y, z);
      uvs.push(...uv(x, y, z));
    }
    for (const [y, scale] of rings) {
      for (let i = 0; i < segments; i++) {
        const [x, z] = contour(tau * i / segments);
        vertex(x * scale, y, z * scale);
      }
    }
    const last = (rings.length - 1) * segments;
    const bottom = positions.length / 3;
    vertex(0, rings[0][0], 0);
    const top = positions.length / 3;
    vertex(0, rings.at(-1)[0], 0);
    for (let i = 0; i < segments; i++) {
      const next = (i + 1) % segments;
      indices.push(bottom, i, next, top, last + next, last + i);
      for (let ring = 0; ring < last; ring += segments) {
        const a = ring + i, b = ring + next;
        indices.push(a, a + segments, b, b, a + segments, b + segments);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return geometry;
  }

  const marble = mat(0xffffff, .32);
  marble.name="coffeeTop";
  marble.map = texture('marble', 512, 1024, (c, w, h) => {
    c.fillStyle = '#eae3d7';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 180; i++) {
      const x = random()*w, y = random()*h, radius = 20+random()*110;
      const gradient = c.createRadialGradient(x, y, 0, x, y, radius);
      gradient.addColorStop(0, i%2 ? 'rgba(255,251,242,.24)' : 'rgba(179,153,125,.10)');
      gradient.addColorStop(1, 'rgba(220,207,182,0)');
      c.fillStyle = gradient;
      c.fillRect(x-radius, y-radius, 2*radius, 2*radius);
    }
    for (let i = 0; i < 14; i++) {
      const start = i*51-140 + random()*60, phase = random()*tau;
      c.beginPath();
      for (let y = 0; y <= h; y += 3) {
        const x = start + y*.21 + 23*Math.sin(y*.010 + phase)
          + 9*Math.sin(y*.028 + phase*.8) + 2*Math.sin(y*.106);
        if (y === 0) c.moveTo(x, y);
        else c.lineTo(x, y);
      }
      c.strokeStyle = i%3 ? 'rgba(137,111,90,.085)' : 'rgba(255,252,241,.32)';
      c.lineWidth = 1.5+random()*8;
      c.stroke();
      if (i%4 === 0) {
        c.lineWidth = .7;
        c.strokeStyle = 'rgba(126,108,95,.23)';
        c.stroke();
      }
    }
  });
  const pebble = (a) => {
    const bulge = 1 + .09*Math.sin(a) + .045*Math.sin(2*a) + .045*Math.cos(3*a);
    return [.2786*Math.cos(a)*bulge, .618*Math.sin(a) + .007*Math.sin(2*a)];
  };
  add(slab([[.317,.982],[.319,1],[.334,1],[.338,.990],[.34,.976]],
    pebble, 80, (x, y, z) => [.5+x/.59, .5+z/1.26]), marble);

  const oak = mat(0xffffff, .64);
  oak.map = texture('oak', 192, 384, (c, w, h) => {
    c.fillStyle = '#ceb189';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 210; i++) {
      const x = random()*w, curve = (random()-.5)*8;
      c.beginPath();
      c.moveTo(x, 0);
      c.bezierCurveTo(x+curve, h*.25, x-curve, h*.6, x+curve*.4, h);
      c.strokeStyle = i%3 ? 'rgba(119,82,52,.14)' : 'rgba(255,238,198,.25)';
      c.lineWidth = .3+random()*2;
      c.stroke();
    }
  });
  const superellipse = (value) => Math.sign(value)*Math.abs(value)**.42;
  const leg = slab([[0,.83],[.007,.94],[.305,1],[.317,.94]],
    (a) => [.037*superellipse(Math.cos(a)), .094*superellipse(Math.sin(a))],
    32, (x, y, z) => [.5+z/.20+x/.31, y/.317]);
  for (const [x, z, angle] of [[-.124,-.335,.48],[.122,-.125,-.30],[-.035,.338,-.75]]) {
    const support = add(leg, oak);
    support.position.set(x, 0, z);
    support.rotation.y = angle;
  }

  const vase = new THREE.Group();
  vase.name = 'Terracotta and dried stems';
  vase.position.set(.027, .34, -.23);
  table.add(vase);
  const clay = mat(0xffffff, .84);
  clay.map = texture('clay', 256, 256, (c,w,h) => {
    const wash = c.createLinearGradient(0,0,0,h);
    wash.addColorStop(0,'#a35842');
    wash.addColorStop(.43,'#b46c53');
    wash.addColorStop(1,'#8f4c38');
    c.fillStyle = wash;
    c.fillRect(0,0,w,h);
    for (let i = 0; i < 6000; i++) {
      c.fillStyle = i%3 ? 'rgba(80,34,21,.10)' : 'rgba(255,192,150,.17)';
      c.fillRect(random()*w,random()*h,.5+random()*1.5,.3+random()*.8);
    }
    for (let y = 2; y < h; y += 5) {
      c.fillStyle = 'rgba(65,32,18,.08)';
      c.fillRect(0,y,w,1);
    }
  });
  function lathe(points, segments) {
    return new THREE.LatheGeometry(points.map(([r,y]) => new THREE.Vector2(r,y)), segments);
  }
  add(lathe([[0,.001],[.049,.001],[.052,.004],[.051,.010],[.039,.016],[.034,.027],
    [.041,.038],[.055,.052],[.060,.069],[.060,.089],[.056,.106],[.047,.120],
    [.036,.132],[.031,.140],[.032,.150],[.037,.156],[.038,.162],[.037,.166],
    [.031,.168],[.027,.165],[.027,.150],[.022,.141],[.032,.125],[.047,.108],
    [.051,.089],[.046,.063],[.029,.043],[.010,.029],[0,.029]], 48), clay, vase);
  const soil = mat(0x483124,.99);
  const plug = add(new THREE.CircleGeometry(.027, 20), soil, vase);
  plug.rotation.x = -Math.PI/2;
  plug.position.y = .064;

  const branches = [], buds = [], petals = [];
  const vec = (x, y, z) => new THREE.Vector3(x, y, z);
  function branch(a, b, radius) {
    const direction = b.clone().sub(a);
    const rotation = new THREE.Quaternion().setFromUnitVectors(vec(0,1,0), direction.clone().normalize());
    branches.push([a.clone().lerp(b,.5), rotation, vec(radius,direction.length(),radius)]);
  }
  function floret(at, size) {
    const axis = new THREE.Quaternion();
    buds.push([at, axis, vec(size*.53,size*.65,size*.53)]);
    const phase = random()*tau;
    for (let i = 0; i < 5; i++) {
      const a = phase + i*tau/5;
      const spot = at.clone().add(vec(Math.cos(a)*size*.58, (random()-.35)*size*.46, Math.sin(a)*size*.58));
      const rotation = new THREE.Quaternion().setFromEuler(new THREE.Euler(.7, -a, .8));
      petals.push([spot, rotation, vec(size*.70,size*.27,size*.36)]);
    }
  }
  for (let i = 0; i < 10; i++) {
    const angle = i*2.39996 + (random()-.5)*.36;
    const radius = .072+random()*.115;
    const height = .27+random()*.135;
    const tip = vec(radius*Math.cos(angle), height, radius*Math.sin(angle));
    const root = vec((random()-.5)*.018,.064,(random()-.5)*.018);
    const middle = vec(tip.x*.33,.199,tip.z*.33);
    branch(root, middle, .00125);
    branch(middle, tip, .00085);
    floret(tip, .009+random()*.006);
    for (let j = 0; j < 4; j++) {
      const origin = middle.clone().lerp(tip,.23+j*.17);
      const turn = angle + (j%2 ? 1 : -1)*(.60+random()*.85);
      const length = (.027-j*.003)*(1+random()*.6);
      const fork = origin.clone().add(vec(Math.cos(turn)*length,.016+random()*.016,Math.sin(turn)*length));
      branch(origin,fork,.00053);
      floret(fork,.007+random()*.006);
    }
  }
  function instances(geometry, material, entries, colors) {
    const mesh = new THREE.InstancedMesh(geometry, material, entries.length);
    const matrix = new THREE.Matrix4();
    entries.forEach(([position, rotation, scale], i) => {
      mesh.setMatrixAt(i, matrix.compose(position, rotation, scale));
      if (colors) mesh.setColorAt(i, new THREE.Color(colors[(random()*colors.length)|0]));
    });
    mesh.castShadow = mesh.receiveShadow = true;
    vase.add(mesh);
  }
  instances(new THREE.CylinderGeometry(.63,1,1,5,1,false), mat(0x73543a,.99), branches);
  instances(new THREE.IcosahedronGeometry(1,0), mat(0xffffff,.90), buds, [0x6c4031,0x89533a,0x9b684b]);
  instances(new THREE.IcosahedronGeometry(1,0), mat(0xffffff,.91), petals, [0xa26345,0x86503c,0xb37c59,0xc49068]);

  const book = new THREE.Group();
  book.name = 'Atelier 03 art monograph';
  book.position.set(.012,.34,.28);
  book.rotation.y = -.17;
  table.add(book);
  const binding = mat(0x2f2d28,.87);
  const pages = mat(0xffffff,.99);
  pages.map = texture('pages', 256,64,(c,w,h) => {
    c.fillStyle = '#d8cbb4';
    c.fillRect(0,0,w,h);
    for (let y = 1; y < h; y += 2) {
      c.fillStyle = random() < .48 ? '#c1b29b' : '#e7dcc5';
      c.fillRect(0,y,w,1);
    }
  });
  box(.174,.0024,.232,0,.0012,0,binding,book);
  box(.169,.017,.227,0,.0108,0,pages,book);
  box(.004,.020,.230,-.085,.010,0,binding,book);
  box(.174,.0025,.232,0,.0205,0,binding,book);
  const print = mat(0xffffff,.90);
  print.map = texture('print', 384,512,(c,w,h) => {
    c.fillStyle = '#35332f';
    c.fillRect(0,0,w,h);
    for (let i = 0; i < 18000; i++) {
      c.fillStyle = i%2 ? 'rgba(242,226,201,.06)' : 'rgba(15,12,9,.13)';
      c.fillRect(random()*w,random()*h,1,1);
    }
    c.fillStyle = '#e9e0d2';
    c.font = '59px Georgia, serif';
    c.fillText('ATELIER',26,90);
    c.font = '28px Georgia, serif';
    c.fillText('/ 03',29,127);
    c.font = '11px sans-serif';
    c.fillText('STUDIES IN FORM AND MATERIAL',30,469);
    c.strokeStyle = '#bfaa92';
    c.lineWidth = 1.5;
    for (let i = 0; i < 13; i++) {
      c.beginPath();
      c.ellipse(190,292,44+i*4.6,109-i*2.5,-.57+i*.062,0,tau);
      c.stroke();
    }
    c.strokeRect(18,17,w-36,h-34);
  });
  const cover = add(new THREE.PlaneGeometry(.174,.232), print, book);
  cover.position.y = .0218;
  cover.rotation.x = -Math.PI/2;

  const votive = new THREE.Group();
  votive.name = 'Frosted votive on brass cradle';
  votive.position.set(-.11,.34,-.002);
  table.add(votive);
  const brass = new THREE.MeshStandardMaterial({color:0xb9975e,roughness:.31,metalness:.72});
  const glass = new THREE.MeshPhysicalMaterial({color:0xe6d3b5,roughness:.48,metalness:.03,clearcoat:.15});
  const wax = mat(0xf4ead4,.82);
  add(lathe([[0,.026],[.020,.026],[.027,.033],[.031,.046],[.032,.060],
    [.029,.075],[.026,.079],[.024,.077],[.027,.061],[.026,.046],[.021,.036],[0,.036]], 32), glass, votive);
  const waxTop = add(new THREE.CircleGeometry(.023,24),wax,votive);
  waxTop.rotation.x = -Math.PI/2;
  waxTop.position.y = .047;
  add(new THREE.CylinderGeometry(.0008,.001,.006,6),mat(0x534039,.9),votive).position.y = .050;
  const rim = add(new THREE.TorusGeometry(.028,.00135,7,36), brass, votive);
  rim.rotation.x = -Math.PI/2;
  rim.position.y = .037;
  for (let i = 0; i < 3; i++) {
    const angle = i*tau/3;
    const point = (r,y) => vec(Math.cos(angle)*r,y,Math.sin(angle)*r);
    const wire = new THREE.CatmullRomCurve3([point(.036,.002),point(.032,.004),
      point(.025,.013),point(.024,.026),point(.028,.037)]);
    add(new THREE.TubeGeometry(wire,10,.0015,6,false), brass, votive);
  }
}

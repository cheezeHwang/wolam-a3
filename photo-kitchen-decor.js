import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

export function addStillLife({THREE, run, mat}) {
  const top = .870;
  const chrome = mat(0xd4d0c6, .23, .83);
  const dark = mat(0x302a28, .46);
  const cream = mat(0xf5e6ca, .29);
  const brass = mat(0xc89b51, .34, .84);
  const peach = mat(0xd99679, .3);
  const salmon = mat(0xd48f7a, .93);
  const sage = mat(0xa7ab8f, .95);
  const oak = mat(0xb48554, .44);
  const walnut = mat(0x7c5237, .46);

  function mesh(parent, geometry, finish, x, y, z) {
    const part = new THREE.Mesh(geometry, finish);
    part.position.set(x, y, z);
    part.castShadow = true;
    part.receiveShadow = true;
    parent.add(part);
    return part;
  }

  function roundBox(parent, w, h, d, radius, finish, x, y, z) {
    return mesh(parent, new RoundedBoxGeometry(w, h, d, 2, radius), finish, x, y, z);
  }

  function group(parent, x, y, z) {
    const result = new THREE.Group();
    result.position.set(x, y, z);
    parent.add(result);
    return result;
  }

  function lathe(parent, profile, finish, x, y, z, segments = 48) {
    return mesh(parent, new THREE.LatheGeometry(profile.map(([r, h]) => new THREE.Vector2(r, h)), segments), finish, x, y, z);
  }

  const size = 48;
  const pixels = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const radius = Math.hypot((x + .5) / size * 2 - 1, (y + .5) / size * 2 - 1);
      pixels[(y * size + x) * 4 + 3] = 255 * Math.max(0, 1 - radius * radius) ** 2;
    }
  }
  const mask = new THREE.DataTexture(pixels, size, size, THREE.RGBAFormat);
  mask.magFilter = THREE.LinearFilter;
  mask.needsUpdate = true;
  const contact = new THREE.MeshBasicMaterial({map: mask, transparent: true, opacity: .26, depthWrite: false});

  function shadow(x, z, width, depth) {
    const decal = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), contact);
    decal.rotation.x = -Math.PI / 2;
    decal.position.set(x, top + .0005, z);
    run.group.add(decal);
  }

  function mill(x, z, height, finish, radius) {
    shadow(x, z, radius * 3.6, radius * 3.5);
    const grained = finish.clone();
    grained.vertexColors = true;
    const body = [[0,0],[.88,0],[1,.026],[.99,.10],[.92,.14],[.79,.33],[.71,.53],[.74,.69],[.88,.79],[.84,.805]];
    const head = [[.84,.813],[.91,.834],[.96,.893],[.92,.943],[.77,.98],[.54,.991],[0,.991]];
    for (const profile of [body, head]) {
      const turned = lathe(run.group, profile.map(([r,y]) => [r * radius, y * height]), grained, x, top, z, 96);
      const positions = turned.geometry.getAttribute('position');
      const colors = new Float32Array(positions.count * 3);
      for (let i = 0; i < positions.count; i++) {
        const angle = Math.atan2(positions.getX(i), positions.getZ(i));
        const grain = Math.sin(19 * angle + 1.8 * Math.sin(5 * angle + 8 * positions.getY(i)));
        const tone = .96 + .04 * grain + .035 * Math.sin(7 * angle);
        colors.fill(tone, i * 3, i * 3 + 3);
      }
      turned.geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    }
    lathe(run.group, [[0,0],[.012,0],[.012,.006],[.009,.009],[0,.009]], brass, x, top + height * .99, z);
  }

  mill(1.84, -.25, .228, oak, .031);
  mill(2.01, -.277, .182, walnut, .029);

  shadow(2.035, -.109, .35, .16);
  const platter = group(run.group, 2.035, top + .156, -.058);
  platter.rotation.x = -.19;
  const profile = [[0,-.006],[.067,-.006],[.114,-.005],[.135,-.002],[.151,.004],[.156,.01],[.156,.014],[.15,.018]];
  for (let r = .146; r > 0; r -= .004) {
    profile.push([r, .004 + .012 * (r / .15) ** 5]);
  }
  profile.push([0,.004]);
  const dish = lathe(platter, profile, brass, 0, 0, 0, 144);
  const vertices = dish.geometry.getAttribute('position');
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i);
    const z = vertices.getZ(i);
    const radius = Math.hypot(x, z);
    if (radius > .022 && radius < .146 && vertices.getY(i) > .003) {
      const dapples = Math.sin(480 * x + 2 * Math.cos(168 * z)) * Math.sin(416 * z + 2 * Math.sin(150 * x));
      vertices.setY(i, vertices.getY(i) + dapples * .00065);
    }
  }
  dish.geometry.computeVertexNormals();
  dish.rotation.x = -Math.PI / 2;

  function linen(parent, finish, x, y, z, width, length, hanging = false) {
    const fabric = new THREE.PlaneGeometry(width, length, 24, 24);
    const points = fabric.getAttribute('position');
    for (let i = 0; i < points.count; i++) {
      const u = points.getX(i);
      const v = points.getY(i);
      const end = v / length + .5;
      const fold = Math.sin(u / width * 6 * Math.PI + end * 2);
      const wrinkle = Math.sin(u * 163 + v * 91) * Math.sin(v * 118);
      points.setXYZ(i, u + .003 * Math.sin(7 * end), v + .002 * fold * end ** 4,
        (hanging ? -.006 * Math.sin(Math.PI * end) + .0025 * fold : .0009 * fold) + .001 * wrinkle);
    }
    fabric.computeVertexNormals();
    finish.side = THREE.DoubleSide;
    const cloth = mesh(parent, fabric, finish, x, y, z);
    cloth.rotation.x = hanging ? Math.PI : -Math.PI / 2;
    return cloth;
  }

  const drape = linen(platter, salmon, .111, .071, -.026, .071, .115, true);
  drape.rotation.z = -.61;
  const foldedEdge = linen(platter, salmon, .105, .109, -.013, .070, .037, true);
  foldedEdge.rotation.set(2.26, 0, -.61);

  shadow(.365, -.214, .43, .32);
  const matCloth = linen(run.group, sage, .365, top + .003, -.205, .405, .258);
  matCloth.rotation.z = -.085;
  const toaster = group(run.group, .363, top + .006, -.201);
  toaster.rotation.y = -.12;
  roundBox(toaster, .297, .026, .170, .012, chrome, 0, .018, 0);
  roundBox(toaster, .304, .109, .177, .020, cream, 0, .077, 0);
  roundBox(toaster, .285, .012, .154, .005, dark, 0, .127, 0);

  function capsule(path, x, z, halfLength, radius) {
    path.moveTo(x - halfLength, z - radius);
    path.lineTo(x + halfLength, z - radius);
    path.absarc(x + halfLength, z, radius, -Math.PI / 2, Math.PI / 2, false);
    path.lineTo(x - halfLength, z + radius);
    path.absarc(x - halfLength, z, radius, Math.PI / 2, Math.PI * 1.5, false);
    path.closePath();
  }
  const lid = new THREE.Shape();
  capsule(lid, 0, 0, .070, .079);
  for (const slot of [-.030,.030]) {
    const opening = new THREE.Path();
    capsule(opening, 0, slot, .097, .011);
    lid.holes.push(opening);
  }
  const lidGeometry = new THREE.ExtrudeGeometry(lid, {
    depth: .006, steps: 1, bevelEnabled: true, bevelSize: .002,
    bevelThickness: .002, bevelSegments: 2, curveSegments: 20
  });
  mesh(toaster, lidGeometry, chrome, 0, .137, 0).rotation.x = -Math.PI / 2;
  const knob = lathe(toaster, [[0,0],[.012,0],[.012,.007],[.009,.01],[0,.01]], chrome, -.081, .056, -.087);
  knob.rotation.x = -Math.PI / 2;
  roundBox(toaster, .003,.007,.001,.0005,dark,-.081,.060,-.098);
  roundBox(toaster, .018,.008,.007,.003,chrome,-.110,.046,-.091);
  roundBox(toaster, .007,.049,.003,.001,dark,.086,.087,-.089);
  roundBox(toaster, .029,.010,.018,.004,chrome,.086,.102,-.098);

  shadow(.271, -.437, .207, .173);
  const foldedNapkin = group(run.group, .241, top + .004, -.435);
  foldedNapkin.rotation.y = -.21;
  roundBox(foldedNapkin,.170,.008,.122,.004,salmon,0,0,0);
  roundBox(foldedNapkin,.165,.005,.113,.002,salmon,.006,.005,-.002);
  const saucerProfile = [[0,0],[.033,0],[.035,.003],[.049,.005],[.060,.011],[.061,.014],[.057,.015],[.046,.009],[.031,.006],[0,.006]];
  for (let i = 0; i < 3; i++) {
    lathe(run.group, saucerProfile, cream, .267 + i * .002, top + .011 + i * .010, -.438 - i * .002);
  }

  const shelving = group(run.group, .372, 1.157, -.014);
  for (const height of [0,.169]) {
    roundBox(shelving,.413,.016,.132,.004,oak,0,height,-.060);
    roundBox(shelving,.396,.012,.008,.002,brass,0,height + .025,-.124);
  }
  for (const offset of [-.170,.170]) {
    roundBox(shelving,.014,.227,.019,.003,oak,offset,.105,-.005);
  }

  const seasonings = [0xb17446, 0x998263, 0x805342, 0xaf8157];
  seasonings.forEach((color, i) => {
    const x = -.130 + i * .084;
    const height = .062 + (i % 2) * .015;
    const fill = mat(color, .46);
    const jar = mat(0xe0d2bb, .18);
    lathe(shelving, [[0,0],[.022,0],[.024,.004],[.024,height - .009],[.020,height - .003],[.020,height]], fill, x, .008, -.067, 32);
    lathe(shelving, [[.020,0],[.023,0],[.024,.003],[.024,.008],[.019,.008]], jar, x, .009, -.067, 32);
    lathe(shelving, [[0,0],[.022,0],[.023,.002],[.023,.011],[.022,.013],[0,.013]], chrome, x, .008 + height, -.067, 32);
    roundBox(shelving,.029,.024,.001,.0004,cream,x,.040,-.091);
    roundBox(shelving,.016,.002,.001,.0003,dark,x,.043,-.092);
  });

  const cup = [[0,0],[.023,0],[.026,.004],[.030,.022],[.031,.062],[.031,.068],[.028,.069],[.027,.064],[.027,.017],[.022,.007],[0,.007]];
  for (const x of [-.139,-.037,.073]) {
    lathe(shelving, cup, peach, x, .177, -.072, 32);
    const handle = mesh(shelving, new THREE.TorusGeometry(.014,.004,8,24), peach, x + .035,.211,-.072);
    handle.scale.y = 1.15;
  }
}

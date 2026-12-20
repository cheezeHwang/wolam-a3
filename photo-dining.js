import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

export function addSettings({THREE, mat, furniture, tableX, tableZ, tableLength, tableWidth, island, dining=true}) {
  const ivory = mat(0xf2e8d6, .30);
  const gold = mat(0xcdb381, .33, .65);
  const linen = mat(0xe7dac3, .94);
  const emerald = mat(0x123e32, .22);
  const glass = new THREE.MeshStandardMaterial({
    color: 0xe5f4ec, roughness: .12, transparent: true, opacity: .2,
    depthWrite: false, side: THREE.DoubleSide,
  });

  function put(parent, geometry, finish, x = 0, y = 0, z = 0) {
    const mesh = new THREE.Mesh(geometry, finish);
    mesh.position.set(x, y, z);
    mesh.castShadow = !finish.transparent;
    mesh.receiveShadow = !finish.transparent;
    parent.add(mesh);
    return mesh;
  }

  function group(parent, x, y, z) {
    const result = new THREE.Group();
    result.position.set(x, y, z);
    parent.add(result);
    return result;
  }

  function softBox(parent, finish, x, y, z, width, height, depth, radius) {
    return put(parent, new RoundedBoxGeometry(width, height, depth, 3, radius), finish, x, y, z);
  }

  function lathe(parent, finish, x, y, z, profile) {
    const points = profile.map(([r, h]) => new THREE.Vector2(r, h));
    return put(parent, new THREE.LatheGeometry(points, 48), finish, x, y, z);
  }

  function rings(parent, finish, profile) {
    const vertices = [];
    const indices = [];
    const steps = 48;
    for (const [width, depth, radius, height] of profile) {
      for (let step = 0; step < steps; step++) {
        const corner = Math.floor(step / 12);
        const angle = (corner + (step % 12) / 11) * Math.PI / 2;
        const x = corner === 0 || corner === 3 ? width / 2 - radius : radius - width / 2;
        const z = corner < 2 ? depth / 2 - radius : radius - depth / 2;
        vertices.push(x + radius * Math.cos(angle), height, z + radius * Math.sin(angle));
      }
    }
    for (let level = 0; level < profile.length - 1; level++) {
      for (let step = 0; step < steps; step++) {
        const a = level * steps + step;
        const b = level * steps + (step + 1) % steps;
        indices.push(a, a + steps, b, b, a + steps, b + steps);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return put(parent, geometry, finish);
  }

  const leaves = [];
  const stalks = [];
  const petals = [];
  const hearts = [];
  const up = new THREE.Vector3(0, 1, 0);
  const pos = (x, y, z) => new THREE.Vector3(x, y, z);
  function organicPart(batch, from, to, width, depth, color) {
    const axis = to.clone().sub(from);
    const center = from.clone().lerp(to, .5);
    const orientation = new THREE.Quaternion().setFromUnitVectors(up, axis.clone().normalize());
    const scale = pos(width, axis.length(), depth);
    batch.push([new THREE.Matrix4().compose(center, orientation, scale), color]);
  }

  function setOrganic(parent, batch, geometry, roughness) {
    if (!batch.length) return;
    const mesh = new THREE.InstancedMesh(geometry, mat(0xffffff, roughness), batch.length);
    batch.forEach(([matrix, color], i) => {
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, new THREE.Color(color));
    });
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
  }

  const tableTop = .7585;
  const leafGeometry = new THREE.SphereGeometry(1, 8, 6);
  leafGeometry.scale(.5, .5, .5);
  const matFinish = mat(0xf1e9db, .96);
  for (const side of dining?[-1, 1]:[]) {
    const setting = group(furniture, tableX + side * tableWidth * .257, tableTop, tableZ + tableLength * .22656);
    setting.rotation.y = side === 1 ? Math.PI : 0;
    rings(setting, matFinish, [[.301,.388,.140,0],[.309,.396,.145,.0015],[.306,.393,.144,.005],[.295,.382,.140,.006],[0,0,0,.006]]);
    rings(setting, ivory, [
      [.154,.202,.033,.006],[.184,.235,.047,.009],[.218,.279,.052,.025],
      [.218,.279,.052,.028],[.213,.275,.051,.030],[.200,.262,.047,.028],
      [.173,.233,.045,.017],[.130,.179,.041,.013],[0,0,0,.013],
    ]);
    rings(setting, gold, [[.216,.278,.052,.028],[.214,.276,.051,.0303],[.211,.273,.050,.030]]);
    const napkin = group(setting, .011, .028, .016);
    napkin.rotation.y = .15;
    const roll = lathe(napkin, linen, 0, 0, 0, [
      [0,-.072],[.014,-.073],[.020,-.069],[.023,-.050],[.023,.041],[.022,.062],
      [.019,.072],[.014,.073],[.012,.070],[.008,.066],[.004,.069],[0,.070],
    ]);
    roll.rotation.x = Math.PI / 2;
    const fold = lathe(napkin, mat(0xd7c5aa,.95), 0, 0, 0, [
      [.016,-.008],[.023,-.008],[.024,-.006],[.024,.005],[.023,.008],[.016,.008],
    ]);
    fold.rotation.x = Math.PI / 2;
    const garnish = [];
    for (let i = 0; i < 5; i++) {
      const z = -.014 + i * .010;
      organicPart(garnish, pos(-.003,.021,z), pos(-.024 + (i % 2) * .038,.028,z + .014), .011, .005, 0x284e37);
    }
    setOrganic(napkin, garnish, leafGeometry, .58);

    const cupX = .120;
    const cupZ = -.147;
    lathe(setting, emerald, cupX, .006, cupZ, [
      [0,0],[.025,0],[.031,.002],[.033,.004],[.031,.007],
      [.014,.009],[.006,.014],[.004,.023],[.0038,.047],[.005,.057],
      [.009,.061],[0,.061],
    ]);
    lathe(setting, glass, cupX, .006, cupZ, [
      [0,.057],[.013,.059],[.024,.068],[.031,.083],[.034,.100],
      [.033,.116],[.030,.132],[.0284,.137],[.0273,.137],[.030,.117],
      [.032,.100],[.029,.084],[.022,.071],[.010,.063],[0,.062],
    ]);
  }

  if (!island) return;
  const display = group(island.group, .79, .870, -.333);
  const vase = group(display, -.136, 0, .040);
  const stoneware = mat(0xded1b7, .45);
  lathe(vase, stoneware, 0, 0, 0, [
    [0,0],[.026,0],[.034,.005],[.039,.022],[.041,.045],[.040,.080],
    [.035,.107],[.027,.133],[.022,.146],[.021,.163],[.021,.169],
    [.019,.171],[.016,.168],[.016,.148],[.024,.121],[.033,.095],[.034,.027],[0,.023],
  ]);

  for (let i = 0; i < 8; i++) {
    const angle = i * 2.39996;
    const dx = Math.cos(angle);
    const dz = Math.sin(angle);
    const spread = .065 + (i % 3) * .025;
    const high = .260 + (i % 4) * .021;
    const bottom = pos(dx * .009, .113, dz * .009);
    const knee = pos(dx * spread * .37, .225, dz * spread * .37);
    const tip = pos(dx * spread, high, dz * spread);
    organicPart(stalks, bottom, knee, .0029, .0029, 0x62694b);
    organicPart(stalks, knee, tip, .0021, .0021, 0x68744c);
    for (let j = 0; j < 5; j++) {
      const twig = knee.clone().lerp(tip, .08 + j * .183);
      const offset = j % 2 ? 1 : -1;
      const end = twig.clone().add(pos(dx * .018 + dz * .027 * offset, .020 - .003 * j, dz * .018 - dx * .027 * offset));
      organicPart(leaves, twig, end, .012 + (j % 3) * .002, .005, [0x697851,0x546344,0x81865c][(i + j) % 3]);
    }
  }

  for (let i = 0; i < 6; i++) {
    const angle = i * 2.39996 + .5;
    const dx = Math.cos(angle);
    const dz = Math.sin(angle);
    const tip = pos(dx * (.044 + i * .009), .277 + (i % 3) * .028, dz * .066);
    const bend = tip.clone().lerp(pos(0,.143,0), .41);
    organicPart(stalks, pos(dx * .006,.131,dz * .006), bend, .0016,.0016, 0x7a7453);
    organicPart(stalks, bend, tip, .0013,.0013, 0x7a7453);
    for (let j = 0; j < 5; j++) {
      const twig = bend.clone().lerp(tip, .32 + j * .15);
      const end = twig.clone().add(pos(Math.cos(angle + j * 2.4) * .029, .019, Math.sin(angle + j * 2.4) * .025));
      organicPart(stalks, twig, end, .0011,.0011, 0x898362);
      for (let k = 0; k < 5; k++) {
        const petalAngle = angle + k * Math.PI * .4;
        const edge = end.clone().add(pos(Math.cos(petalAngle) * .008, .002, Math.sin(petalAngle) * .008));
        organicPart(petals, end, edge, .0057,.0043, [0xc39091,0xd4a4a2,0xb77e83][(i + j) % 3]);
      }
      organicPart(hearts, end, end.clone().add(pos(0,.003,0)), .004,.004, 0xe3c3a5);
    }
  }
  setOrganic(vase, stalks, new THREE.CylinderGeometry(.5,.5,1,5), .8);
  setOrganic(vase, leaves, leafGeometry, .72);
  const blossomGeometry = new THREE.SphereGeometry(.5, 6, 4);
  setOrganic(vase, petals, blossomGeometry, .62);
  setOrganic(vase, hearts, blossomGeometry, .70);

  const casserole = group(display, .109, 0, .006);
  casserole.rotation.y = -.14;
  softBox(casserole, linen, 0,.006,0,.282,.012,.221,.005);
  const stripe = mat(0xa99a81,.93);
  for (const z of [-.087,-.078,.064,.073,.082]) {
    softBox(casserole, stripe, 0,.012,z,.272,.001,.003,.0004);
  }
  lathe(casserole, ivory, 0,.012,0, [
    [0,0],[.066,0],[.085,.005],[.097,.017],[.105,.036],
    [.107,.057],[.104,.061],[.098,.061],[.094,.021],[.082,.011],[0,.010],
  ]);
  lathe(casserole, ivory, 0,.072,0, [
    [0,0],[.091,0],[.106,.001],[.109,.005],[.106,.009],[.089,.014],
    [.063,.022],[.034,.027],[0,.028],
  ]);
  lathe(casserole, ivory, 0,.099,0, [[0,0],[.009,0],[.010,.010],[.016,.012],[.014,.018],[.009,.021],[0,.022]]);
  for (const side of [-1, 1]) {
    const handle = put(casserole, new THREE.TorusGeometry(.020,.005,9,24), ivory, side * .102,.051,0);
    handle.rotation.x = -Math.PI / 2;
    handle.scale.set(1.15,.8,1);
  }

  const menu = group(display, .267, .002, -.135);
  menu.rotation.y = .21;
  const front = softBox(menu, mat(0x567d77,.86), 0,.021,0,.086,.0024,.065,.001);
  front.rotation.x = -.62;
  const back = softBox(menu, mat(0x6f9187,.92), 0,.020,.052,.086,.002,.063,.0009);
  back.rotation.x = .62;
}

export function addDining({THREE, mat, furniture, tableX, tableZ, tableLength, tableWidth, top, blocker}) {
  const frame = mat(0xe7dfce, .49);
  const upholstery = mat(0xe9dfcb, .94);
  const underSeat = mat(0xc8baa0, .72);
  const tableTop = .7585;
  const tabletopHeight = .028;

  function mesh(parent, geometry, finish, x, y, z) {
    const part = new THREE.Mesh(geometry, finish);
    part.position.set(x, y, z);
    part.castShadow = true;
    part.receiveShadow = true;
    parent.add(part);
    return part;
  }

  function leg(parent, x, z, y, dx, dz, upper, lower) {
    const base = new THREE.Vector3(x + dx, .003, z + dz);
    const end = new THREE.Vector3(x, y, z);
    const axis = end.clone().sub(base);
    const center = base.clone().lerp(end, .5);
    const part = mesh(parent, new THREE.CylinderGeometry(upper, lower, axis.length(), 14), frame,
      center.x, center.y, center.z);
    part.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), axis.normalize());
  }

  const slab = new RoundedBoxGeometry(tableWidth, .145, tableLength, 4, .064);
  slab.scale(1, tabletopHeight / .145, 1);
  const dining=top.clone();dining.name="diningTop";
  mesh(furniture, slab, dining, tableX, tableTop - tabletopHeight / 2, tableZ);
  mesh(furniture, new RoundedBoxGeometry(tableWidth - .12, .026, tableLength - .14, 2, .011),
    frame, tableX, tableTop - tabletopHeight - .012, tableZ);
  blocker(tableX, tableZ, tableWidth, tableLength, true);

  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      leg(furniture, tableX + side * (tableWidth / 2 - .083), tableZ + end * (tableLength / 2 - .102),
        .716, side * .025, end * .037, .020, .011);
    }

    const chair = new THREE.Group();
    const chairX = tableX + side * .545;
    const chairZ = tableZ + tableLength * .22656;
    chair.position.set(chairX, 0, chairZ);
    chair.rotation.y = side > 0 ? 0 : Math.PI;
    furniture.add(chair);
    blocker(chairX, chairZ, .438, .455, true);

    const seat = new RoundedBoxGeometry(.397,.079,.413,3,.038);
    mesh(chair, seat, upholstery, 0,.462,0);
    mesh(chair, new RoundedBoxGeometry(.365,.024,.387,2,.011), underSeat, 0,.425,0);

    const back = new RoundedBoxGeometry(.108,.344,.430,5,.052);
    const points = back.getAttribute('position');
    const normals = back.getAttribute('normal');
    const normal = new THREE.Vector3();
    for (let i = 0; i < points.count; i++) {
      const y = points.getY(i);
      const z = points.getZ(i);
      const curve = (z / .215) ** 2;
      points.setX(i, points.getX(i) + y * .17 - .092 * curve);
      points.setY(i, y - .021 * curve);
      normal.fromBufferAttribute(normals, i);
      const slope = 2 * z / (.215 ** 2);
      normal.y -= .17 * normal.x;
      normal.z += slope * (.092 * normal.x + .021 * normal.y);
      normal.normalize();
      normals.setXYZ(i, normal.x, normal.y, normal.z);
    }
    mesh(chair, back, upholstery, .126,.631,0);

    for (const front of [-1, 1]) {
      for (const end of [-1, 1]) {
        leg(chair, front * .135, end * .144, .445, front * .052, end * .046, .0145, .0085);
      }
    }
  }
}

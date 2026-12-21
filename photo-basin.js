export function addBasin({THREE, run, sink, mat}) {
  const basinCenter = -.335;
  const deck = .870;
  const chrome = mat(0xe1e3e5, .13, 1);
  const satin = mat(0xc5c8ca, .26, .94);
  const seam = mat(0x282b2a, .49, .3);
  const ivory = mat(0xf0e9da, .27);

  // Fine, directional changes in roughness show up in the reflection, even on a clean sink.
  const grain = new Uint8Array(32 * 128 * 4);
  for (let row = 0; row < 128; row++) {
    const strength = 208 + (Math.imul(row + 1, 0x9e3779b9) >>> 28);
    for (let col = 0; col < 32; col++) {
      const offset = (row * 32 + col) * 4;
      grain[offset] = grain[offset + 1] = grain[offset + 2] = strength + ((col * 11 + row * 7) % 19);
      grain[offset + 3] = 255;
    }
  }
  const roughnessMap = new THREE.DataTexture(grain, 32, 128);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.magFilter = THREE.LinearFilter;
  roughnessMap.minFilter = THREE.LinearMipmapLinearFilter;
  roughnessMap.generateMipmaps = true;
  roughnessMap.needsUpdate = true;
  const steel = new THREE.MeshPhysicalMaterial({
    color: 0xa09e99, roughness: .49, metalness: .89, anisotropy: .18, roughnessMap,
  });

  function mesh(geometry, material) {
    const object = new THREE.Mesh(geometry, material);
    object.castShadow = true;
    object.receiveShadow = true;
    run.group.add(object);
    return object;
  }

  const cornerSteps = 10;
  const perimeterSize = 4 * (cornerSteps + 1);
  function profile(rings, finish, cap = false) {
    const positions = [], uvs = [], indices = [];
    for (const [halfWidth, halfDepth, radius, y] of rings) {
      for (let quadrant = 0; quadrant < 4; quadrant++) {
        const cornerX = (quadrant === 0 || quadrant === 3 ? 1 : -1) * (halfWidth - radius);
        const cornerZ = (quadrant < 2 ? 1 : -1) * (halfDepth - radius);
        for (let step = 0; step <= cornerSteps; step++) {
          const angle = (quadrant + step / cornerSteps) * Math.PI / 2;
          const x = cornerX + radius * Math.cos(angle);
          const z = cornerZ + radius * Math.sin(angle);
          positions.push(sink + x, y, basinCenter + z);
          uvs.push(3 * x + 2 * y, 7 * z + 4 * y);
        }
      }
    }
    for (let ring = 1; ring < rings.length; ring++) {
      for (let i = 0; i < perimeterSize; i++) {
        const a = (ring - 1) * perimeterSize + i;
        const b = (ring - 1) * perimeterSize + (i + 1) % perimeterSize;
        indices.push(a, a + perimeterSize, b, b, a + perimeterSize, b + perimeterSize);
      }
    }
    if (cap) {
      const center = positions.length / 3;
      const y = rings.at(-1)[3] - .001;
      positions.push(sink, y, basinCenter);
      uvs.push(2 * y, 4 * y);
      for (let i = 0; i < perimeterSize; i++) {
        indices.push(center - perimeterSize + i, center, center - perimeterSize + (i + 1) % perimeterSize);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return mesh(geometry, finish);
  }

  // Seal the underside of the square stone cutout against the curved stainless shoulder.
  profile([[.331,.206,.002,.8301], [.326,.201,.024,.8290], [.318,.193,.021,.8278]], seam);
  profile([
    [.322,.197,.025,.8285], [.315,.190,.023,.8284], [.311,.186,.022,.8275],
    [.308,.183,.021,.8250], [.306,.181,.021,.8200], [.304,.179,.021,.8090],
    [.300,.174,.021,.7380], [.298,.172,.022,.7190], [.296,.170,.023,.7100],
    [.292,.166,.024,.7040], [.286,.160,.025,.6995], [.278,.152,.027,.6970],
    [.265,.139,.029,.6960], [.215,.112,.031,.6950], [.120,.075,.034,.6940],
  ], steel, true);

  const round = (top, bottom, height, x, y, z, finish) =>
    run.cylinder(top, bottom, height, sink + x, y, z, finish);
  const drainZ = -.335;
  round(.069, .068, .0016, -.055, .696, drainZ, seam);
  round(.066, .067, .0026, -.055, .6976, drainZ, satin);
  round(.061, .062, .0018, -.055, .6994, drainZ, seam);
  round(.055, .055, .0018, -.055, .7005, drainZ, satin);
  round(.053, .054, .0018, -.055, .7020, drainZ, seam);
  run.box(.056,.006,.009,sink-.055,.704,drainZ,seam);

  const vec = ([x,y,z]) => new THREE.Vector3(sink + x,y,z);
  function curved(points, radius, segments, material, closed = false) {
    const curve = new THREE.CatmullRomCurve3(points.map(vec), closed, 'centripetal');
    return mesh(new THREE.TubeGeometry(curve, segments, radius, 10, closed), material);
  }
  const faucetZ = -.085;
  round(.024, .025, .004, 0, deck + .002, faucetZ, seam);
  round(.023, .025, .008, 0, deck + .007, faucetZ, chrome);
  round(.016, .018, .046, 0, .902, faucetZ, chrome);
  round(.015, .016, .004, 0, .926, faucetZ, satin);
  curved([
    [0,.925,faucetZ], [0,.998,faucetZ], [0,1.080,-.091], [0,1.123,-.116],
    [0,1.136,-.159], [0,1.126,-.208], [0,1.096,-.236], [0,1.061,-.245],
  ], .0105, 40, chrome);
  const spray = round(.0125,.0133,.039,0,1.055,-.247,chrome);
  spray.rotation.x = .17;
  round(.0119,.013,.004,0,1.034,-.251,seam).rotation.x = .17;
  round(.009,.009,.0015,0,1.0319,-.251,satin).rotation.x = .17;
  round(.004,.004,.009,0,1.055,-.259,seam).rotation.x = Math.PI / 2;
  round(.010,.012,.014,-.019,.907,faucetZ,chrome).rotation.z = Math.PI / 2;
  round(.009,.009,.009,-.029,.907,faucetZ,seam).rotation.z = Math.PI / 2;
  round(.011,.010,.010,-.034,.907,faucetZ,chrome).rotation.z = Math.PI / 2;
  curved([[-.035,.910,faucetZ], [-.035,.932,-.087], [-.034,.951,-.091]], .0043, 8, chrome);

  // Round, welded rods share one geometry for the two wire fixtures.
  const wirePositions = [], wireNormals = [];
  function rod(from, to, radius) {
    const start = vec(from), end = vec(to), axis = end.clone().sub(start);
    const rotation = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0), axis.clone().normalize());
    const center = start.clone().addScaledVector(axis,.5);
    const source = new THREE.CylinderGeometry(radius,radius,axis.length(),8);
    const geometry = source.toNonIndexed();
    const points = geometry.attributes.position, normals = geometry.attributes.normal;
    const vertex = new THREE.Vector3();
    for (let i = 0; i < points.count; i++) {
      vertex.fromBufferAttribute(points,i).applyQuaternion(rotation).add(center);
      wirePositions.push(vertex.x,vertex.y,vertex.z);
      vertex.fromBufferAttribute(normals,i).applyQuaternion(rotation);
      wireNormals.push(vertex.x,vertex.y,vertex.z);
    }
    source.dispose();
    geometry.dispose();
  }
  for (const x of [.115,.299]) {
    rod([x,.877,-.559], [x,.877,-.111], .0038);
    rod([x,.877,-.536], [x,.826,-.516], .0028);
    rod([x,.826,-.516], [x,.826,-.157], .0028);
    rod([x,.826,-.157], [x,.877,-.136], .0028);
    for (const z of [-.550,-.119]) round(.006,.006,.005,x,.8725,z,seam);
  }
  for (let i = 0; i < 12; i++) {
    const z = -.51 + .031 * i;
    rod([.115,.828,z],[.299,.828,z],.0017);
  }
  for (const x of [.155,.202,.249]) {
    rod([x,.828,-.515],[x,.828,-.156],.0017);
    for (const z of [-.441,-.403,-.365]) {
      rod([x-.014,.828,z],[x,.873,z],.0018);
      rod([x,.873,z],[x+.014,.828,z],.0018);
    }
  }

  // A compact sponge holder clips onto the back lip and hangs inside the bowl.
  for (const x of [-.228,-.114]) {
    rod([x,.878,-.109],[x,.878,-.140],.0027);
    rod([x,.878,-.140],[x,.817,-.151],.0027);
    rod([x,.817,-.151],[x,.817,-.204],.0022);
    rod([x,.817,-.204],[x,.848,-.209],.0022);
    rod([x,.848,-.209],[x,.848,-.146],.0021);
  }
  for (const [y,z] of [[.818,-.151],[.818,-.202],[.834,-.206],[.848,-.209],[.848,-.146]]) {
    rod([-.228,y,z],[-.114,y,z],.0019);
  }
  for (let i = 1; i <= 7; i++) {
    const x = -.228 + .014 * i;
    rod([x,.818,-.151],[x,.818,-.203],.0015);
    rod([x,.818,-.203],[x,.848,-.209],.0015);
  }
  const wires = new THREE.BufferGeometry();
  wires.setAttribute('position', new THREE.Float32BufferAttribute(wirePositions,3));
  wires.setAttribute('normal', new THREE.Float32BufferAttribute(wireNormals,3));
  mesh(wires,satin);

  // Turned glazed stoneware with a shallow well and a small foot ring.
  const plateProfile = [
    [0,.005],[.032,.005],[.035,.003],[.035,.001],[.039,.001],[.040,.004],
    [.056,.005],[.071,.007],[.082,.013],[.091,.018],[.093,.020],
    [.093,.022],[.091,.023],[.085,.021],[.074,.015],[.062,.011],[.046,.009],[0,.009],
  ].map(([radius,height]) => new THREE.Vector2(radius,height));
  const plateGeometry = new THREE.LatheGeometry(plateProfile,40);
  for (const [z,scale] of [[-.417,1],[-.377,.86]]) {
    const plate = mesh(plateGeometry,ivory);
    plate.position.set(sink + .209,.923 - (1-scale)*.08,z);
    plate.rotation.x = 1.39;
    plate.scale.setScalar(scale);
  }
}

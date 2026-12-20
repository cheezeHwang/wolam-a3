import { fixtureMaterials, tiledFloor, fixtureContact } from './fixture-materials.js';

export function addBaths(ctx) {
  const { THREE, M, mat, furniture, ceiling, box, cylinder, sphere, upholstered, blocker,
    baths, isB, accessible, photo } = ctx;
  const china = mat(0xf5f4ee, .19);
  const enamel = mat(0xebeae3, .26);
  const finish = photo ? fixtureMaterials(ctx) : null;
  const chrome = finish?.chrome ?? mat(0xc1c7c9, .23, .66);
  const graphite = mat(0x68635b, .62);
  const grout = mat(0xbab5ab, .89);
  const tile = [0xdfd9ce, 0xe1dbd1, 0xe0dad0, 0xddd7cc].map(color => mat(color, .78));
  const wallFinish = photo ? [0xfffbf6,0xfffdf8,0xfffcf7,0xfdfaf7].map(color => {
    const material = finish.stone.bathWall.clone();
    material.color.setHex(color);
    return material;
  }) : tile;
  const cabinet = photo ? finish.black : mat(0x9a9388, .49);
  const darkCeramic = photo ? mat(0xadaaa2,.19) : null;
  const textile = mat(0xd0c7bb, .97);
  const soap = mat(0x6f7760, .36);
  function fitRoom(room, index) {
    const { x0, x1, z0, z1, door, doorSide, doorWidth = .8, level = 0 } = room;
    const width = x1 - x0;
    const depth = z1 - z0;
    const cx = (x0 + x1) / 2;
    const cz = (z0 + z1) / 2;
    const height = 2.2;
    const primary = index === 0;
    const sideways = !primary || !isB;
    const roomGroup = new THREE.Group();
    roomGroup.position.y = level;
    furniture.add(roomGroup);
    if (photo) tiledFloor(ctx, finish.stone.bath, .30, x0, x1, z0, z1, 0, roomGroup);

    function wallTiles(parent, span, opening) {
      const columns = Math.max(1, Math.round(span / (photo ? .60 : .30)));
      const tileW = span / columns;
      const draw = (a, b, low, high, finish) => {
        if (b - a <= .004 || high - low <= .004) return;
        const thickness = photo ? .010 : .006;
        const piece = box(b - a, high - low, thickness, (a + b) / 2, (low + high) / 2,
          -thickness/2, finish, parent, false);
        piece.userData.hideInOverview = true;
      };
      if (photo) {
        const panel = (from,to,low,high) => {
          const bed = box(to-from,high-low,.005,(from+to)/2,(low+high)/2,.0004,grout,parent,false);
          bed.userData.hideInOverview = true;
        };
        if (opening) {
          panel(0,opening[0],0,height);
          panel(opening[1],span,0,height);
          panel(opening[0],opening[1],2.11,height);
        } else panel(0,span,0,height);
      }
      for (const [row, low, high] of [[0, 0, .40], [1, .40, 1], [2, 1, 1.6], [3, 1.6, 2.2]]) {
        for (let col = 0; col < columns; col++) {
          const a = col * tileW + .002;
          const b = (col + 1) * tileW - .002;
          const finish = wallFinish[(col * 3 + row * 2) % wallFinish.length];
          if (opening && low < 2.11 && b > opening[0] && a < opening[1]) {
            draw(a, Math.min(b, opening[0]), low + .002, high - .002, finish);
            draw(Math.max(a, opening[1]), b, low + .002, high - .002, finish);
            draw(Math.max(a, opening[0]), Math.min(b, opening[1]), 2.112, high - .002, finish);
          } else {
            draw(a, b, low + .002, high - .002, finish);
          }
        }
      }
    }

    function wallFrame(x, z, angle) {
      const group = new THREE.Group();
      group.position.set(x, 0, z);
      group.rotation.y = angle;
      roomGroup.add(group);
      return group;
    }

    const left = wallFrame(x0, z0, -Math.PI / 2);
    const right = wallFrame(x1, z1, Math.PI / 2);
    const back = wallFrame(x0, z1, 0);
    const front = wallFrame(x1, z0, Math.PI);
    const opening = center => [center - doorWidth / 2, center + doorWidth / 2];
    wallTiles(left, depth, doorSide === 'left' ? opening(door - z0) : null);
    wallTiles(right, depth, null);
    wallTiles(back, width, null);
    wallTiles(front, width, doorSide !== 'left' ? opening(x1 - door) : null);

    function tube(parent, start, end, radius = .009, finish = chrome) {
      const a = new THREE.Vector3(...start);
      const b = new THREE.Vector3(...end);
      const delta = b.clone().sub(a);
      const mid = a.lerp(b, .5);
      const mesh = cylinder(radius, radius, delta.length(), mid.x, mid.y, mid.z, finish, parent);
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize());
      return mesh;
    }

    function well(parent, x, z, rings, exponent, finish) {
      const sides = 48;
      const points = [];
      const indices = [];
      for (const [width, depth, y] of rings) {
        for (let i = 0; i < sides; i++) {
          const angle = 2 * Math.PI * i / sides;
          const wave = value => Math.sign(value) * Math.abs(value) ** exponent;
          points.push(x + width / 2 * wave(Math.cos(angle)), y, z + depth / 2 * wave(Math.sin(angle)));
        }
      }
      for (let row = 1; row < rings.length; row++) {
        for (let i = 0; i < sides; i++) {
          const a = (row - 1) * sides + i;
          const b = (row - 1) * sides + (i + 1) % sides;
          indices.push(a, a + sides, b, b, a + sides, b + sides);
        }
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
      geometry.setIndex(indices);
      geometry.computeVertexNormals();
      const surface = new THREE.Mesh(geometry, finish);
      surface.castShadow = true;
      surface.receiveShadow = true;
      parent.add(surface);
    }

    function obstruction(parent, x, z, w, d) {
      parent.updateWorldMatrix(true, false);
      const point = parent.localToWorld(new THREE.Vector3(x, 0, z));
      const rotated = Math.abs(Math.sin(parent.rotation.y)) > .5;
      blocker(point.x, point.z, rotated ? d : w, rotated ? w : d);
    }

    const fixtureWall = sideways ? right : back;
    const wc = sideways ? depth - .34 : width - .37;
    const sink = sideways ? wc - (primary ? .67 : .71) : wc - .65;

    if (photo) {
      const pedestal = upholstered(.236,.359,.253,sink,.594,-.177,china,.060);
      fixtureWall.add(pedestal);
      box(.46,.035,.373,sink,.798,-.218,enamel,fixtureWall);
      fixtureContact(ctx, fixtureWall,.72,.70,sink,0,-.24,.46);
    }
    well(fixtureWall, sink, -.255, [
      [.02, .02, .75], [.28, .29, .75], [.43, .44, .788], [.48, .465, .835],
      [.477, .46, .854], [.40, .365, .855], [.35, .315, .84], [.27, .235, .797], [.001, .001, .795],
    ], .53, china);
    cylinder(.017, .017, .005, sink, .798, -.28, chrome, fixtureWall);
    tube(fixtureWall, [sink, .85, -.062], [sink, .935, -.062], .016);
    tube(fixtureWall, [sink, .935, -.062], [sink, .929, -.16], .014);
    tube(fixtureWall, [sink, .949, -.077], [sink + .052, .949, -.08], .007);
    cylinder(.03, .03, .085, sink - .173, .897, -.066, soap, fixtureWall);
    cylinder(.026, .026, .012, sink - .173, .945, -.066, chrome, fixtureWall);
    if (photo) {
      box(.035,.038,.001,sink-.173,.901,-.096,finish.white,fixtureWall);
      tube(fixtureWall,[sink-.173,.947,-.066],[sink-.173,.967,-.066],.005);
      tube(fixtureWall,[sink-.173,.967,-.066],[sink-.173,.967,-.094],.006);
      cylinder(.020,.023,.056,sink+.171,.882,-.074,enamel,fixtureWall);
      tube(fixtureWall,[sink+.169,.899,-.073],[sink+.156,.999,-.067],.003,finish.black);
      tube(fixtureWall,[sink+.177,.890,-.076],[sink+.192,.979,-.084],.003,chrome);
    }
    obstruction(fixtureWall, sink, -.195, .40, .33);

    const tank = upholstered(.344, .346, .146, wc, .486, -.09, china, .035);
    fixtureWall.add(tank);
    sphere(wc, .17, -.265, .132, .17, .185, china, fixtureWall);
    if (photo) {
      well(fixtureWall, wc, -.347, [
        [.245,.29,.147],[.263,.32,.232],[.337,.434,.33],[.372,.467,.415],
        [.358,.449,.434],[.285,.355,.429],[.237,.254,.386],[.149,.179,.295],
        [.001,.001,.292],
      ], .79, china);
      well(fixtureWall,wc,-.347, [
        [.354,.448,.428],[.363,.450,.439],[.352,.438,.451],
        [.278,.339,.451],[.271,.332,.44],[.277,.341,.431],
      ],.78,enamel);
      sphere(wc,.299,-.348,.071,.004,.084,darkCeramic,fixtureWall);
      box(.338,.018,.150,wc,.669,-.09,china,fixtureWall);
      fixtureContact(ctx, fixtureWall,.66,.79,wc,0,-.25,.55);
    } else {
      sphere(wc, .316, -.355, .18, .108, .236, china, fixtureWall);
      sphere(wc, .431, -.357, .169, .022, .220, enamel, fixtureWall);
    }
    cylinder(.017, .017, .009, wc + .058, .663, -.09, chrome, fixtureWall);
    obstruction(fixtureWall, wc, -.317, .33, .53);
    box(.143, .078, .083, wc, .747, -.051, chrome, fixtureWall);
    const paper = cylinder(.047, .047, .118, wc, .725, -.114, china, fixtureWall);
    paper.rotation.z = Math.PI / 2;

    const mirrorW = 1.31;
    const mirrorX = (sink + wc) / 2;
    box(mirrorW, .91, .112, mirrorX, 1.69, -.061, cabinet, fixtureWall);
    for (const direction of [-1, 1]) {
      const panelX = mirrorX + direction * mirrorW / 4;
      box(mirrorW / 2 - .009, .892, .015, panelX, 1.69, -.124, M.mirror, fixtureWall);
      box(.065, .009, .015, panelX, 1.29, -.137, chrome, fixtureWall);
    }
    box(mirrorW, .019, .096, mirrorX, 1.220, -.092, photo ? cabinet : M.light, fixtureWall);
    if (photo) box(mirrorW-.065,.005,.026,mirrorX,1.209,-.120,M.light,fixtureWall,false);
    if (primary || photo) {
      box(mirrorW, .030, photo ? .162 : .13, mirrorX, .982, -.077, photo ? finish.black : enamel, fixtureWall);
    }
    if (photo) {
      const accessoryX = mirrorX + (primary ? .31 : .29);
      cylinder(.026,.022,.067,accessoryX,1.035,-.075,enamel,fixtureWall);
      cylinder(.022,.018,.093,accessoryX+.065,1.046,-.082,soap,fixtureWall);
      cylinder(.013,.013,.012,accessoryX+.065,1.098,-.082,finish.trim,fixtureWall);
      cylinder(.036,.029,.055,accessoryX-.13,1.026,-.087,enamel,fixtureWall);
      for (let i=0;i<5;i++) {
        const angle=i*2.4, dx=Math.sin(angle)*.032, dz=Math.cos(angle)*.029;
        tube(fixtureWall,[accessoryX-.13,1.047,-.087],[accessoryX-.13+dx,1.121+(i%3)*.012,-.087+dz],.0018,soap);
        const leaf=sphere(accessoryX-.13+dx,1.123+(i%3)*.012,-.087+dz,.011,.018,.004,soap,fixtureWall);
        leaf.rotation.set(Math.cos(angle)*.48,angle,Math.sin(angle)*.70);
      }
    }

    function shower(parent, x, z) {
      tube(parent, [x, 1.20, z], [x, 1.92, z], .011);
      tube(parent, [x, 1.80, z - .028], [x, 1.91, z - .088], .018);
      const head = cylinder(.043, .039, .018, x, 1.91, z - .10, chrome, parent);
      head.rotation.x = -.55;
      if (photo) {
        const sprayFace = new THREE.Group();
        sprayFace.position.copy(head.position);
        sprayFace.rotation.copy(head.rotation);
        parent.add(sprayFace);
        cylinder(.035,.035,.004,0,-.009,0,graphite,sprayFace);
        for (let i=0;i<17;i++) {
          const angle=i*2.39996, r=.031*Math.sqrt(i/17);
          cylinder(.0018,.0018,.002,Math.cos(angle)*r,-.012,Math.sin(angle)*r,enamel,sprayFace);
        }
        for (const y of [1.22,1.89]) {
          tube(parent,[x,y,z],[x,y,0],.021);
        }
        for (const dx of [-.084,.07]) tube(parent,[x+dx,.88,z],[x+dx,.88,0],.026);
      }
      tube(parent, [x - .10, .88, z], [x + .085, .88, z], .021);
      tube(parent, [x, .87, z], [x, .86, z - .103], .016);
      const hose = new THREE.CubicBezierCurve3(
        new THREE.Vector3(x - .05, .863, z - .012),
        new THREE.Vector3(x - .163, .18, z - .026),
        new THREE.Vector3(x + .125, .40, z - .132),
        new THREE.Vector3(x, 1.79, z - .027),
      );
      parent.add(new THREE.Mesh(new THREE.TubeGeometry(hose, photo ? 56 : 32, .0055, 8), chrome));
    }

    if (primary) {
      const tubParent = isB ? left : back;
      const tubW = (isB ? depth : width) - .023;
      const tubX = tubW / 2 + .011;
      const tubZ = -.372;
      box(tubW - .015, .451, .031, tubX, .226, -.708, enamel, tubParent);
      if (photo) {
        fixtureContact(ctx,tubParent,tubW+.14,.32,tubX,0,-.735,.60);
        box(tubW-.019,.018,.035,tubX,.020,-.714,finish.black,tubParent);
        box(.188,.022,.106,tubX-.28,.52,-.110,finish.black,tubParent);
        const bottle = upholstered(.053,.122,.047,tubX-.28,.588,-.114,soap,.012);
        tubParent.add(bottle);
        cylinder(.016,.016,.019,tubX-.28,.657,-.114,chrome,tubParent);
        box(.036,.042,.003,tubX-.28,.581,-.139,enamel,tubParent);
      }
      const inset = tubW - .035;
      well(tubParent, tubX, tubZ, [
        [tubW - .041, .690, .11], [tubW, .729, .453], [tubW, .729, .485], [inset, .698, .501],
        [inset - .128, .606, .50], [inset - .161, .55, .46],
        [inset - .37, .415, .285], [.001, .001, .282],
      ], .33, china);
      cylinder(.023, .023, .006, tubX + (isB ? .32 : .43), .29, tubZ, chrome, tubParent);
      box(tubW, .023, .026, tubX, .283, -.738, grout, tubParent);
      obstruction(tubParent, tubX, tubZ, tubW - .025, .693);
      if (isB) shower(back, .376, -.045);
      else shower(right, .385, -.045);
      if (accessible) {
        tube(tubParent, [tubX - .39, .824, -.075], [tubX + .27, .824, -.075], .016);
        for (const x of [tubX - .39, tubX + .27]) {
          tube(tubParent, [x, .824, -.075], [x, .824, -.008], .016);
        }
      }
    } else {
      if (photo) shower(back, .31, -.045);
      else shower(right, .24, -.045);
      box(.106, .008, .106, x0 + .31, .008, z1 - .27, graphite, roomGroup);
      for (let i = -2; i <= 2; i++) {
        box(.08, .003, .005, x0 + .31, .013, z1 - .27 + i * .015, chrome, roomGroup);
      }
    }

    const towelWall = (primary && isB) || doorSide === 'left' && !primary ? front : left;
    const towelX = towelWall === front ? (primary ? width - .98 : width - .41) : depth - .93;
    tube(towelWall, [towelX - .215, 1.37, -.077], [towelX + .215, 1.37, -.077]);
    for (const offset of [-.215, .215]) {
      tube(towelWall, [towelX + offset, 1.37, -.077], [towelX + offset, 1.37, -.01]);
    }
    if (photo) {
      for (let rib=0;rib<8;rib++) {
        const fold = upholstered(.047,.302-(rib%3)*.006,.033,towelX+(rib-3.5)*.033,1.225,-.079-(rib%2)*.006,textile,.013);
        towelWall.add(fold);
      }
    } else box(.272, .309, .025, towelX, 1.223, -.079, textile, towelWall);
    box(.269, .019, .026, towelX, 1.102, -.079, tile[3], towelWall);

    const top = level + height;
    box(width, .035, depth, cx, top + .0175, cz, enamel, ceiling);
    box(.604, .009, .604, cx, top - .002, cz, grout, ceiling, false);
    box(.593, .011, .593, cx, top - .004, cz, enamel, ceiling, false);
    const ceilingX = sideways ? x1 - .35 : cx;
    const ceilingZ = sideways ? cz : z1 - .36;
    box(sideways ? .126 : .54, .033, sideways ? .54 : .126,
      ceilingX, top - .017, ceilingZ, china, ceiling);
    box(sideways ? .098 : .51, .008, sideways ? .51 : .098,
      ceilingX, top - .036, ceilingZ, M.light, ceiling);
    if (photo) {
      const wash = new THREE.PointLight(0xfff1df, 2.4, 1.88, 2);
      wash.position.set(cx, top-.26, cz);
      ceiling.add(wash);
    }
    box(.176, .015, .176, x0 + .24, top - .009, z1 - .21, china, ceiling);
    for (let i = -3; i <= 3; i++) {
      box(.133, .004, .004, x0 + .24, top - .017, z1 - .21 + i * .017, graphite, ceiling);
    }
  }
  baths.forEach(fitRoom);
}

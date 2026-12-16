export function addKitchen({THREE, box, cylinder, sphere, upholstered, mat, M, ceiling, furniture, blocker, isB, accessible, options = {}}) {
  const upgraded = !accessible && ['upgrade', 'island'].includes(options.kitchen);
  const extended = upgraded && !isB && options.kitchen === 'island';
  const upper = mat(0xeee8df, .48);
  const base = mat(upgraded ? 0xbfb1a2 : 0xdbd1c5, .56);
  const shadow = mat(0x71675d, .65);
  const countertop = upgraded ? M.stone : mat(0xdfdad1, .40);
  const tile = mat(upgraded ? 0xe0d6c9 : 0xeae4da, .43);
  const grout = mat(0xc9bdaf, .85);
  const steel = mat(0xa8aca9, .29, .60);
  const chrome = mat(0xcbd2ce, .19, .68);
  const graphite = mat(0x303337, .32);
  const glass = mat(0x252b2d, .19, .35);
  const ceramic = mat(0xeae4d7, .50);
  const green = mat(0x849080, .67);
  const clay = mat(0xb87457, .74);

  // Each run uses a local axis along the cabinets, with its front facing out from the wall.
  function cabinetFrame(x, z, angle = 0) {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    group.rotation.y = angle;
    furniture.add(group);
    return {
      group,
      box: (w,h,d,u,y,v,material) => box(w,h,d,u,y,v,material,group),
      cylinder: (top,bottom,h,u,y,v,material) => cylinder(top,bottom,h,u,y,v,material,group),
      obstacle(u,v,w,d) {
        const rotated = angle !== 0;
        blocker(x + Math.cos(angle)*u + Math.sin(angle)*v,
          z - Math.sin(angle)*u + Math.cos(angle)*v, rotated ? d : w, rotated ? w : d);
      },
    };
  }

  function doors(run, widths, bottom, height, face, finish) {
    let u = 0;
    for (const w of widths) {
      run.box(w-.007,height-.006,.021,u+w/2,bottom+height/2,face,finish);
      run.box(Math.min(w*.58,.31),.013,.012,u+w/2,bottom+.042,face-.014,shadow);
      u += w;
    }
  }

  function splash(run, length, aperture) {
    const rows = [[.87,1.165],[1.165,1.465],[1.465,1.59]];
    if (!aperture) run.box(length,.72,.012,length/2,1.23,.002,grout);
    for (const [low,high] of rows) {
      for (let left=0;left<length;left+=.6) {
        const right=Math.min(left+.6,length);
        const bands = aperture && right>aperture.left && left<aperture.right
          ? [[left,Math.max(left,aperture.left),low,high],
             [Math.min(right,aperture.right),right,low,high],
             [Math.max(left,aperture.left),Math.min(right,aperture.right),low,Math.min(high,aperture.low)],
             [Math.max(left,aperture.left),Math.min(right,aperture.right),Math.max(low,aperture.high),high]]
          : [[left,right,low,high]];
        for (const [a,b,c,d] of bands) {
          if (b-a>.008 && d-c>.008) run.box(b-a-.003,d-c-.003,.014,(a+b)/2,(c+d)/2,-.003,tile);
        }
      }
    }
    const socket = length-.15;
    run.box(.093,.057,.011,socket,1.19,-.015,upper);
    for (const dx of [-.027,.027]) {
      run.box(.027,.033,.007,socket+dx,1.19,-.022,ceramic);
      for (const pin of [-.006,.006]) run.box(.0035,.010,.002,socket+dx+pin,1.19,-.027,shadow);
    }
  }

  function countertopRun(run, length, sink) {
    run.box(length,.103,.54,length/2,.052,-.29,shadow);
    run.obstacle(length/2,-.326,length,.65);
    if (sink === undefined) {
      run.box(length,.726,.615,length/2,.466,-.323,base);
      run.box(length,.040,.65,length/2,.85,-.325,countertop);
      return;
    }
    const left = sink-.33;
    const right = sink+.33;
    run.box(left,.040,.65,left/2,.85,-.325,countertop);
    run.box(length-right,.040,.65,(length+right)/2,.85,-.325,countertop);
    for (const [low,high] of [[-.65,-.54],[-.13,0]]) {
      run.box(.66,.04,high-low,sink,.85,(low+high)/2,countertop);
    }
    // The base cabinet needs a well below the opening in the counter.
    run.box(left,.726,.615,left/2,.466,-.323,base);
    run.box(length-right,.726,.615,(length+right)/2,.466,-.323,base);
    run.box(.66,.52,.615,sink,.36,-.323,base);
    run.box(.657,.202,.085,sink,.727,-.58,base);
    run.box(.653,.198,.105,sink,.727,-.065,base);
    for (const dx of [-.327,.327]) {
      run.box(.022,.009,.438,sink+dx,.871,-.335,steel);
      run.box(.019,.133,.404,sink+dx*.97,.802,-.335,steel);
    }
    for (const v of [-.537,-.133]) {
      run.box(.67,.009,.018,sink,.871,v,steel);
      run.box(.635,.133,.018,sink,.802,v,steel);
    }
    run.box(.636,.012,.39,sink,.737,-.335,steel);
    run.cylinder(.035,.035,.006,sink+.16,.746,-.30,graphite);
    run.cylinder(.022,.022,.009,sink+.16,.748,-.30,chrome);
    const arc = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sink,.872,-.114), new THREE.Vector3(sink,1.09,-.114),
      new THREE.Vector3(sink,1.135,-.188), new THREE.Vector3(sink,1.083,-.252),
      new THREE.Vector3(sink,1.057,-.253),
    ]);
    run.group.add(new THREE.Mesh(new THREE.TubeGeometry(arc,24,.011,10,false),chrome));
    run.cylinder(.027,.027,.018,sink,.879,-.114,chrome);
    run.box(.056,.013,.012,sink+.042,.96,-.114,chrome);
  }

  function drawer(run, u, w, rows) {
    const h = .726 / rows;
    for (let i=0;i<rows;i++) {
      run.box(w-.007,h-.006,.022,u,.103+h*(i+.5),-.638,base);
      run.box(Math.min(.26,w*.54),.013,.013,u,.103+h*(i+1)-.035,-.655,shadow);
    }
  }

  function hob(run, u) {
    run.box(.564,.014,.465,u,.877,-.369,glass);
    for (const [dx,dz,r] of [[-.131,.10,.076],[.114,-.105,.085],[.124,.10,.061]]) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(r-.002,r,32),steel);
      ring.rotation.x=-Math.PI/2;
      ring.position.set(u+dx,.885,-.369+dz);
      run.group.add(ring);
      if (!upgraded) {
        run.cylinder(r*.46,r*.48,.015,u+dx,.893,-.369+dz,steel);
        run.cylinder(r*.32,r*.38,.012,u+dx,.904,-.369+dz,graphite);
        run.box(r*2.2,.012,.012,u+dx,.909,-.369+dz,graphite);
        run.box(.012,.012,r*2.2,u+dx,.909,-.369+dz,graphite);
      }
    }
    for (let i=0;i<3;i++) {
      const uDial = u+(i-1)*.074;
      if (upgraded) run.box(.025,.001,.003,uDial,.885,-.575,steel);
      else run.cylinder(.015,.015,.016,uDial,.893,-.575,graphite);
    }
    run.cylinder(.090,.070,.104,u+.114,.956,-.474,ceramic);
    run.cylinder(.093,.090,.014,u+.114,1.017,-.474,ceramic);
    run.cylinder(.019,.017,.020,u+.114,1.033,-.474,M.oak);
    for (const side of [-1,1]) run.box(.047,.018,.025,u+.114+side*.090,.987,-.474,ceramic);
    run.box(.588,.044,.331,u,1.577,-.168,steel);
    run.box(.367,.005,.023,u,1.551,-.274,M.light);
  }

  const length = isB ? 2.585 : 3.125;
  const run = isB ? cabinetFrame(14.40,5.275,Math.PI/2) : cabinetFrame(3.59,7.88);
  const sink = isB ? .78 : 1.15;
  const aperture = isB
    ? {left:.27,right:1.51,low:1.00,high:1.47}
    : {left:.65,right:1.86,low:1.00,high:1.47};
  countertopRun(run,length,sink);
  splash(run,length,aperture);
  const lower = isB ? [.305,.90,.60,.60,.18] : [.65,.13,.90,.60,.60,.245];
  let u=0;
  for (const [i,w] of lower.entries()) {
    const drawerIndex=lower.length-2;
    if (options.dishwasher && i===drawerIndex-1) {
      run.box(w-.009,.723,.025,u+w/2,.466,-.639,steel);
      run.box(w-.030,.069,.012,u+w/2,.780,-.656,graphite);
      run.box(w*.61,.012,.016,u+w/2,.733,-.661,chrome);
      run.box(.041,.015,.007,u+w*.72,.780,-.665,M.light);
    } else {
      drawer(run,u+w/2,w,i===drawerIndex ? 3 : 1);
    }
    u+=w;
  }
  run.box(length,.70,.282,length/2,1.94,-.151,upper);
  doors(run,isB ? [.415,.415,.415,.415,.465,.46] : [.33,.365,.37,.39,.375,.385,.455,.455],
    1.59,.70,-.303,upper);
  run.box(length,.012,.022,length/2,1.581,-.26,M.light);
  hob(run,isB ? 2.07 : 2.56);
  run.box(.19,.265,.023,length-.12,1.006,-.098,M.oak).rotation.z=-.08;
  run.cylinder(.041,.035,.115, sink+.40,.929,-.140,green);
  run.cylinder(.017,.017,.028, sink+.40,.995,-.140,chrome);

  function tallBank(frame) {
    const width = 2.27;
    frame.obstacle(width/2,-.365,width,.73);
    frame.box(width,.330,.686,width/2,2.125,-.353,upper);
    doors(frame,[1.125,1.145],1.96,.33,-.710,upper);
    for (const u of [.025,1.128,2.245]) frame.box(.049,1.96,.69,u,.98,-.351,upper);
    const fridge = 1.674;
    frame.box(1.023,1.872,.657,fridge,.959,-.363,steel);
    for (const side of [-1,1]) {
      const u=fridge+side*.253;
      frame.box(.496,1.166,.040,u,1.286,-.707,upgraded ? graphite : steel);
      frame.box(.496,.677,.040,u,.358,-.707,upgraded ? graphite : steel);
      frame.box(.015,.305,.022,u-side*.19,.989,-.738,chrome);
    }
    if (upgraded) {
      const niche = width-fridge;
      frame.box(1.043,1.908,.055,niche,.99,-.041,base);
      frame.box(1.043,.903,.657,niche,.483,-.362,base);
      frame.box(1.043,.355,.657,niche,1.785,-.362,upper);
      frame.box(1.043,.036,.642,niche,.96,-.36,countertop);
      frame.box(1.026,.031,.612,niche,1.39,-.35,base);
      frame.box(.542,.255,.349,niche+.067,1.105,-.400,graphite);
      frame.box(.408,.207,.012,niche+.026,1.106,-.581,glass);
      frame.box(.069,.022,.012,niche+.279,1.178,-.585,M.light);
      frame.cylinder(.082,.075,.115,niche-.279,1.035,-.450,ceramic);
      frame.cylinder(.091,.079,.024,niche-.279,1.103,-.450,graphite);
    } else {
      const kimchiFridge = width-fridge;
      frame.box(1.018,1.831,.657,kimchiFridge,.938,-.362,upper);
      frame.box(.994,1.067,.041,kimchiFridge,1.316,-.705,steel);
      for (const y of [.219,.581]) {
        frame.box(.994,.349,.041,kimchiFridge,y,-.705,steel);
        frame.box(.605,.016,.022,kimchiFridge,y+.109,-.735,chrome);
      }
    }
  }
  if (isB) {
    tallBank(cabinetFrame(10.24,6.19));
  } else {
    tallBank(cabinetFrame(3.59,4.495,-Math.PI/2));
    const corner = cabinetFrame(3.59,6.765,-Math.PI/2);
    countertopRun(corner,.465);
    drawer(corner,.233,.465,1);
    splash(corner,.465);
    corner.box(.81,.70,.286,.405,1.94,-.15,upper);
    doors(corner,[.405,.405],1.59,.70,-.305,upper);
  }

  if (upgraded) {
    const islandLength = isB ? 1.50 : extended ? 2.115 : 1.35;
    const island = isB ? cabinetFrame(12.01,2.69,-Math.PI/2)
      : cabinetFrame(5.33,5.90);
    island.obstacle(islandLength/2,-.30,islandLength,.60);
    island.box(islandLength-.034,.724,.55,islandLength/2,.46,-.30,base);
    island.box(islandLength,.040,.60,islandLength/2,.85,-.30,countertop);
    island.box(islandLength-.043,.103,.48,islandLength/2,.052,-.30,shadow);
    doors(island,[islandLength*.52,islandLength*.48],.103,.727,-.584,base);
    for (const p of [.25,.75]) island.box(islandLength*.5-.009,.724,.025,islandLength*p,.467,-.019,upper);
    if (extended) {
      const display = cabinetFrame(7.445,4.53,-Math.PI/2);
      display.obstacle(.34,-.21,.68,.42);
      display.box(.68,2.29,.10,.34,1.145,-.041,base);
      for (const u of [.019,.661]) display.box(.038,2.29,.42,u,1.145,-.21,base);
      for (const y of [.08,.79,1.12,1.45,1.79,2.27]) display.box(.68,.033,.41,.34,y,-.21,base);
      display.box(.62,.685,.035,.34,.415,-.413,upper);
      for (const [u,y] of [[.19,.87],[.40,1.20],[.26,1.54],[.48,1.87]]) {
        display.cylinder(.052,.040,.125,u,y,-.27,ceramic);
      }
    }
  }

  const looseStart=furniture.children.length;
  const tableX = isB ? upgraded ? 11.13 : 11.53 : upgraded ? 5.79 : 5.53;
  const tableZ = isB ? 4.06 : upgraded ? 4.60 : 5.04;
  const tableLength = isB ? 1.28 : upgraded ? 1.28 : 1.39;
  const tableWidth = .77;
  box(tableWidth,.043,tableLength,tableX,.737,tableZ,M.oak);
  box(tableWidth-.115,.086,tableLength-.125,tableX,.674,tableZ,M.oak);
  blocker(tableX,tableZ,tableWidth,tableLength,true);
  for (const side of [-1,1]) {
    for (const end of [-1,1]) {
      const x = tableX+side*.566;
      const z = tableZ+end*.321;
      box(.046,.714,.046,tableX+side*.306,.357,tableZ+end*(tableLength/2-.075),M.oak);
      upholstered(.385,.067,.365,x,.444,z,ceramic,.032);
      upholstered(.070,.283,.365,x+side*.173,.610,z,ceramic,.031).rotation.z=side*.08;
      for (const a of [-1,1]) {
        for (const b of [-1,1]) {
          cylinder(.017,.013,.413,x+a*.141,.207,z+b*.132,M.oak).rotation.z=-a*.06;
        }
      }
      const setting = tableX+side*.206;
      box(.255,.006,.267,setting,.762,z,end===1?green:M.linen);
      cylinder(.100,.088,.019,setting,.774,z,ceramic);
      cylinder(.076,.061,.021,setting,.790,z,upper);
      box(.009,.009,.117,setting+side*.113,.778,z,steel);
    }
  }

  cylinder(.067,.083,.128,tableX,.823,tableZ,clay);
  for (const [dx,dz,h] of [[-.068,.019,.27],[.061,-.05,.29],[-.02,-.04,.21],[.036,.047,.26]]) {
    const stem=cylinder(.0027,.003,h,tableX+dx*.44,.873+h*.48,tableZ+dz*.44,green);
    stem.rotation.z=-dx*5;
    stem.rotation.x=dz*5;
    sphere(tableX+dx,.873+h,tableZ+dz,.019,.026,.014,ceramic);
  }
  for(const part of furniture.children.slice(looseStart))part.userData.loose=true;
  const pendant = new THREE.Group();
  ceiling.add(pendant);
  box(.144,.021,.09,tableX,2.285,tableZ,M.oak,pendant);
  for (const dz of [-.21,.21]) {
    cylinder(.004,.004,.365,tableX,2.092,tableZ+dz,graphite,pendant);
    cylinder(.067,.117,.121,tableX,1.849,tableZ+dz,ceramic,pendant);
    cylinder(.091,.092,.008,tableX,1.784,tableZ+dz,M.light,pendant);
  }
}

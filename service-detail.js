import { fixtureContact } from './fixture-materials.js';

function canvasMaterial(ctx, key, render, width=128, height=128) {
  const {THREE, mat, interiorTextures} = ctx;
  const map = interiorTextures.get(key, () => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    render(canvas.getContext('2d'),width,height);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    return texture;
  });
  const material = mat(0xffffff,.65);
  material.map = map;
  return material;
}

export function pantryDetails(ctx) {
  const {mat} = ctx;
  const weave = canvasMaterial(ctx,'pantry-basket',(pen,w,h) => {
    pen.fillStyle='#8b7c66';
    pen.fillRect(0,0,w,h);
    for (let row=0;row<16;row++) {
      for (let col=-1;col<16;col++) {
        const x=col*8+4*(row%2), y=row*8;
        const shade=117+(col*7+row*11+173)%32;
        pen.fillStyle=`rgb(${shade+30},${shade+13},${shade-11})`;
        pen.fillRect(x,y,7,7);
        pen.fillStyle='rgba(255,243,217,.24)';
        pen.fillRect(x+1,y+1,5,1);
        pen.fillStyle='rgba(48,36,23,.27)';
        pen.fillRect(x+1,y+5,5,1);
      }
    }
  });
  weave.bumpMap=weave.map;
  weave.bumpScale=.0013;
  const basketEdge=mat(0xa6977d,.86);
  const interior=mat(0x534936);
  const polymer=mat(0xd7cec0,.60);
  const seals=[mat(0x938675,.64),mat(0xb9ab94,.63),mat(0x79796c,.67)];
  const labels=['RICE','TEA','OATS'].map(title=>canvasMaterial(ctx,`pantry-label/${title}`,(pen,w,h)=>{
    pen.fillStyle='#e8e1d3';
    pen.fillRect(0,0,w,h);
    pen.fillStyle='#635f56';
    pen.font='17px sans-serif';
    pen.textAlign='center';
    pen.fillText(title,w/2,26);
    pen.fillRect(w*.28,32,w*.44,1);
  },96,44));
  const glass=mat(0xb3a58e,.30);
  return function stage(rack,width,depth,shelf,mid,row,variant) {
    const w=width*.72, d=depth*.74;
    if ((row+variant)%2===0) {
      rack.round(w,.158,d,mid,shelf+.088,0,row===0 ? polymer : weave,.009);
      rack.round(w+.007,.018,d+.008,mid,shelf+.163,0,basketEdge,.004);
      rack.box(.074,.025,.002,mid,shelf+.119,d/2+.002,interior);
      rack.round(.084,.008,.008,mid,shelf+.130,d/2+.005,basketEdge,.003);
    } else {
      const count=width>.42 ? 3 : 2;
      for (let k=0;k<count;k++) {
        const x=mid+(k-(count-1)/2)*w/count;
        const sized=w/count*.90;
        const h=(k%2?.167:.147);
        rack.round(sized,h,.116,x,shelf+.012+h/2,-.023,k%2 ? polymer : glass,.008);
        rack.round(sized+.004,.016,.121,x,shelf+.018+h,-.023,seals[k],.003);
        rack.box(sized*.74,.034,.001,x,shelf+.059,.0357,labels[k]);
      }
    }
  };
}

export function detailLaundry(ctx,rack,unit,finish,washerLevel,unitLevel) {
  const {THREE, mat} = ctx;
  const {box, round, disc, ball, torus, group} = rack;
  const brushed=mat(0x898b89,.28,.64);
  const seal=mat(0x30302f,.73);
  const drums=mat(0x4b575c,.35,.55);
  const doorGlass=new THREE.MeshPhysicalMaterial({color:0x7b8d91,metalness:.14,roughness:.12,
    clearcoat:.94,clearcoatRoughness:.12,transparent:true,opacity:.52,depthWrite:false});
  const controls=canvasMaterial(ctx,'laundry-controls',(pen,w,h)=>{
    pen.fillStyle='#202527';
    pen.fillRect(0,0,w,h);
    pen.fillStyle='#b9c9cd';
    pen.textBaseline='middle';
    pen.font='30px monospace';
    pen.fillText('0:54',18,h/2);
    pen.font='12px sans-serif';
    for (let i=0;i<3;i++) {
      pen.fillText(['온도','헹굼','탈수'][i],151+i*35,h/2);
      pen.fillRect(160+i*35,h-14,9,2);
    }
  },276,62);
  controls.emissiveMap = controls.map;
  controls.emissive = new THREE.Color(0x7e98a8);
  controls.emissiveIntensity = .18;
  const flexible = (parent, points, radius, material) => {
    const line = new THREE.CatmullRomCurve3(points.map(([x,y,z])=>new THREE.Vector3(x,y,z)));
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(line,26,radius,7),material);
    mesh.castShadow=true;
    parent.add(mesh);
  };
  const maker=canvasMaterial(ctx,'laundry-maker',(pen,w,h)=>{
    pen.fillStyle='#e2e2dd';
    pen.fillRect(0,0,w,h);
    pen.fillStyle='#6c706d';
    pen.font='22px sans-serif';
    pen.textBaseline='middle';
    pen.textAlign='center';
    pen.fillText('INVERTER',w/2,h/2);
  },120,34);

  // Front loader. The bowed glass leaves the drum and latch visible at grazing angles.
  const offset=washerLevel;
  round(.616,.850,.647,0,.444+offset,0,finish.white,.027);
  round(.597,.793,.023,0,.444+offset,.327,finish.white,.022);
  round(.599,.056,.614,0,.040+offset,-.014,seal,.008);
  round(.205,.069,.013,-.184,.790+offset,.343,finish.white,.008);
  box(.154,.008,.004,-.182,.773+offset,.352,brushed);
  box(.198,.042,.006,.167,.792+offset,.345,controls);
  disc(.042,.021,.005,.791+offset,.346,brushed);
  disc(.030,.012,.005,.791+offset,.362,finish.white);
  torus(.220,.017,0,.435+offset,.349,brushed);
  torus(.196,.016,0,.435+offset,.349,seal);
  disc(.181,.018,0,.435+offset,.341,drums);
  for(let i=0;i<32;i++){
    const angle=i*Math.PI/16;
    disc(.0035,.002,Math.cos(angle)*.157,.435+offset+Math.sin(angle)*.157,.352,seal);
  }
  ball(0,.435+offset,.361,.181,.181,.027,doorGlass);
  round(.024,.090,.014,.209,.436+offset,.367,finish.white,.007);
  for (const x of [-.14,.14]) {
    flexible(group,[[x,1.065,-.308],[x,.975,-.340],[x+.051,.92,-.338],[x+.067,.86,-.291]],.008,seal);
  }
  const drainX=.43, drainZ=.38;
  box(.120,.003,.120,drainX,offset+.003,drainZ,brushed);
  for(const z of [-.036,-.018,0,.018,.036]) box(.073,.002,.005,drainX,offset+.005,drainZ+z,seal);
  fixtureContact(ctx, group,.91,.93,0,offset,0,.56);

  for (const x of [-.315,.315]) unit.round(.105,.045,.437,x,.038+unitLevel,0,seal,.006);
  unit.round(.936,.684,.421,0,.409+unitLevel,0,finish.white,.017);
  unit.round(.881,.618,.022,0,.412+unitLevel,.221,finish.white,.011);
  const y=.417+unitLevel;
  unit.disc(.256,.016,-.13,y,.233,seal);
  for(let i=0;i<5;i++){
    const angle=2*Math.PI*i/5;
    const blade=unit.round(.183,.074,.012,-.13+Math.cos(angle)*.111,y+Math.sin(angle)*.111,.245,drums,.005);
    blade.rotation.z=angle+.42;
  }
  unit.disc(.047,.022,-.13,y,.252,brushed);
  unit.torus(.247,.006,-.13,y,.267,finish.white);
  for(let i=1;i<=8;i++) unit.torus(i*.028,.0027,-.13,y,.269,finish.white);
  for(let i=0;i<8;i++){
    const angle=i*Math.PI/8;
    const spoke=unit.box(.477,.005,.006,-.13,y,.269,finish.white);
    spoke.rotation.z=angle;
  }
  unit.box(.088,.028,.004,.290,.625+unitLevel,.234,maker);
  for(let i=0;i<13;i++) unit.box(.156,.008,.005,.281,.217+unitLevel+i*.022,.235,brushed);
  unit.round(.109,.125,.018,.379,.21+unitLevel,-.17,finish.white,.004);
  flexible(unit.group,[[.458,.198+unitLevel,-.145],[.495,.183+unitLevel,-.153],[.526,.170+unitLevel,-.238],
    [.519,.218+unitLevel,-.347],[.514,.716+unitLevel,-.353],[.511,.785+unitLevel,-.372]],.016,seal);
  flexible(unit.group,[[.456,.250+unitLevel,-.145],[.488,.241+unitLevel,-.158],[.553,.215+unitLevel,-.239],
    [.543,.225+unitLevel,-.350],[.542,.719+unitLevel,-.354],[.539,.785+unitLevel,-.373]],.010,brushed);
  unit.round(.096,.082,.026,.525,.794+unitLevel,-.377,finish.white,.007);
  fixtureContact(ctx, unit.group,1.12,.63,0,unitLevel,0,.50);
}

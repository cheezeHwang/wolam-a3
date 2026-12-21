import {bedroomTextiles} from './bedroom-textiles.js';

export function addPhotoBedrooms(c) {
  const {THREE,box,cylinder,sphere,upholstered,mat,M,ceiling,furniture,blocker,isB,options:o,frontT,artwork}=c;
  const {linen,velvet,surface,piping,cushion,drape}=bedroomTextiles(c);
  const ivory=mat(0xe4dfd6), white=mat(0xf4f1e9), graphite=mat(0x46403b), wood=mat(0xa68e71), brass=mat(0xb5996f,.37,.52);
  const veneer=(color)=>{const material=mat(color,.68);material.map=M.floor.map;return material;};
  const oak=veneer(0xc2ae96), walnut=veneer(0x895545);
  const sheet=linen(0xe9e3d9,.005), cover=linen(0x9d958c,.012), seam=linen(0xc6b4a0,.007);
  const boucle=linen(0xe1d7c8,.021), hazel=linen(0x87766a,.010);
  const led=(color,emissive,intensity)=>new THREE.MeshStandardMaterial({color,emissive,emissiveIntensity:intensity,roughness:.43});
  const amber=led(0xffecbf,0xffbc5d,1.4), diffuser=led(0xf2f8ff,0xd4e9ff,.59);
  const warm=led(0xfff6e4,0xffd494,.67);
  const loose=(x,z,w,d)=>blocker(x,z,w,d,true);
  const fixed=(...args)=>box(...args);
  function glow(x,y,z,intensity,distance,parent,color=0xffdfba){
    const light=new THREE.PointLight(color,intensity,distance,2);
    light.position.set(x,y,z);parent.add(light);
  }
  function lightPanel(x,z,size=.63) {
    box(size+.016,.011,size+.016,x,2.293,z,amber,ceiling,false);
    box(size,.046,size,x,2.267,z,white,ceiling,false);
    box(size-.033,.008,size-.033,x,2.241,z,diffuser,ceiling,false);
    glow(x,2.17,z,4.1,3.65,ceiling,0xeef3ff);
    box(.72,.028,.25,x,2.286,frontT+.42,white,ceiling,false);
    box(.61,.010,.060,x,2.269,frontT+.42,graphite,ceiling,false);
    for(let i=0;i<3;i++)box(.60,.008,.004,x,2.264,frontT+.400+i*.018,ivory,ceiling,false);
  }
  function standingBook(x,y,z,h,color,rotate=0) {
    const g=new THREE.Group();g.position.set(x,y,z);g.rotation.x=rotate;furniture.add(g);
    box(.155,h,.029,0,h/2,0,color,g);
    box(.133,h-.013,.021,.012,h/2,0,ivory,g);
    box(.004,h*.48,.015,-.079,h*.61,0,brass,g,false);
  }
  function line(a,b,r,material,parent=furniture){
    const start=new THREE.Vector3(...a), end=new THREE.Vector3(...b), delta=end.clone().sub(start);
    const middle=start.lerp(end,.5);
    const mesh=cylinder(r,r,delta.length(),middle.x,middle.y,middle.z,material,parent);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());
    return mesh;
  }

  // Main bedroom. The upholstered platform faces the wardrobe, leaving both routes around the bed open.
  const bedX=2.34,bedZ=1.84;
  box(1.75,.12,1.37,bedX+.035,.103,bedZ,graphite);
  upholstered(1.98,.165,1.58,bedX,.215,bedZ,boucle,.042);
  for(const z of [bedZ-.70,bedZ+.70])box(1.79,.009,.017,bedX,.131,z,amber,furniture,false);
  box(.015,.009,1.43,bedX-.91,.131,bedZ,amber,furniture,false);
  for(const z of [bedZ-.51,bedZ+.51])glow(bedX-.91,.125,z,1.1,.86,furniture,0xffbf78);
  upholstered(1.91,.182,1.53,bedX,.386,bedZ,sheet,.045);
  upholstered(.133,.80,1.72,3.31,.68,bedZ,hazel,.064);
  for(const z of [bedZ-.54,bedZ,bedZ+.54]){
    const pad=upholstered(.123,.747,.545,3.254,.692,z,linen(0x685c53,.014),.057);
    pad.rotation.z=.035;
  }
  upholstery();
  function upholstery(){
    const sheetPoint=(u,v)=>{
      const angle=(v-.5)*Math.PI;
      return [2.245+u*.90,.488+.054*Math.cos(angle)-.128*Math.abs(Math.sin(angle))**14
        +(.006+.012*Math.abs(Math.sin(angle))**6)*Math.sin(33*u+6*v),bedZ+.802*Math.sin(angle)];
    };
    surface(60,62,sheetPoint,sheet);
    const quiltPoint=(u,v)=>{
      const angle=(v-.5)*Math.PI, edge=Math.abs(Math.sin(angle));
      const ripple=Math.sin(9*u+17*v)*.008+Math.sin(29*u-22*v)*.004;
      const foot=.134*Math.max(0,1-u*8)**2;
      const side=.154*edge**14;
      return [1.314+1.055*u+.007*Math.sin(v*19)+.043*edge**8*Math.max(0,1-u*4),
        .525+.052*Math.cos(angle)-Math.max(side,foot)+ripple,
        bedZ+.817*Math.sin(angle)+Math.cos(u*22)*.008*edge**8];
    };
    surface(64,62,quiltPoint,cover);
    piping(Array.from({length:54},(_,i)=>quiltPoint(.014,i/53)),.0028,cover);
    const throwPoint=(u,v)=>{
      const angle=(v-.5)*Math.PI;
      return [2.13+u*.30+.013*Math.sin(v*14+u),
        .558+.052*Math.cos(angle)-.146*Math.abs(Math.sin(angle))**14+.006*Math.sin(u*24+v*23),
        bedZ+.834*Math.sin(angle)];
    };
    surface(22,52,throwPoint,seam);
    for(let i=0;i<35;i++){
      const t=i/34,[x,y,z]=throwPoint(1,t);
      line([x,y,z],[x+.020+.008*Math.sin(i*2),y-.011,z+.003],.0009,seam);
    }
    for(const dz of [-.40,.39]){
      const pillow=cushion(.66,.43,.19,3.046,.696,bedZ+dz,sheet,seam,-Math.PI/2);
      pillow.rotation.x=dz*.17;pillow.rotation.z=-.23;
      const accent=cushion(.43,.38,.125,2.823,.673,bedZ+dz*.91,velvet(0x9d7065),velvet(0x745650),-Math.PI/2);
      accent.rotation.x=-dz*.29;accent.rotation.z=-.26;
    }
  }
  loose(bedX,bedZ,2.03,1.64);
  for(const [z,r] of [[.74,.167],[2.96,.195]]){
    const x=3.136;
    cylinder(.133,.115,.45,x,.225,z,ivory);
    cylinder(r,r-.005,.035,x,.463,z,white);
    cylinder(.069,.064,.108,x,.531,z,ivory);
    sphere(x,.613,z,.115,.062,.115,diffuser);
    glow(x,.662,z,.7,1.0,furniture,0xe1ecff);
    loose(x,z,r*2,r*2);
  }
  // Wall moulding sits behind the headboard in shallow, room-width sections.
  for(const [z,span] of [[.73,.39],[1.84,1.72],[2.953,.39]]){
    for(const edge of [z-span/2,z+span/2])fixed(.013,1.54,.013,3.393,1.34,edge,ivory,c.fittings,false).userData.hideInOverview=true;
    for(const y of [.57,2.11])fixed(.013,.012,span,3.393,y,z,ivory,c.fittings,false).userData.hideInOverview=true;
  }
  drape(.730,frontT+.065,.216);
  drape(3.192,frontT+.071,.183);
  lightPanel(1.83,1.85,.66);
  box(2.46,.011,.036,2.02,2.291,frontT+.052,amber,ceiling,false);
  const study=isB?[3.60,6.30]:[7.40,9.80];
  const nursery=isB?[6.42,8.52]:[9.92,12.61];
  const secondaryZ=isB?3.31:3.39;
  // Desk goes on the wall opposite the bedroom door: B study door is at
  // x 5.40-6.30 (right end), A study door at x 7.40-8.30 (left end).
  // Previously B (and merged A) placed it in front of the door, leaving
  // only 0.375 m of the 0.90 m opening clear.
  const deskWall=isB?study[0]:study[1];
  const direction=isB?1:-1;
  const shelfZ=isB&&o.builtIn?1.94:2.32, deskX=deskWall+direction*.27;
  const deskLength=1.53;
  box(.508,.064,deskLength,deskX,.751,shelfZ,oak);
  box(.045,.109,deskLength-.04,deskX+direction*.239,.688,shelfZ,oak);
  for(const z of [shelfZ-deskLength/2+.026,shelfZ+deskLength/2-.026])box(.52,.72,.047,deskX,.36,z,oak);
  box(.045,1.43,deskLength,deskWall+direction*.025,1.315,shelfZ,oak);
  for(const [i,y] of [1.23,1.70].entries()){
    const x=deskWall+direction*.137;
    box(.27,.033,deskLength,x,y,shelfZ,oak);
    box(.019,.006,deskLength-.08,x+direction*.112,y-.02,shelfZ,warm,furniture,false);
    for(let j=0;j<6;j++)standingBook(x,y+.017,shelfZ+(i===0?.31:-.54)+j*.037,.16+j%3*.024,[hazel,walnut,wood,ivory][j%4]);
    artwork(deskWall+direction*.083,y+.159,shelfZ+(i===0?-.32:.34),.36,.27,direction*Math.PI/2,i+1);
  }
  box(.236,.011,.318,deskX+direction*.04,.79,shelfZ-.219,sheet).rotation.y=-.12;
  for(let i=0;i<5;i++)box(.168,.001,.002,deskX+direction*.05,.797,shelfZ-.29+i*.025,wood).rotation.y=-.12;
  cylinder(.048,.042,.081,deskX-direction*.08,.818,shelfZ+.284,ivory);
  for(let i=0;i<3;i++)line([deskX-direction*.08,.82,shelfZ+.282],[deskX-direction*(.055+i*.021),.942,shelfZ+.271+i*.013],.004,i===1?brass:graphite);
  loose(deskX,shelfZ,.55,deskLength);
  const chairX=deskX+direction*.50,chairZ=shelfZ+.29;
  upholstered(.415,.101,.432,chairX,.456,chairZ,hazel,.045);
  const chairBack=upholstered(.101,.297,.44,chairX+direction*.186,.656,chairZ,hazel,.047);
  chairBack.rotation.z=-direction*.11;
  for(const dx of [-.15,.15])for(const dz of [-.16,.16])line([chairX+dx*1.19,.022,chairZ+dz*1.13],[chairX+dx,.42,chairZ+dz],.009,brass);
  loose(chairX,chairZ,.42,.46);

  const studyWindow=(study[0]+study[1])/2;
  lightPanel(studyWindow,1.72,.57);
  drape(studyWindow-.97,frontT+.062,.252,2.18,0x9d9184);
  drape(studyWindow-.74,frontT+.061,.125);
  drape(studyWindow+.69,frontT+.063,.155);
  const lx=study[0]+(o.merged?.53:.40),lz=frontT+.43;
  const rug=cylinder(.75,.75,.014,lx+.35,.012,lz+.55,boucle);
  rug.scale.set(.94,1,1.13);
  upholstered(.65,.267,.618,lx,.216,lz,boucle,.125);
  const lounger=upholstered(.64,.48,.167,lx,.502,lz-.235,boucle,.08);
  lounger.rotation.x=.18;
  for(const dx of [-.23,.23])for(const dz of [-.16,.18])line([lx+dx*1.14,.013,lz+dz*1.14],[lx+dx,.15,lz+dz],.016,wood);
  loose(lx,lz,.65,.64);
  const tx=lx+.58,tz=lz+.335;
  for(const y of [.088,.222,.358])sphere(tx,y,tz,.129,.082,.129,walnut);
  box(.153,.016,.194,tx,.445,tz,sheet).rotation.y=.35;
  loose(tx,tz,.26,.26);
  line([lx-.133,2.26,lz-.133],[lx-.133,1.54,lz-.133],.004,brass,ceiling);
  sphere(lx-.133,1.47,lz-.133,.099,.095,.099,warm,ceiling);
  glow(lx-.133,1.46,lz-.125,1.7,1.8,ceiling);
  if(!o.merged)artwork(isB?study[1]-.020:study[0]+.020,1.30,1.95,.48,.72,isB?-Math.PI/2:Math.PI/2,1);

  // A low nursery cabinet sets the window behind a settee, with a proper cot against the other wall.
  const nx=(nursery[0]+nursery[1])/2;
  lightPanel(nx,1.78,.61);
  box(nursery[1]-nursery[0]-.12,.236,.057,nx,2.174,frontT+.030,oak);
  for(const y of [2.082,2.106,2.130,2.154,2.178,2.202,2.226,2.25])box(nursery[1]-nursery[0]-.127,.005,.004,nx,y,frontT+.061,wood,furniture,false);
  box(nursery[1]-nursery[0]-.12,.285,.022,nx,.838,frontT+.015,oak);
  const sx=nursery[0]+.60,sz=frontT+.45;
  upholstered(1.05,.303,.713,sx,.201,sz,boucle,.115);
  upholstered(.98,.113,.603,sx+.025,.385,sz+.042,sheet,.054);
  upholstered(1.05,.413,.17,sx,.542,sz-.271,boucle,.083);
  upholstered(.139,.320,.665,sx-.465,.413,sz,boucle,.067);
  cushion(.351,.321,.097,sx+.265,.586,sz-.184,velvet(0xac684e),velvet(0x8c5441)).rotation.z=-.14;
  cushion(.328,.287,.101,sx-.17,.564,sz-.15,sheet,seam).rotation.z=.076;
  for(let i=0;i<4;i++){
    const pts=Array.from({length:13},(_,j)=>{
      const a=j*Math.PI/12,r=.115-i*.021;return [sx-.17+Math.cos(a)*r,.527+Math.sin(a)*r,sz-.099];
    });
    piping(pts,.007,[walnut,wood,mat(0x778279),mat(0xbb7f63)][i]);
  }
  upholstered(.25,.027,.468,sx-.181,.462,sz+.072,linen(0xc39d8c,.012),.012);
  loose(sx,sz,1.09,.75);
  const cx=nursery[1]-.371,cz=frontT+1.04,cw=.655,cd=1.43;
  box(cw,.183,cd,cx,.326,cz,ivory);
  upholstered(cw-.065,.094,cd-.071,cx,.463,cz,sheet,.041);
  upholstered(.51,.05,.35,cx,.526,cz-.465,linen(0xcfbd9a),.021);
  for(const dx of [-1,1]){
    const x=cx+dx*(cw/2-.018);
    box(.032,.046,cd,x,.858,cz,white);
    for(let i=0;i<18;i++)box(.016,.403,.018,x,.644,cz+(i-8.5)*.075,ivory);
    for(const z of [cz-cd/2+.025,cz+cd/2-.025])box(.051,.881,.050,x,.447,z,white);
  }
  for(const dz of [-1,1]){
    const z=cz+dz*(cd/2-.016);
    box(cw,.044,.031,cx,.858,z,white);
    for(let i=0;i<7;i++)box(.018,.392,.017,cx+(i-3)*.075,.64,z,ivory);
  }
  loose(cx,cz,cw+.02,cd+.025);
  const bunting=[0xb6765a,0x897c70,0xcabb9d,0x897965,0xb7897b].map(color=>mat(color));
  const flags=Array.from({length:9},(_,i)=>[nursery[1]-.019,1.56+((i-4)/4)**2*.235,frontT+.28+i*.251]);
  piping(flags,.0033,walnut);
  for(const [i,[x,y,z]] of flags.entries()){
    const shape=new THREE.Shape();shape.moveTo(-.080,.003);shape.lineTo(.070,0);shape.lineTo(.008,-.127);shape.closePath();
    const flag=new THREE.Mesh(new THREE.ShapeGeometry(shape),bunting[i%5]);
    flag.position.set(x-.002,y,z);flag.rotation.y=-Math.PI/2;furniture.add(flag);
  }
  const basketX=(sx+.52+cx-cw/2)/2;
  if(cx-cw/2-sx-.52>.18){
    box(.20,.361,.198,basketX,.182,frontT+.35,oak);
    sphere(basketX,.459,frontT+.364,.059,.075,.051,hazel);
    for(const dx of [-.036,.036])sphere(basketX+dx,.511,frontT+.366,.022,.024,.019,hazel);
    sphere(basketX,.442,frontT+.413,.026,.021,.013,ivory);
    for(const dx of [-.018,.018])sphere(basketX+dx,.468,frontT+.416,.003,.005,.003,graphite);
  }
  const rugX=nx-.08,rugZ=secondaryZ-.92;
  upholstered(1.23,.014,.96,rugX,.012,rugZ,linen(0xd8c7b6,.017),.006);
  for(const z of [rugZ-.39,rugZ+.39])for(let i=0;i<18;i++)box(.046,.002,.006,rugX+(i-8.5)*.061,.021,z,hazel,furniture,false);
  const px=sx-.20,pz=frontT+.38;
  cylinder(.003,.003,.649,px,1.967,pz,brass,ceiling);
  cylinder(.069,.128,.104,px,1.595,pz,white,ceiling);
  cylinder(.106,.106,.01,px,1.545,pz,warm,ceiling);
  glow(px,1.49,pz,1.2,1.7,ceiling);
  if(!o.merged)artwork(nursery[0]+.021,1.17,1.69,.47,.70,Math.PI/2,0);
}

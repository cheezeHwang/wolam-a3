export function addBedrooms({THREE, box, cylinder, sphere, upholstered, mat, M, ceiling, furniture, blocker, isB, options, cuts, artwork, curtain}) {
  const sand = mat(0xb7a38b), cream = mat(0xece6da), chalk = mat(0xf6f4ee);
  const clay = mat(0xa45f49), cocoa = mat(0x795a48), timber = mat(0xa08c74);
  const stone = mat(0x9b948b), rose = mat(0xc4a79b), black = mat(0x363332);
  const coldLight = new THREE.MeshStandardMaterial({color:0xe0f4ff,emissive:0xaedcff,emissiveIntensity:.8});
  const warmLight = new THREE.MeshStandardMaterial({color:0xffedcc,emissive:0xffbc60,emissiveIntensity:1.2});
  const paleFabric = M.linen.clone();
  paleFabric.color.setHex(0xf8f5ee);
  const cover = M.linen.clone();
  cover.color.setHex(0xada9a7);

  function lamp(x,y,z,intensity,range,parent=ceiling,color=0xffe5c8) {
    if(intensity<1.5)return;
    const light = new THREE.PointLight(color,intensity,range);
    light.position.set(x,y,z);
    parent.add(light);
  }

  function panel(x,z,width,depth) {
    box(width+.025,.012,depth+.025,x,2.538,z,warmLight,ceiling,false);
    box(width,.055,depth,x,2.508,z,chalk,ceiling);
    box(width-.035,.011,depth-.035,x,2.478,z,coldLight,ceiling,false);
    lamp(x,2.41,z,3.2,3.8,ceiling,0xe5efff);
    box(.67,.029,.28,x,2.534,-3.92,chalk,ceiling);
    box(.55,.013,.044,x,2.513,-3.96,black,ceiling);
    for(let i=0;i<8;i++) box(.007,.006,.044,x-.24+i*.068,2.505,-3.96,stone,ceiling,false);
  }

  function book(x,y,z,h,color) {
    box(.17,h,.034,x,y+h/2,z,color);
    box(.003,h*.70,.021,x-.086,y+h*.53,z,cream);
  }

  const masterRight=cuts[0]-.075;
  const bedX=masterRight-1.04, bedZ=-3.00;
  upholstered(1.99,.30,1.63,bedX,.24,bedZ,sand,.055);
  box(1.84,.024,1.52,bedX,.056,bedZ,warmLight,furniture,false);
  lamp(bedX,.14,bedZ+.80,2.3,1.45,furniture);
  upholstered(1.94,.19,1.58,bedX,.471,bedZ,paleFabric,.045);
  upholstered(.124,.88,1.82,masterRight-.08,.58,bedZ,cream,.048);
  upholstered(1.55,.09,1.56,bedX-.15,.592,bedZ,paleFabric,.05);
  const quiltX=bedX-.54;
  upholstered(.78,.071,1.59,quiltX,.657,bedZ,cover,.023);
  upholstered(.122,.044,1.60,quiltX+.399,.647,bedZ,sand,.016);
  for(const dz of [-.38,.38]){
    const pillow=upholstered(.42,.135,.67,bedX+.64,.667,bedZ+dz,paleFabric,.065);
    pillow.rotation.z=.33;
    const sham=upholstered(.17,.33,.38,bedX+.38,.74,bedZ+dz,rose,.072);
    sham.rotation.z=-.32;
    sham.rotation.x=dz*.25;
  }
  blocker(bedX,bedZ,2.03,1.67);
  for(const z of [-3.98,-1.96]){
    const x=masterRight-.25;
    cylinder(.155,.14,.46,x,.23,z,cream);
    cylinder(.195,.195,.043,x,.479,z,chalk);
    cylinder(.058,.067,.11,x,.551,z,sand);
    sphere(x,.672,z,.127,.091,.127,coldLight);
    lamp(x,.69,z,.7,1.1,furniture,0xe0f4ff);
    blocker(x,z,.36,.36);
  }

  curtain(-5.14,-4.077,.27);curtain(masterRight-.17,-4.077,.15);
  box(2.50,.018,.025,-4.1,2.442,-4.12,warmLight,ceiling,false);
  panel(-4.19,-2.54,.70,.67);

  const studyLeft=cuts[isB?0:1]+.075;
  const studyRight=cuts[isB?1:2]-.075;
  const studyWidth=studyRight-studyLeft;
  const sx=(studyLeft+studyRight)/2;
  const deskX=studyRight-.267, deskZ=-2.47;

  curtain(studyLeft+.04,-4.06,.36);curtain(studyRight-.31,-4.06,.27);
  panel(sx,-2.82,.65,.60);
  if(!options.merged && !isB){
  box(.065,1.62,1.47,studyRight-.032,1.34,deskZ,timber);
  box(.53,.066,1.50,deskX,.76,deskZ,sand);
  for(const z of [deskZ-.718,deskZ+.718]) box(.53,.73,.043,deskX,.365,z,sand);
  box(.044,.102,1.41,deskX-.24,.693,deskZ,timber);
  for(const y of [1.27,1.72]){
    box(.259,.035,1.50,studyRight-.13,y,deskZ,sand);
    for(let i=0;i<7;i++) book(studyRight-.14,y+.019,deskZ-.55+i*.046,.16+i%3*.013,[cocoa,sand,stone][i%3]);
  }
  artwork(studyRight-.08,1.87,deskZ+.32,.40,.258,-Math.PI/2,1);
  artwork(studyRight-.27,.92,deskZ+.41,.42,.258,-Math.PI/2,2);
  box(.23,.017,.34,deskX-.08,.806,deskZ+.02,paleFabric);
  for(const dz of [-.16,-.105]) cylinder(.019,.017,.095,deskX+.13,.844,deskZ+dz,chalk);
  blocker(deskX,deskZ,.54,1.50);
  const lowZ=-3.65;
  box(.32,.39,.86,studyRight-.17,.206,lowZ,sand);
  box(.031,.17,.74,studyRight-.336,.158,lowZ,timber);
  for(let i=0;i<7;i++) book(studyRight-.17,.414,lowZ-.14+i*.038,.144,[cream,stone,sand][i%3]);
  artwork(studyRight-.026,1.30,lowZ,.45,.40,-Math.PI/2,1);
  blocker(studyRight-.17,lowZ,.34,.86);

  const chairX=deskX-.51, chairZ=deskZ+.36;
  upholstered(.39,.095,.43,chairX,.445,chairZ,stone,.04);
  upholstered(.085,.31,.45,chairX-.19,.646,chairZ,stone,.04);
  for(const dx of [-.155,.155]) for(const dz of [-.164,.164]) cylinder(.011,.014,.40,chairX+dx,.20,chairZ+dz,sand);
  blocker(chairX,chairZ,.37,.40);
  }
  const loungeX=studyLeft+.40, loungeZ=-3.69;
  const rug=cylinder(.72,.72,.016,loungeX+.25,.011,-3.50,M.rug);
  rug.scale.z=1.06;
  upholstered(.65,.25,.62,loungeX,.24,loungeZ,paleFabric,.12);
  const loungeBack=upholstered(.65,.49,.19,loungeX,.51,loungeZ-.257,paleFabric,.09);
  loungeBack.rotation.x=-.22;
  for(const dx of [-.23,.23]) for(const dz of [-.22,.22]) cylinder(.018,.022,.109,loungeX+dx,.056,loungeZ+dz,timber);
  blocker(loungeX,loungeZ,.65,.65);
  for(const y of [.089,.237,.385]) sphere(loungeX+.50,y,loungeZ+.07,.147,.085,.147,cocoa);
  box(.148,.023,.173,loungeX+.50,.472,loungeZ+.07,chalk).rotation.y=.29;
  blocker(loungeX+.50,loungeZ+.07,.29,.29);
  cylinder(.006,.006,.85,studyLeft+.24,2.11,-3.83,M.brass,ceiling);
  sphere(studyLeft+.24,1.66,-3.83,.113,.105,.113,M.light,ceiling);
  lamp(studyLeft+.24,1.65,-3.83,1.6,1.9);
  artwork(studyLeft+.026,1.42,-2.68,.47,.65,Math.PI/2,1);

  if(isB){
    const x=studyLeft+.29,z=-2.57;
    box(.52,.05,1.12,x,.75,z,timber);
    for(const dz of [-.54,.54])box(.48,.74,.04,x,.37,z+dz,sand);
    blocker(x,z,.52,1.12);
  }
  const nurseryLeft=cuts[isB?1:2]+.075;
  const nurseryRight=(isB?cuts[2]:5.67)-.075;
  const nx=(nurseryLeft+nurseryRight)/2;

  panel(nx,-2.82,.68,.62);
  box(nurseryRight-nurseryLeft,.32,.045,nx,2.295,-4.095,sand);
  box(nurseryRight-nurseryLeft,.33,.034,nx,.84,-4.095,sand);
  const sofaX=nurseryLeft+(isB?.5:.57), sofaZ=-3.65;
  upholstered(1.08,.32,.72,sofaX,.20,sofaZ,cream,.09);
  upholstered(.99,.13,.63,sofaX+.034,.392,sofaZ+.027,paleFabric,.053);
  upholstered(1.08,.43,.18,sofaX,.55,sofaZ-.28,cream,.085);
  upholstered(.16,.35,.69,nurseryLeft+.105,.418,sofaZ,cream,.068);
  upholstered(.34,.33,.105,sofaX+.26,.62,sofaZ-.19,clay,.046).rotation.z=-.16;
  upholstered(.33,.31,.093,sofaX-.16,.596,sofaZ-.17,paleFabric,.054).rotation.z=.15;
  for(let i=0;i<4;i++){
    const arc=new THREE.Mesh(new THREE.TorusGeometry(.119-i*.021,.009,6,18,Math.PI),[cocoa,sand,M.green,clay][i]);
    arc.position.set(sofaX-.16,.547,sofaZ-.115);
    arc.rotation.z=.15;
    furniture.add(arc);
  }
  upholstered(.25,.024,.49,sofaX-.19,.469,sofaZ+.048,rose,.01);
  blocker(sofaX,sofaZ,1.08,.75);

  const cribX=nurseryRight-.337, cribZ=-3.22;
  const cribWidth=.62, cribLength=1.47;
  box(cribWidth,.23,cribLength,cribX,.315,cribZ,cream);
  upholstered(.558,.093,1.36,cribX,.474,cribZ,paleFabric,.045);
  upholstered(.48,.065,.34,cribX,.537,cribZ-.48,M.warm,.026);
  for(const x of [cribX-.293,cribX+.293]){
    box(.035,.049,cribLength,x,.864,cribZ,cream);
    for(let i=0;i<20;i++) box(.018,.405,.016,x,.647,cribZ-.676+i*.071,cream);
    for(const z of [cribZ-.718,cribZ+.718]) box(.058,.89,.058,x,.445,z,cream);
  }
  for(const z of [cribZ-.707,cribZ+.707]){
    box(cribWidth,.046,.039,cribX,.864,z,cream);
    for(let i=0;i<7;i++) box(.019,.40,.023,cribX-.226+i*.075,.65,z,cream);
  }
  blocker(cribX,cribZ,.64,1.49);
  const bunting = [clay,cocoa,sand,stone,rose];
  for(let i=0;i<10;i++){
    const z=-3.97+i*.194, y=1.49+Math.pow((i-4.5)/4.5,2)*.24;
    const flag = new THREE.Shape();
    flag.moveTo(-.08,0);flag.lineTo(.08,0);flag.lineTo(.014,-.135);flag.closePath();
    const mesh=new THREE.Mesh(new THREE.ShapeGeometry(flag),bunting[i%5]);
    mesh.position.set(nurseryRight-.027,y,z);
    mesh.rotation.y=-Math.PI/2;
    furniture.add(mesh);
    if(i<9) {
      const next=1.49+Math.pow((i-3.5)/4.5,2)*.24;
      const line=box(.008,.008,Math.hypot(.194,next-y)+.01,nurseryRight-.031,(next+y)/2,z+.097,cocoa);
      line.rotation.x=-Math.atan2(next-y,.194);
    }
  }
  box(.30,.47,.27,nx+.12,.235,-3.98,sand);
  sphere(nx+.17,.58,-3.988,.075,.093,.056,rose);
  for(const dx of [-.046,.046]) sphere(nx+.17+dx,.647,-3.986,.027,.027,.023,rose);
  sphere(nx+.17,.57,-3.937,.033,.026,.024,cream);
  box(1.09,.019,.94,nx-.15,.011,-2.855,M.rug);
  cylinder(.005,.005,.68,nurseryLeft+.29,2.18,-3.72,chalk,ceiling);
  cylinder(.085,.135,.137,nurseryLeft+.29,1.79,-3.72,chalk,ceiling);
  cylinder(.114,.114,.011,nurseryLeft+.29,1.717,-3.72,M.light,ceiling);
  lamp(nurseryLeft+.29,1.67,-3.72,1.4,1.9);
  if(!options.merged)artwork(nurseryLeft+.028,1.39,-2.72,.56,.83,Math.PI/2,0);

}

// Fixed furnishings are independent from the loose display furniture.
export function fitStorage({box,mat,M,blocker,sphere,cylinder,isB,options:o,ceiling,frontT}){
  const ivory=mat(0xeee9df), gray=mat(0xada89f), ash=mat(0xb3997e);
  const wardrobe=(x,z,length,side)=>{
    const w=side?.61:length,d=side?length:.61,n=Math.ceil(length/.82);
    const face=side?x+.312:z-.312,span=length/n;
    box(w,2.26,d,x,1.13,z,gray);
    blocker(x,z,w,d);
    for(let i=0;i<n;i++){
      const pos=(side?z:x)-length/2+(i+.5)*span;
      box(side?.026:span-.008,2.16,side?span-.009:.026,side?face:pos,1.16,side?pos:face,i%3===2?M.walls:ivory);
      box(.017,.37,.017,side?face+.022:pos+span*.40,1.05,side?pos+span*.4:face-.02,M.taupe);
    }
    box(w+.018,.04,d+.018,x,2.27,z,ivory);
  };
  if(o.wardrobe!=='none'){
    const vanity=o.wardrobe==='vanity',end=vanity?3.27:4.21;
    wardrobe(.415,(end+frontT)/2,end-frontT,true);
    if(vanity){
      box(.55,.127,.91,.39,.754,3.745,ash);blocker(.39,3.745,.55,.91);
      box(.045,1.16,.84,.14,1.43,3.745,M.light);box(.03,1.10,.78,.177,1.43,3.745,M.mirror);
      cylinder(.205,.21,.46,.78,.23,3.73,M.linen);
      for(const dz of [-.32,-.22,.26])cylinder(.037,.04,.165,.364,.90,3.74+dz,M.taupe);
      sphere(.37,1.02,4,.038,.035,.038,M.brass);
    }
  }
  if(o.dressing){
    const a=isB?4.68:4.56,b=isB?6.055:6.30;
    for(const y of [.11,.98,2.16])box(.44,.03,b-a,.34,y,(a+b)/2,ash);
    for(const z of [a,b,(a+b)/2])box(.032,2.19,.026,.55,1.10,z,M.charcoal);
    blocker(.34,(a+b)/2,.44,b-a);
    for(let i=0;i<10;i++){
      const z=a+.09+(b-a-.18)*i/9;
      box(.38,.79,.063,.34,1.54,z,[ivory,M.taupe,gray,M.linen,M.oak][i%5]);
      cylinder(.013,.013,.19,.34,2.033,z,M.charcoal);
      box(.33,.15,.091,.34,.22,z,i%2?M.taupe:ivory);
    }
  }
  if(o.builtIn){
    if(isB)wardrobe(4.425,2.998,1.61,false);
    else wardrobe(11.78,3.066,1.64,false);
  }
  cylinder(.105,.105,.028,1.04,2.28,isB?5.2:5.36,M.light,ceiling);
}

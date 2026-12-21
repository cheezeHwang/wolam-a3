import {bedroomTextiles} from './bedroom-textiles.js';

export function addPhotoStorage(c) {
  const {THREE,box,cylinder,sphere,mat,M,fittings,ceiling,blocker,isB,frontT,options:o}=c;
  const {linen,surface,piping}=bedroomTextiles(c);
  const ivory=mat(0xe8e5dc,.47), front=mat(0xede9e2,.49), edge=mat(0x333231,.61), chamois=mat(0xa68e71,.76), brass=mat(0xa78756,.31,.55);
  const interior=mat(0x82776a,.78);
  interior.map=M.floor.map;
  const light=new THREE.MeshStandardMaterial({color:0xffeccc,emissive:0xffc176,emissiveIntensity:1.28});
  const piece=(w,h,d,x,y,z,m,shadow=true)=>box(w,h,d,x,y,z,m,fittings,shadow);
  function lamp(x,y,z,intensity,distance,parent=fittings){
    const point=new THREE.PointLight(0xffe0bc,intensity,distance,2);
    point.position.set(x,y,z);parent.add(point);
  }
  function wardrobe(x,z,length,side,showEnd=false){
    const w=side?.584:length,d=side?length:.58;
    const face=side?x+.286:z-.286;
    const start=(side?z:x)-length/2;
    const open=showEnd?.47:0;
    const n=Math.ceil((length-open)/.86),span=(length-open)/n;
    blocker(x,z,w,d);
    if(showEnd)piece(w,2.245,length-open,x,1.123,z+open/2,ivory);
    else piece(w,2.245,d,x,1.123,z,ivory);
    if(showEnd){
      // A dark recess between the glazing and the sliding doors displays folded linens and a robe.
      const bay=start+open/2;
      piece(.021,2.14,open-.029,.153,1.12,bay,edge);
      for(const at of [start+.012,start+open-.013])piece(.545,2.22,.024,.413,1.11,at,interior);
      for(const y of [.143,.524,1.766,2.18])piece(.545,.03,open-.031,.412,y,bay,interior);
      piece(.012,2.026,.009,.667,1.17,start+.029,light,false);
      piece(.012,.009,open-.062,.665,2.156,bay,light,false);
      lamp(.688,2.09,bay,1.7,1.46);
      for(let i=0;i<3;i++)piece(.24,.028,.235,.437,.555+i*.03,bay,linen([0xd4c1ad,0xa8947b,0xd5ccc1][i]));
      piece(.22,.084,.138,.438,1.832,bay+.067,chamois);
      hanging(.439,bay-.05,1.66,.61,0xdcd0bd);
    }
    for(const y of [.058,2.23])piece(side?.035:length,.027,side?length:.035,side?face+.023:x,y,side?z:face-.023,edge);
    for(let i=0;i<n;i++){
      const pos=start+open+(i+.5)*span;
      const profile=face+(i%2?.023:.009)*(side?1:-1);
      piece(side?.020:span-.013,2.128,side?span-.013:.020,side?profile:pos,1.145,side?pos:profile,i%3===2?ivory:front);
      for(const k of [-1,1])piece(side?.021:.008,2.158,side?.009:.021,side?profile+.002:pos+k*(span/2-.007),1.145,side?pos+k*(span/2-.007):profile-.002,edge);
      piece(side?.011:.014,.184,side?.014:.011,side?profile+.016:pos+span*.40,1.085,side?pos+span*.40:profile-.016,edge);
    }
  }
  function hanging(x,z,top,length,color,width=.36){
    const g=new THREE.Group();g.position.set(x,top,z);fittings.add(g);
    const cloth=linen(color,.007);
    surface(26,20,(u,v)=>{
      const r=Math.abs(u-.5)*2;
      return [(u-.5)*width*(.69+.31*Math.sin(v*Math.PI*.8)),
        -length*v-.052*r*r*(1-v)+.012*Math.sin(u*24)*v,
        (.011+.022*v)*Math.sin(u*24+v*2)+v*.021];
    },cloth,g);
    piping([[-width*.36,-.071,0],[0,.024,0],[width*.36,-.071,0]],.007,chamois,g);
    piping([[0,.018,0],[0,.052,0],[0,.066,-.011],[0,.059,-.022]],.0026,brass,g);
  }
  function arch(x,bottom,z,width,height,material){
    const shape=new THREE.Shape(),r=width/2,y=height-r;
    shape.moveTo(-r,0);shape.lineTo(r,0);shape.lineTo(r,y);
    shape.absarc(0,y,r,0,Math.PI,false);shape.closePath();
    const mesh=new THREE.Mesh(new THREE.ShapeGeometry(shape,40),material);
    mesh.rotation.y=Math.PI/2;mesh.position.set(x,bottom,z);fittings.add(mesh);
  }
  function vanity(){
    const z=3.736;
    blocker(.403,z,.584,.91);
    piece(.583,.719,.905,.404,.375,z,ivory);
    piece(.602,.032,.921,.414,.745,z,front);
    for(let i=0;i<3;i++){
      const y=.176+i*.212;
      piece(.023,.194,.886,.710,y,z,front);
      piece(.009,.009,.859,.725,y+.099,z,chamois,false);
    }
    piece(.324,1.45,.919,.277,1.498,z,front);
    for(const dz of [-.445,.445])piece(.481,1.43,.025,.382,1.495,z+dz,ivory);
    piece(.49,.028,.902,.381,2.222,z,front);
    piece(.018,.008,.758,.540,2.202,z,light,false);
    arch(.453,.882,z,.697,1.257,light);
    arch(.459,.898,z,.663,1.216,chamois);
    arch(.467,.915,z,.630,1.176,M.mirror);
    lamp(.564,1.80,z,1.6,1.41);
    const tray=cylinder(.133,.133,.017,.492,.772,z+.213,brass,fittings);
    tray.scale.z=1.16;
    cylinder(.119,.119,.005,.492,.782,z+.213,chamois,fittings).scale.z=1.16;
    for(const [dx,dz,h,m] of [[-.05,.021,.095,ivory],[.018,-.038,.074,front],[.057,.041,.053,brass]]){
      cylinder(.026,.029,h,.492+dx,.783+h/2,z+.213+dz,m,fittings);
      cylinder(.017,.017,.020,.492+dx,.785+h+.010,z+.213+dz,brass,fittings);
    }
    const vaseX=.489,vaseZ=z-.273;
    sphere(vaseX,.844,vaseZ,.048,.069,.043,chamois,fittings);
    cylinder(.022,.024,.042,vaseX,.907,vaseZ,chamois,fittings);
    const petals=[mat(0xcead9e),mat(0xb7867b),mat(0xe1c2a4)];
    for(let i=0;i<7;i++){
      const a=i*2.39, x=vaseX+Math.cos(a)*(.031+i*.006), yy=1.033+(i%3)*.04, zz=vaseZ+Math.sin(a)*(.055+i*.004);
      piping([[vaseX,.916,vaseZ],[(x+vaseX)/2,.994,(zz+vaseZ)/2],[x,yy,zz]],.0019,M.green,fittings);
      sphere((x+vaseX)/2,.998,(zz+vaseZ)/2,.009,.024,.015,M.green,fittings).rotation.z=.8;
      for(let j=0;j<5;j++){
        const q=j*Math.PI*2/5;
        sphere(x+Math.cos(q)*.013,yy+Math.cos(q)*.006,zz+Math.sin(q)*.013,.012,.013,.009,petals[i%3],fittings).rotation.y=q;
      }
      sphere(x,yy+.013,zz,.009,.008,.009,brass,fittings);
    }
  }

  if(o.wardrobe&&o.wardrobe!=='none'){
    const haveVanity=o.wardrobe==='vanity';
    const end=haveVanity?3.266:4.205, start=frontT+.031;
    wardrobe(.410,(start+end)/2,end-start,true,true);
    if(haveVanity)vanity();
  }
  if(o.dressing){
    const start=isB?4.67:4.52,end=isB?6.04:6.32,len=end-start,z=(start+end)/2;
    piece(.025,2.14,len,.130,1.09,z,interior);
    for(const y of [.106,.985,2.14])piece(.456,.031,len,.358,y,z,interior);
    for(const at of [start,z,end]){
      piece(.47,2.12,.025,.359,1.08,at,interior);
      piece(.019,2.12,.025,.594,1.08,at,edge);
    }
    for(const y of [.926,2.082])piece(.015,.011,len-.044,.532,y,z,light,false);
    for(const [i,y] of [2.033,.877].entries()){
      const rod=cylinder(.011,.011,len-.046,.382,y,z,brass,fittings);rod.rotation.x=Math.PI/2;
      const tones=i?[0x958475,0x7d7370,0x454340,0x665141,0xa89986]:[0x464748,0xe2d6c7,0xad8b80,0xc8b8a3,0x787268];
      for(let j=0;j<7;j++)hanging(.37,start+.104+j*(len-.245)/6,y-.038,.52+(j%3)*.053,tones[j%5],.37);
    }
    for(const z of [start+.21,end-.21])lamp(.57,1.88,z,1.7,1.42);
    blocker(.357,z,.48,len);
  }
  if(o.builtIn){
    if(isB)wardrobe(4.425,2.998,1.61,false);
    else wardrobe(11.78,3.066,1.64,false);
  }
  for(const z of (isB?[4.82,5.74]:[4.64,5.71])){
    cylinder(.078,.078,.021,1.09,2.283,z,front,ceiling);
    cylinder(.062,.062,.009,1.09,2.27,z,light,ceiling);
    lamp(1.09,2.23,z,2.1,2.35,ceiling);
  }
}

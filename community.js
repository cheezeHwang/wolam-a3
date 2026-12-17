import {axis,stair2,stair3,terraceEL} from './levels.js';

// Structural plans use a rotated grid. s increases SE and t increases SW.
// Heights are in metres. Building footprints and finish details are schematic.
const unit=axis*Math.SQRT1_2, q=Math.PI/4;
const point=(s,t)=>[(s-t)/2,(s+t)/2];
export function addCommunity({local,frontage,ribbon,paint,white,warm,charcoal,stone,
  parapet,roof,walk,grass,pavingMark,beds,glazing,trim}){
  const at=(s,t,el=64,angle=-q)=>local(...point(s,t),el,angle);
  const path=(points,width)=>ribbon(points.map(p=>point(...p)),width,.052,walk);
  const body=mesh=>{mesh.userData.facility=true;};
  const leaf=paint(0x547641), lawn=paint(0x8ca458), timber=paint(0xa4805b);
  const clay=paint(0xc27851), teal=paint(0x529593), buff=paint(0xd8b275);
  // Register the fascia, rather than the centre of each 5.2 m thick volume,
  // on the outer wall axes of sheets 323, 324, 397 and 406.
  const inset=2.64/unit;
  const alongT=(s,a,b,n,el)=>frontage(...point(s-inset,(a+b)/2),q,(b-a)*unit,64,el,n,true);
  const alongS=(a,b,t,n,el)=>frontage(...point((a+b)/2,t+inset),3*q,(b-a)*unit,64,el,n,true);
  alongS(712,819,86,7,69);
  alongT(819,86,254,11,69);
  alongS(819,889,254,5,68.5);
  alongT(889,254,301,3,68.5);
  alongT(889,301,314,1,67.5);
  // Flush upper paving above the community rooms and outside the fire lane.
  const roofEdge=at(809,168,69);
  roofEdge(walk,0,.026,0,1.05,.06,33.8,false);
  for(let j=-5;j<=5;j++){
    roofEdge(trim,.37,.52,j*3.22,.065,1.04,.065);
  }
  roofEdge(trim,.37,1.02,0,.085,.075,32.26);
  roofEdge(trim,.37,.58,0,.05,.042,32.26);
  // Retaining walls flank stair 2 and the northern approach from the street.
  function returnWall(s,t,angle,length,height=5){
    const edge=at(s,t,64,angle);
    edge(stone,0,height/2-.34,-.77,length,height+.68,1.86);
    edge(warm,0,height/2,.19,length,height,.19);
    edge(parapet,0,height,.21,length+.2,.24,.59);
    edge(leaf,0,height+.28,-.34,length-.28,.49,.76);
    for(let i=-length/2+.54;i<length/2;i+=1.9)edge(white,i,height/2,.31,.066,height,.09);
  }
  returnWall(680,86,3*q,15.66);
  returnWall(647,66,q,9.36);
  returnWall(607,39,3*q,8.29);
  returnWall(578,16,3*q,9.88);
  returnWall(598,27,q,5.43);
  const bench=(place,x,z,y=0)=>{
    place(timber,x,y+.44,z,2.22,.14,.58);
    for(const side of [-1,1])place(charcoal,x+.84*side,y+.21,z,.12,.42,.48);
  };
  // The two fire lanes finish independently on either side of the retaining wall.
  path([[830,76],[727,76],[703,67],[681,52],[661,32],[632,25]],2.1);
  path([[794,244],[798,280],[830,282],[855,298],[871,302]],2.25);
  path([[873,388],[889,382],[901,376],[901,366]],2.25);
  path([[898,314],[916,286],[932,277]],2.2);
  path([[898,80],[898,59]],2.35);
  path([[954,149],[989,151]],2.25);
  path([[830,222],[830,145],[830,76]],2.6);
  // 387–389. One-storey daycare centre with a courtyard, planted roof,
  // a low parapet and a light well. The roof slab is EL 67.90.
  const school=at(898,153);
  const block=(x,z,w,d)=>{
    body(school(warm,x,1.91,z,w,3.98,d));
    school(parapet,x,3.94,z,w+.26,.23,d+.26);
    school(lawn,x,4.08,z,w-.55,.13,d-.55);
    school(white,x,4.16,z-d/2,w,.28,.16);
    school(white,x,4.16,z+d/2,w,.28,.16);
    for(const end of [-1,1])school(white,x+end*w/2,4.16,z,.16,.28,d);
    for(let dx=-w/2+1.49;dx<w/2-.8;dx+=3.07){
      school(glazing,x+dx,1.82,z+d/2+.04,2.7,2.25,.12);
      school(timber,x+dx,1.85,z+d/2+.12,.1,2.33,.12);
    }
  };
  block(0,-4.2975,25.3,21.4);
  for(const side of [-1,1]){
    block(8.2*side,10.70,8.90,8.595);
    for(let i=-13;i<=13;i+=3.4){
      school(glazing,side*12.68,1.9,i,.18,2.31,2.95);
      school(timber,side*12.85,1.9,i,.21,2.41,.11);
    }
    school(white,side*12.94,3.29,0,1.17,.18,29.95);
  }
  school(roof,0,4.26,-4.3,7.50,.32,3.48);
  school(glazing,0,4.46,-4.3,7.25,.11,3.3);
  for(let i=-3;i<=3;i++)school(white,i,4.55,-4.3,.09,.12,3.4);
  school(walk,0,.07,11,8,.15,11);
  school(timber,0,3.21,5,8,.24,2.65);
  bench(school,0,11,.15);

  // Sheets 415–417. A fifth-floor cafe spans the open stair passage.
  // The opaque stair tower occupies only the 308 side on the lower levels.
  const cafe=at(913,330.5);
  body(cafe(warm,3.9075,6,0,6.98,12,7.94));
  for(const y of [1.8,5.07,7.8,10.48]){
    for(const side of [-1,1]){
      cafe(glazing,3.92,y,side*3.99,5.8,2.12,.13);
      cafe(white,3.92,y+1.09,side*4.12,6.96,.23,.41);
      for(let i=-1;i<=1;i++)cafe(trim,3.92+i*1.46,y,side*4.08,.085,2.16,.12);
    }
  }
  body(cafe(warm,0,14.23,0,14.795,4.47,7.94));
  for(const side of [-1,1]){
    cafe(glazing,0,14.26,side*3.99,14.16,3.51,.16);
    for(let i=-4;i<=4;i++)cafe(white,i*1.56,14.26,side*4.11,.11,3.62,.18);
    cafe(parapet,0,12.13,side*3.96,15,.4,1);
    cafe(stone,-7.29,7.99,side*3.68,.35,15.98,.58);
  }
  cafe(parapet,0,16.5,0,15.15,.34,8.44);
  cafe(roof,0,16.7,0,14.75,.1,7.96);

  // Exterior stair 3 (459). Three flights with two landings, total rise 3500.
  // The upper landing EL 67.50 assumes the lower walk meets EL 64.00.
  const stair=at(stair3.s,stair3.t,stair3.base,3*q);
  const {width:w,run,rise}=stair3, step=rise/20, tread=(run-2.12)/20;
  stair(stone,0,rise/2,-1.35,w+.32,rise,2.82);
  stair(walk,0,rise-.025,-2.42,w,.16,4.93);
  stair(walk,0,.02,run+1.13,w,.15,2.31);
  for(const x of [-1,1]){
    stair(trim,x*(w/2-.08),rise+.88,-1.38,.08,.085,2.79);
    stair(trim,x*(w/2-.08),rise+.39,-2.73,.07,1,.07);
  }
  let z=0,y=rise;
  for(const n of [6,7,7]){
    const length=n*tread, drop=n*step;
    for(const side of [-1,1]){
      const x=side*(w/2-.1);
      stair(charcoal,x,y+.88-drop/2,z+length/2,.075,.085,Math.hypot(length,drop)).rotation.x=Math.atan2(drop,length);
      for(const k of [0,.5,1])stair(charcoal,x,y+.38-k*drop,z+k*length,.066,1,.066);
    }
    for(let j=0;j<n;j++){
      const h=Math.max(.04,y-j*step);
      stair(j%2?parapet:warm,0,h/2,z+(j+.5)*tread,w,h,tread+.004);
    }
    y-=drop;z+=length;
    if(y>.1){
      stair(walk,0,y/2,z+.53,w,y,1.06);
      for(const s of [-1,1])stair(charcoal,s*(w/2-.1),y+.88,z+.53,.08,.085,1.06);
      z+=1.06;
    }
  }
  // 457–458. Enclosed north stair 2 spans EL 64–69 with a roof at EL 73.
  const north=at(stair2.s,stair2.t,stair2.base);
  const h=stair2.rise+4;
  body(north(warm,0,h/2,0,stair2.width,h,stair2.run));
  for(const side of [-1,1]){
    const outer=side*stair2.run/2, door=side>0?stair2.rise:0;
    north(glazing,0,door+1.44,outer,3.56,2.88,.2);
    north(white,0,door+3.05,outer+side*.58,4.74,.22,1.42);
    for(let i=0;i<3;i++)north(glazing,side*3.32,2+i*2.48,0,.15,1.83,4.1);
  }
  north(parapet,0,h,.03,7.03,.22,8.08);
  north(roof,0,h+.15,0,6.56,.12,7.59);

  // Play yard south of the daycare, and central square across the walk.
  const play=at(918,247);
  play(buff,0,.08,0,11.35,.16,12.53);
  play(teal,0,.17,0,9.54,.09,10.62);
  for(const side of [-1,1]){
    const x=side*2.48;
    play(timber,x,1.3,0,2.1,.2,1.93);
    for(const u of [-.84,.84])for(const v of [-.79,.79])play(trim,x+u,1.4,v,.11,2.56,.11);
    play(side===1?clay:buff,x,2.71,0,2.38,.28,2.37);
    play(buff,x,.82,side*2.16,1.09,.15,2.93).rotation.x=side*.42;
  }
  play(timber,0,1.28,0,3.05,.16,1.2);
  const plaza=at(1020,155);
  plaza(pavingMark,0,.055,0,17.3,.12,18.55);
  for(let i=-3;i<4;i++)plaza(walk,0,.122,i*2.48,17.1,.02,.12);
  for(const side of [-1,1]){
    plaza(beds,side*6.9,.31,0,1.72,.42,14.24);
    plaza(leaf,side*6.9,.71,0,1.47,.4,13.94);
    for(const z of [-5.8,5.8])bench(plaza,side*3.36,z,.13);
  }
  plaza(stone,0,.22,0,6.6,.21,6.6);
  plaza(teal,0,.34,0,5.94,.07,5.94);
}

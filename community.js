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
  // Childcare centres 1 and 2. Keep the planted sills continuous at 306.
  frontage(...point(715,52),3*q,114*unit,64,69,6,true);
  frontage(...point(772,128),q,152*unit,64,69,9,true);
  frontage(...point(828,204),3*q,112*unit,64,69,6,true);
  // Break the upper edge into planted terraces around the 68.50 spot (408).
  for(const [lo,hi,count] of [[204,230,2],[230,262,2],[262,279,1],[305,318,1],[318,378,3]]){
    const t=(lo+hi)/2;
    frontage(...point(884,t),q,(hi-lo)*unit,64,terraceEL(884,t),count,true);
  }
  const bench=(place,x,z,y=0)=>{
    place(timber,x,y+.44,z,2.22,.14,.58);
    for(const side of [-1,1])place(charcoal,x+.84*side,y+.21,z,.12,.42,.48);
  };
  // Upper and lower walks terminate at their own level.
  path([[762,60],[719,76],[676,78],[622,66],[576,48],[576,31]],2.5);
  path([[678,210],[693,214],[767,226],[802,243],[830,264],[867,292],[877,292]],2.6);
  path([[805,137],[805,64],[849,41],[965,42],[1010,78]],2.4);
  path([[805,137],[805,176],[813,184]],2.4);
  path([[966,46],[970,148],[973,201],[964,264],[942,292],[929,292]],2.9);
  path([[937,292],[932,312],[966,301],[1020,288],[1090,270]],2.3);
  path([[957,243],[973,204],[1020,199],[1089,199]],2.1);

  path([[814,292],[831,266]],2.45);
  path([[745,319],[767,304],[807,292],[814,292]],2.35);
  path([[893,63],[893,42]],2.65);
  path([[813,184],[832,185],[847,185]],2.25);
  path([[973,151],[989,151]],2.45);
  // Close exposed corners of the landscaped podium.
  for(const [s,t] of [[772,52],[884,204]]){
    const edge=at(s,t);
    edge(warm,1.33,2.36,-1.33,2.7,4.92,2.7);
    edge(white,1.34,4.91,-1.35,2.78,.25,2.79);
    edge(leaf,1.28,5.19,-1.28,2.32,.43,2.32);
  }
  // 387–389. One-storey daycare centre with a courtyard, planted roof,
  // a low parapet and a light well. The roof slab is EL 67.90.
  const school=at(897,132);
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
  block(0,-4.4,25.3,16.4);
  for(const side of [-1,1]){
    block(8.64*side,8.14,8.02,8.68);
    for(let i=-10;i<=10;i+=3.4){
      school(glazing,side*12.68,1.9,i,.18,2.31,2.95);
      school(timber,side*12.85,1.9,i,.21,2.41,.11);
    }
    school(white,side*12.94,3.29,0,1.17,.18,24);
  }
  school(roof,0,4.26,-4.3,7.6,.32,3.65);
  school(glazing,0,4.46,-4.3,7.25,.11,3.3);
  for(let i=-3;i<=3;i++)school(white,i,4.55,-4.3,.09,.12,3.4);
  school(walk,0,.07,9,8,.15,10);
  school(timber,0,3.21,5,8,.24,2.65);
  bench(school,0,11,.15);

  // Residents' cafe and stair core between 307 and 308 (415–417).
  const cafe=at(913,352,64,3*q);
  body(cafe(warm,0,8,0,7.94,16,14.78));
  for(const y of [1.9,4.93,7.8,10.6,13.4]){
    cafe(glazing,0,y,7.42,6.92,2.18,.18);
    cafe(white,0,y+1.18,7.6,8.24,.34,.74);
    for(const x of [-2,0,2])cafe(white,x,y,7.55,.12,2.2,.16);
    for(const side of [-1,1])cafe(glazing,side*4,y,2,.15,2,8.77);
  }
  cafe(parapet,0,16.23,0,8.44,.48,15.15);
  cafe(roof,0,16.48,0,7.72,.08,14.3);

  // Exterior stair 3 (459). Three flights with two landings, total rise 3500.
  // The upper landing EL 67.50 assumes the lower walk meets EL 64.00.
  const stair=at(stair3.s,stair3.t,stair3.base,q);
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
  const play=at(927,246);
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

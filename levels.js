// World coordinates are metres relative to EL +65.00. x increases east, z south.
// LH structural sheets (PDF 11/37/75/115/160/201/240/266 and 323–325).
export const datum=65, axis=.318, storey=2.8, firstRise=.8;
export const groundEL=id=>[305,306,307].includes(Number(id))?69:64;
export const floorEL=(id,n)=>groundEL(id)+firstRise+(Number(n)-1)*storey;
export const wx=x=>(x-372)*axis, wz=z=>(z-550)*axis;
const mix=(a,b,f)=>a+(b-a)*f;
function ease(a,b,x){
  const f=Math.max(0,Math.min(1,(x-a)/(b-a)));
  return f*f*(3-2*f);
}
function at(profile,x){
  if(x<=profile[0][0])return profile[0][1];
  for(let i=1;i<profile.length;i++){
    const [b,v]=profile[i];
    if(x<=b){
      const [a,u]=profile[i-1];
      return mix(u,v,(x-a)/(b-a));
    }
  }
  return profile.at(-1)[1];
}
// Register LH C-E-001 (2025-12-10) to the site layout at the boundary bends.
// FH values label individual points, not entire tower frontages. Plan x/z and
// heights between labels are interpolated. No as-built road survey is available.
export const westRoad=[[0,-1750],[5,-140],[6,134],[12,325],[15,436],[20,644],[23,750],[29,952],[35,1110],[44,1395],[59,1750],[67,1950],[107,2100],[189,2240],[398,2450]];
export const northRoad=[[-800,-360],[-260,-84],[-90,-7],[6,45],[95,87],[204,145],[285,195],[346,232],[421,305],[532,355],[650,385],[720,390],[904,414],[1118,450],[1280,473],[1510,482],[2100,482]];
export const eastRoad=[[876,4],[821,43],[776,99],[748,155],[730,215],[720,390],[703,598],[696,702],[686,957],[687,1110],[689,1283],[682,1380],[656,1460],[610,1540],[556,1605],[494,1660],[422,1700],[346,1730],[266,1750],[176,1760],[59,1761]];
const westAxis=westRoad.map(([x,z])=>[z,x]), eastAxis=eastRoad.map(([x,z])=>[z,x]);
const westFH=[[134,69.99],[325,72.17],[436,72.86],[644,72.98],[750,72.3],[952,70.19]];
// Match the chainage to centerline bends. Junction grades are fixed controls.
const northFH=[[6,69.99],[279,65.33],[346,64.13],[525,61.31],[720,59.13]];
export const crossStreets=[
  [[346,232],[405,170],[440,151],[480,153],[514,186]],
  [[703,598],[819,604],[861,607]],
  [[686,957],[813,954],[860,932]]
];
// Keep the gate-side roadway level across the B2 frontage. The south end
// extends beyond tower 201. This is a modelling assumption, not a survey.
export const southRoadEnd=1750;
// B2 developer plan, north up, at 829 px. Scale the traced perimeter
// (80,085.5 square pixels) to the project overview's 34,936 m², retaining
// the centroid and the bearing fitted to LH C-E-001. Not a cadastral survey.
export const b2Scale=Math.sqrt(34936/80085.5);
export const b2Angle=Math.atan2(.0245,.674);
const bx=b2Scale*Math.cos(b2Angle),bz=b2Scale*Math.sin(b2Angle);
export const b2Point=(u,v)=>[bx*u-bz*v-235.9016,bz*u+bx*v-33.2419];
// Exterior portal centres (metres), clockwise bearing from +Z, reach.
export const b2Entrances=[ [...b2Point(468,444),1.42,26],[...b2Point(400,540),.545,22] ];
const eastFH=[[95,60.73],[225,60.04],[390,59.13],[598,57.78],[644,57.54],[957,55.76],[southRoadEnd,55.76]];
export const northZ=x=>at(northRoad,x), eastX=z=>at(eastAxis,z);
export const northHeight=x=>at(northFH,x), eastHeight=z=>at(eastFH,z);
export const gates={north:[[393,277],[367,303],[339,331],[318,352],[312,358]],east:[[686,957],[658,957],[629,957],[611,957],[599,955],[589,949],[581,941]]};
const gateZ=[[312,358],[318,352],[339,331],[367,303],[393,277]];
// Gate GL (439) and ramp #1 GL (345) are different control points.
export const gateLevel=55.95, rampLevel=55.80;
export const entranceEL=x=>at([[595,rampLevel],[629,gateLevel],[686,eastHeight(957)]],x);

// Terrain study, not a survey. Section controls follow the 2020 contours
// inside or near C-E-001's 0-원형보전 outline. The 79.2 spot is just west
// of this outline. Round down and blend through the disturbed edge.
// [plan z, approximate crest x, provisional crest EL, inner slope fraction]
const ridge=[
 [155,68,69.8,.40],[247,69,71,.40],[325,73,72,.40],[375,76,72.6,.40],
 [405,81,73.7,.48],[427,85,74,.49],[474,86,74.5,.43],[515,83,74,.39],
 [543,86,75,.40],[581,94,76,.52],[632,105,78,.52],[661,106,77,.52],
 [700,116,75,.56],[772,133,72,.45],[855,153,69,.42]
];
const [crestX,crestEL,breadth]=[1,2,3].map(i=>ridge.map(row=>[row[0],row[i]]));
export const frontages={305:247,306:427,307:581};
export const roadX=z=>at(westAxis,z);

export function roadHeight(z,lower=false){
  const weight=lower?ease(64,237,z)*(1-ease(647,952,z)):0;
  return mix(at(westFH,z),66,weight);
}
const greenEdge=[[0,126],[137,121],[208,92],[373,94],[394,138],[441,140],[522,110],[553,121],[578,170],[657,176],[720,206],[855,290],[980,395]];
// Approximate outline registered to the rotated +69/+64 plans (323–324).
// Each straight edge follows a frontage of the community facilities.
const deckEdge=[[120,206],[220,270],[307,255],[334,282],[355.5,260.5],[371,276],[374,285],[399,313],[452.5,366.5],[536.5,282.5],[571.5,317.5],[606,283],[646,243],[676,239],[708,201]];
export const deckX=z=>at(deckEdge,z);
// s and t follow the 45-degree axes of the childcare centre plans.
// The exact limits of the 68.5 m terrace and the ends of stair 3 are estimates.
export const stair3={s:901,t:358,base:64,rise:3.5,width:2.12,run:7.72};
export const stair2={s:632,t:41,base:64,rise:5,width:6.6,run:5.475};
export function terraceEL(s,t){
  const garden=ease(787,834,s)*ease(219,246,t)*(1-ease(307,324,t));
  const landing=ease(841,865,s)*ease(306,323,t)*(1-ease(348,355,t));
  // The roof over ramp #2 steps down on the outward side of 307 (348).
  const ramp=ease(770,797,s)*ease(357,372,t);
  return mix(69-.5*Math.max(garden,ramp),stair3.base+stair3.rise,landing);
}
const southEdge=[[0,645],[145,665],[190,673],[266,652],[310,675],[390,776],[460,910],[538,968],[642,968]];
export function gradedY(east,south,natural,lower=false){
  const x=east/axis+372,z=south/axis+550;
  const edgeWidth=mix(11,3,ease(344,360,z)*(1-ease(628,652,z)));
  // The outer face is at deckX. Bury the grade change inside the 5.2 m
  // community structure so that soil cannot project through the glazing.
  const recessed=7.9*ease(388,398,z)*(1-ease(593,604,z));
  const deck=1-ease(-edgeWidth,edgeWidth,x-deckX(z)+recessed);
  const top=mix(groundEL(301),terraceEL(x+z,z-x),deck);
  const shoulder=roadX(z)+41;
  const green=at(greenEdge,z);
  const street=roadHeight(z,lower);
  // Keep the road and platform constraints independent from the woodland.
  const crest=Math.max(shoulder+1,Math.min(green-1,at(crestX,z)));
  const summit=mix(street,at(crestEL,z),ease(160,233,z)*(1-ease(737,850,z)));
  const flank=mix(crest,green,at(breadth,z));
  let el=mix(street,summit,ease(shoulder,crest,x));
  if(x>crest && x<green){
    const t=(x-crest)/(green-crest);
    const bend=(flank-crest)/(green-crest);
    const f=t<bend ? .34*(t/bend)**1.55 : .34+.66*(1-(1-(t-bend)/(1-bend))**1.12);
    el=mix(summit,top,f);
  }else if(x>=green)el=top;
  el=mix(natural+datum,el,ease(shoulder-135,shoulder-82,x));
  el=mix(el,65,ease(at(southEdge,x),at(southEdge,x)+96,z)*ease(83,225,x));
  // North approach to the side entrance and east approach to the main entrance.
  // Maintain a level road bed, then blend the banks up to the residential deck.
  const dn=z-northZ(x), de=x-eastX(z);
  const northWeight=ease(-108,-37,dn)*(1-ease(33,67,dn))*ease(8,58,x);
  el=mix(el,northHeight(x),northWeight);

  const eastWeight=ease(-57,-32,de)*(1-ease(32,116,de));
  el=mix(el,eastHeight(z),eastWeight);
  // The outer frontage supports the level promenade over the neighbourhood shops.
  if(x>600 && x<680 && z>580 && z<940){
    const weight=ease(580,646,z)*(1-ease(889,940,z))*ease(600,626,x)*(1-ease(655,680,x));
    const apron=mix(56.55+Math.max(0,790-z)*.005,eastHeight(z),ease(646,660,x));
    el=mix(el,mix(64,apron,ease(632,640,x)),weight);
  }
  // Three junction arms in the C-E-001 sheet. Taper into the background DEM.
  if(x>346 && x<555 && z<250){
    const d=Math.abs(z-at(crossStreets[0],x));
    el=mix(el,mix(64.13,66.56,ease(346,487,x)),(1-ease(24,59,d))*(1-ease(487,555,x)));
  }
  if(x>678 && z>520){
    for(const [i,end] of [[1,57.75],[2,55.87]]){
      const line=crossStreets[i], [start,cz]=line[0];
      const d=Math.abs(z-at(line,x));
      el=mix(el,mix(eastHeight(cz),end,ease(start,861,x)),ease(start-6,start+21,x)*(1-ease(26,95,d)));
    }
  }
  // The entrances terminate at the grade of the approach, not the roof deck.
  // Outside only. No underground parking geometry.
  const northGate=(1-ease(12,33,Math.abs(z-at(gateZ,x))))*ease(302,312,x)*(1-ease(393,411,x));
  el=mix(el,mix(64,64.13,ease(339,393,x)),northGate);
  // Enclosed stair 2 beside the north gate. Retain the 305 foundation.
  if(x>252 && x<345 && z>295 && z<395){
    const side=Math.abs(x+z-stair2.s), along=z-x-stair2.t;
    const weight=(1-ease(15,25,side))*(1-ease(21,29,Math.abs(along)));
    el=mix(el,stair2.base+stair2.rise*ease(-10,10,along),weight);
  }
  // Side gate section 446: the booth foundation sits below the drive.
  if(x>275&&x<401&&z>268&&z<389){
    const du=(x-339)*axis,dv=(z-331)*axis;
    const u=(-du-dv)/Math.SQRT2,v=(du-dv)/Math.SQRT2;
    const bg=(1-ease(10.35,12.3,Math.abs(u)))*ease(-7,-5.1,v)*(1-ease(1.5,4,v));
    el=mix(el,64-.5*ease(4.25,5.2,u),bg);
  }
  // Keep the undercroft below the suspended cafe clear along the stair run.
  if(z>539&&z<676&&x<350){
    const s=x+z,t=z-x;
    const inset=ease(867,880,s)*(1-ease(914,923,s));
    el=mix(el,67.5,inset*ease(355,359,t)*(1-ease(367,378,t)));
    el=mix(el,64,ease(876,881,s)*ease(303,313,t)*(1-ease(355,359,t)));
  }
  // Retain the EL69 foundation at the edge of the 307 terrace.
  const s=x+z,t=z-x;
  if(s>740&&s<895&&t>295&&t<385){
    const envelope=ease(750,765,s)*(1-ease(882,890,s))*ease(307,316,t)*(1-ease(364,374,t));
    el=mix(el,69,envelope);
  }
  // The back path meets the upper landing of stair 3. Its edge turns
  // around the 307 end wall and descends a metre, clear of the undercroft.
  if(s>850&&s<922&&t>358&&t<411){
    const shoulder=ease(850,865,s)*(1-ease(912,922,s))*ease(364,369,t)*(1-ease(396,411,t));
    const slope=68.5-Math.min(1,Math.max(0,(s-871)/26));
    el=mix(el,slope,shoulder);
  }
  if(s>428&&s<650&&t>10&&t<145){
    // 305 wing ends at the top landing. The return beside stair 2 is
    // re-entrant in plan and cannot be defined by just one x per z.
    const wing=ease(16,24,t)*(1-ease(602,613,s));
    const landing=ease(68,84,t)*(1-ease(640,650,s));
    const stairs=ease(48,58,t)*ease(612,621,s)*(1-ease(644,650,s));
    el=mix(el,69,Math.max(wing,landing,stairs));
  }
  // The lower driveway ends in front of the stair and rear wall.
  if(s>625&&s<721&&t>0&&t<90){
    const landing=ease(641,647,s)*(1-ease(694,710,s))*(1-ease(52,69,t));
    el=mix(el,64,landing*ease(11,20,t));
  }
  // Keep the toe of stair 2 behind the concrete return walls. A narrow
  // transition under the cap protects the driveway from terrain peaks.
  if(s>519&&s<717&&t>-23&&t<101){
    const edge=16+23*ease(590,600,s)+44*ease(635,646,s);
    const bank=ease(519,553,s)*(1-ease(701,717,s))*ease(-23,4,t)*(1-ease(edge+3,edge+10,t));
    el=mix(el,Math.min(el,64),bank);
  }
  // A small terrace under the west side of 204 meets the existing park.
  if(east>-105 && east<0 && south>43){
    const w=ease(45,77,south)*ease(-101,-85,east)*(1-ease(-37,-10,east));
    el=mix(el,65,w);
  }
  const eastGate=ease(582,588,x)*(1-ease(662,686,x))*(1-ease(32,56,Math.abs(z-957)));
  el=mix(el,entranceEL(x),eastGate);
  // Return of the retail terrace and the pedestrian promenade above the drive.
  if(x>555 && x<659 && z>870 && z<999){
    const corner=z-905+.67*(x-615);
    const drop=Math.min(ease(582,589,x),ease(-5,4,corner));
    const weight=ease(555,578,x)*(1-ease(635,659,x))*ease(870,890,z)*(1-ease(986,999,z));
    // Keep the outside corner below both intersecting walls.
    const cornerEL=mix(64,entranceEL(x),drop);
    el=mix(el,Math.min(el,cornerEL),weight);
  }
  // The reveal of ramp 1 faces southeast. Keep the drive level to its lip.
  if(x>531&&x<629&&z>882&&z<1002){
    const distance=(x+z-1522)*axis/Math.SQRT2,side=(x-z+360)*axis/Math.SQRT2;
    const mask=ease(-3.7,-1.3,distance)*(1-ease(7.6,11.2,Math.abs(side)))*(1-ease(599,627,x));
    el=mix(el,entranceEL(x),mask);
  }
  // The planted southern bank wraps behind the angled ramp return.
  if(x>538 && x<655 && z>920 && z<1040){
    const edge=Math.min(x+397,985);
    const blend=ease(538,562,x)*(1-ease(621,655,x))*ease(934,954,z)*(1-ease(1004,1040,z));
    const shoulder=64-8.15*ease(588,654,x);
    const bank=mix(entranceEL(x),shoulder,ease(edge+1,edge+11,z));
    el=mix(el,bank,blend);
  }
  // Join the coarse terrain beyond the road corridors.
  const blend=Math.max(ease(162,212,east),ease(167,196,Math.abs(south)),ease(138,166,-east));
  const local=mix(el-datum,natural,Math.max(blend,ease(739,779,x),1-ease(72,150,z)));
  // Blend away from A3 into C-E-001. Use distance to the polyline here:
  // the B2 roadway turns west and is no longer a north-south section.
  if(z<=935||z>1970)return local;
  let distance=Infinity;
  if(east>-123)for(let i=9;i<eastRoad.length;i++){
    const [a,b]=eastRoad[i-1],[u,v]=eastRoad[i],dx=u-a,dz=v-b;
    const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)));
    distance=Math.min(distance,Math.hypot(x-a-t*dx,z-b-t*dz)*axis);
  }
  const reach=ease(957,1040,z);
  const across=1-ease(12.4,17+8*reach,distance);
  const b2=ease(986,1090,z)*(1-ease(1710,1790,z))*ease(-111,-86,east)*(1-ease(68,98,east));
  const plateau=mix(local,0,b2);
  const flat=mix(plateau,eastHeight(z)-datum,ease(935,956,z)*across);
  // Two short B2 approaches enter below the landscaped podium. Retain
  // the residential platform above each portal. No parking interior.
  if(south>251 && south<370){
    let entrance=flat;
    for(const [x0,z0,angle,length] of b2Entrances){
      const dx=east-x0,dz=south-z0;
      const along=dx*Math.sin(angle)+dz*Math.cos(angle);
      const offset=Math.abs(dx*Math.cos(angle)-dz*Math.sin(angle));
      const mask=(1-ease(5,7.9,offset))*ease(-3.6,-.7,along)*(1-ease(length,length+4,along));
      entrance=mix(entrance,55.76-datum,mask);
    }
    return entrance;
  }
  return flat;
}

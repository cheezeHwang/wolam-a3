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
export const westRoad=[[0,-850],[5,-140],[6,134],[12,325],[15,436],[20,644],[23,750],[29,952],[35,1110],[49,1270],[94,1700],[891,2100]];
export const northRoad=[[-800,-360],[-260,-84],[-90,-7],[6,45],[95,87],[204,145],[285,195],[346,232],[421,305],[532,355],[650,385],[720,390],[837,404],[1000,424],[1240,436],[1650,444]];
export const eastRoad=[[966,-918],[820,-412],[773,-145],[730,170],[720,390],[703,598],[696,702],[686,957],[690,1070],[728,1220],[795,1615],[600,1980]];
const westAxis=westRoad.map(([x,z])=>[z,x]), eastAxis=eastRoad.map(([x,z])=>[z,x]);
const westFH=[[134,69.99],[325,72.17],[436,72.86],[644,72.98],[750,72.3],[952,70.19]];
// Match the chainage to centerline bends. Junction grades are fixed controls.
const northFH=[[6,69.99],[279,65.33],[346,64.13],[525,61.31],[720,59.13]];
export const crossStreets=[
  [[346,232],[410,163],[454,113],[487,105]],
  [[703,598],[819,609],[956,617],[1150,625]],
  [[686,957],[854,957],[1040,960],[1200,954]]
];
// Keep the gate-side roadway level across the B2 frontage. The south end
// extends beyond tower 201. This is a modelling assumption, not a survey.
export const southRoadEnd=1750;
const eastFH=[[95,60.73],[225,60.04],[390,59.13],[598,57.78],[644,57.54],[957,55.76],[southRoadEnd,55.76]];
export const northZ=x=>at(northRoad,x), eastX=z=>at(eastAxis,z);
export const northHeight=x=>at(northFH,x), eastHeight=z=>at(eastFH,z);
export const gates={north:[[346,232],[329,256],[318,273],[305,290]],east:[[686,957],[658,957],[629,957],[595,957]]};
const gateZ=[[305,290],[318,273],[329,256],[346,232]];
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
const deckEdge=[[120,206],[220,270],[322,319],[355,303],[375,303],[422,350],[488,284],[544,340],[632,252],[676,239],[708,201]];
export const deckX=z=>at(deckEdge,z);
// s and t follow the 45-degree axes of the childcare centre plans.
// The exact limits of the 68.5 m terrace and the ends of stair 3 are estimates.
export const stair3={s:896,t:292,base:64,rise:3.5,width:5.53,run:7.72};
export const stair2={s:576,t:15,base:64,rise:5,width:6.6,run:7.725};
export function terraceEL(s,t){
  const garden=ease(773,820,s)*ease(208,235,t)*(1-ease(302,314,t));
  const landing=ease(846,877,s)*ease(266,279,t)*(1-ease(305,314,t));
  return mix(69-.5*garden,stair3.base+stair3.rise,landing);
}
const southEdge=[[0,645],[145,665],[190,673],[266,652],[310,675],[390,776],[460,910],[538,968],[642,968]];
export function gradedY(east,south,natural,lower=false){
  const x=east/axis+372,z=south/axis+550;
  const edgeWidth=mix(11,3,ease(344,360,z)*(1-ease(628,652,z)));
  const deck=1-ease(-edgeWidth,edgeWidth,x-deckX(z));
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
  const apronWidth=ease(957,1030,z);
  const eastWeight=ease(-57-39*apronWidth,-32-9*apronWidth,de)*(1-ease(32+9*apronWidth,116,de));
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
  const northGate=(1-ease(12,33,Math.abs(z-at(gateZ,x))))*ease(276,303,x)*(1-ease(346,368,x));
  el=mix(el,mix(64,64.13,ease(305,346,x)),northGate);
  // Enclosed stair 2 beside the north gate. Retain the 305 foundation.
  if(x>230 && x<345 && z>225 && z<350){
    const side=Math.abs(x+z-stair2.s), along=z-x-stair2.t;
    const weight=(1-ease(15,25,side))*(1-ease(21,29,Math.abs(along)));
    el=mix(el,stair2.base+stair2.rise*ease(-10,10,along),weight);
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
  // Join the coarse terrain beyond the road corridors.
  const blend=Math.max(ease(162,212,east),ease(167,196,Math.abs(south)),ease(138,166,-east));
  const local=mix(el-datum,natural,blend);
  // Continue the full road width and footways past the old DEM boundary.
  // Blend sideways across the verges, and only taper downstream of B2.
  if(z<=935)return local;
  const corridor=ease(935,956,z)*(1-ease(southRoadEnd+20,1960,z));
  const across=ease(-55-67*apronWidth,-39-3*apronWidth,de)*(1-ease(42,109,de));
  return mix(local,eastHeight(z)-datum,corridor*across);
}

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
export const northRoad=[[-800,-360],[-260,-84],[-90,-7],[6,45],[95,87],[204,145],[285,195],[346,232],[421,305],[532,355],[650,385],[720,390],[831,321],[960,265],[1240,41],[1650,-10]];
export const eastRoad=[[966,-918],[820,-412],[773,-145],[730,170],[720,390],[704,570],[696,702],[686,957],[690,1070],[728,1220],[795,1615],[600,1980]];
const westAxis=westRoad.map(([x,z])=>[z,x]), eastAxis=eastRoad.map(([x,z])=>[z,x]);
const westFH=[[134,69.99],[325,72.17],[436,72.86],[644,72.98],[750,72.3],[952,70.19]];
const northFH=[[6,69.99],[346,64.13],[720,59.13]];
const eastFH=[[390,59.13],[570,57.78],[957,55.76]];
// FH(L) along the inside of the buffer is a formation level, not pavement.
const formation=[[220,67.87],[285,67.37],[340,67],[405,66.30],[466,66.24],[532,65.19],[581,64.41],[675,64.5]];
export const frontages={305:247,306:427,307:581};
export const roadX=z=>at(westAxis,z);
export const formationEL=z=>at(formation,z);
export function roadHeight(z,lower=false){
  const weight=lower?ease(64,237,z)*(1-ease(647,952,z)):0;
  return mix(at(westFH,z),66,weight);
}
const greenEdge=[[0,126],[137,121],[208,92],[373,94],[394,138],[441,140],[522,110],[553,121],[578,170],[657,176],[720,206],[855,290],[980,395]];
const deckEdge=[[120,206],[220,270],[322,319],[382,340],[455,347],[500,322],[566,300],[625,290],[676,258],[708,201]];
const southEdge=[[0,645],[145,665],[190,673],[266,652],[310,675],[390,776],[460,910],[538,968],[642,968]];
export function gradedY(east,south,natural,lower=false){
  const x=east/axis+372,z=south/axis+550;
  const deck=1-ease(-11,11,x-at(deckEdge,z));
  const top=mix(groundEL(301),groundEL(305),deck);
  const shoulder=roadX(z)+41;
  const green=at(greenEdge,z);
  const street=roadHeight(z,lower);
  // Belt, toe of the retaining slope and rise to the residential platform.
  // The transition widths and retaining wall geometry are schematic.
  const toe=mix(shoulder,green,.64);
  const low=mix(street,formationEL(z),ease(151,220,z)*(1-ease(670,800,z)));
  let el=mix(street,low,ease(shoulder,toe,x));
  el=mix(el,top,ease(toe,green,x));
  el=mix(natural+datum,el,ease(shoulder-135,shoulder-82,x));
  el=mix(el,65,ease(at(southEdge,x),at(southEdge,x)+96,z)*ease(83,225,x));
  // The northern approach descends past the side entrance. Continue down
  // the east road, leaving the two structural ground levels under the towers.
  const northZ=at(northRoad,x);
  const eastX=at(eastAxis,z);
  const toNorth=ease(-60,-30,z-northZ)*(1-ease(30,55,z-northZ))*ease(30,90,x)*(1-ease(720,776,x));
  el=mix(el,at(northFH,x),toNorth);
  const toEast=ease(-54,-30,x-eastX)*(1-ease(30,90,x-eastX))*ease(340,390,z);
  el=mix(el,at(eastFH,z),toEast);
  // Join the coarse terrain beyond the road corridors.
  const blend=Math.max(ease(137,166,east),ease(160,196,Math.abs(south)),ease(138,166,-east));
  return mix(el-datum,natural,blend);
}

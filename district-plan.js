// Traced in a common north-up crop of LH C-E-001 (2025-12-10).
// Coordinates in the crop, including branches and culverts outside A3.
import {axis,wx,wz,datum,westRoad,northRoad,eastRoad,crossStreets} from './levels.js';
export const m=.53;
export const toWorld=([u,v])=>[(u-305)*m,(v-370)*m];
export const toSheet=(x,z)=>[x/m+305,z/m+370];
const fromPlan=path=>path.map(([x,z])=>toSheet(wx(x),wz(z)));
export const river=[[1453,-886],[1395,-797],[1327,-762],[1252,-682],[1190,-623],[1110,-576],[1081,-531],[1043,-423],[981,-287],[938,-224],[891,-138],[864,-93],[798,-46],[758,0],[747,71],[704,172],[679,226],[679,329],[692,455],[704,565],[735,626],[757,680],[711,742],[672,826],[663,938],[655,1020],[601,1073],[485,1174],[363,1273],[244,1381]];
export const crossings=[[978,-283,28],[851,-96,25],[679,298,9],[665,924,8],[471,1184,48]];
// Street paths terminate at the public-space or lot boundaries.
export const streets=[
  [21,fromPlan(westRoad)],[18,fromPlan(northRoad)],[18,fromPlan(eastRoad)],
  [9,fromPlan(crossStreets[0])],[10,fromPlan(crossStreets[1])],[10,fromPlan(crossStreets[2])],
  [15,[[607,42],[641,-6],[699,-54],[792,-129],[875,-212],[917,-308],[848,-412],[924,-523],[972,-609],[1005,-714],[1118,-786],[1219,-834],[1355,-904],[1420,-979]]],
  [7,[[551,163],[617,185],[687,177],[723,119],[728,72],[702,23],[667,-7]]],
  [7,[[797,-134],[874,-87]]],[9,[[917,-308],[998,-269]]],
  [8,[[599,405],[593,586],[574,634],[579,804],[550,924],[521,1000],[436,1099],[456,1172],[368,1192],[276,1209],[184,1208],[124,1217]]],
  [12,[[486,898],[553,912],[669,924],[750,936],[869,959]]],
  [9,[[396,1011],[462,1090],[477,1116],[456,1172]]],
  [8,[[884,726],[869,958],[853,1087],[865,1170],[938,1320]]],
  [8,[[1030,335],[1030,431],[1183,431],[1362,431],[1362,336]]],
  [7,[[1183,338],[1183,516],[1362,516],[1362,431]]],
  [7,[[233,1100],[233,1209]]],
  [8,[[854,1092],[914,1225],[968,1346],[1091,1321],[1243,1299],[1372,1188],[1483,1014]]],
  [9,[[482,1510],[652,1392],[784,1341],[947,1321]]],
];
export const bounds={left:-202,top:-998,width:2048,height:2730};
const clamp=t=>Math.max(0,Math.min(1,t));
function fade(a,b,x){
  const t=clamp((x-a)/(b-a));return t*t*(3-2*t);
}
function onStrip(u,v,points,d){
  for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1],[a,b]=points[i];
    if(v<Math.min(z,b)-d||v>Math.max(z,b)+d||u<Math.min(x,a)-d||u>Math.max(x,a)+d)continue;
    const dx=a-x,dz=b-z,t=clamp(((u-x)*dx+(v-z)*dz)/(dx*dx+dz*dz));
    if((u-x-dx*t)**2+(v-z-dz*t)**2<d*d)return true;
  }
  return false;
}
export function reserved(x,z,extra=0){
  const [u,v]=toSheet(x,z);
  if(u<-188||v<-1000||u>1800||v>1720)return false;
  if(onStrip(u,v,river,(7+extra)/m))return true;
  return streets.some(([w,line])=>onStrip(u,v,line,(w/2+2.4+extra)/m));
}
// Approximate district grading for contextual parcels, blended with the DEM.
// A3's structure sheets and B2's user-defined level road take precedence.
export function regionalGrade(x,z,base){
  const [u,v]=toSheet(x,z);
  if(u<55||u>1480||v<-945||v>1550)return base;
  const influence=fade(55,167,u)*(1-fade(1370,1480,u))*fade(-945,-728,v)*(1-fade(1350,1550,v));
  const ridge=6*fade(795,1375,u),north=14*fade(286,-632,v);
  const basin=59.13-3.37*clamp((v-280)/333)-2.45*clamp((v-613)/602)+ridge+north;
  const centre=mix(65,basin,fade(424,497,u));
  const target=mix(centre,basin,fade(968,1070,v));
  const bed=onStrip(u,v,river,9)?1.35:0;
  return mix(base,target-datum-bed,influence);
}
function mix(a,b,t){return a+(b-a)*t}

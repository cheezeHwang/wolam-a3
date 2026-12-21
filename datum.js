// B family, all dimensions in metres. Independent inputs are named geometric
// dimensions; positions such as finishRight and openingLeft are derived,
// never separately editable. Option A (2023 p132/176) remains authoritative.
export const B_UNIT = Object.freeze({width:14.71, depthB1:7.265, depthB2:7.24,
  rearB1:6.465, rearB2:6.31, frontB1:.435, frontB2:.385});
const round = value => Math.round(value * 1e6) / 1e6;
export const B_LIVING_INPUT = Object.freeze({
  axisLeft:8.62, leftWallThickness:.20, structuralWidth:3.60,
  rightWallThickness:.18, rightAxisOffset:.185,
  leftFinishInset:.015, rightFinishInset:.012, openingWidth:2.70,
  crossZ:3.37, leftWallEndOffset:.06, rightWallStartZ:.12, rightWallEndZ:2.58,
  trayWidth:2.45, trayFrontOffset:.86, trayDepthB1:2.17, trayDepthB2:2.22
});
export function livingDatumB(variant=false, input=B_LIVING_INPUT) {
  const p={...B_LIVING_INPUT,...input};
  const leftStruct=round(p.axisLeft+p.leftWallThickness/2);
  const rightStruct=round(leftStruct+p.structuralWidth);
  const finishLeft=round(leftStruct+p.leftFinishInset);
  const finishRight=round(rightStruct-p.rightFinishInset);
  const openingLeft=round(leftStruct+(p.structuralWidth-p.openingWidth)/2);
  const frontT=variant?B_UNIT.frontB2:B_UNIT.frontB1;
  const trayDepth=variant?p.trayDepthB2:p.trayDepthB1;
  const trayFrontZ=round(frontT+p.trayFrontOffset);
  const trayRearZ=round(trayFrontZ+trayDepth);
  const center=round((finishLeft+finishRight)/2);
  // Offsets in the authored 3D furniture's local frame. These preserve
  // the verified existing AABB and pose, while left/center/right anchors
  // respond independently to room dimensions.
  return Object.freeze({
    axisLeft:p.axisLeft, axisRight:round(rightStruct+p.rightAxisOffset),
    leftStruct,rightStruct,finishLeft,finishRight,center,
    leftWallThickness:p.leftWallThickness,wallThickness:p.rightWallThickness,
    leftOuter:round(leftStruct-p.leftWallThickness),
    rightOuter:round(rightStruct+p.rightWallThickness),
    leftWallCenter:p.axisLeft,rightWallCenter:round(rightStruct+p.rightWallThickness/2),
    openingLeft,openingRight:round(openingLeft+p.openingWidth),
    crossZ:p.crossZ,leftWallEndZ:round(p.crossZ+p.leftWallEndOffset),
    rightWallStartZ:p.rightWallStartZ,rightWallEndZ:p.rightWallEndZ,
    frontT,rearZ:variant?B_UNIT.rearB2:B_UNIT.rearB1,
    trayWidth:p.trayWidth,trayDepth,trayFrontZ,trayRearZ,
    trayX:round((leftStruct+rightStruct)/2),
    trayZ:round(trayFrontZ+trayDepth/2),
    // Current actual rear, NOT an approved ALIGN target.
    // 35 mm difference remains pending the architectural finish datum.
    loungeOrigin:Object.freeze({
      left:round(finishLeft-1.025),
      center:round(center-2.8115),
      right:round(finishRight-4.598)
    })
  });
}
export const LIVING_DATUM_B = livingDatumB();

// AD/PD shaft unchanged. Outer service wall uses the same shaft-side face,
// with the outer edge at the fixed unit envelope.
export const SHAFT_B = Object.freeze({x0:13.59, x1:14.45, z0:1.72, z1:2.48});

// Rectangle geometry helpers. Rectangles use [x0,x1,z0,z1].
export function intersectRect(a,b) {
  const r=[Math.max(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[2],b[2]),Math.min(a[3],b[3])];
  return r[1]>r[0]+1e-9 && r[3]>r[2]+1e-9?r:null;
}
export function subtractRect(a,b) {
  const i=intersectRect(a,b);
  if(!i)return [a.slice()];
  return [[a[0],i[0],a[2],a[3]],[i[1],a[1],a[2],a[3]],
    [i[0],i[1],a[2],i[2]],[i[0],i[1],i[3],a[3]]]
    .filter(r=>r[1]>r[0]+1e-9&&r[3]>r[2]+1e-9);
}

// The existing B balcony boundary is PROVISIONAL. Its absolute mapping to
// I-217/I-267 is not established; do not present it as drawing-approved.
// Keep the existing model's levels and slab envelope, centralize the high
// region, and derive ONLY the visible tile/trim pieces from that geometry.
export function balconyDatumB(shaft=SHAFT_B,width=B_UNIT.width) {
  const lowLevel=-.075, highLevel=-.03, separatorWidth=.04;
  const slabEnvelope=[12.6,width,0,2.52];
  const highSlab=intersectRect(slabEnvelope,[round(shaft.x0+.01),width,1.42,2.52]);
  const lowSlabs=highSlab?subtractRect(slabEnvelope,highSlab):[slabEnvelope];
  const tileEnvelope=[12.70,width,0,2.47];
  // Physical shaft and continuous exterior wall occlude finish tiles.
  const cutouts=[[shaft.x0,shaft.x1,shaft.z0,shaft.z1],[shaft.x1,width,0,2.52]];
  const visible=(r)=>cutouts.reduce((pieces,c)=>pieces.flatMap(p=>subtractRect(p,c)),[r]);
  const highTiles=highSlab?visible(intersectRect(tileEnvelope,highSlab)??[0,0,0,0]).filter(r=>r[1]>r[0]&&r[3]>r[2]):[];
  const lowTiles=lowSlabs.flatMap(r=>{
    const i=intersectRect(r,tileEnvelope);
    return i?visible(i):[];
  });
  // Shared boundary segments between non-overlapping visible high/low
  // rectangles. The 40mm trim runs exactly along every exposed step edge.
  const edges=[];
  const eq=(a,b)=>Math.abs(a-b)<1e-8;
  for(const h of highTiles)for(const l of lowTiles){
    const z0=Math.max(h[2],l[2]),z1=Math.min(h[3],l[3]);
    if(z1>z0+1e-9 && (eq(h[0],l[1])||eq(h[1],l[0])))
      edges.push({axis:'z',fixed:eq(h[0],l[1])?h[0]:h[1],a:z0,b:z1});
    const x0=Math.max(h[0],l[0]),x1=Math.min(h[1],l[1]);
    if(x1>x0+1e-9 && (eq(h[2],l[3])||eq(h[3],l[2])))
      edges.push({axis:'x',fixed:eq(h[2],l[3])?h[2]:h[3],a:x0,b:x1});
  }
  const trimRects=[];
  for(const {axis,fixed,a,b} of edges){
    const half=separatorWidth/2;
    const strip=axis==='x'?[a,b,fixed-half,fixed+half]:[fixed-half,fixed+half,a,b];
    trimRects.push(...trimRects.reduce((pieces,r)=>pieces.flatMap(p=>subtractRect(p,r)),[strip]));
  }
  const wet=[...(highSlab?[[...highSlab,highLevel]]:[]),...lowSlabs.map(r=>[...r,lowLevel])];
  const levelAt=(x,z)=>highSlab&&x>=highSlab[0]&&x<=highSlab[1]&&z>=highSlab[2]&&z<=highSlab[3]?highLevel:lowLevel;
  return {status:'provisional',lowLevel,highLevel,separatorWidth,wet,lowTiles,highTiles,edges,trimRects,levelAt};
}

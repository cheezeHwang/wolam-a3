// Furniture sheets 32/51/52, 80, 107/126/127, 155/199. All coordinates are in metres.
// The front datum is at z=0. Doors open outwards into the foyer or hall.
// Keep the hinge line independent of the kitchen-side partition when expanding.
export function pantryLayout(b, mode='basic', accessible=false) {
  const large=!b&&!accessible&&mode==='large';
  const split=!b&&!accessible&&mode==='split';
  const face=b?5.93:9.25, dir=b?-1:1;
  const rear=b?5.71:5.79, front=b?4.64:4.69;
  const left=b?6.05:large?6.85:8.03, right=b?7.06:9.13;
  const outer=b?face:large?6.75:7.91;
  const hall=b?4.47:4.52, level=accessible?-.03:-.04;
  const opening=accessible?.70:.80, jamb=.06, leaf=(opening-.036)/2;
  const frameStart=rear-opening-2*jamb;
  const center=(rear+frameStart)/2;
  // A tall bay has no intermediate shelves below 1.59 m. The corner is counted once.
  const racks=b?
    [[right-.40,5.175-.425,.40,.85,-1,false]]:
    large?[
      // The requested through layout has a second door. Turn the L-shaped
      // rack around to keep the approach and the turn to the foyer clear.
      [6.86,5.00,.30,.48,1,false],
      [6.86,5.48,.53,.30,2,true],[7.39,5.48,.53,.30,2,false],
      [7.92,5.48,.53,.30,2,false]
    ]:[
      [8.03,4.70,.40,.539,1,false],[8.03,5.239,.40,.539,1,true]
    ];
  // Option 9 keeps the standard entry store. The additional dry store faces
  // the hall at right angles, with a full partition between the two rooms.
  const corridor=split||large?{
    outer:6.75,left:large?left:6.87,right:large?face:outer,front:large?front:4.64,rear,level:0,
    center:7.395,face:4.51,dir:1,opening,jamb,leaf,
    racks:large?[]:[[6.906,5.39,.489,.40,2,true],[7.395,5.39,.489,.40,2,false]]
  }:null;
  // Interior details 22/70/97/145/189 and shoe elevations 31/79/106/154/198.
  // The 300 mm sill is included in the entrance depth. D-2 is the exterior door.
  const span=b?1.09:1.22;
  const foyer={
    left:b?face-span:face,right:b?face:face+span,span,
    x:face+dir*span/2,step:hall+.30,
    doorX:b?face-.531:face+.5225,doorZ:rear+.26,doorWidth:1.10,
    shoeX:face+dir*(span+.25),shoeWidth:b?1.15:1.18,shoeDepth:.50,
    shoeZ:rear-(b?1.15:1.18)/2
  };
  return {foyer,large,split,corridor,face,dir,rear,front,left,right,outer,hall,level,opening,jamb,leaf,frameStart,center,racks};
}

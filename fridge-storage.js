// Optional tall unit in the inner refrigerator bay. Local -Z faces the aisle.
// Shelf spacing, accessories and door swing are estimated from the supplied photos.
export function addFridgeStorage(frame, width, open, {THREE,box,cylinder,mat,photo}) {
  const body=mat(photo?0xc2bcb2:0xaaa69e),front=mat(photo?0xefebe3:0xe1ddd3,.48),interior=mat(photo?0xa29b8f:0x857f74);
  const white=mat(0xf3eee4),edge=mat(0x655f56),rail=mat(0xc4c4bf,.38,.36);
  const brass=mat(0xb78541),oat=mat(0xe3cd9c),leaf=mat(0x758552),ink=mat(0x3e4d5d);
  const clay=mat(0xc97542),honey=mat(0xe2ae50);
  const half=width/2,mid=width+half;
  const panel=(w,h,d,x,y,z,m)=>frame.box(w,h,d,mid+x,y,z,m);
  panel(width,2.29,.026,0,1.145,-.014,interior);
  for(const x of [half-.012,0,-half+.012])panel(.024,2.29,.68,x,1.145,-.363,body);
  panel(width,.085,.655,0,.043,-.35,edge);
  for(const y of [.09,.735,2.277])panel(width,.025,.68,0,y,-.363,body);
  for(const x of [-half/2,half/2])panel(half-.024,.018,.635,x,.412,-.363,body);
  for(const y of [1.12,1.46,1.8])panel(half-.027,.019,.525,-half/2,y,-.31,body);
  for(const y of [1.315,1.61,1.91])panel(half-.027,.019,.64,half/2,y,-.36,body);
  // Pale pull-out appliance shelf with recessed outlet.
  panel(.515,.55,.024,half/2,1.03,-.13,white);
  for(const x of [.035,half-.033])panel(.017,.553,.57,x,1.03,-.42,white);
  panel(.511,.04,.578,half/2,.78,-.426,white);
  panel(.506,.067,.022,half/2,.808,-.718,white);
  panel(.116,.059,.016,.109,1.238,-.15,rail);
  for(const x of [.09,.128])panel(.013,.017,.005,x,1.238,-.16,edge);
  if(photo){
    panel(.494,.006,.472,half/2,.804,-.433,front);
    panel(.497,.009,.009,half/2,.806,-.682,rail);
    panel(.466,.007,.018,half/2,1.298,-.432,new THREE.MeshStandardMaterial({
      color:0xfff2de,emissive:0xffdfac,emissiveIntensity:1.35,roughness:.35
    }));
    for(const x of [.035,half-.035]){
      panel(.018,.026,.488,x,.776,-.429,rail);
      if(open)for(const y of [1.375,1.675,1.964]){
        panel(.021,.005,.021,x,y,-.632,rail);
        panel(.021,.005,.021,x,y,-.228,rail);
      }
    }
  }
  function jar(group,x,y,z,h,r,fill,lid=white) {
    cylinder(r*.94,r,h*.81,x,y+h*.405,z,fill,group);
    cylinder(r*.98,r*.98,h*.31,x,y+h*.408,z,white,group);
    cylinder(r*.75,r*.9,h*.10,x,y+h*.856,z,fill,group);
    cylinder(r*.81,r*.81,h*.10,x,y+h*.955,z,lid,group);
  }
  if(open){
    const pack=(x,floor,w,h,col,trim)=>{
      panel(w,h,.121,x,floor+h/2,-.437,col);
      panel(w*.81,h*.38,.003,x,floor+h*.50,-.499,trim);
      panel(w*.44,.014,.004,x,floor+h*.54,-.502,col);
      panel(w*.63,.009,.004,x,floor+h*.45,-.502,col);
    };
    for(let i=0;i<3;i++){
      jar(frame.group,mid-.432+.138*i,1.47,-.428,.235,.058,oat,brass);
      pack(-.431+.14*i,1.13,.119,.206,clay,ink);
      pack(-.435+.143*i,.103,.134,.25,ink,white);
    }
    for(const x of [.16,.37]){
      jar(frame.group,mid+x,1.62,-.503,.211,.054,oat,leaf);
      jar(frame.group,mid-x,.422,-.463,.222,.056,leaf,white);
      pack(x,.103,.177,.235,oat,clay);
      pack(-x,.748,.182,.251,leaf,oat);
    }
    panel(.34,.177,.28,-.281,1.9,-.367,honey);
    panel(.35,.026,.29,-.281,1.996,-.367,oat);
    pack(.28,1.325,.38,.157,brass,clay);
  }
  // Two lower leaves, one shallow-door spice rack and a shorter appliance-side door.
  for(const sign of [-1,1]){
    const hinge=new THREE.Group();
    hinge.position.set(mid+sign*(half-.01),0,-.72);
    hinge.rotation.y=open?-sign*1.85:0;
    frame.group.add(hinge);
    const onDoor=(w,h,d,u,y,v,m)=>box(w,h,d,-sign*u,y,v,m,hinge);
    const bottom=sign>0?1.323:.759;
    for(const [a,b] of [[.094,.72],[bottom,2.286]]){
      onDoor(half-.006,b-a,.022,half/2-.009,(a+b)/2,0,front);
      if(photo)onDoor(half-.035,.007,.007,half/2-.009,a+.008,-.012,edge);
      if(open)for(const y of [a+.09,b-.09]){
        onDoor(.057,.038,.024,.033,y,.023,rail);
        onDoor(.024,.052,.026,.008,y,.026,edge);
      }
    }
    if(!open)continue;
    frame.obstacle(mid+sign*(half+.056),-.996,.205,.57);
    if(sign>0)continue;
    for(const u of [.12,.44])onDoor(.015,1.03,.016,u,1.436,.022,rail);
    for(const [i,y] of [.924,1.183,1.445,1.708].entries()){
      onDoor(.339,.019,.119,.28,y,.074,rail);
      onDoor(.341,.017,.014,.28,y+.078,.131,rail);
      for(const u of [.117,.443])onDoor(.012,.079,.116,u,y+.039,.078,rail);
      if(i<3)for(const u of (i===2?[.282]:[.184,.279,.374]))
        jar(hinge,u,y+.01,.071,i===2?.194:.138,.04,[oat,leaf,ink][i],i===1?brass:white);
    }
  }
}

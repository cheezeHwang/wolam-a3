// Four glass panels on the first refrigerator and a separate drawer-front model.
export function addPhotoFridge({THREE,frame,u,drawers,finish,mat}){
  const casework=mat(0x252628,.51,.31);
  const recess=mat(0x232525,.66);
  const trim=mat(0xbcb9b3,.32,.56);
  const glass=new THREE.MeshPhysicalMaterial({
    color:0x191d1d,roughness:.13,metalness:.49,clearcoat:1,clearcoatRoughness:.063,
    envMapIntensity:1.20,
  });
  const width=.982;
  frame.round(width,1.858,.652,u,.973,-.381,casework,.012);
  frame.round(width-.023,.067,.568,u,.038,-.376,casework,.006);
  frame.box(width-.022,1.804,.026,u,.970,-.705,recess);

  function panel(x,w,bottom,top,material,fromTop){
    frame.round(w,top-bottom,.046,x,(top+bottom)/2,-.732,material,.0034);
    const y=fromTop?top:bottom;
    frame.box(w-.013,.005,.036,x,y+(fromTop?-.003:.003),-.73,trim);
  }
  for(const side of [-1,1]){
    const x=u+side*width/4;
    const reflective=side===-1&&!drawers;
    panel(x,width/2-.008,.866,1.899,reflective?casework:finish,false);
    if(reflective){
      const front=new THREE.Mesh(new THREE.PlaneGeometry(width/2-.015,1.023),glass);
      front.position.set(x,1.383,-.7557);
      front.rotation.y=Math.PI;
      front.userData.photoMirror=true;
      front.userData.photoReflection=.39;
      frame.group.add(front);
    }
    if(!drawers)panel(x,width/2-.008,.071,.833,finish,true);
  }
  if(drawers){
    panel(u,width-.008,.071,.424,finish,true);
    panel(u,width-.008,.442,.833,finish,true);
    frame.box(.124,.058,.002,u+.238,1.637,-.756,glass);
    const display=mat(0xadc1be,.33);
    for(const y of [1.621,1.642,1.654])frame.box(.031,.0018,.001,u+.239,y,-.758,display);
  }
  frame.box(width-.017,.014,.013,u,.849,-.724,trim);
  frame.box(width-.046,.034,.007,u,.046,-.670,recess);
  for(let i=-11;i<=11;i++)frame.box(.022,.012,.002,u+i*.034,.047,-.674,trim);
}

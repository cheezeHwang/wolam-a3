import * as THREE from 'three';
import {units,isMirrored} from './data.js';
import {datum,axis,wx,wz,storey,firstRise,groundEL} from './levels.js';

const depth=8.14;
const widthA=12.72, widthB=14.71;

// Retain the site-plan centers of the horizontal wings and the 304/306/308
// bars. Dimension and register their other wings from LH structural plans
// 17, 42, 80, 121, 166, 206, 244 and 274. Distances below are metres.
const registers={
  301:[577,864,0,[2,1],[-24.5,-3.85,50,[4,3]]],
  302:[587,710,0,[2,1],[-25.25,-3.05,45,[4,3]]],
  303:[587,552,0,[2,1],[-25.25,-3.05,45,[4,3]]],
  304:[418,424,45,[4,3,2],[14.35,-11.58,-90,[1]]],
  305:[149,247,0,[4,3],[25.05,10.46,45,[2,1]]],
  306:[243,427,45,[4,3,2],[14.15,-11.85,-90,[1]]],
  307:[241,581,45,[2,1]],
  308:[345,677,45,[4,3,2],[14.35,-11.85,-90,[1]]],
};

function offset(x,z,bearing,u,v){
  const a=THREE.MathUtils.degToRad(bearing);
  const c=Math.cos(a),s=Math.sin(a);
  return [x+(c*u-s*v)/axis,z+(s*u+c*v)/axis];
}

export const plan=Object.fromEntries(Object.entries(registers).map(([id,[x,z,bearing,lines,branch]])=>{
  const segment=(u,v,angle,width,rooms)=>[
    ...offset(x,z,bearing,u,v),width/axis,bearing+angle,units[id][rooms[0]][1],rooms,
  ];
  const wings=lines.length===3
    ? [segment(-widthB/2,0,0,2*widthA,[4,3]),segment(widthA,0,0,widthB,[2])]
    : [segment(0,0,0,lines.includes(3)&&id<304?widthA+widthB:2*widthA,lines)];
  if(branch){
    const [u,v,angle,rooms]=branch;
    const width=rooms.length===1?widthA:(Number(id)<304?widthA+widthB:2*widthA);
    wings.push(segment(u,v,angle,width,rooms));
  }
  return [id,wings];
}));

function envelope(points){
  const sorted=points.slice().sort(([ax,az],[bx,bz])=>ax-bx||az-bz);
  const turn=([ax,az],[bx,bz],[cx,cz])=>(bx-ax)*(cz-az)-(bz-az)*(cx-ax);
  function chain(points){
    const side=[];
    for(const p of points){
      while(side.length>1&&turn(side.at(-2),side.at(-1),p)<=0)side.pop();
      side.push(p);
    }
    return side.slice(0,-1);
  }
  return [...chain(sorted),...chain(sorted.reverse())];
}

function localPoint(segment,u,v){
  return offset(segment[0],segment[1],segment[3],u,v);
}

export function addTowers({scene,renderer,plan,omit,box,paint,white,warm,charcoal,stone,parapet,roof,walk,front,back,end}){
  const pick=[],anchors={},selectable={};
  const base=firstRise;
  const darkConcrete=paint(0x6d6c64);
  const endConcrete=paint(0xbab8ae);
  const entranceGlass=paint(0x3f575d);
  const roofPanel=paint(0x364c66);
  const edgeMetal=paint(0xaeb3a8);
  const elevations=new Map();

  function elevation(id,lines,floors,kind){
    const key=[kind,floors,...lines.map(line=>units[id][line][2][2]+(isMirrored(id,line)?'m':''))].join('-');
    let surface=elevations.get(key);
    if(!surface){
      let source={front,back,end}[kind];
      if(kind==='front'){
        const canvas=document.createElement('canvas');
        canvas.width=240*lines.length;
        canvas.height=192;
        const ctx=canvas.getContext('2d');
        ctx.fillStyle='#d8d6ce';
        ctx.fillRect(0,0,canvas.width,192);
        lines.forEach((line,i)=>{
          const x=i*240;
          const mirror=isMirrored(id,line);
          const pattern=units[id][line][2].startsWith('55B')
            ? [[18,39],[71,40],[124,53],[182,39]]
            : [[15,42],[69,55],[136,39],[187,39]];
          pattern.forEach(([u,w],j)=>{
            const a=x+(mirror?240-u-w:u);
            const tall=j===1||j===0;
            const h=tall?135:112;
            ctx.fillStyle=j===1?'#777e7d':'#949991';
            ctx.fillRect(a-5,0,w+10,192);
            ctx.fillStyle='#4a5659';
            ctx.fillRect(a-2,16,w+4,h+5);
            const glass=ctx.createLinearGradient(a,18,a+w,18+h);
            glass.addColorStop(0,'#78959c');
            glass.addColorStop(.68,'#506b72');
            glass.addColorStop(1,'#3b5059');
            ctx.fillStyle=glass;
            ctx.fillRect(a,18,w,h);
            ctx.fillStyle='#a7afac';
            ctx.fillRect(a+w*.5,18,2,h);
            ctx.fillRect(a,18+h*.69,w,2);
            ctx.fillStyle='rgba(219,230,227,.21)';
            ctx.fillRect(a+2,20,5,h-4);
            ctx.fillStyle='#e3e1d8';
            ctx.fillRect(a-3,22+h,w+6,5);
          });
          ctx.fillStyle='#b0aea4';
          ctx.fillRect(x,0,2,192);
          ctx.fillStyle='#e0dfd5';
          ctx.fillRect(x,170,240,8);
        });
        source=new THREE.CanvasTexture(canvas);
        source.colorSpace=THREE.SRGBColorSpace;
        source.anisotropy=renderer.capabilities.getMaxAnisotropy();
      }
      const tex=source.clone();
      tex.wrapT=THREE.RepeatWrapping;
      tex.repeat.y=floors;
      tex.needsUpdate=true;
      surface=new THREE.MeshStandardMaterial({map:tex,roughness:.83});
      elevations.set(key,surface);
    }
    // Highlighting is per tower. Texture storage is shared between matching facades.
    surface=surface.clone();
    selectable[id].push(surface);
    return surface;
  }

  function target(mesh,id){
    mesh.userData.dong=id;
    pick.push(mesh);
  }

  function groupAt(id,segment){
    const [x,z,,bearing]=segment;
    const group=new THREE.Group();
    group.position.set(wx(x),groundEL(id)-datum,wz(z));
    group.rotation.y=-THREE.MathUtils.degToRad(bearing);
    scene.add(group);
    return group;
  }

  function deck(group,x,z,w,d,top,ends=[-1,1]){
    box(group,warm,x,top-.08,z,w,.22,d);
    box(group,roof,x,top+.04,z,w-.16,.08,d-.16);
    for(const side of [-1,1]){
      box(group,parapet,x,top+.48,z+side*(d/2-.09),w,.92,.18);
      box(group,white,x,top+.95,z+side*(d/2-.09),w,.09,.24);
    }
    for(const side of ends){
      box(group,parapet,x+side*(w/2-.09),top+.48,z,.18,.92,d-.36);
      box(group,white,x+side*(w/2-.09),top+.95,z,.24,.09,d-.36);
    }
  }

  function core(group,id,x,z,w,d,top){
    const body=box(group,[warm,warm,roof,stone,white,warm],x,top/2,z,w,top,d);
    target(body,id);
    box(group,darkConcrete,x,1.24,z-d/2-.02,w*.79,2.48,.1);
    box(group,entranceGlass,x,1.08,z-d/2-.089,1.9,2.16,.06);
    box(group,white,x,1.08,z-d/2-.13,.075,2.16,.06);
    box(group,parapet,x,2.52,z-d/2-.66,3.66,.22,1.72);
    // Stair/elevator penthouse pitch from the structural overview sheets.
    const head=box(group,[warm,warm,roof,stone,white,warm],x,top+1.35,z,w,2.7,d-.16);
    target(head,id);
    box(group,roof,x,top+2.72,z,w+.18,.16,d+.08);
    box(group,edgeMetal,x+w*.22,top+1.43,z-d/2-.04,.88,.63,.1);
  }

  function wing(id,segment){
    const [x,z,l,,n,lines]=segment;
    const group=groupAt(id,segment);
    const w=l*axis,d=depth,top=base+n*storey;
    const split=lines.some(line=>units[id][line][0]>1);
    const bay=w/lines.length;
    for(const [index,line] of lines.entries()){
      const [first]=units[id][line];
      const edge=-w/2+index*bay;
      // Variations in bay width remain in the glazing map and apartment plan;
      // line positions follow the same centers as windowScene.
      const center=edge+bay/2;
      const bottom=base+(first-1)*storey;
      const h=top-bottom;
      if(split){
        const f=elevation(id,[line],n-first+1,'front');
        const r=elevation(id,[line],n-first+1,'back');
        target(box(group,[endConcrete,endConcrete,roof,stone,f,r],center,bottom+h/2,0,bay,h,d),id);
      }
      if(first>1){
        box(group,stone,center,.09,0,bay,.18,d);
        box(group,darkConcrete,center,(bottom-.43)/2,-d*.36,bay*.38,bottom-.43,1.3);
        box(group,stone,center,bottom-.27,0,bay,.54,d);
        for(const j of [-.36,.36])for(const row of [-.34,.36]){
          box(group,stone,center+j*bay,bottom/2,row*d,.67,bottom,.68);
        }
      }else{
        box(group,darkConcrete,center,base/2,0,bay,base,d);
      }
      for(const side of [-1,1]){
        box(group,white,edge+.14,bottom+h/2,side*(d/2+.09),.22,h,.24);
      }
    }
    if(!split){
      const face=elevation(id,lines,n,'front'),rear=elevation(id,lines,n,'back');
      target(box(group,[endConcrete,endConcrete,roof,stone,face,rear],0,base+n*storey/2,0,w,n*storey,d),id);
    }
    const attachBar=[304,306,308].includes(id)&&segment[3]===45;
    const deckEnds=attachBar&&id===306?(lines.length>1?[-1]:[1]):[-1,1];
    deck(group,0,0,w,d,top,deckEnds);
    if(lines.length>1)core(group,id,lines.includes(3)&&id<=303?-.78:0,-d/2-2.27,7.88,4.8,top);
    const panelWidth=Math.min(w-2.2,20);
    const panel=box(group,roofPanel,0,top+.24,d*.12,panelWidth,.09,2.72);
    panel.rotation.x=.10;
    for(let i=1;i<6;i++)box(group,edgeMetal,panelWidth*(i/6-.5),top+.26,d*.12,.045,.035,2.7).rotation.x=.10;
    const apron=id===308?1.55:2.0;
    box(group,walk,0,.065,d/2+apron/2,w+.14,.13,apron,false);
    if(!anchors[id]||anchors[id].y<group.position.y+top+.95){
      anchors[id]=new THREE.Vector3(wx(x),group.position.y+top+.95,wz(z));
    }
  }

  function join(id,segments){
    if(segments.length<2)return;
    if([304,306,308].includes(id)){
      const [,inner,side]=segments;
      if(omit===inner||omit===side)return;
      const group=groupAt(id,inner);
      const top=base+Math.min(inner[4],side[4])*storey;
      // Landing and paired shafts captive within the L in 121/206/274.
      core(group,id,1.30,-4.62,9.55,3.58,top);
      return;
    }
    const [straight,diagonal]=segments;
    if(omit===straight||omit===diagonal)return;
    const direction=id===305?1:-1;
    const sideX=direction*straight[2]*axis/2;
    const diagX=-direction*diagonal[2]*axis/2;
    const points=[
      localPoint(straight,sideX-direction*.17,-depth/2+1.22),
      localPoint(straight,sideX-direction*.17,.35),
      localPoint(diagonal,diagX+direction*.19,-depth/2+.38),
      localPoint(diagonal,diagX+direction*(id===305?.19:3.4),id===305?depth/2-.53:-depth/2+.38),
    ].map(([x,z])=>[wx(x),wz(z)]);
    const outline=envelope(points);
    const x0=Math.min(...outline.map(p=>p[0])),x1=Math.max(...outline.map(p=>p[0]));
    const z0=Math.min(...outline.map(p=>p[1])),z1=Math.max(...outline.map(p=>p[1]));
    const cx=(x0+x1)/2,cz=(z0+z1)/2,w=x1-x0,d=z1-z0;
    const shape=new THREE.Shape(outline.map(([x,z])=>new THREE.Vector2((x-cx)/w,-(z-cz)/d)));
    const geometry=new THREE.ExtrudeGeometry(shape,{depth:1,bevelEnabled:false});
    geometry.rotateX(-Math.PI/2);
    geometry.translate(0,-.5,0);
    const h=base+Math.min(straight[4],diagonal[4])*storey;
    const joint=new THREE.Mesh(geometry,[roof,warm]);
    joint.position.set(cx,groundEL(id)-datum+h/2,cz);
    joint.scale.set(w,h,d);
    joint.castShadow=true;
    joint.receiveShadow=true;
    scene.add(joint);
    target(joint,id);
  }

  for(const [key,segments] of Object.entries(plan)){
    const id=Number(key);
    selectable[id]=[];
    for(const segment of segments)if(segment!==omit)wing(id,segment);
    join(id,segments);
  }
  return {pick,anchors,selectable};
}

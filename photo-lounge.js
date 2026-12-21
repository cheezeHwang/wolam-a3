import {addCoffee} from './photo-coffee.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {LIVING_DATUM_B} from './datum.js';

export function artworkHaloTexture(THREE) {
  const canvas=document.createElement('canvas');
  canvas.width=640;canvas.height=320;
  const ctx=canvas.getContext('2d'), w=640, h=320;
  const gradient=ctx.createImageData(w,h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const dx=Math.max(0,Math.abs(x-w/2)-267);
    const dy=Math.max(0,Math.abs(y-h/2)-112);
    const fade=Math.max(0,1-Math.hypot(dx,dy)/47)**2;
    const offset=(y*w+x)*4;
    gradient.data.set([255,212,153,Math.round(fade*158)],offset);
  }
  ctx.putImageData(gradient,0,0);
  const texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.anisotropy=8;
  return texture;
}
export function artworkHaloMaterial(THREE,map) {
  return new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false});
}

export function addPhotoLounge({THREE,box,mat,M,furniture,blocker,isB,frontT,interiorTextures,livingDatumB=LIVING_DATUM_B}) {
  const left=isB?livingDatumB.finishLeft:3.60, right=isB?livingDatumB.rightStruct:7.20;
  const centerX=x=>(isB?livingDatumB.center:(left+right)/2)+x-5.40;
  const group=new THREE.Group();
  furniture.add(group);
  // Frame-included sofa AABB, identical in both modes: B 2,080, A 2,160 long,
  // 1,100 deep. B chaise end z=2.63 leaves 610 to the island (z=3.24).
  // Previously only bouclé/piping were scaled, leaving the plinth frame at
  // its authored 2,270 length.
  const sofaLength=isB?2.08:2.16, sofaEnd=isB?2.63:2.78;
  const sofaBack=isB?livingDatumB.finishRight:7.188, sofaCenterZ=sofaEnd-sofaLength/2;
  const authoredBlockers=[];
  addSofa({THREE,mat,interiorTextures,furniture:group,
    blocker:(x,z,w,d)=>authoredBlockers.push([x,z,w,d])});
  const sofa=new THREE.Group();
  group.add(sofa);
  for(const part of [...group.children]){
    if(part===sofa)continue;
    if(part.userData.rug){part.position.x=centerX(5.62);part.position.z=sofaCenterZ;}
    else if(part.isGroup&&part.position.y>1.2){
      // Artwork (y=1.27) and pendants (y>=1.33) are decor, not sofa frame.
      const isArt=Math.abs(part.position.y-1.27)<.01;
      part.position.x=isArt?right-.043:right-(7.20-part.position.x);
      part.position.z=isArt?sofaCenterZ:sofaEnd-sofaLength+.06;
    }else sofa.add(part);
  }
  sofa.updateMatrixWorld(true);
  const bounds=new THREE.Box3().setFromObject(sofa,true);
  const size=bounds.getSize(new THREE.Vector3());
  const sx=1.10/size.x, sz=sofaLength/size.z;
  sofa.scale.set(sx,1,sz);
  sofa.position.set(sofaBack-bounds.max.x*sx,0,sofaEnd-bounds.max.z*sz);
  for(const [x,z,w,d] of authoredBlockers)
    blocker(sofaBack-(bounds.max.x-x)*sx,sofaEnd-(bounds.max.z-z)*sz,w*sx,d*sz,true);
  addCoffee({THREE,box,mat,interiorTextures,furniture:group,blocker,x:centerX(5.32),z:sofaCenterZ});
  const linen=mat(0xe7e1d7,.94);linen.side=THREE.DoubleSide;
  for(const [x,sign] of [[left+.082,1],[right-.082,-1]]){
    const cloth=new THREE.PlaneGeometry(.59,2.267,117,22);
    const points=cloth.attributes.position;
    for(let i=0;i<points.count;i++){
      const u=points.getX(i)+.295,y=points.getY(i)+1.146;
      const fold=u*2*Math.PI*10.25+.21*Math.sin(y*1.7+u*24);
      points.setXYZ(i,sign*u*(1-.025*y)+sign*.01*Math.cos(fold),
        y+.004*Math.sin(fold*2),.049*Math.cos(fold)+.011*Math.sin(15*u));
    }
    cloth.computeVertexNormals();
    const mesh=new THREE.Mesh(cloth,linen);
    mesh.position.set(x,0,frontT+.098);
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.userData.hideInOverview=true;
    group.add(mesh);
    box(.66,.046,.16,x+.26*sign,2.276,frontT+.106,M.white,furniture,false).userData.hideInOverview=true;
  }
}

function addSofa({THREE,mat,furniture,blocker,interiorTextures}) {
  const [boucle, boucleHeight, botanical, linenRelief, carpet, artMap, halo] =
    interiorTextures.get('photo-lounge', () => sofaTextures(THREE));
  function add(geometry,material,x,y,z,parent=furniture,shadow=true) {
    const mesh = new THREE.Mesh(geometry,material);
    mesh.position.set(x,y,z);
    mesh.castShadow = shadow;
    mesh.receiveShadow = shadow;
    parent.add(mesh);
    return mesh;
  }
  function fabric(name,color,map=boucle,bumpMap=boucleHeight) {
    return new THREE.MeshPhysicalMaterial({
      name,color,map,bumpMap,bumpScale:.0012,roughness:.99,
      sheen:1,sheenColor:0xd3cabc,sheenRoughness:.93
    });
  }
  const wool = fabric('Cream bouclé',0xffffff);
  const piping = mat(0xcfc9bb,1);
  piping.name='Cream sofa welt';
  function upholstery(w,h,d,x,y,z,r,phase=0) {
    const geometry=new RoundedBoxGeometry(w,h,d,4,r);
    const p=geometry.attributes.position,u=geometry.attributes.uv,n=geometry.attributes.normal;
    for(let i=0;i<p.count;i++){
      const px=p.getX(i), py=p.getY(i), pz=p.getZ(i);
      const wave=Math.sin(px*24+pz*15+phase)*Math.cos(pz*21+py*14);
      const dX=Math.abs(n.getX(i)), dY=Math.abs(n.getY(i)), dZ=Math.abs(n.getZ(i));
      if(dX>=dY&&dX>=dZ)u.setXY(i,pz/.31,py/.31);
      else if(dY>=dZ)u.setXY(i,px/.31,pz/.31);
      else u.setXY(i,px/.31,py/.31);
      p.setXYZ(i,px+n.getX(i)*wave*.0018,py+n.getY(i)*wave*.0024,pz+n.getZ(i)*wave*.0018);
    }
    return add(geometry,wool,x,y,z);
  }
  function welt(points,material,radius,parent=furniture) {
    const path = new THREE.CatmullRomCurve3(points,true,'centripetal');
    add(new THREE.TubeGeometry(path,points.length*2,radius,6,true),material,0,0,0,parent);
  }
  function seatWelt(x,y,z,w,d,r){
    const points=[];
    for(let c=0;c<4;c++){
      const a=c*Math.PI/2;
      const cx=Math.sign(Math.cos(a+.3))*(w/2-r), cz=Math.sign(Math.sin(a+.3))*(d/2-r);
      for(let i=0;i<=5;i++){
        const t=a+i*Math.PI/10;
        points.push(new THREE.Vector3(x+cx+r*Math.cos(t),y+.002*Math.cos(t*3),z+cz+r*Math.sin(t)));
      }
    }
    welt(points,piping,.0024);
  }
  const plinth=mat(0x807771,1);
  add(new RoundedBoxGeometry(.77,.054,2.27,2,.024),plinth,6.705,.036,2.02);
  add(new RoundedBoxGeometry(.99,.054,.63,2,.024),plinth,6.556,.036,2.815);
  upholstery(.88,.268,2.42,6.721,.188,2.02,.115);
  upholstery(1.18,.271,.786,6.57,.188,2.845,.112,1.7);
  const sections=[
    [6.699,1.293,.839,.704],
    [6.699,2.047,.839,.792],
    [6.568,2.834,1.183,.799]
  ];
  sections.forEach(([x,z,w,d],i)=>{
    upholstery(w,.164,d,x,.362,z,.067,i*2);
    seatWelt(x,.355,z,w+.0005,d+.0005,.074);
  });
  upholstery(.265,.525,2.405,7.038,.466,2.02,.118,.7).rotation.z=-.07;
  for(let i=0;i<sections.length;i++){
    const [,z,,d]=sections[i];
    upholstery(.218,.347,d-.014,6.921,.550,z,.093,i*1.8).rotation.z=-.20;
  }
  upholstery(.746,.231,.167,6.697,.459,.891,.082,.55).rotation.x=.021;
  upholstery(.367,.188,.142,6.934,.416,3.159,.067,1.63);
  blocker(6.725,1.629,.89,1.654);
  blocker(6.57,2.845,1.20,.790);

  const palm = fabric('Palm-print ivory linen',0xffffff,botanical,linenRelief);
  const blush = fabric('Dusty salmon linen',0xce9084,null,linenRelief);
  function pillow(x,y,z,w,h,depth,phase,material,seam,tilt) {
    const group=new THREE.Group();
    group.position.set(x,y,z);
    group.rotation.set(...tilt);
    furniture.add(group);
    const positions=[],uvs=[],indices=[],rim=[];
    const sides=60,rings=14;
    function outline(a) {
      const c=Math.cos(a),s=Math.sin(a);
      const corner=Math.pow(Math.abs(Math.sin(2*a)),7);
      const pinch=1+.078*corner+.019*Math.sin(3*a+phase);
      return [Math.sign(c)*Math.abs(c)**.47*pinch,Math.sign(s)*Math.abs(s)**.47*pinch];
    }
    for(const side of [-1,1]){
      const base=positions.length/3;
      positions.push(side*depth,0,0);
      uvs.push(.5,.5);
      for(let ring=1;ring<=rings;ring++){
        const t=ring/rings;
        for(let i=0;i<sides;i++){
          const a=(i+.5)*Math.PI*2/sides;
          const [horizontal,vertical]=outline(a);
          const pz=horizontal*t*w/2, py=vertical*t*h/2;
          const fold=.007*t**2*(1-t)**.37*Math.sin(19*a+9*t+phase) +
            .005*t**4*(1-t)**.29*Math.sin(32*a-14*t+phase);
          const seamX=.007*Math.sin(a*2+phase)*t*t;
          const px=seamX+side*(depth*Math.pow(1-t**3,.67)+fold);
          positions.push(px,py,pz);
          uvs.push(.5+pz/w,.5+py/h);
          if(side===-1&&ring===rings)rim.push(new THREE.Vector3(px,py,pz));
          const current=base+1+(ring-1)*sides+i;
          const next=base+1+(ring-1)*sides+(i+1)%sides;
          const triangle=(a,b,c)=>side===-1?indices.push(a,b,c):indices.push(a,c,b);
          if(ring===1)triangle(base,current,next);
          else {
            triangle(current,next,current-sides);
            triangle(next,next-sides,current-sides);
          }
        }
      }
    }
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    add(geometry,material,0,0,0,group);
    welt(rim,seam,.002,group);
  }
  pillow(6.688,.606,1.121,.398,.388,.083,.63,palm,mat(0xdeDBca,.95),[-.24,-.26,-.31]);
  pillow(6.686,.605,2.911,.424,.396,.079,1.29,blush,mat(0xb88175,.95),[.157,.20,-.26]);

  function rugOutline(w,h,r) {
    const x=w/2,y=h/2,s=new THREE.Shape();
    s.moveTo(-x+r,-y);s.lineTo(x-r,-y);s.quadraticCurveTo(x,-y,x,-y+r);
    s.lineTo(x,y-r);s.quadraticCurveTo(x,y,x-r,y);
    s.lineTo(-x+r,y);s.quadraticCurveTo(-x,y,-x,y-r);
    s.lineTo(-x,-y+r);s.quadraticCurveTo(-x,-y,-x+r,-y);
    return s;
  }
  const edge = mat(0xb0a99e,.98);
  const binding=new THREE.ExtrudeGeometry(rugOutline(2.08,2.4,.049),{
    depth:.007,bevelEnabled:true,bevelSize:.002,bevelThickness:.002,bevelSegments:2,curveSegments:8
  });
  const bindingMesh=add(binding,edge,5.62,.003,1.99,furniture,false);
  bindingMesh.rotation.x=-Math.PI/2;
  bindingMesh.userData.rug=true;
  const pile = new THREE.ShapeGeometry(rugOutline(2.066,2.386,.044),9);
  const rugP=pile.attributes.position, rugUV=pile.attributes.uv;
  for(let i=0;i<rugP.count;i++)rugUV.setXY(i,.5+rugP.getX(i)/2.066,.5+rugP.getY(i)/2.386);
  const rug=fabric('Mottled ivory and greige cut pile',0xffffff,carpet,carpet);
  rug.bumpScale=.002;
  rug.name="rugTop";
  const rugMesh=add(pile,rug,5.62,.014,1.99,furniture,false);
  rugMesh.rotation.x=-Math.PI/2;
  rugMesh.receiveShadow=true;
  rugMesh.userData.rug=true;

  const artwork=new THREE.Group();
  artwork.position.set(7.157,1.27,2.02);
  artwork.rotation.y=-Math.PI/2;
  artwork.userData.hideInOverview=true;
  furniture.add(artwork);
  const champagne = mat(0xaa8b62,.4,.57);
  champagne.name='Champagne bronze';
  add(new RoundedBoxGeometry(1.60,.68,.030,2,.009),champagne,0,0,0,artwork);
  const art=fabric('Textured abstract linen canvas',0xffffff,artMap,artMap);
  art.bumpScale=.0002;
  add(new THREE.PlaneGeometry(1.574,.654),art,0,0,.0155,artwork,false);
  add(new THREE.PlaneGeometry(1.91,.96),artworkHaloMaterial(THREE,halo),0,0,-.024,artwork,false);

  const opal=new THREE.MeshStandardMaterial({
    name:'Warm opal glass',color:0xfffaf0,emissive:0xffecd3,emissiveIntensity:1.28,roughness:.32
  });
  for(const [x,y,z,r,angle] of [[6.74,1.55,.87,.080,-.62],[6.56,1.33,.87,.074,-.49]]){
    const pendant=new THREE.Group();
    pendant.position.set(x,y,z);
    pendant.rotation.y=angle;
    furniture.add(pendant);
    add(new THREE.CylinderGeometry(.039,.04,.017,32),champagne,0,2.29-y,0,pendant);
    const cableLength=2.284-y-r;
    add(new THREE.CylinderGeometry(.0026,.0026,cableLength,10),champagne,0,r+cableLength/2,0,pendant);
    add(new THREE.CylinderGeometry(.006,.006,.031,16),champagne,0,r+.006,0,pendant);
    const lens=add(new THREE.SphereGeometry(1,40,18),opal,0,0,.005,pendant,false);
    lens.scale.set(r,r,.015);
    const back=new THREE.Shape();
    back.moveTo(-r-.004,0);
    back.absarc(0,0,r+.004,Math.PI,0,true);
    back.lineTo(-r-.004,0);
    add(new THREE.ExtrudeGeometry(back,{
      depth:.014,bevelEnabled:true,bevelSize:.0025,bevelThickness:.0025,bevelSegments:2,curveSegments:24
    }),champagne,0,0,-.016,pendant);
    add(new THREE.TorusGeometry(r+.0005,.0019,8,60),champagne,0,0,.005,pendant);
  }
}

function sofaTextures(THREE) {
  let seed = 170409;
  const random = () => ((seed = (Math.imul(seed,1664525)+1013904223) >>> 0) / 4294967296);
  function canvasMap(width,height,paint,color = true) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    paint(canvas.getContext('2d'),width,height);
    const texture = new THREE.CanvasTexture(canvas);
    if (color) texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    return texture;
  }
  function speckle(ctx,w,h,count,light,dark,size) {
    for (let i=0;i<count;i++) {
      const x = random()*w, y = random()*h, radius = (.35+random()*.85)*size;
      ctx.fillStyle = i%3===0 ? dark : light;
      ctx.beginPath();
      ctx.ellipse(x,y,radius,radius*(.36+random()*.52),random()*Math.PI,0,Math.PI*2);
      ctx.fill();
    }
  }
  const boucle = canvasMap(384,384,(ctx,w,h) => {
    ctx.fillStyle='#dbd6ca';
    ctx.fillRect(0,0,w,h);
    speckle(ctx,w,h,22000,'#eeeae2','#c7c2b7',1.7);
    speckle(ctx,w,h,16500,'rgba(255,252,246,.55)','rgba(112,103,90,.22)',.77);
  });
  const boucleHeight = canvasMap(384,384,(ctx,w,h) => {
    ctx.drawImage(boucle.image,0,0,w,h);
  },false);
  for (const texture of [boucle,boucleHeight]) texture.wrapS = texture.wrapT = THREE.RepeatWrapping;

  const botanical = canvasMap(512,512,(ctx,w,h)=>{
    ctx.fillStyle='#f8f6ee';
    ctx.fillRect(0,0,w,h);
    const stalks = [
      [39,538,-.26,1.17,'#355447'],[134,305,-.81,.79,'#738570'],
      [337,573,.46,1.24,'#7b8d78'],[353,238,.29,.92,'#4c6857'],[554,445,.55,.88,'#537260']
    ];
    for (const [x,y,angle,scale,color] of stalks) {
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(angle);
      ctx.scale(scale,scale);
      ctx.strokeStyle=color;
      ctx.lineWidth=2.8;
      ctx.beginPath();
      ctx.moveTo(0,0);
      ctx.quadraticCurveTo(50,-108,6,-252);
      ctx.stroke();
      for(let i=0;i<11;i++){
        const t=(i+1)/12, stemX=100*t*(1-t)+6*t*t, stemY=-t*249;
        for(const side of [-1,1]){
          const leaf=(14+67*Math.sin(t*Math.PI)**.79)*(side===1?1:.84);
          ctx.fillStyle=color;
          ctx.beginPath();
          ctx.moveTo(stemX,stemY);
          ctx.bezierCurveTo(stemX+side*leaf*.15,stemY-leaf*.52,stemX+side*leaf*.67,stemY-leaf*.71,stemX+side*leaf,stemY-leaf*.51);
          ctx.bezierCurveTo(stemX+side*leaf*.63,stemY-leaf*.35,stemX+side*leaf*.31,stemY-leaf*.08,stemX,stemY);
          ctx.fill();
          ctx.strokeStyle='rgba(242,242,226,.33)';
          ctx.lineWidth=.9;
          ctx.beginPath();
          ctx.moveTo(stemX,stemY);
          ctx.quadraticCurveTo(stemX+side*leaf*.35,stemY-leaf*.35,stemX+side*leaf*.90,stemY-leaf*.49);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
    speckle(ctx,w,h,24000,'rgba(255,255,242,.23)','rgba(64,73,59,.13)',1.2);
  });
  const linenRelief = canvasMap(384,384,(ctx,w,h)=>{
    ctx.fillStyle='#555';ctx.fillRect(0,0,w,h);
    for(let i=0;i<w;i+=3){
      ctx.fillStyle=i%2?'#888':'#a2a2a2';
      ctx.fillRect(i,0,1,h);
      ctx.fillRect(0,i,w,1);
    }
    speckle(ctx,w,h,5000,'#bebebe','#646464',1.25);
  },false);
  const carpet = canvasMap(1024,1024,(ctx,w,h)=>{
    ctx.fillStyle='#c4bfb6';ctx.fillRect(0,0,w,h);
    for(let i=0;i<230;i++){
      const x=random()*w,y=random()*h,r=13+random()*155;
      const tone=i%2?'235,229,214':'115,112,106';
      const gradient=ctx.createRadialGradient(x,y,0,x,y,r);
      gradient.addColorStop(0,'rgba('+tone+',.23)');
      gradient.addColorStop(1,'rgba('+tone+',0)');
      ctx.fillStyle=gradient;ctx.fillRect(x-r,y-r,r*2,r*2);
    }
    speckle(ctx,w,h,41000,'rgba(255,253,245,.37)','rgba(94,91,87,.32)',1.5);
    speckle(ctx,w,h,21000,'rgba(250,245,232,.58)','rgba(138,132,125,.38)',.76);
  });
  const artMap=canvasMap(896,384,(ctx,w,h)=>{
    function wave(color,draw) {
      ctx.beginPath();draw();ctx.closePath();ctx.fillStyle=color;ctx.fill();
    }
    ctx.fillStyle='#e9e1d2';ctx.fillRect(0,0,w,h);
    wave('#d9cdbb',()=>{ctx.moveTo(0,0);ctx.bezierCurveTo(177,0,166,111,274,152);ctx.bezierCurveTo(380,196,494,59,640,15);ctx.lineTo(640,0);});
    wave('#a49a89',()=>{ctx.moveTo(896,0);ctx.lineTo(896,212);ctx.bezierCurveTo(760,225,746,106,633,123);ctx.bezierCurveTo(565,134,490,205,424,160);ctx.bezierCurveTo(498,119,521,27,662,0);});
    wave('#9ba08e',()=>{ctx.moveTo(0,309);ctx.bezierCurveTo(148,251,185,110,309,195);ctx.bezierCurveTo(452,293,602,188,683,208);ctx.bezierCurveTo(779,220,813,285,896,262);ctx.lineTo(896,384);ctx.lineTo(0,384);});
    wave('#c5b6a3',()=>{ctx.moveTo(0,332);ctx.bezierCurveTo(141,323,221,234,326,266);ctx.bezierCurveTo(489,312,505,376,676,347);ctx.bezierCurveTo(745,336,823,326,896,365);ctx.lineTo(896,384);ctx.lineTo(0,384);});
    wave('#e0d8cb',()=>{ctx.moveTo(0,358);ctx.bezierCurveTo(135,339,213,321,351,361);ctx.bezierCurveTo(417,380,517,380,567,384);ctx.lineTo(0,384);});
    speckle(ctx,w,h,38000,'rgba(255,252,236,.30)','rgba(89,79,68,.17)',1.37);
  });
  const halo=artworkHaloTexture(THREE);
  return [boucle, boucleHeight, botanical, linenRelief, carpet, artMap, halo];
}

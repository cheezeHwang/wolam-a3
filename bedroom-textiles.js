function weaveMap(THREE) {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=128;
  const pen=canvas.getContext('2d'), grain=pen.createImageData(128,128);
  const wave=Float64Array.from({length:128},(_,i)=>Math.cos(i*Math.PI/2));
  let seed=17;
  for(let y=0;y<128;y++)for(let x=0;x<128;x++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const v=208+13*wave[x]+12*wave[y]+seed/4294967296*17;
    const i=(y*128+x)*4;
    grain.data[i]=grain.data[i+1]=grain.data[i+2]=v;
    grain.data[i+3]=255;
  }
  pen.putImageData(grain,0,0);
  const weave=new THREE.CanvasTexture(canvas);
  weave.wrapS=weave.wrapT=THREE.RepeatWrapping;
  weave.repeat.set(5,5);
  weave.anisotropy=8;
  return weave;
}

export function bedroomTextiles({THREE,box,mat,furniture,ceiling,interiorTextures}) {
  const weave = interiorTextures.get('bedroom-weave', () => weaveMap(THREE));
  function linen(color,weight=.005){
    return new THREE.MeshStandardMaterial({color,bumpMap:weave,bumpScale:weight,roughness:.99,side:THREE.DoubleSide});
  }
  function velvet(color){
    return new THREE.MeshPhysicalMaterial({color,bumpMap:weave,bumpScale:.003,roughness:.89,sheen:1,sheenRoughness:.72,sheenColor:0xbd9b8f});
  }
  function surface(columns,rows,point,material,parent=furniture){
    const positions=[],uv=[],index=[];
    for(let j=0;j<=rows;j++)for(let i=0;i<=columns;i++){
      const u=i/columns,v=j/rows;
      positions.push(...point(u,v));uv.push(u,v);
      if(i&&j){const a=j*(columns+1)+i;index.push(a-columns-2,a-1,a-columns-1,a-columns-1,a-1,a);}
    }
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geometry.setIndex(index);geometry.computeVertexNormals();
    const mesh=new THREE.Mesh(geometry,material);
    mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);
    return mesh;
  }
  function piping(points,radius,material,parent=furniture,closed=false){
    const path=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)),closed);
    const mesh=new THREE.Mesh(new THREE.TubeGeometry(path,Math.max(16,points.length*2),radius,5,closed),material);
    parent.add(mesh);
    return mesh;
  }
  function cushion(width,height,depth,x,y,z,material,edge,rotation=0){
    const group=new THREE.Group();group.position.set(x,y,z);group.rotation.y=rotation;furniture.add(group);
    const signed=(n,p)=>Math.sign(n)*Math.abs(n)**p;
    function point(u,v){
      const a=u*Math.PI*2,b=(.5-v)*Math.PI;
      const r=Math.cos(b)**.30;
      const ripple=1+.027*Math.cos(a*3+.25)+.014*Math.sin(a*7+b*2);
      return [width/2*signed(Math.cos(a),.63)*r*ripple,
        height/2*signed(Math.sin(a),.65)*r*ripple,
        depth/2*signed(Math.sin(b),.76)*(1+.045*Math.cos(4*a+3*b)*r)];
    }
    surface(46,26,point,material,group);
    piping(Array.from({length:36},(_,i)=>point(i/36,.50)),.0022,edge,group,true);
    return group;
  }
  function drape(x,z,width,height=2.19,color=0xe9e6e0){
    const pleat=linen(color,.006), group=new THREE.Group();group.position.set(x,.053,z);
    group.userData.hideInOverview=true;furniture.add(group);
    const point=(u,v)=>{
      const cycle=u*Math.PI*2*Math.max(3,Math.round(width/.062));
      return [u*width+.007*Math.sin(v*3.0+u*5),v*height+.008*Math.cos(cycle)*(1-v),
        (.038+.014*(1-v))*Math.sin(cycle+.27*Math.sin(v*3))+.009*Math.cos(cycle*2)];
    };
    surface(76,24,point,pleat,group);
    const hem=Array.from({length:50},(_,i)=>point(i/49,.023));
    piping(hem,.0035,pleat,group);
    box(width+.045,.023,.09,x+width/2,2.277,z,mat(0xe5dfd3),ceiling,false);
  }
  return {linen,velvet,surface,piping,cushion,drape};
}

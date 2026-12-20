// Pixel coordinates in the two reference compositions. The back row needs taller stems on narrow screens.
const landscape = {301:[1028,236],302:[867,204],303:[713,179],304:[562,176],305:[308,278],306:[501,253],307:[699,299],308:[820,289]};
const portrait = {301:[474,305],302:[394,285],303:[312,277],304:[236,277],305:[91,339],306:[189,329],307:[304,345],308:[373,342]};
const limit=(n,a,b)=>Math.max(a,Math.min(n,b));
export function setupPhoto(container,picture,project) {
  let scale=1,dx=0,dy=0,baseWidth=0,baseHeight=0,narrow=false;
  const points=new Map();
  function draw(){
    const w=container.clientWidth,h=container.clientHeight;
    if(!w||!h)return;
    narrow=wolamBoot.portrait(w,h);
    const source=narrow?picture.dataset.portrait:picture.dataset.landscape;
    if(picture.getAttribute('src')!==source)picture.src=source;
    baseWidth=narrow?Math.max(w,Math.min(w*1.105,h/1.5)):Math.max(w,h*2);
    baseHeight=narrow?baseWidth*1.5:baseWidth/2;
    const width=baseWidth*scale,height=baseHeight*scale;
    const centered = narrow ? (h*.49-height*.44) : (h*.5-height*.51);
    const top=h>height?(h-height)/2:limit(centered+dy,h-height,0),left=limit((w-width)/2+dx,w-width,0);
    dx=left-(w-width)/2;dy=top-centered;
    Object.assign(picture.style,{left:left+'px',top:top+'px',width:width+'px',height:height+'px'});
    picture.dataset.positioned='';
    const data=narrow?portrait:landscape;
    project(Object.entries(data).map(([dong,[x,y]])=>({
      dong:Number(dong),x:left+width*x/(narrow?540:1300),y:top+height*y/(narrow?810:650)
    })));
  }
  function zoom(factor){
    const next=limit(scale*factor,1,3.5);
    dx*=next/scale;dy*=next/scale;scale=next;
    if(scale===1)dx=dy=0;
    draw();
  }
  function reset(){scale=1;dx=dy=0;draw()}
  container.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.0012))},{passive:false});
  container.addEventListener('pointerdown',e=>{container.setPointerCapture(e.pointerId);points.set(e.pointerId,e)});
  container.addEventListener('pointermove',e=>{
    const p=points.get(e.pointerId);
    if(!p)return;
    if(points.size===2){
      const other=[...points.values()].find(v=>v!==p);
      const dist=v=>Math.hypot(v.clientX-other.clientX,v.clientY-other.clientY);
      if(dist(p)>0)zoom(dist(e)/dist(p));
    }else{
      dx+=e.clientX-p.clientX;dy+=e.clientY-p.clientY;draw();
    }
    points.set(e.pointerId,e);
  });
  container.addEventListener('lostpointercapture',e=>points.delete(e.pointerId));
  container.addEventListener('dblclick',()=>scale>1?reset():zoom(1.6));
  new ResizeObserver(reset).observe(container);
  return {zoom,reset,draw};
}

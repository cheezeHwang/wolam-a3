// Movement stays on its own pointer, so a second finger can drag the view.
export function mountPhotoStick(container,{onMove}){
  const touch=window.matchMedia('(any-pointer: coarse)');
  const room=container.closest('#inside');
  if(!room)return null;

  const root=document.createElement('div');
  root.className='photo-stick';
  root.setAttribute('role','group');
  root.setAttribute('aria-label','이동 조이스틱');
  root.hidden=true;
  root.innerHTML='<span aria-hidden="true"></span>';
  const knob=root.firstElementChild;
  const style=document.createElement('style');
  style.textContent=`
    .photo-stick {
      position:absolute;
      z-index:2;
      display:grid;
      place-items:center;
      border:1px solid #ffffff9c;
      border-radius:50%;
      box-sizing:border-box;
      background:#18292555;
      box-shadow:0 2px 12px #18272435,inset 0 0 0 5px #ffffff17;
      color:#fff;
      touch-action:none;
      user-select:none;
      -webkit-user-select:none;
      -webkit-tap-highlight-color:transparent;
    }
    .photo-stick[hidden] {display:none}
    .photo-stick::before,.photo-stick::after {
      content:'';
      position:absolute;
      border:solid #fffc;
      border-width:0 1px 1px 0;
      inset:8% auto auto 46%;
      width:6%;
      height:6%;
      transform:rotate(225deg);
      pointer-events:none;
    }
    .photo-stick::after {inset:auto auto 8% 46%;transform:rotate(45deg)}
    .photo-stick span {
      height:39%;
      width:39%;
      border:1px solid #fffd;
      border-radius:50%;
      box-sizing:border-box;
      background:#f8f6ef8c;
      box-shadow:0 1px 7px #0d19174d;
      pointer-events:none;
    }`;
  container.append(style,root);

  const abort=new AbortController();
  const signal=abort.signal;
  const mini=room.querySelector('#mini');
  const rooms=room.querySelector('#rooms');
  const panels=[...room.querySelectorAll('#optionsPanel,#sunPanel,#renderPanel')];
  const dialogs=[...document.querySelectorAll('dialog')];
  const topControls=[...room.querySelectorAll('.indoor-top,#renderToolbar,#tourControls')];
  let overview=false, pointer=null, layoutFrame=0;

  function release(){
    if(pointer===null)return;
    const id=pointer;
    pointer=null;
    if(root.hasPointerCapture(id))root.releasePointerCapture(id);
    knob.style.transform='';
    onMove(0,0);
  }

  function visible(element){
    return element && !element.hidden && element.getClientRects().length>0;
  }

  function layout(){
    const rect=container.getBoundingClientRect();
    const size=Math.round(Math.min(82,Math.max(64,rect.width*.19)));
    const left=visible(mini)?Math.max(10,mini.getBoundingClientRect().left-rect.left):14;
    const right=rect.left+left+size;
    const docks=[mini,rooms].filter(visible).map(node=>node.getBoundingClientRect())
      .filter(dock=>dock.left<right+9&&dock.right>rect.left+left);
    const bottom=Math.min(rect.bottom-18,...docks.map(dock=>dock.top-12));
    const topLimit=Math.max(rect.top+92,...topControls.filter(visible).map(control=>control.getBoundingClientRect().bottom+16));
    const hidden=!touch.matches||overview||document.hidden||room.hidden||rect.width<230||
      document.body.classList.contains('clean-tour')||panels.some(visible)||dialogs.some(dialog=>dialog.open)||
      rect.height<255||bottom-size<topLimit;
    if(hidden)release();
    root.hidden=hidden;
    if(hidden)return;
    root.style.width=root.style.height=size+'px';
    root.style.left=left+'px';
    root.style.top=(bottom-rect.top-size)+'px';
  }

  function schedule(){
    if(layoutFrame)return;
    layoutFrame=requestAnimationFrame(()=>{
      layoutFrame=0;
      layout();
    });
  }

  function move(event){
    const rect=root.getBoundingClientRect();
    const radius=rect.width*.325;
    const x=(event.clientX-rect.left-rect.width/2)/radius;
    const y=(event.clientY-rect.top-rect.height/2)/radius;
    const magnitude=Math.hypot(x,y);
    const limit=Math.max(1,magnitude);
    knob.style.transform=`translate(${x/limit*radius}px,${y/limit*radius}px)`;
    const axis=magnitude>.10?(Math.min(1,magnitude)-.10)/(.90*magnitude):0;
    onMove(x*axis,-y*axis);
  }

  root.addEventListener('pointerdown',event=>{
    if(pointer!==null||event.button!==0||root.hidden)return;
    event.preventDefault();
    pointer=event.pointerId;
    root.setPointerCapture(pointer);
    move(event);
  },{signal});
  root.addEventListener('pointermove',event=>{
    if(event.pointerId===pointer)move(event);
  },{signal});
  for(const eventName of ['pointerup','pointercancel','lostpointercapture']){
    root.addEventListener(eventName,event=>{
      if(event.pointerId===pointer)release();
    },{signal});
  }
  root.addEventListener('contextmenu',event=>event.preventDefault(),{signal});
  window.addEventListener('blur',release,{signal});
  window.addEventListener('resize',schedule,{passive:true,signal});
  touch.addEventListener('change',schedule,{signal});
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)release();
    schedule();
  },{signal});
  const resize=new ResizeObserver(schedule);
  for(const element of [container,mini,rooms,...topControls].filter(Boolean))resize.observe(element);
  const state=new MutationObserver(layout);
  for(const element of [document.body,room,mini,...panels,...dialogs].filter(Boolean)){
    state.observe(element,{attributes:true,attributeFilter:['open','hidden','class']});
  }
  layout();
  return {
    setOverview(value){overview=Boolean(value);layout();},
    dispose(){
      release();
      abort.abort();
      resize.disconnect();
      state.disconnect();
      cancelAnimationFrame(layoutFrame);
      root.remove();
      style.remove();
    }
  };
}

export function setupRenderControls({onMode,onQuality,getMotion,onMotion,getModel,closeTour}) {
  const $=id=>document.getElementById(id);
  const modes=[...document.querySelectorAll('[data-render-mode]')];
  const levels=[...document.querySelectorAll('[data-render-quality]')];
  const panel=$('renderPanel'), settings=$('renderSettings'), benchmark=$('renderBenchmark');
  const motion=$('renderMotion');
  const status=$('renderStatus'), fps=$('renderFps');
  const idle='시점을 움직이면 FPS가 표시됩니다.';
  let mode='photo', quality=2, measuring=false, result=null, measurement=0, liveFps=0;
  try{
    const stored=JSON.parse(localStorage.getItem('wolam-a3:render'));
    if(stored?.mode==='3d')mode='3d';
    if([0,1,2].includes(stored?.quality))quality=stored.quality;
  }catch{}
  function save(){
    try{localStorage.setItem('wolam-a3:render',JSON.stringify({mode,quality}));}catch{}
  }
  function sync(){
    for(const button of modes)button.setAttribute('aria-pressed',button.dataset.renderMode===mode);
    for(const button of levels){
      button.setAttribute('aria-pressed',Number(button.dataset.renderQuality)===quality);
      button.disabled=measuring;
    }
    $('renderQuality').hidden=mode!=='photo';
    motion.checked=getMotion();
    motion.disabled=measuring;
    benchmark.disabled=measuring||!getModel()?.benchmark;
    benchmark.textContent=measuring?'측정 중':'10초 측정';
  }
  function close({focus=false}={}){
    if(panel.hidden)return false;
    panel.hidden=true;settings.setAttribute('aria-expanded','false');
    if(focus)settings.focus();
    return true;
  }
  function resetMetrics(){
    measurement++;measuring=false;result=null;liveFps=0;
    fps.textContent='—';status.textContent=idle;sync();
  }
  function setMode(value,{persist=true,notify=true}={}){
    if(value===mode){
      if(persist)save();
      return;
    }
    mode=value;
    if(persist)save();
    close();resetMetrics();
    if(notify)onMode();
  }
  for(const button of modes)button.addEventListener('click',()=>setMode(button.dataset.renderMode));
  for(const button of levels)button.addEventListener('click',()=>{
    const value=Number(button.dataset.renderQuality);
    if(value===quality)return;
    quality=value;save();resetMetrics();onQuality(quality);
  });
  settings.onclick=()=>{
    if(close())return;
    closeTour();panel.hidden=false;settings.setAttribute('aria-expanded','true');sync();
    if(result===null)fps.textContent=liveFps>0?liveFps.toFixed(1):'—';
  };
  $('renderClose').onclick=()=>close({focus:true});
  motion.onchange=()=>onMotion(motion.checked);
  document.addEventListener('pointerdown',e=>{
    if(!e.target.closest('#renderToolbar,#interior'))close();
  });
  function setHidden(value,{focus=false}={}){
    close();if(value)closeTour();
    document.body.classList.toggle('clean-tour',value);
    $('renderShow').hidden=!value;
    if(focus)$(value?'renderShow':'renderHide').focus({preventScroll:true});
  }
  $('renderHide').onclick=()=>setHidden(true,{focus:true});
  $('renderShow').onclick=()=>setHidden(false,{focus:true});
  benchmark.onclick=async()=>{
    const model=getModel();
    if(!model?.benchmark||measuring)return;
    const id=++measurement;
    result=null;measuring=true;fps.textContent='—';status.textContent='현재 시점에서 회전하며 측정하는 중입니다.';sync();
    const sample=await model.benchmark(10000);
    if(id!==measurement)return;
    measuring=false;sync();
    if(!sample?.frames){status.textContent='측정이 중단되었습니다.';return;}
    result=sample.fps;
    fps.textContent=sample.fps.toFixed(1);
    status.textContent=sample.seconds.toFixed(1)+'초 동안 '+sample.frames+' 프레임을 표시했습니다.';
  };
  sync();
  return {
    get mode(){return mode;},get quality(){return quality;},
    setMode,close,setHidden,resetMetrics,sync,
    onPerformance(sample){
      liveFps=sample.fps;
      if(!panel.hidden&&result===null)fps.textContent=liveFps>0?liveFps.toFixed(1):'—';
    },
    escape(){
      if(document.body.classList.contains('clean-tour')){setHidden(false,{focus:true});return true;}
      return close({focus:true});
    },
  };
}

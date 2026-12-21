import {groundEL,floorEL} from './levels.js';
import {setupSection} from './section.js';
import {units,areas,unitType,isMirrored,isDaycare} from './data.js';
import {icon} from './icons.js';
import {setupPhoto} from './aerial.js';
import {planSVG} from './plan.js';
import {setupTourControls} from './controls.js';
import {setupRenderControls} from './render-controls.js';

const $=id=>document.getElementById(id);
const all=s=>[...document.querySelectorAll(s)];
const clicked=(id,fn)=>$(id).addEventListener('click',fn);
const compactView=matchMedia('(max-width:790px), (orientation:landscape) and (max-height:470px)');
all('[data-i]').forEach(el=>el.outerHTML=icon(el.dataset.i,el.dataset.size));
const buildings=Object.keys(units).map(Number);
let saved={};
try{saved=JSON.parse(localStorage.getItem('wolam-a3:home'))||{}}catch{}
let [dong,floor,line]=unitType(saved.dong,saved.floor,saved.line)
  ?[saved.dong,saved.floor,saved.line].map(Number):[306,10,1];
let view='home',mode='aerial',type,room='거실',lastPage='home',model=null,version=0;
let representative=false;
let motion=!matchMedia("(prefers-reduced-motion: reduce)").matches,auto=false,night=false,overview=false,fan=false,furniture=true;
let interiorModule, interiorSession, options;
const tour = setupTourControls({
  onOptions(next) {
    if(model && view==='inside' && options?.fridgeFinish!==next.fridgeFinish &&
       Object.keys(next).every(k=>k==='fridgeFinish'||options[k]===next[k])){
      options=next;
      model.setFridgeFinish(next.fridgeFinish);
      if(!overview && room!=='냉장고장')go('냉장고장');
      else drawMini(room);
      return;
    }
    const storageChanged=options?.pantry!==next.pantry;
    const cabinetChanged=options?.fridgeStorage!==next.fridgeStorage || options?.storageOpen!==next.storageOpen;
    options = next;
    if(view==='plan'){drawPlan();return}
    if(model) {
      if(next.merged && room==='침실3'){rebuildInterior('침실2');return}
      if(cabinetChanged && !overview && (next.fridgeStorage || room==="냉장고장")){rebuildInterior("냉장고장");return}
      const visitStorage=storageChanged&&(room.endsWith('팬트리')||(!overview&&next.pantry!=='basic'));
      rebuildInterior(visitStorage?(next.pantry!=='basic'?'복도 팬트리':'현관 팬트리'):null);
    }
  },
  onSun(date, minutes, include, aperture) {
    if (night) setNight(false);
    tour.updateSun(model?.setSun?.(date, minutes, include, aperture));
  },
  onLake() {
    if(overview)overviewUI(false);
    model?.viewLake();
    if(compactView.matches)setMiniClosed(true);
  },
  onRoom(name,lookUp,wall) {
    go(name);
    if(wall)model?.viewWall();
    if(lookUp&&model?.getView&&model.restoreView){
      model.restoreView({...model.getView(),pitch:.38});
    }
  },
});
const renderControls=setupRenderControls({
  onMode(){if(view==='inside'&&model)rebuildInterior();},
  onQuality(value){model?.setQuality?.(value);},
  getMotion:()=>motion,
  onMotion:setMotion,
  getModel:()=>view==='inside'?model:null,
  closeTour:()=>tour.close(),
});
const house=()=>unitType(dong,floor,line);
const number=()=>floor*100+line;
const daycare=()=>isDaycare(dong,floor,line);
const selectedHome=()=>!representative&&!daycare();
const unitName=()=>dong+'동 '+number()+'호';
function selectHomeType(){
  type=house();
  representative=false;
}
let timer;
function toast(text){clearTimeout(timer);$('toast').textContent=text;$('toast').hidden=false;timer=setTimeout(()=>$('toast').hidden=true,3400)}
function describe(el,text){el.title=text;el.setAttribute('aria-label',text)}
function pressed(el,value){el.setAttribute('aria-pressed',value)}
function toggle(el,val){el.classList.toggle('active',val);pressed(el,val)}
function setTool(id,name,active,description){const el=$(id);el.innerHTML=icon(name);pressed(el,active);describe(el,description)}
function closeLists(){
  all('[role=listbox]').forEach(el=>el.hidden=true);
  all('.field button').forEach(el=>el.setAttribute('aria-expanded','false'));
}
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.field'))closeLists()});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'||e.key==='Tab')closeLists();
  if(e.key==='Escape'&&(renderControls.escape()||tour.close({focus:true})))return;
  if(e.key==='Escape'&&document.body.classList.contains('immersive'))toggleFullscreen();
});
function field(id,label,values,selected,format,update,formatOption=format){
  const div=document.createElement('div');div.className='field';
  div.innerHTML='<label id="'+id+'Label" for="'+id+'">'+label+'</label><button type="button" id="'+id+'" aria-haspopup="listbox" aria-expanded="false" aria-controls="'+id+'List" aria-labelledby="'+id+'Label '+id+'">'+format(selected)+icon('chevron-down',18)+'</button><div id="'+id+'List" role="listbox" tabindex="-1" aria-label="'+label+'" hidden></div>';
  const button=div.querySelector('button'),list=div.lastElementChild;
  function select(value){closeLists();update(value);$(id).focus({preventScroll:true})}
  function focus(i){
    const item=list.children[Math.max(0,Math.min(i,values.length-1))];
    item.focus({preventScroll:true});item.scrollIntoView({block:'nearest'});
  }
  for(const value of values){
    const item=document.createElement('div');item.setAttribute('role','option');item.tabIndex=-1;
    item.setAttribute('aria-selected',value===selected);item.textContent=formatOption(value);
    item.onclick=()=>select(value);list.append(item);
  }
  function open(){closeLists();list.hidden=false;button.setAttribute('aria-expanded',true);focus(values.indexOf(selected))}
  button.onclick=()=>list.hidden?open():closeLists();
  button.onkeydown=e=>{if(['ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();open()}};
  list.onkeydown=e=>{
    const i=[...list.children].indexOf(document.activeElement);
    if(e.key==='Escape'){closeLists();button.focus()}
    if(['Enter',' '].includes(e.key)){e.preventDefault();select(values[i])}
    const next={ArrowUp:i-1,ArrowDown:i+1,Home:0,End:values.length-1}[e.key];
    if(next!=null){e.preventDefault();focus(next)}
  };
  $('fields').append(div);
}
let lowerRoad=false;
const initialPlace=()=>['#garden','#drone'].includes(location.hash)?location.hash:'#a3';
const flying=()=>mode==='site'&&initialPlace()==='#drone';
let mapPins=true,flightPins=false;
function siteNotice(){
  if(initialPlace()==='#garden')return '북쪽 기준 월암 A3 배치 · 눈 모양 버튼으로 동 번호를 숨길 수 있습니다.';
  return dong+'동 지반고 '+groundEL(dong)+'m · '+floor+'층 바닥 약 '+floorEL(dong,floor).toFixed(1)+'m · '+(lowerRoad?'서측 도로 66m 가정':'지형 추정');
}
setupSection({selected:()=>view==='inside'&&!selectedHome()?(type.endsWith('2')?301:306):dong,apply(lower){
  lowerRoad=lower;
  if(view==='home')switchMode('site',model?.getPose());
  else if(view==='inside'&&model){
    model.configureTerrain(lower);
    rebuildInterior();
  }
}});
function sync(){
  const floors=Array.from({length:29},(_,i)=>29-i).filter(f=>Object.keys(units[dong]).some(l=>unitType(dong,f,l)));
  floor=floors.includes(floor)?floor:floor>floors[0]?floors[0]:floors.at(-1);
  const lines=Object.keys(units[dong]).map(Number).filter(l=>unitType(dong,floor,l));
  if(!lines.includes(line))line=lines[0];
  selectHomeType();
  if(mode==='site')$('notice').textContent=siteNotice();
  $('fields').replaceChildren();
  field('dong','동 선택',buildings,dong,x=>x+'동',selectDong);
  field('floor','층 선택',floors,floor,x=>x+'층',x=>{floor=x;sync()});
  const hoLabel=x=>floor*100+x+'호';
  field('ho','호수 선택',lines,line,hoLabel,x=>{line=x;sync()},
    x=>hoLabel(x)+' · '+(isDaycare(dong,floor,x)?'가정어린이집':unitType(dong,floor,x)));
  $('type').innerHTML=type+' 타입'+icon('chevron-right',16);
  $('typeInfo').setAttribute('aria-label',unitName()+' '+type+' 타입 평면도 보기');
  $('area').textContent=daycare()?'가정어린이집':'전용 '+areas[type]+'㎡';
  $('finder').querySelector('.go').innerHTML=(daycare()?'타입 보기':'세대 입장')+icon('arrow-right',21);
  buildings.forEach(b=>{const active=b===dong;$('d'+b).classList.toggle('active',active);pressed($('d'+b).firstElementChild,active)});
  try{localStorage.setItem('wolam-a3:home',JSON.stringify({dong,floor,line}))}catch{}
}
function selectDong(b){dong=+b;sync();if(mode==='site'&&view==='home')model?.select(dong)}
buildings.forEach(b=>{
  const pin=document.createElement('div');pin.id='d'+b;pin.className='pin';
  pin.innerHTML='<button aria-label="'+b+'동 선택">'+icon('map-pin',16)+b+'동</button>';
  pin.firstElementChild.onclick=()=>selectDong(b);$('pins').append(pin)
});
function project(points){
  const narrow=innerWidth<791,placed=[];
  const pinW=narrow?(innerWidth<371?43:innerWidth<481?48:58):innerWidth<901?62:innerWidth<1131?74:85;
  const pinH=narrow?30:40;
  points.sort((a,b)=>b.y-a.y);
  for(const p of points){
    const el=$('d'+p.dong);
    el.hidden=!!p.hidden;
    if(el.hidden)continue;
    const x=p.x,y=p.y;
    let stem=narrow?14:25;
    if(narrow&&mode==='aerial'&&[302,303,304].includes(p.dong))stem+=12;
    while(placed.some(q=>Math.abs(x-q.x)<pinW&&Math.abs(y-stem-q.y)<pinH)&&stem<148)stem+=pinH;
    placed.push({x,y:y-stem});
    el.style.left=x+'px';el.style.top=y+'px';el.style.setProperty('--stem',stem+'px');
  }
}
sync();
const aerial=setupPhoto($('aerial'),$('picture'),project);
let activeLoadToken=null;
function stop(keepInterior=false){
  version++;
  if(activeLoadToken)activeLoadToken.cancelled=true;
  if(keepInterior)model?.dispose(true);
  else if(interiorSession){
    interiorSession.dispose();
    interiorSession=null;
  }else model?.dispose();
  model=null;
  $('loading').hidden=true;
}
// Photo-entry perf marks (shared with interior.js via window.__wolamPerf).
function startPerf(name){
  const perf=window.__wolamPerf={marks:{},start:performance.now()};
  perf.marks[name]=0;
  return perf;
}
function perfMark(name){
  const perf=window.__wolamPerf;
  if(perf)perf.marks[name]=Math.round((performance.now()-perf.start)*10)/10;
}
function loadingFrame(){
  if(document.hidden)return Promise.resolve();
  // One rAF is enough for the loading indicator to paint before the
  // synchronous scene build blocks the main thread.
  return new Promise(resolve=>{
    let frame;
    function finish(){
      cancelAnimationFrame(frame);
      clearTimeout(fallback);
      resolve();
    }
    const fallback=setTimeout(finish,100);
    frame=requestAnimationFrame(finish);
  });
}
// Interior loading percentage. Stage values are monotonic: the bar only
// moves forward within one entry, and 100 is set only after the first
// frame has painted (see waitFirstFrame). Site loading hides the percent.
const INTERIOR_STAGES={
  photo:{enter:0,module:10,geometry:30,env:50,lighting:65,world:80,scene:100},
  basic:{enter:0,module:10,geometry:40,world:75,scene:100},
};
const INTERIOR_STAGE_LABELS={
  enter:'실내 모델을 불러오고 있습니다',module:'실내 모델을 불러오고 있습니다',
  geometry:'세대 구조와 가구를 만들고 있습니다',env:'실사화 환경을 준비하고 있습니다',
  lighting:'조명을 준비하고 있습니다',world:'창밖 풍경을 만들고 있습니다',
  scene:'첫 화면을 그리고 있습니다',
};
let loadingPercentValue=-1;
function setLoading(percent,label,reset=false){
  if(reset)loadingPercentValue=-1;
  const value=Math.max(0,Math.min(100,Math.round(percent)));
  if(value<loadingPercentValue)return loadingPercentValue;
  loadingPercentValue=value;
  if(label)$('loadingLabel').textContent=label;
  $('loadingPercent').hidden=false;
  $('loadingPercent').textContent=value+'%';
  const progress=$('loadingProgress');
  progress.hidden=false;
  progress.setAttribute('aria-valuenow',value);
  progress.firstElementChild.style.width=value+'%';
  return value;
}
function hideLoadingPercent(label){
  loadingPercentValue=-1;
  if(label)$('loadingLabel').textContent=label;
  $('loadingPercent').hidden=true;
  $('loadingProgress').hidden=true;
  $('loadingProgress').setAttribute('aria-valuenow',0);
  $('loadingProgress').firstElementChild.style.width='0%';
}
// Resolve after `frames` animation frames have painted (double rAF by
// default), so a percentage update is visible before the next blocking
// build chunk. Hidden documents and pagehide resolve immediately.
const pendingPaints=new Set();
function afterPaint(frames=2){
  if(document.hidden)return Promise.resolve();
  return new Promise(resolve=>{
    let seen=0,frame=0;
    const finish=()=>{cancelAnimationFrame(frame);clearTimeout(fallback);pendingPaints.delete(finish);resolve()};
    const fallback=setTimeout(finish,120);
    const tick=()=>{if(++seen>=frames)finish();else frame=requestAnimationFrame(tick)};
    pendingPaints.add(finish);
    frame=requestAnimationFrame(tick);
  });
}
async function waitFirstFrame(currentModel,isCurrent){
  if(document.hidden)return null;
  const rendered=await currentModel.ready;
  if(!rendered||!isCurrent())return false;
  await afterPaint(2);
  return isCurrent();
}
function sceneFailure(name,error){
  console.error(error);
  $(name).replaceChildren();
  if(name==='site')switchMode('aerial');else navigate('plan');
  toast('3D 화면을 열 수 없습니다. WebGL을 지원하는 브라우저에서 하드웨어 가속을 켜 주세요.');
}
// Interior preload scheduler: warm the interior module graph during idle
// time (or on entry-button intent) so entering the photorealistic page
// does not pay the full download/parse cost on the click. Behavior,
// features and quality are unchanged; wolamBoot dedupes the links.
let interiorPreloadDone=false,interiorPreloadIdle=0,interiorPreloadTimer=0,siteLoads=0;
function cancelInteriorPreload(){
  if(interiorPreloadIdle&&window.cancelIdleCallback)cancelIdleCallback(interiorPreloadIdle);
  interiorPreloadIdle=0;
  clearTimeout(interiorPreloadTimer);interiorPreloadTimer=0;
}
function preloadInterior(force=false){
  if(interiorPreloadDone||interiorModule)return;
  if(!force&&siteLoads>0){scheduleInteriorPreload();return}
  cancelInteriorPreload();
  wolamBoot.preload('interior',force);
  interiorPreloadDone=true;
}
function scheduleInteriorPreload(){
  if(interiorPreloadDone||interiorModule||interiorPreloadIdle||interiorPreloadTimer)return;
  const run=()=>{
    interiorPreloadIdle=0;interiorPreloadTimer=0;
    if(document.hidden||view==='inside')return;
    if(siteLoads>0){scheduleInteriorPreload();return}
    preloadInterior();
  };
  if(window.requestIdleCallback)interiorPreloadIdle=requestIdleCallback(run,{timeout:2000});
  else interiorPreloadTimer=setTimeout(run,250);
}
window.addEventListener('pagehide',()=>{
  cancelInteriorPreload();
  for(const finish of [...pendingPaints])finish();
});
window.addEventListener('pageshow',e=>{
  scheduleInteriorPreload();
  if(e.persisted&&view!=='inside'&&!activeLoadToken)$('loading').hidden=true;
});
async function loadScene(name,init,stages=null){
  const id=++version,loading=$('loading');
  const token={cancelled:false,id};
  activeLoadToken=token;
  const isCurrent=()=>id===version&&!token.cancelled;
  if(name==='interior'&&stages)setLoading(stages.enter,INTERIOR_STAGE_LABELS.enter,true);
  else hideLoadingPercent(name==='site'?'3D 단지를 불러오고 있습니다':'실내 모델을 불러오고 있습니다');
  loading.hidden=false;
  if(name==='interior'){startPerf('enter');preloadInterior(true)}
  else{cancelInteriorPreload();siteLoads++;wolamBoot.preload(name)}
  try{
    const scene=name==='site'?import('./site.js'):import('./interior.js');
    const [mod]=await Promise.all([scene,loadingFrame()]);
    perfMark('module-loaded');
    if(name==='interior'&&stages&&isCurrent()){
      setLoading(stages.module,INTERIOR_STAGE_LABELS.module);
      await afterPaint(2);
    }
    if(isCurrent()){
      mod.configureTerrain(lowerRoad);
      await init(mod,isCurrent,token);
    }
  }catch(error){
    if(isCurrent())sceneFailure(name,error);
  }finally{
    if(activeLoadToken===token)activeLoadToken=null;
    if(name==='site'){siteLoads=Math.max(0,siteLoads-1);scheduleInteriorPreload()}
    if(isCurrent())loading.hidden=true;
  }
}
function setAuto(enabled){
  auto=enabled;
  toggle($('auto'),auto);
  if(mode==='site'&&view==='home')model?.setRotate?.(auto);
}
function pinState(){
  const show=flying()?flightPins:mapPins;
  $('pins').hidden=!show;
  setTool('showPins',show?'eye':'eye-off',show,show?'동 번호 숨기기':'동 번호 표시');
}
function motionState(){
  setTool('motion',motion?'pause':'play',!motion,motion?'보행자와 차량 일시 정지':'보행자와 차량 재생');
}
function setMotion(value){
  motion=value;
  model?.setMotion?.(motion);
  motionState();
  renderControls.sync();
}
function setPlaceUI(){
  const enabled=mode==='site',drone=flying(),top=enabled&&initialPlace()==='#garden';
  $('home').classList.toggle('scenic',top||drone);
  $('home').classList.toggle('flying',drone);
  $('findHome').hidden=!top;
  $('flightHud').hidden=!drone;
  $('notice').hidden=drone;
  $('auto').hidden=drone;
  $('flightGuide').hidden=!drone;
  $('notice').textContent=enabled?siteNotice():'본 조감도는 이해를 돕기 위한 예시로 실제와 다를 수 있습니다.';
  toggle($('topView'),top);
  all('[data-mode]').forEach(el=>toggle(el,el.dataset.mode===(drone?'drone':mode)));
  pinState();motionState();
}
function choosePlace(key){
  if(location.hash!==key)history.replaceState(null,'',key);
  siteLink();
}
clicked('findHome',()=>choosePlace('#a3'));
function switchMode(next,pose){
  stop();mode=next;
  const site=next==='site';
  $('aerial').hidden=site;$('site').hidden=!site;$('orbit-tools').hidden=!site;
  setPlaceUI();setAuto(!!pose?.rotate);
  if(!site){aerial.reset();return}
  loadScene('site',mod=>{
    model=mod.createSite($('site'),{dong,onSelect:selectDong,onProject:project,pose,view:initialPlace(),motion});
  });
}
all('[data-mode]').forEach(el=>el.onclick=()=>{
  const next=el.dataset.mode;
  if(next==='aerial'){
    if(mode==='aerial')return;
    history.replaceState(null,'',location.pathname+location.search);
    switchMode('aerial');
  }else if(!el.classList.contains('active')||initialPlace()==='#garden'){
    choosePlace(next==='drone'?'#drone':'#a3');
  }
});
clicked('motion',()=>{
  setMotion(!motion);
  toast(motion?'보행자와 차량이 움직입니다.':'보행자와 차량의 움직임을 멈췄습니다.');
});
clicked('topView',()=>choosePlace(initialPlace()==='#garden'?'#a3':'#garden'));
clicked('auto',()=>{
  if(initialPlace()==='#garden')choosePlace('#a3');
  setAuto(!auto);
});
clicked('showPins',()=>{
  if(flying())flightPins=!flightPins;else mapPins=!mapPins;
  pinState();
});
function navigate(page,start='거실'){
  if(!['home','plan','inside'].includes(page))page='home';
  if(page==='inside'&&view!=='inside')lastPage=view;
  if(page==='home'||view==='home')selectHomeType();
  stop(view==='inside'&&page==='inside');closeLists();tour.close();renderControls.setHidden(false);renderControls.resetMetrics();view=page;
  all('main>section').forEach(el=>el.hidden=el.id!==page);
  all('[data-nav]').forEach(el=>toggle(el,el.dataset.nav===page));
  if(page==='home'){switchMode(mode)}
  if(page==='plan'){$('minimap').replaceChildren();renderPlan()}
  if(page==='inside'){enter(start)}
}
all('[data-nav]').forEach(el=>el.onclick=()=>{if(el.dataset.nav!==view)navigate(el.dataset.nav)});
document.querySelector('.brand').onclick=e=>{e.preventDefault();history.replaceState(null,'',location.pathname+location.search);mode='aerial';navigate('home')};
clicked('typeInfo',()=>navigate('plan'));
$('finder').onsubmit=e=>{e.preventDefault();navigate(daycare()?'plan':'inside')};
let scale=1,px=0,py=0;
const paper=document.querySelector('.paper');
function movePlan(factor=1){
  scale=Math.max(1,Math.min(4,scale*factor));
  const bound=(n,max)=>Math.max(-max,Math.min(n,max));
  px=bound(px,(scale-1)*paper.clientWidth*.45);py=bound(py,(scale-1)*paper.clientHeight*.48);
  $('planImg').style.transform='translate('+px+'px,'+py+'px) scale('+scale+')';
}
function resetPlan(){scale=1;movePlan()}
const flipped=()=>selectedHome()&&isMirrored(dong,line);
function renderPlan(){
  preloadInterior();
  resetPlan();
  $('types').innerHTML=Object.keys(areas).map(t=>'<button class="'+(t===type?'active':'')+'" aria-pressed="'+(t===type)+'" data-type="'+t+'">'+t+'</button>').join('');
  all('[data-type]').forEach(el=>el.onclick=()=>{
    type=el.dataset.type;
    representative=type!==house();
    renderPlan();
  });
  options=tour.reset(type);
  drawPlan();
}
function drawPlan(){
  $('planImg').innerHTML=planSVG(type,'',{...options,mirrored:flipped()});
  $('planTitle').innerHTML=type+' 타입 <span>전용 '+areas[type]+'㎡</span>';
  const description=selectedHome()?unitName():type==='55A-H'?'주거약자용 대표 세대':'대표 세대';
  $('planDesc').textContent=description+(options.merged?' · 침실 2':' · 침실 3')+' · 욕실 2'+(flipped()?' · 좌우 반전':'');
  $('visit').innerHTML=(selectedHome()?'실내 둘러보기':'대표 세대 둘러보기')+icon('arrow-right',20);
}
let dragging=false,prev;
const touches=new Map();
paper.addEventListener('pointerdown',e=>{dragging=false;prev=e;touches.set(e.pointerId,e)});
paper.addEventListener('pointermove',e=>{
  const p=touches.get(e.pointerId);if(!p)return;
  if(touches.size===2){
    const q=[...touches.values()].find(v=>v!==p);
    const dist=v=>Math.hypot(q.clientX-v.clientX,q.clientY-v.clientY);
    if(dist(p)>0)movePlan(dist(e)/dist(p));dragging=true;
  }else if(scale>1){
    if(Math.hypot(prev.clientX-e.clientX,prev.clientY-e.clientY)>4)dragging=true;
    px+=e.clientX-p.clientX;py+=e.clientY-p.clientY;movePlan();
  }
  touches.set(e.pointerId,e);
});
for(const name of ['pointerup','pointercancel'])window.addEventListener(name,e=>touches.delete(e.pointerId));
paper.addEventListener('wheel',e=>{e.preventDefault();movePlan(Math.exp(-e.deltaY*.0015))},{passive:false});
clicked('visit',()=>navigate('inside'));
for(const id of ['planImg','minimap']){
  function choose(e){
    const name=e.target.closest('[data-room]')?.dataset.room;
    if(!name)return;
    if(view==='plan'){if(!dragging)navigate('inside',name)}
    else go(name);
  }
  clicked(id,choose);
  $(id).onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();dragging=false;choose(e)}};
}
function overviewUI(value){
  overview=value;setTool('overview',overview?'footprints':'box',overview,overview?'실내로 돌아가기':'세대 전체 보기');
  document.querySelector('.tour-note').textContent=value?'드래그로 회전 · 바닥을 눌러 실내로 이동':'드래그로 시선 회전 · 바닥을 누르거나 방향키로 이동';
}
let miniFrame=0, miniName=null;
function drawMini(name){
  // Defer the minimap SVG build off the photo-entry critical path and
  // coalesce rapid room changes into one draw.
  miniName=name;
  if(miniFrame)return;
  const draw=()=>{
    miniFrame=0;
    if(miniName==null)return;
    const target=miniName;miniName=null;
    $('minimap').innerHTML=planSVG(type,target==='냉장고장'?'주방':target,{...options,mirrored:flipped()}).replaceAll('plan-','mini-');
  };
  miniFrame=document.hidden?setTimeout(draw,50):requestAnimationFrame(draw);
}
function activeRoom(name){
  room=name;
  if(overview)overviewUI(false);
  drawMini(name);
  all('[data-place]').forEach(el=>{
    const active=el.dataset.place===name;toggle(el,active);
    if(active)el.scrollIntoView({block:'nearest',inline:'nearest'});
  });
}
function setMiniClosed(closed){
  $('mini').classList.toggle('closed',closed);
  $('collapse').setAttribute('aria-expanded',String(!closed));
}
function go(name){
  if(overview){model?.setOverview(false);overviewUI(false)}
  model?.go(name);if(compactView.matches)setMiniClosed(true);
}
function setNight(value){
  night=value;
  model?.setNight(night);
  setTool('light',night?'sun':'moon',night,night?'낮 조명':'저녁 조명');
}
async function buildInterior(start, previousView, wasOverview=false, hooks=null){
  const selected=selectedHome();
  const sample={'55A1':[306,1001],'55A2':[301,1001],'55A-H':[306,1001],'55B1':[306,1002],'55B2':[301,1003]}[type];
  const photo=renderControls.mode==='photo';
  const container=$('interior');
  interiorSession??=interiorModule.createInteriorSession(container,{photo});
  const settings={
    type,dong:selected?dong:sample[0],floor:selected?floor:10,ho:selected?number():sample[1],
    onRoomChange:activeRoom,mirrored:flipped(),options,motion,photo,lowerRoad,
    quality:renderControls.quality,onPerformance:renderControls.onPerformance,
    initialFurniture:furniture,initialFan:fan,initialNight:night,
    initialSun:tour.getSun(),initialRoom:start
  };
  model=hooks
    ?await interiorModule.createInteriorAsync(container,settings,interiorSession,hooks)
    :interiorModule.createInterior(container,settings,interiorSession);
  if(!model)return null;
  perfMark('built');
  renderControls.sync();
  $('rooms').innerHTML=model.rooms.map(({name})=>{
    const label=name==='발코니'?'세탁실':options.merged&&name==='침실2'?'침실2·3':name;
    return '<button data-place="'+name+'">'+label+'</button>';
  }).join('');
  all('[data-place]').forEach(el=>el.onclick=()=>go(el.dataset.place));
  syncFan();
  tour.updateSun(model.getSun?.());
  if(previousView&&model.restoreView)model.restoreView(previousView);
  activeRoom(room);
  if(wasOverview){
    model.setOverview(true);
    overviewUI(true);
  }
  return model;
}
function rebuildInterior(start){
  const previousView=start?null:model.getView?.();
  const wasOverview=overview;
  model.dispose(true);
  model=null;
  renderControls.resetMetrics();
  buildInterior(start||room,previousView,wasOverview)
    .catch(error=>sceneFailure('interior',error));
}
let openSharedSolar=false;
function enter(start){
  const selected=selectedHome();
  options=tour.reset(type);
  setNight(false);furniture=true;fan=false;overviewUI(false);syncFan();
  setTool('furniture','armchair',false,'가구 숨기기');
  setMiniClosed(compactView.matches);
  $('indoorName').innerHTML=(selected?unitName():'대표 세대')+' <span>'+type+'</span>'+icon('chevron-down',16);
  $('rooms').replaceChildren();$('minimap').replaceChildren();
  $('planImg').replaceChildren();
  const stages=renderControls.mode==='photo'?INTERIOR_STAGES.photo:INTERIOR_STAGES.basic;
  loadScene('interior',async (mod,isCurrent,token)=>{
    interiorModule=mod;
    const built=await buildInterior(start,null,false,{
      token,
      shouldCancel:()=>token.cancelled||!isCurrent(),
      afterPaint:()=>afterPaint(2),
      onStage(stage){
        // 'scene' completes at 100 only after the first frame paints.
        if(stage!=='scene'&&stages[stage]!=null)
          setLoading(stages[stage],INTERIOR_STAGE_LABELS[stage]);
        else if(stage==='scene')
          $('loadingLabel').textContent=INTERIOR_STAGE_LABELS.scene;
      },
    });
    if(!built||!isCurrent())return;
    // Keep the loading indicator until the first frame is on screen;
    // when hidden, rAF does not fire, so do not wait for it.
    const painted=await waitFirstFrame(model,isCurrent);
    if(painted===false&&isCurrent())
      throw new Error('interior first frame failed');
    if(painted&&isCurrent()){
      setLoading(stages.scene,INTERIOR_STAGE_LABELS.scene);
      await afterPaint(2);
    }
    if(openSharedSolar&&isCurrent()){
      openSharedSolar=false;
      $('sunTab').click();
    }
  },stages);
}
clicked('back',()=>navigate(lastPage));
clicked('indoorName',()=>navigate('plan'));
clicked('collapse',()=>setMiniClosed(!$('mini').classList.contains('closed')));
clicked('overview',()=>{overviewUI(!overview);model?.setOverview(overview)});
clicked('light',()=>setNight(!night));
let fanSynced=null;
function syncFan(){
  const installed=options.fanInstalled;
  if(!installed)fan=false;
  const key=`${installed}/${fan}/${Boolean(model)}`;
  if(key===fanSynced)return;
  fanSynced=key;
  $('fan').disabled=!installed;
  model?.setFan(fan);
  setTool('fan','fan',fan,installed?(fan?'실링팬 끄기':'실링팬 켜기'):'거실 옵션에서 실링팬 설치');
}
clicked('fan',()=>{
  if(!model||!options.fanInstalled)return;
  fan=!fan;
  if(fan&&(room!=='거실'||overview))go('거실');
  syncFan();
});
clicked('furniture',()=>{furniture=!furniture;model?.setFurniture(furniture);setTool('furniture','armchair',!furniture,furniture?'가구 숨기기':'가구 표시')});
all('[data-zoom]').forEach(el=>el.onclick=()=>{
  const f=+el.dataset.zoom;
  if(view==='plan')movePlan(f);
  else if(view==='home'&&mode==='aerial')aerial.zoom(f);
  else model?.zoom(view==='inside'?1/f:f);
});
all('[data-reset]').forEach(el=>el.onclick=()=>{
  if(view==='plan')resetPlan();
  else if(view==='home'&&mode==='aerial')aerial.reset();
  else{
    if(view==='home')setAuto(false)
    if(view==='inside'){overviewUI(false);model?.setOverview(false)}
    model?.reset();
  }
});
clicked('guide',()=>{$('help').showModal();$('help').scrollTop=0});
clicked('flightGuide',()=>{$('help').showModal();$('flightHelp').scrollIntoView({block:'center'})});
clicked('close',()=>$('help').close());
clicked('help',e=>{if(e.target===$('help'))$('help').close()});
function fullUI(){
  const on=document.fullscreenElement||document.body.classList.contains('immersive');
  setTool('full',on?'minimize':'maximize',!!on,on?'전체 화면 종료':'전체 화면');
}
async function toggleFullscreen(){
  if(document.body.classList.contains('immersive'))document.body.classList.remove('immersive');
  else if(document.fullscreenElement)await document.exitFullscreen();
  else try{await document.documentElement.requestFullscreen()}catch{document.body.classList.add('immersive')}
  fullUI();
}
document.addEventListener('fullscreenchange',fullUI);
clicked('full',toggleFullscreen);

// Old shared links now land on the A3 overview.
function siteLink(){
  if(wolamBoot.legacySite.includes(location.hash))
    history.replaceState(null,'','#a3');
  if(!wolamBoot.site.includes(location.hash))return;
  if(view==='home'&&mode==='site'&&model?.setView){
    setPlaceUI();setAuto(false);
    model.setView(initialPlace());
    return;
  }
  if(view==='home')switchMode('site');
  else{mode='site';navigate('home')}
}
function sharedLink(){
  const hash=location.hash;
  if(hash!=='#photo'&&hash!=='#sun'){
    openSharedSolar=false;
    siteLink();
    return;
  }
  renderControls.setMode('photo',{persist:false,notify:false});
  if(hash==='#sun'){
    dong=307;floor=15;line=1;sync();
    openSharedSolar=true;
  }
  navigate('inside');
  if(hash==='#sun')tour.setSunState({date:'2026-12-22',minutes:900,include:true,aperture:'front'});
}
delete document.documentElement.dataset.startScene;
sharedLink();
window.addEventListener('hashchange',sharedLink);
if(['#kitchen','#storage','#fridge'].includes(location.hash)){
  navigate('plan');
  if(type!=='55A-H')$('planKitchenOption').value='basic';
  $('planKitchenOption').dispatchEvent(new Event('change'));
  if(location.hash==='#storage' && type!=='55A-H'){
    $('planFridgeStorage').click();
  }
  if(location.hash!=='#kitchen'){
    navigate('inside','냉장고장');
  }
}
for(const el of [...all('[data-nav="inside"]'),$('visit'),$('finder').querySelector('.go')].filter(Boolean)){
  for(const event of ['pointerenter','pointerdown','focusin'])
    el.addEventListener(event,()=>preloadInterior(true),{passive:true});
}
scheduleInteriorPreload();
if(view==='home'&&mode==='aerial')aerial.reset();
for(const query of [compactView,matchMedia('(orientation:landscape)')]){
  query.addEventListener('change',()=>{
    if(view==='inside')setMiniClosed(compactView.matches);
  });
}

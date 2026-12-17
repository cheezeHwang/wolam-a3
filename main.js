import {groundEL,floorEL} from './levels.js';
import {setupSection} from './section.js';
import {units,areas,unitType,isMirrored,isDaycare} from './data.js';
import {icon} from './icons.js';
import {setupPhoto} from './aerial.js';
import {planSVG} from './plan.js';
import {setupTourControls} from './controls.js';

const $=id=>document.getElementById(id);
const all=s=>[...document.querySelectorAll(s)];
const clicked=(id,fn)=>$(id).addEventListener('click',fn);
all('[data-i]').forEach(el=>el.outerHTML=icon(el.dataset.i,el.dataset.size));
const buildings=Object.keys(units).map(Number);
let saved={};
try{saved=JSON.parse(localStorage.getItem('wolam-a3:home'))||{}}catch{}
let [dong,floor,line]=unitType(saved.dong,saved.floor,saved.line)
  ?[saved.dong,saved.floor,saved.line].map(Number):[306,10,1];
let view='home',mode='aerial',type,room='거실',lastPage='home',model=null,version=0;
let representative=false;
let engine=true,isTop=false,auto=false,night=false,overview=false,fan=false,furniture=true;
let interiorFactory, options;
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
      if(cabinetChanged && !overview && (next.fridgeStorage || room==="냉장고장")){rebuildInterior("냉장고장");return}
      const visitStorage=storageChanged&&(room.endsWith('팬트리')||(!overview&&next.pantry!=='basic'));
      rebuildInterior(visitStorage?(next.pantry!=='basic'?'복도 팬트리':'현관 팬트리'):null);
    }
  },
  onSun(date, minutes, include) {
    if (night) setNight(false);
    tour.updateSun(model?.setSun?.(date, minutes, include));
  },
  onLake() {
    if(overview)overviewUI(false);
    model?.viewLake();
    if(innerWidth<=790)$('mini').classList.add('closed');
  },
  onRoom(name,lookUp,wall) {
    go(name);
    if(wall)model?.viewWall();
    if(lookUp&&model?.getView&&model.restoreView){
      model.restoreView({...model.getView(),pitch:.38});
    }
  },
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
  if(e.key==='Escape'&&tour.close({focus:true}))return;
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
const placeNotes={
  '#district':'LH 공사계획평면도 C-E-001 기준 · 주변 건물의 위치와 외관은 예시입니다.',
  '#market':'상업 1·2 · 근린생활 3 · 하천 1과 근린공원 2  |  점포 외관과 수위는 추정입니다.',
  '#gate':'동측 주출입구 · 문주 지반 55.95 m · 경사로 입구 55.80 m',
  '#north-stair':'북측 부출입구 · 경비실 바닥 63.55 m · 외부계단 2로 상부와 연결',
  '#podium':'306동 · 주민공동시설 3 상부 소방도로 69 m · 어린이집 쪽 보행로 64 m',
  '#decks':'어린이집 · 하부 주민공동시설 · 유아놀이터와 중앙광장',
  '#cafe':'307동과 308동 사이 · 주민카페 연결부 아래 외부계단 3',
  '#fire':'303동 앞 소방차 전용구역 · 소방차는 크기 비교용 예시입니다.',
  '#south':'동측 교차로에서 B2 남쪽까지 도로 높이 55.76 m를 가정했습니다.',
  '#b2':'월암 디에트르 레이크파크 · B2 7개 동 703세대 · 배치도 기준 추정',
  '#garden':'북쪽 기준 A3 배치 · 눈 모양 버튼으로 동 번호를 숨길 수 있습니다.'
};
const sceneViews=Array.from($('siteView').options,o=>o.value);
const initialPlace=()=>sceneViews.includes(location.hash)?location.hash:'#a3';
function siteNotice(){
  if(mode==='site'&&placeNotes[initialPlace()])return placeNotes[initialPlace()];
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
function project(points,landmarks=[]){
  const placeOnly=landmarks.length>0;
  for(const el of all('#pins .pin'))el.hidden=placeOnly;
  const old=all('#pins .place');
  if(old.length!==landmarks.length){
    old.forEach(n=>n.remove());
    for(const {label,key,kind} of landmarks){
      const el=document.createElement(key?'button':'span');
      el.className='place '+(kind||'');el.textContent=label;
      if(key)el.onclick=()=>choosePlace(key);
      $('pins').append(el);
    }
  }
  if(placeOnly){
    const used=[];
    all('#pins .place').forEach((el,i)=>{
      const {x,y}=landmarks[i],w=innerWidth<791?67:91;
      el.hidden=used.some(([a,b])=>Math.abs(x-a)<w&&Math.abs(y-b)<38);
      if(!el.hidden)used.push([x,y]);
      el.style.left=x+'px';el.style.top=y+'px';
    });
    return;
  }
  const narrow=innerWidth<791,placed=[];
  const pinW=narrow?(innerWidth<371?43:innerWidth<481?48:58):innerWidth<901?62:innerWidth<1131?74:85;
  const pinH=narrow?30:40;
  points.sort((a,b)=>b.y-a.y);
  for(const p of points){
    const el=$('d'+p.dong);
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
function stop(){version++;model?.dispose();model=null;$('loading').hidden=true}
async function loadScene(name,init){
  const id=++version;$("loading").hidden=false;
  try{
    const mod=name==='site'?await import('./site.js'):await import('./interior.js');
    if(id===version){mod.configureTerrain(lowerRoad);init(mod)}
  }catch(error){
    console.error(error);
    $(name).replaceChildren();
    if(id===version){
      if(name==='site')switchMode('aerial');else navigate('plan');
      toast('3D 화면을 열 수 없습니다. WebGL을 지원하는 브라우저에서 하드웨어 가속을 켜 주세요.');
    }
  }finally{if(id===version)$('loading').hidden=true}
}
function orbitState(top,rotate){
  isTop=top;auto=rotate;toggle($('topView'),top);toggle($('auto'),auto);
}
function setPlaceUI(enabled){
  const key=initialPlace(),scenic=enabled&&!!placeNotes[key];
  $('siteView').hidden=!enabled;$('siteView').value=key;
  $('home').classList.toggle('scenic',scenic);$('findHome').hidden=!scenic;
  $('notice').textContent=enabled?siteNotice():'본 조감도는 이해를 돕기 위한 예시로 실제와 다를 수 있습니다.';
}
function choosePlace(key){
  if(location.hash===key)siteLink();
  else location.hash=key;
}
$('siteView').onchange=e=>choosePlace(e.target.value);
clicked('findHome',()=>choosePlace('#a3'));
function switchMode(next,pose){
  stop();mode=next;
  const site=next==='site';
  $('aerial').hidden=site;$('site').hidden=!site;$('orbit-tools').hidden=!site;
  setPlaceUI(site);
  all('[data-mode]').forEach(el=>toggle(el,el.dataset.mode===mode));
  if(!site){aerial.reset();return}
  if(!pose)orbitState(location.hash==='#garden',false);
  loadScene('site',mod=>{model=mod.createSite($('site'),{dong,onSelect:selectDong,onProject:project,pose,engine})});
}
all('[data-mode]').forEach(el=>el.onclick=()=>{if(mode!==el.dataset.mode)switchMode(el.dataset.mode)});
clicked('engine',()=>{
  engine=!engine;
  toggle($('engine'),engine);
  model?.setEngine(engine);
  if(engine)toast('303동 앞에 예시 소방차를 표시했습니다.');
});
clicked('topView',()=>{orbitState(!isTop,false);model?.setRotate(false);model?.setTop(isTop)});
clicked('auto',()=>{if(isTop)model?.setTop(false);orbitState(false,!auto);model?.setRotate(auto)});
clicked('showPins',()=>{
  $('pins').hidden=!$('pins').hidden;
  setTool('showPins',$('pins').hidden?'eye-off':'eye',!$('pins').hidden,$('pins').hidden?'동 번호 표시':'동 번호 숨기기');
});
function navigate(page,start='거실'){
  if(!['home','plan','inside'].includes(page))page='home';
  if(page==='inside'&&view!=='inside')lastPage=view;
  if(page==='home'||view==='home')selectHomeType();
  stop();closeLists();tour.close();view=page;
  all('main>section').forEach(el=>el.hidden=el.id!==page);
  all('[data-nav]').forEach(el=>toggle(el,el.dataset.nav===page));
  if(page==='home'){switchMode(mode)}
  if(page==='plan'){$('minimap').replaceChildren();renderPlan()}
  if(page==='inside'){enter(start)}
}
all('[data-nav]').forEach(el=>el.onclick=()=>{if(el.dataset.nav!==view)navigate(el.dataset.nav)});
document.querySelector('.brand').onclick=e=>{e.preventDefault();mode='aerial';navigate('home')};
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
function drawMini(name){
  $('minimap').innerHTML=planSVG(type,name==='냉장고장'?'주방':name,{...options,mirrored:flipped()}).replaceAll('plan-','mini-');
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
function go(name){
  if(overview){model?.setOverview(false);overviewUI(false)}
  model?.go(name);if(innerWidth<=790)$('mini').classList.add('closed');
}
function setNight(value){
  night=value;
  model?.setNight(night);
  setTool('light',night?'sun':'moon',night,night?'낮 조명':'저녁 조명');
}
function buildInterior(start, previousView, wasOverview=false){
  const selected=selectedHome();
  const sample={'55A1':[306,1001],'55A2':[301,1001],'55A-H':[306,1001],'55B1':[306,1002],'55B2':[301,1003]}[type];
  model=interiorFactory($('interior'),{type,dong:selected?dong:sample[0],floor:selected?floor:10,ho:selected?number():sample[1],onRoomChange:activeRoom,mirrored:flipped(),options});
  $('rooms').innerHTML=model.rooms.map(({name})=>'<button data-place="'+name+'">'+(name==='발코니'?'세탁실':name)+'</button>').join('');
  all('[data-place]').forEach(el=>el.onclick=()=>go(el.dataset.place));
  model.setFurniture(furniture);
  syncFan();
  tour.updateSun(model.setSun?.(...tour.getSun()));
  model.setNight(night);
  if(previousView&&model.restoreView)model.restoreView(previousView);
  else model.go(start,true);
  if(wasOverview){
    model.setOverview(true);
    overviewUI(true);
  }
}
function rebuildInterior(start){
  const previousView=start?null:model.getView?.();
  const wasOverview=overview;
  model.dispose();
  buildInterior(start||room,previousView,wasOverview);
}
function enter(start){
  const selected=selectedHome();
  options=tour.reset(type);
  setNight(false);furniture=true;fan=false;overviewUI(false);syncFan();
  setTool('furniture','armchair',false,'가구 숨기기');
  $('mini').classList.toggle('closed',innerWidth<=790);
  $('indoorName').innerHTML=(selected?unitName():'대표 세대')+' <span>'+type+'</span>'+icon('chevron-down',16);
  $('rooms').replaceChildren();$('minimap').replaceChildren();
  $('planImg').replaceChildren();
  loadScene('interior',mod=>{
    interiorFactory=mod.createInterior;
    buildInterior(start);
  });
}
clicked('back',()=>navigate(lastPage));
clicked('indoorName',()=>navigate('plan'));
clicked('collapse',()=>$('mini').classList.toggle('closed'));
clicked('overview',()=>{overviewUI(!overview);model?.setOverview(overview)});
clicked('light',()=>setNight(!night));
function syncFan(){
  const installed=options.fanInstalled;
  if(!installed)fan=false;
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
    if(view==='home'){orbitState(location.hash==='#garden',false);model?.setRotate(false)}
    if(view==='inside'){overviewUI(false);model?.setOverview(false)}
    model?.reset();
  }
});
clicked('guide',()=>$('help').showModal());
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

// Allow links between different viewpoints in the same tab.
function siteLink(){
  if(!sceneViews.includes(location.hash))return;
  if(view==='home'&&mode==='site'&&model?.setView){
    setPlaceUI(true);
    orbitState(location.hash==='#garden',false);
    model.setView(location.hash);
    return;
  }
  if(view==='home')switchMode('site');
  else{mode='site';navigate('home')}
}
siteLink();
window.addEventListener('hashchange',siteLink);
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
// Keep the narrow portrait view clear after rotating a device or resizing a preview.
matchMedia('(max-width:790px)').addEventListener('change',e=>{
  if(e.matches && view==='inside')$('mini').classList.add('closed');
});

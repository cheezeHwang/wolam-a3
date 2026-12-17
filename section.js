import {frontages,groundEL,roadX,roadHeight,gradedY,datum,wx,wz,northZ,eastX,northHeight,eastHeight,entranceEL,southRoadEnd} from './levels.js';

// Schematic cuts follow the same directional x/z transects as the terrain mesh.
// For the inner 308 building the eastward line crosses the outer residential row.
const eastRows={301:864,302:710,303:552,308:677};
const westEnd={305:130,306:190,307:203};
const routes={
  south:{axis:[957,(957+southRoadEnd)/2,southRoadEnd],at:eastHeight,labels:['주출입구','디에트르 동측','남측 연장부'],
    summary:'주출입구에서 디에트르 남쪽까지 도로를 따라 약 320m를 평탄하게 연결했습니다.',
    basis:'실선은 3D 모델에 적용한 표고 55.76m입니다. 점선은 LH 공사계획평면도의 주요 계획고를 이어 그렸습니다. 디에트르 주출입구 부근에서 모델이 계획고 54.40m보다 1.36m 높습니다.'},
  entrance:{axis:[0,57,105],at:t=>entranceEL(686-t),labels:['동측 교차로','문주','경사로 입구'],
    summary:'도로에서 문주까지 높이 차이는 약 19cm입니다.',
    basis:'구조도 437~439쪽의 문주 지반은 55.95m입니다. 345쪽 경사로는 55.80m에서 약 4.4m 평탄하게 이어지다가 지하 2층 바닥 59.00m까지 올라갑니다. 상부 보행면은 64m입니다.'},
  north:{axis:[6,346,720],at:northHeight,labels:['덕영대로','부출입구 인근','북동 교차로'],
    summary:'북측 도로는 동쪽으로 약 10.9m 낮아집니다.',
    basis:'부출입구 인근 도로 계획고는 64.13m입니다. 진입부 지반은 64.00m이며 인근 외부계단 2가 69.00m 지반까지 이어집니다(구조도 348·457~458쪽).'},
  east:{axis:[390,598,957],at:eastHeight,labels:['북동 교차로','중간 교차로','주출입구 인근'],
    summary:'동측 도로는 남쪽으로 약 3.4m 낮아집니다.',
    basis:'남쪽 교차로 계획고는 55.76m입니다. 동측 문주 지반은 55.95m입니다. ‘동측 문주’를 누르면 경사로 입구까지의 단면을 볼 수 있습니다.'}
};
function profile(dong,lower){
  if(frontages[dong]){
    const z=frontages[dong],x=roadX(z);
    return {name:'덕영대로',road:roadHeight(z,lower),at:t=>[x+(westEnd[dong]-x)*t,z],width:33/(westEnd[dong]-x),
      note:lower?'서측 도로만 66m로 낮춘 비교용 가정입니다.':'도로는 LH 계획고 사이를 보간하고 서측 녹지는 2020년 등고선과 원형보전 경계를 바탕으로 추정했습니다.'};
  }
  if(dong===304){
    const x=418,z=northZ(x);
    return {name:'북측 도로',road:northHeight(x),at:t=>[x,z+(424-z)*t],width:29/(424-z),
      note:'북측 부출입구와 북동 교차로 사이에서 304동 방향으로 자른 단면입니다.'};
  }
  const z=eastRows[dong],x=eastX(z),end=dong===308?345:dong===301?577:587;
  return {name:'동측 도로',road:eastHeight(z),at:t=>[x+(end-x)*t,z],width:29/(x-end),
    note:dong===308?'308동은 단지 안쪽에 있습니다. 동측 도로에서 302동 부근을 지나 308동까지의 지형을 표시합니다.':'동측 도로에서 '+dong+'동 쪽으로 자른 단면입니다. 도로 높이는 인근 교차로 계획고 사이를 보간했습니다.'};
}
const pairs={
  pair306:[306,304,243,427,418,424,'주민공동시설','306동 앞 소방도로는 하부 주민공동시설 3의 지붕 위에 있습니다. 어린이집과 304동 쪽 통로는 아래쪽 64m 지반에 있습니다. 구조도 323·324·397~399쪽을 참고했습니다.'],
  pair307:[307,308,241,581,345,677,'주민카페 부근','307동 하부 보육센터 주변에 68.5m 지반이 있습니다(408쪽). 주민카페 연결부 아래 외부계단 3의 높이는 3.5m입니다(459쪽). 하단을 64m, 상단을 67.5m로 가정했습니다.']
};
const label=(x,y,s,size=14)=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" text-anchor="middle" fill="#21493f" font-weight="650">'+s+'</text>';
export function setupSection({selected,apply}){
  const $=id=>document.getElementById(id),dialog=$('sectionDialog'),buttons=dialog.querySelectorAll('[data-front]');
  let key,lower=false,active=false;
  function draw(){
    const route=routes[key],dong=Number(key),west=!!frontages[dong];
    for(const b of buttons)b.setAttribute('aria-pressed',b.dataset.front===key);
    $('westAssumption').hidden=!west;
    const pair=pairs[key],p=route||pair?null:profile(dong,lower);
    const points=Array.from({length:361},(_,i)=>{
      if(route)return route.at(route.axis[0]+(route.axis[2]-route.axis[0])*i/360);
      const t=i/360;
      const [x,z]=pair?[pair[2]+(pair[4]-pair[2])*t,pair[3]+(pair[5]-pair[3])*t]:p.at(t);
      return gradedY(wx(x),wz(z),0,lower)+datum;
    });
    const hi=Math.max(...points),lo=Math.min(...points),y=h=>37+(hi-h)*Math.min(10,81/Math.max(1,hi-lo));
    const path=points.map((h,i)=>(i?'L':'M')+i+' '+y(h).toFixed(2)).join('');
    let marks='',caption='',summary='';
    if(pair){
      const [a,b,,,,,name,note]=pair;
      marks=label(43,y(points[0])-13,points[0].toFixed(2)+' m')+
        label(317,y(points[360])-13,points[360].toFixed(2)+' m')+
        label(43,158,a+'동')+label(180,158,name,13)+label(317,158,b+'동');
      summary=a+'동과 '+b+'동의 모델 기준 지반 차이는 5m입니다.';
      caption=note;
    }else if(route){
      marks='<path d="'+path+'" stroke="#506466" stroke-width="6" fill="none"/><path d="'+path+'" stroke="#fff" stroke-dasharray="7 6" fill="none"/>';
      route.axis.forEach((u,i)=>{
        const x=360*(u-route.axis[0])/(route.axis[2]-route.axis[0]),h=route.at(u),cx=[43,x,313][i];
        marks+=label(cx,y(h)-14,h.toFixed(2)+' m')+label(cx,158,route.labels[i],13);
        marks+='<circle cx="'+Math.max(5,Math.min(355,x))+'" cy="'+y(h)+'" r="4" fill="#115f51" stroke="#fff"/>';
      });
      if(key==='south'){
        // Approximate stations of the FH callouts along the curved C-E-001
        // centreline. Stop at the last callout instead of extrapolating.
        const control=[[0,55.76],[135,54.40],[217,54.26],[286,55.36]];
        const sx=d=>360*d/322.32;
        const guide=control.map(([d,h],i)=>(i?'L':'M')+sx(d)+' '+y(h)).join('');
        marks+='<path d="'+guide+'" stroke="#9c511f" stroke-width="2" stroke-dasharray="5 3" fill="none"/>';
        for(const [d,h] of control.slice(1)){
          marks+='<circle cx="'+sx(d)+'" cy="'+y(h)+'" r="3.5" fill="#9c511f"/>';
          marks+=label(sx(d),y(h)+22,h.toFixed(2)+' m',12);
        }
        marks+='<path d="M71 109h28" stroke="#9c511f" stroke-width="2" stroke-dasharray="5 3"/>'+label(186,114,'LH 계획고 보간값',13);
      }
      summary=route.summary;caption=route.basis;
    }else{
      const ground=groundEL(dong),diff=p.road-ground,asphalt=360*p.width;
      marks='<path d="M0 '+y(p.road)+'h'+asphalt+'" stroke="#55646a" stroke-width="6"/><path d="M0 '+y(p.road)+'h'+asphalt+'" stroke="#fff" stroke-dasharray="8 5"/>';
      marks+=label(42,y(p.road)-13,p.road.toFixed(1)+' m')+label(320,y(ground)-13,ground+' m')+
        label(43,158,p.name)+label(317,158,dong+'동')+label(178,158,west?'서측 녹지':dong===308?'단지 내부':'단지 경계',13);
      if(west&&dong!==305)marks+=label(points.indexOf(hi),y(hi)-13,'약 '+Math.round(hi)+' m');
      summary=p.name+'가 '+dong+'동 지반보다 약 '+Math.abs(diff).toFixed(1)+'m '+(diff>0?'높습니다.':'낮습니다.');
      caption=p.note;
    }
    $('profileGraph').innerHTML='<path d="'+path+' V133 H0 Z" fill="#cfe2ce"/><path d="'+path+'" stroke="#52836b" fill="none" stroke-width="2.6"/>'+marks;
    $('profileGraph').setAttribute('aria-label',summary);
    $('profileSummary').textContent=summary;
    $('profileBasis').textContent=caption;
    $('applyRoad').textContent=lower===active?'닫기':(lower?'서측 도로 66m 가정 적용':'LH 도로 계획고 적용');
  }
  function open(){
    key=({ '#south':'south','#podium':'pair306','#b2':'south', '#fire':'303', '#gate':'entrance', '#decks':'pair306', '#cafe':'pair307', '#north-stair':'north', '#east':'east', '#north':'north' })[location.hash]||String(selected()||306);lower=active;$('roadMode').value=active?'lower':'plan';
    draw();dialog.showModal();dialog.scrollTop=0;
  }
  for(const b of buttons)b.onclick=()=>{key=b.dataset.front;draw()};
  $('roadMode').onchange=()=>{lower=$('roadMode').value==='lower';draw()};
  $('sectionButton').onclick=$('sunSection').onclick=open;
  $('sectionClose').onclick=()=>dialog.close();
  dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
  $('applyRoad').onclick=()=>{
    const changed=active!==lower;active=lower;dialog.close();
    $('sectionButton').textContent=lower?'서측 66m 가정':'도로 단면';
    $('sunSection').textContent=lower?'서측 도로 66m 가정 · 단면 보기 ›':'LH 도로 계획고 · 단면 보기 ›';
    if(changed)apply(lower);
  };
}

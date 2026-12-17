import {frontages,groundEL,roadX,roadHeight,formationEL,gradedY,datum,wx,wz} from './levels.js';

// A schematic cross section through each tower's representative plan row.
// Sample the terrain function, including the same lower-road comparison as the renderer.
export function setupSection({selected,apply}){
  const $=id=>document.getElementById(id);
  const dialog=$('sectionDialog');
  const options=dialog.querySelectorAll('[data-front]');
  let dong,lower=false;
  function draw(){
    const z=frontages[dong], road=roadHeight(z,lower), ground=groundEL(dong);
    const x0=roadX(z),end={305:113,306:167,307:202}[dong];
    const y=el=>28+(74-el)*9;
    const path=Array.from({length:361},(_,i)=>{
      const el=gradedY(wx(x0+(end-x0)*i/360),wz(z),0,lower)+datum;
      return (i?'L':'M')+i+' '+y(el).toFixed(2);
    }).join('');
    const asphalt=33*360/(end-x0);
    $('profileGraph').innerHTML=`
      <path d="${path} V142 H0 Z" fill="#cfe2ce"/>
      <path d="${path}" stroke="#578061" fill="none" stroke-width="2.5"/>
      <path d="M0 ${y(road)}h${asphalt}" stroke="#55646a" stroke-width="6"/>
      <path d="M0 ${y(road)}h${asphalt}" stroke="#fff" stroke-width="1.2" stroke-dasharray="8 5"/>
      <path d="M0 ${y(ground)}H360" stroke="#397568" stroke-dasharray="3 4" opacity=".6"/>
      <g text-anchor="middle" font-size="14" font-weight="700" fill="#244b43">
        <text x="40" y="${y(road)-12}">${road.toFixed(1)} m</text>
        <text x="322" y="${y(ground)-12}">${ground} m</text>
        <text x="202" y="135">${formationEL(z).toFixed(1)} m</text>
        <text x="40" y="165">덕영대로</text><text x="202" y="165">녹지 안쪽</text><text x="322" y="165">${dong}동</text>
      </g>`;
    $('profileSummary').textContent='덕영대로가 '+dong+'동 지반보다 약 '+Math.abs(road-ground).toFixed(1)+'m '+(road>ground?'높습니다.':'낮습니다.');
    $('profileBasis').textContent=lower?'비교용 가정입니다. 서측 도로를 66m로 낮추고 녹지와 연결합니다.':'LH 계획고 사이를 보간했습니다. 녹지 안쪽은 조성 단계의 높이로, 준공 시 달라질 수 있습니다.';
    for(const el of options)el.setAttribute('aria-pressed',Number(el.dataset.front)===dong);
  }
  function open(){
    dong=frontages[selected()]?selected():306;
    lower=$('roadMode').value==='lower';
    draw();dialog.showModal();
  }
  for(const el of options)el.onclick=()=>{dong=Number(el.dataset.front);draw()};
  $('roadMode').onchange=()=>{lower=$('roadMode').value==='lower';draw()};
  $('sectionButton').onclick=$('sunSection').onclick=open;
  $('sectionClose').onclick=()=>dialog.close();
  dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
  let active=false;
  dialog.onclose=()=>{$('roadMode').value=active?'lower':'plan'};
  $('applyRoad').onclick=()=>{
    const changed=active!==lower;
    active=lower;
    dialog.close();
    $('sectionButton').textContent=lower?'도로 66m 가정':'도로 단면';
    $('sunSection').textContent=lower?'덕영대로 66m 가정 · 변경 ›':'덕영대로 LH 계획고 · 단면 보기 ›';
    if(changed)apply(lower);
  };
}

import {finishes} from './fridge-finish.js';
import {pantryLayout} from './pantry.js';
const preference='wolam-a3:fridgeFinish';
let fridgeFinish='ivory';
try{
  const saved=localStorage.getItem(preference);
  if(Object.hasOwn(finishes,saved))fridgeFinish=saved;
}catch{}
const initialDate = new Date(Date.now()+9*3600000).toISOString().slice(0,10);
const initialMinutes = 12 * 60;

function preset(type, display) {
  const exhibitionLighting = display;
  display = display && type !== '55A-H';
  return {
    kitchen: display ? 'upgrade' : 'basic',
    island: display,
    fridgeFinish,
    fridgeStorage: false,
    storageOpen: false,
    wardrobe: display ? 'vanity' : 'none',
    dishwasher: display,
    wideTile: display,
    entryDoor: display,
    dressing: display,
    builtIn: display,
    merged: false,
    pantry: 'basic',
    lighting: exhibitionLighting ? 'indirect' : 'direct',
    fanInstalled: exhibitionLighting,
  };
}

export function setupTourControls({onOptions, onSun, onLake, onRoom}) {
  const $ = id => document.getElementById(id);
  const root = $('tourControls');
  const panels = ['sun', 'options'];
  const roomLinks = [...root.querySelectorAll('[data-option-room]')];
  const foyerPantryLink = roomLinks.find(link=>link.dataset.optionRoom==='현관 팬트리');
  for (const link of roomLinks) {
    link.addEventListener('click', () => {
      close({focus: true});
      onRoom(link.dataset.optionRoom, link.hasAttribute('data-look-up'), link.hasAttribute('data-wall'));
    });
  }
  $('planPantry').innerHTML=$('pantryOption').innerHTML;
  $('planPantry').addEventListener('change',()=>{
    applyOptions({...options,pantry:$('planPantry').value});
  });
  const planKitchen = $('planKitchenOption');
  const planIsland = $('planIslandOption');
  const planFridgeStorage = $('planFridgeStorage');
  planKitchen.innerHTML = $('kitchenOption').innerHTML;
  planKitchen.addEventListener('change', () => applyOptions({...options, kitchen: planKitchen.value}));
  planIsland.addEventListener('change', () => applyOptions({...options, island: planIsland.checked}));
  planFridgeStorage.addEventListener('change', () => applyOptions({...options, fridgeStorage: planFridgeStorage.checked}));
  const colorSelect=$('fridgeColorOption');
  for (const [id,{name}] of Object.entries(finishes))colorSelect.add(new Option(name,id));
  colorSelect.value=fridgeFinish;
  colorSelect.addEventListener('change',()=>{
    fridgeFinish=colorSelect.value;
    try{localStorage.setItem(preference,fridgeFinish)}catch{}
    applyOptions({...options,fridgeFinish});
  });
  const inputs = [...root.querySelectorAll('[data-option]')];
  let type, options, opened;
  let date = initialDate, minutes = initialMinutes, include = true;

  function close({focus = false} = {}) {
    if (!opened) return false;
    $(opened + 'Panel').hidden = true;
    const tab = $(opened + 'Tab');
    tab.setAttribute('aria-expanded', 'false');
    if (focus) tab.focus({preventScroll: true});
    opened = null;
    return true;
  }

  for (const name of panels) {
    const tab = $(name + 'Tab');
    const panel = $(name + 'Panel');
    tab.addEventListener('click', () => {
      if (opened === name) {
        close();
        return;
      }
      close();
      opened = name;
      panel.hidden = false;
      tab.setAttribute('aria-expanded', 'true');
      panel.querySelector('.tour-close').focus({preventScroll: true});
    });
    panel.querySelector('.tour-close').addEventListener('click', () => close({focus: true}));
  }
  document.addEventListener('pointerdown', event => {
    if (!root.contains(event.target)) close();
  });

  function syncSun() {
    $('includeB2').checked=include;
    $('sunDate').value = date;
    const slider = $('sunTime');
    slider.value = minutes;
    slider.style.setProperty('--sun-progress', (100 * minutes / Number(slider.max)) + '%');
    const pad = value => String(value).padStart(2, '0');
    $('sunClock').textContent = pad(Math.floor(minutes / 60)) + ':' + pad(minutes % 60);
    slider.setAttribute('aria-valuetext', Math.floor(minutes / 60) + '시 ' + minutes % 60 + '분');
  }

  function applySun() {
    syncSun();
    onSun(date, minutes, include);
  }

  $('sunDate').addEventListener('change', event => {
    if (event.target.validity.valid) date = event.target.value;
    applySun();
  });
  $('sunTime').addEventListener('input', event => {
    minutes = Number(event.target.value);
    applySun();
  });
  $('includeB2').addEventListener('change', event=>{
    include=event.target.checked;
    applySun();
  });
  $('lakeJump').addEventListener('click',()=>{
    close({focus:true});
    onLake();
  });
  $('sunReset').addEventListener('click', () => {
    include=true;
    date = initialDate;
    minutes = initialMinutes;
    applySun();
  });

  const degrees = value => Math.round(value) + '°';
  const plot=$('dailyCurve');
  plot.addEventListener('click',event=>{
    const r=plot.getBoundingClientRect();
    minutes=Math.max(0,Math.min(143,Math.floor(144*(event.clientX-r.left)/r.width)))*10;
    applySun();
  });
  let lastCurve;
  function updateSun(readout) {
    if(readout?.curve&&lastCurve!==readout.curve){
      lastCurve=readout.curve;
      const segments=lastCurve.map((v,i)=>`L${i} ${100-v}h1`).join('');
      plot.innerHTML=`<svg viewBox="0 0 144 100" preserveAspectRatio="none" aria-hidden="true"><path d="M0 100${segments}H144V100Z" fill="#eab75b"/><path d="M36 0V100M72 0V100M108 0V100" stroke="#536c60" stroke-opacity=".26" stroke-width=".48" stroke-dasharray="5 5"/></svg>`;
    }
    plot.style.setProperty('--now',Math.min(99.8,minutes/14.4)+'%');
    $('sunAltitude').textContent = readout ? degrees(readout.altitude) : '—';
    $('sunPercent').textContent = readout ? Math.round(readout.percent) + '%' : '—';
    const duration=Math.round((readout?.hours||0)*60);
    $('sunHours').textContent=readout?Math.floor(duration/60)+'시간'+(duration%60?' '+duration%60+'분':''):'—';
    $('lakeStatus').textContent=readout?.sight?.status||'—';
    const delta=Math.round(readout?.withoutB2-readout?.withB2);
    const loss=n=>n?'−'+n:'0';
    $('b2Delta').textContent=readout?.sight?
      '반영 시 현재 직사광 '+loss(delta)+'%p · 하루 일조 '+loss(readout.lostMinutes)+'분':'—';
    const levels=$('sunLevels');
    levels.hidden=!Number.isFinite(readout?.groundEL);
    if(!levels.hidden)levels.textContent='기준 지반고 '+readout.groundEL+'m · 이 층 바닥 약 '+readout.floorEL.toFixed(1)+'m';
    const direction = $('sunDirection');
    direction.hidden = !readout;
    if (readout) {
      const azimuth = (readout.azimuth + 360) % 360;
      const bearing = (readout.bearing + 360) % 360;
      direction.textContent = '태양 방위 ' + degrees(azimuth) + ' · 거실 창 방향 ' + degrees(bearing) + ' (북 0°)';
    }
  }

  function syncOptions() {
    const fixed = type === '55A-H';
    const isA = type.startsWith('55A');
    $('optionFields').hidden = fixed;
    $('optionRooms').hidden = fixed;
    const p=pantryLayout(!isA,options.pantry,fixed);
    const mm=n=>Math.round(n*1000).toLocaleString('ko-KR');
    $('planStorage').hidden=!isA||fixed;
    $('planPantry').value=options.pantry;
    $('corridorLink').hidden=!p.corridor;
    foyerPantryLink.hidden=p.large;
    const size=q=>mm(q.right-q.left)+' × '+mm(q.rear-q.front);
    $('entrySize').textContent='현관 '+mm(p.foyer.span)+' × '+mm(p.foyer.doorZ-p.hall)+' mm · 디딤판 포함'+
      '\n신발장 '+mm(p.foyer.shoeWidth)+' × '+mm(p.foyer.shoeDepth)+' mm'+(p.extraShoe?' · 맞은편 신발장 추가':'')+(options.entryDoor?' · 중문 형태 추정':'');
    $('pantrySize').textContent=p.split?
      '현관 팬트리 '+size(p)+' mm\n복도 팬트리 '+size(p.corridor)+' mm · 칸막이 분리':
      p.large?'복도 팬트리(확장) '+size(p)+' mm · 복도 쪽 문 폭 '+mm(p.opening)+' mm':
      '팬트리 '+size(p)+' mm · 현관 쪽 문 폭 '+mm(p.opening)+' mm';
    $('planKitchen').hidden = fixed;
    planKitchen.value = options.kitchen;
    planIsland.checked = options.island;
    planFridgeStorage.checked = options.fridgeStorage;
    const storageAvailable = options.kitchen === 'basic';
    planFridgeStorage.labels[0].hidden = !storageAvailable;
    $('fridgeStorageOption').hidden = $('fridgeStorageOption').labels[0].hidden = !storageAvailable;
    $('fridgeStorageNote').hidden = !storageAvailable;
    $('storageOpenOption').hidden = $('storageOpenOption').labels[0].hidden = !options.fridgeStorage;
    $('pantryLabel').hidden = $('pantryOption').hidden = !isA;
    const fanUnavailable = options.lighting !== 'indirect';
    $('fanInstalledOption').disabled = fanUnavailable;
    $('fanInstalledOption').labels[0].classList.toggle('option-unavailable', fanUnavailable);
    $('builtInLabel').textContent = (isA ? '침실3' : '침실2') + ' 붙박이장';

    for (const input of inputs) {
      const value = options[input.dataset.option];
      if (input.type === 'checkbox') input.checked = value;
      else input.value = value;
    }

    const basic = preset(type, false);
    const display = preset(type, true);
    const same = target => Object.keys(options).every(key => options[key] === target[key]);
    $('basePreset').setAttribute('aria-pressed', same(basic));
    $('displayPreset').setAttribute('aria-pressed', same(display));
    const changes = inputs.filter(input => input.dataset.option !== 'storageOpen' && options[input.dataset.option] !== basic[input.dataset.option]);
    const names = changes.map(input => input.type === 'checkbox' ? input.labels[0].textContent : input.selectedOptions[0].textContent);
    const summary = names.length ? '기본형 대비 ' + names.join(' · ') : '기본 마감과 평면을 표시합니다.';
    $('optionSummary').textContent = fixed ? '55A-H 주거약자용의 평면과 가구는 기본형입니다. ' + summary : summary;
  }

  function applyOptions(next) {
    if (next.lighting !== 'indirect') next.fanInstalled = false;
    if (next.kitchen !== 'basic') next.fridgeStorage = false;
    if (!next.fridgeStorage || !options.fridgeStorage) next.storageOpen = false;
    if (Object.keys(options).every(key => options[key] === next[key])) return;
    options = next;
    syncOptions();
    onOptions(options);
  }
  $('basePreset').addEventListener('click', () => applyOptions(preset(type, false)));
  $('displayPreset').addEventListener('click', () => applyOptions(preset(type, true)));
  for (const input of inputs) {
    input.addEventListener('change', () => applyOptions({
      ...options,
      [input.dataset.option]: input.type === 'checkbox' ? input.checked : input.value,
    }));
  }

  return {
    close, updateSun,
    reset(nextType) {
      if(type!==nextType){
        type=nextType;
        options=preset(type,true);
      }
      close();
      syncSun();
      syncOptions();
      updateSun(null);
      return options;
    },
    getSun: () => [date, minutes, include],
  };
}

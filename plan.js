import {finishFor} from './fridge-finish.js';
import {pantryLayout} from './pantry.js';
import {LIVING_DATUM_B,SHAFT_B} from './datum.js';
const rect = (x, y, w, h, fill, stroke = 'none', radius = 0) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="${stroke}" rx="${radius}"/>`;
const path = (d, stroke, width = 1, fill = 'none') =>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
const circle = (x,y,r,fill,stroke) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}"/>`;
const translated = (x,y,markup) => `<g transform="translate(${x} ${y})">${markup}</g>`;
const furnitureLine = '#aca498';
const cabinetry = '#e9e1d3';
const porcelain = '#fbfaf7';

function bed(x, y, size) {
  return translated(x,y,rect(-3,-4,size+6,105,'#b2a899','#978c7d',4) +
    rect(0,2,size,96,'#f7f3eb',furnitureLine,5) +
    rect(0,29,size,68,'#d9d7d0',furnitureLine,4) +
    path(`M0 47H${size}`, '#c8c5bc') +
    rect(5,6,size/2-8,18,'#fffdf7',furnitureLine,3) +
    rect(size/2+3,6,size/2-8,18,'#fffdf7',furnitureLine,3));
}

function sink(x,y,w=34,h=22) {
  return translated(x,y,rect(0,0,w,h,porcelain,furnitureLine,3) +
    rect(4,4,Math.max(w-8,1),h-7,'#e7e6e1','#bab9b2',4) +
    circle(w/2,4,1.5,'#9b9a90','none'));
}

function toilet(x,y) {
  return translated(x,y,rect(0,0,24,9,porcelain,'#a4a59f',2) +
    `<ellipse cx="12" cy="20" rx="11" ry="14" fill="${porcelain}" stroke="#a4a59f"/><ellipse cx="12" cy="21" rx="7" ry="9" fill="#ebeae5" stroke="#c6c6bd"/>`);
}

function bath(x,y,w,h) {
  return translated(x,y,rect(0,0,w,h,porcelain,'#a4a59f',2) +
    rect(5,5,w-10,h-10,'#efeee9','#b9b9b0',8) +
    circle(w-11,h/2,2,'#b0b0a7','none'));
}

function shower(x,y,w,h) {
  return translated(x,y,rect(0,0,w,h,'#e2e7e3','#9aa69e',2) +
    path(`M0 0L${w} ${h}M${w} 0L0 ${h}`,'#bac3bc') +
    circle(w/2,h/2,3,'#9aa69e','none'));
}

function lounge(x,y) {
  return translated(x,y,rect(3,10,123,105,'url(#plan-rug)','#d4c9b9',8) +
    rect(0,0,49,116,'#d6ccbe',furnitureLine,6) +
    rect(5,5,36,106,'#efeeea',furnitureLine,10) +
    path('M5 38H41M5 76H41',furnitureLine)+rect(10,13,14,14,'#899383','#7d8778',4)+rect(20,87,15,14,'#b18575','#a67769',4) +
    rect(0,0,9,116,'#ded6c9',furnitureLine,4) +
    rect(0,0,49,9,'#ded6c9',furnitureLine,4) +
    rect(0,107,49,9,'#ded6c9',furnitureLine,4) +
    rect(66,43,39,33,'#baa88e','#a59276',11) +
    circle(93,55,4,'#e7ddc8','#a9997d') +
    circle(88,60,4,'#a2a796','#858f7b'));
}

function dining(x,y,length=66) {
  const chairs = [-29,29].flatMap(cx => [-16.5,16.5].map(cy =>
    rect(cx-10,cy-9.5,20,19,'#e1dbd0',furnitureLine,4))).join('');
  const settings = [-10.5,10.5].flatMap(cx => [-16.5,16.5].map(cy =>
    rect(cx-6,cy-7,12,14,'#dedfd3','none',2) +
    circle(cx,cy,4,porcelain,'#cbc8bf'))).join('');
  return translated(x,y,chairs +
    rect(-20,-length/2,40,length,'#b5a188','#9b876f',3) +
    settings + circle(0,0,3,'#af806e','#96745e'));
}

function refrigeratorBay(width,depth,fridgeFinish) {
  return rect(0,0,width,depth,'#eeeae2',furnitureLine) +
    '<g data-fridge="true"><title>냉장고</title>' +
    rect(4,3,width-8,depth-2,finishFor(fridgeFinish).color,'#857e74',2) +
    path(`M4 ${depth-5}h${width-8}M${width/2} ${depth-5}v6`,'#798689',1.4) +
    path(`M${width/2-10} ${depth+1}h7m6 0h7`,'#505f64',2) + '</g>' +
    path(`M2 ${depth}V3H${width-2}V${depth}`,'#b4aea2',2);
}

function tallKitchenStorage(width,depth,open) {
  const column = width/2;
  const cabinet = rect(0,0,width,depth,'#eee9e0',furnitureLine) +
    path(`M${column} 0V${depth}`,furnitureLine) +
    rect(column+4,depth/2,column-8,depth/2-3,'#c5b5a2',furnitureLine,1);
  if (!open) {
    return cabinet + path(`M${column-9} ${depth-4}h5m8 0h5`,'#958b7e',1.5);
  }
  const doors = [0,width].map((hinge,i) => {
    const direction = i===0 ? 1 : -1;
    const front = hinge+direction*8;
    return path(`M${hinge} ${depth}L${front} ${depth+column-2}`,'#82796b',2.5) +
      path(`M${front} ${depth+column-2}Q${hinge+direction*(column-2)} ${depth+19} ${hinge+direction*column} ${depth}`,'#b8afa0',.8);
  }).join('');
  return cabinet + path(`M4 10H${column-4}m0 8H4m0 8H${column-4}`,'#b3a89a') + doors;
}

function kitchenWorktop(length,depth) {
  return rect(0,0,length,depth,'#e3dbcc',furnitureLine,1) +
    path(`M0 15H${length}M${length/2} 15V${depth}`,'#c3b7a5');
}

function kitchenBank(x,y,vertical,{upgraded,storage,open,fridgeFinish}) {
  const bay = 58;
  const depth = 37;
  const secondBay = storage ? tallKitchenStorage(bay,depth,open) : refrigeratorBay(bay,depth,fridgeFinish);
  const remainder = upgraded ? translated(bay,0,kitchenWorktop(vertical ? 82 : bay,33))
    : translated(bay,0,secondBay) + (vertical ? translated(bay*2,0,kitchenWorktop(24,33)) : '');
  const fixtures = refrigeratorBay(bay,depth,fridgeFinish)+remainder;
  return translated(x,y,vertical ? `<g transform="rotate(-90)">${fixtures}</g>` : fixtures);
}

function kitchenIsland(x,y,w,h,vertical=false) {
  const line = vertical ? `M${x+4} ${y+4}V${y+h-4}` : `M${x+4} ${y+h-4}H${x+w-4}`;
  return rect(x,y,w,h,'#e3dbcc',furnitureLine,2) + path(line,'#c6b9a5');
}

function study(x,y) {
  return translated(x,y,
    rect(0,17,43,74,'url(#plan-rug)','#e8e1d5',16) +
    rect(5,24,30,30,'#efebe2',furnitureLine,8) +
    rect(5,21,30,9,'#ddd6c9',furnitureLine,5) +
    circle(15,74,8,'#b6784d','#a86340') +
    rect(61,0,23,92,'#b7a389','#95836e',2) +
    rect(64,6,17,17,'#caba9f','#a4937c') +
    rect(64,31,16,11,'#f9f7ee','#c5bba9') +
    rect(65,47,14,19,'#e8e6df','#9c9b92',1) +
    path('M66 57l2 -3l3 2l4 -3l3 1','#a7ad9f') +
    rect(46,53,16,20,'#a39580','#918673',6));
}

function nursery(x,y) {
  const rails = Array.from({length:7},(_,i) => path(`M${55+i*4} 6v4m0 26v4`,'#b1a18b')).join('');
  return translated(x,y,
    rect(5,0,80,98,'url(#plan-rug)','#ece7db',12) +
    rect(51,4,33,37,'#e2d9c6','#ae9c81',3) +
    rect(55,10,25,26,'#f8f5eb','#d1c4af',3)+rails+
    rect(57,12,10,11,'#ede6d7','none',3) +
    rect(4,28,38,62,'#d9c7af',furnitureLine,7)+
    rect(12,33,28,51,'#f2e9d9',furnitureLine,6)+
    rect(9,33,15,16,'#c69a83','#b18570',4)+
    rect(12,53,13,12,'#ada48a','#948b70',4)+
    circle(59,70,7,'#ccb49b','#ae977f'));
}

function laundry(x,y) {
  const machine = rect(0,0,23,25,'#e6e6e0','#9e9f98',2) +
    circle(11.5,14,7,'#4d504b','#aaa9a0') +
    circle(11.5,14,4,'#6f746e','none') +
    path('M3 5h9m3 0h5','#a6a8a0');
  return translated(x,y,machine+translated(24,0,machine));
}

function wardrobe(x,y,w,h,count=3) {
  let divisions = '';
  for (let i=1;i<count;i++) divisions += path(`M${w/count*i} 0v${h}`,furnitureLine);
  return translated(x,y,rect(0,0,w,h,cabinetry,furnitureLine,1) +
    divisions + path(`M4 ${h-5}h${w-8}`,'#c6bba7'));
}

function burner(x,y) {
  return translated(x,y,rect(0,0,36,19,'#555655','#414442',2) +
    [[8,6],[8,14],[21,9],[30,5],[30,13]].map(([cx,cy]) =>
      circle(cx,cy,cx===21?5:3,'none','#a9aeaa')).join(''));
}

function door(x,y,size,rotate=0,flip=false) {
  return translated(x,y,`<g transform="rotate(${rotate}) scale(${flip?-1:1} 1)">` +
    path(`M0 0V${size}M${size} 0A${size} ${size} 0 0 1 0 ${size}`,'#b3a99b',1) + '</g>');
}

function windowLine(x,y,w,vertical=false) {
  return translated(x,y,`<g transform="${vertical?'rotate(90)':'rotate(0)'}">` +
    rect(0,-8,w,16,'#e6edeb','#969f98') +
    path(`M0 -4H${w}M0 3H${w}M0 6H${w}M${w/2} -8V8`,'#8d9d97') +
    rect(2,-2,w-4,3,'#f9fcf9') + '</g>');
}

function room(name, outline, x,y, fixtures='', material='plan-oak', small=false) {
  return {name,outline,x,y,fixtures,material,small};
}

function equipment(x,y) {
  return rect(x,y,43,35,'#dbdbd1','#a3a59b',2) +
    circle(x+21.5,y+17.5,12,'none','#a6a89d') + circle(x+21.5,y+17.5,4,'#b9bbb1','none');
}

// Use the same hinge line, shelves and walls as the walkthrough.
function pantryPlan(b,mode,accessible,entryDoor){
  const p=pantryLayout(b,mode,accessible);
  const k=b?756/14.71:653/12.72;
  const X=v=>Math.round(v*k*10)/10,Y=v=>Math.round(((b?374:419)-v*k)*10)/10;
  const l=X(p.left),r=X(p.right),rear=Y(p.rear),front=Y(p.front);
  const edge=X(b?p.right+.065:(p.outer+p.left)/2);
  const jamb=X(p.face-p.dir*.06), wallY=Y((p.hall+p.front)/2);
  const hinges=[Y(p.center+p.leaf),Y(p.center-p.leaf)];
  const radius=X(p.leaf);
  const swings=hinges.map((y,i)=>{
    const endX=X(p.face)+p.dir*radius, sign=i?-1:1;
    return path(`M${X(p.face)} ${y}H${endX}`,'#776c5a',1.5)+
      path(`M${endX} ${y}a${radius} ${radius} 0 0 ${p.dir*sign>0?1:0} ${-p.dir*radius} ${sign*radius}`,'#aca18e',.9);
  }).join('');
  const shelves=store=>store.racks.map(([x,z,w,d])=>rect(X(x),Y(z+d),X(w),X(d),cabinetry,furnitureLine)).join('');
  const outline=`M${l} ${rear}H${r}V${front}H${l}Z`;
  const f=p.foyer, x0=X(f.left),x1=X(f.right),sill=Y(p.hall);
  const dl=X(f.doorX-f.doorWidth/2),dr=X(f.doorX+f.doorWidth/2),dz=Y(f.doorZ);
  const cabinet=X(f.shoeX-f.shoeDepth/2);
  const foyerOutline=`M${dl} ${dz}H${dr}V${rear}H${x1}V${sill}H${x0}V${rear}H${dl}Z`;
  let fixtures=rect(x0,Y(f.step),x1-x0,X(.30),'#f8f5ea',furnitureLine)
    +rect(cabinet,rear,X(f.shoeDepth),X(f.shoeWidth),cabinetry,furnitureLine);
  for(let i=1;i<3;i++)fixtures+=path(`M${cabinet} ${rear+X(f.shoeWidth*i/3)}h${X(f.shoeDepth)}`,furnitureLine);
  if(p.extraShoe){
    const {x,z,width,depth}=p.extraShoe;
    const left=X(x-depth/2),top=Y(z+width/2);
    fixtures+=rect(left,top,X(depth),X(width),cabinetry,furnitureLine)+
      path(`M${left} ${Y(z)}h${X(depth)}`,furnitureLine)+
      `<text transform="translate(${X(x)} ${Y(z)}) rotate(-90)" text-anchor="middle" dominant-baseline="middle" fill="#3d4038" stroke="#f4eee3" stroke-width="2" paint-order="stroke fill" font-size="9">신발장</text>`;
  }
  if(entryDoor&&!accessible){
    for(let i=0;i<3;i++)fixtures+=rect(x0+i*(x1-x0-1)/3,sill-6+(b?i:2-i)*1.7,(x1-x0+2)/3,1.6,'#cde1e3','#635b50');
  }
  const result={
    edge,swings,dl,dr,dz,external:door(dl,dz,dr-dl,180,true),
    foyer:room('현관',foyerOutline,X(f.x),Y((p.rear+f.step)/2),fixtures,'plan-entry',true),
    walls:`M${edge} ${b?65:109}V${wallY}H${jamb}V${hinges[1]}M${edge} ${rear-3}H${jamb}V${hinges[0]}M${jamb} ${rear-3}V${dz}`,
    area:room('현관 팬트리',outline,(l+r)/2+(b?-5:6),(front+rear)/2,shelves(p),'plan-entry',true)
  };
  const h=p.corridor;
  if(h){
    const y=Y(h.face),wall=Y((h.face+h.front)/2);
    const x1=X(h.center-h.leaf),x2=X(h.center+h.leaf);
    result.edge=X((h.outer+h.left)/2);
    const corridorSwings=door(x1,y,radius)+door(x2,y,radius,0,true);
    if(p.large){
      const shoeBack=X(p.extraShoe.x-p.extraShoe.depth/2);
      result.walls=`M${edge} 109V${wall}H${x1}M${x2} ${wall}H${shoeBack}M${shoeBack} ${wall}V${rear-3}M${edge} ${rear-3}H${jamb}V${dz}`;
      result.swings=corridorSwings;
      result.area=room('복도 팬트리',outline,X(7.77),Y(5.13),shelves(h),'plan-oak',true);
    }else{
      result.walls+=`M${result.edge} 109V${wall}H${x1}M${edge} ${wall}H${x2}M${result.edge} ${rear-3}H${edge}`;
      result.swings+=corridorSwings;
      result.corridor=room('복도 팬트리',`M${X(h.left)} ${rear}H${X(h.right)}V${y}H${X(h.left)}Z`,
        X(h.center),Y(5.01),shelves(h),'plan-oak',true);
    }
  }
  return result;
}

function aPlan(accessible, a2, {merged = false, pantry = "basic", kitchen = "basic", island=false, fridgeStorage=false, fridgeFinish,storageOpen=false, entryDoor=false}) {
  const windowStart = a2 ? 41 : 46;
  const roomTwoDoor = accessible ? 439 : 428;
  const entry=pantryPlan(false,pantry,accessible,entryDoor);
  const pantryEdge=entry.edge;
  const upgraded = !accessible && kitchen==='upgrade';
  const storage = !accessible && !upgraded && fridgeStorage;
  const kitchenBack = wardrobe(178,23,169,33,5) + sink(227,26,45,26) + burner(303,30);
  const kitchenSide = kitchenBank(178,196,true,{upgraded,storage,open:storageOpen,fridgeFinish});
  const kitchenFixtures = kitchenBack + kitchenSide +
    (accessible ? dining(278,168,71) : dining(291,193)) +
    (!accessible && island ? kitchenIsland(267,124,69,31) : '');
  return {
    silhouette:'M0 0H449V109H563V88H653V419H0Z',
    perimeter:`M${entry.dl} ${entry.dz}H449V0H0V419H653V88H563V${entry.dz}H${entry.dr}`,
    walls:`M0 82H134V16H173V107H91V129${accessible?'M91 181V194H173':'V193'}M0 194H38
      M173 0V107M175 19H356M354 0V62M354 102V109H449
      M92 112H173V194H133M91 194V191
      ${entry.walls}M537 185H563V118M537 122H563M537 122V111
      M563 122H653M563 122V${accessible?185:194}M${accessible ? 555 : 551} 236H653
      M180 251V419M375 241V419${merged ? `M${roomTwoDoor} 241H653` : `M${roomTwoDoor} 241H509V419`}`,
    voids:[[140,18,28,60],[97,86,72,17],[568,94,80,24]],
    rooms:[
      room('침실1','M4 203H177V415H4Z',78,280,bed(107,253,55)),
      room('거실','M183 230H372V415H183Z',275,279,'<g transform="translate(560 0) scale(-1 1)">'+lounge(191,263)+rect(359,267,10,91,cabinetry,furnitureLine,2)+'</g>'),
      ...(merged ? [room('침실2','M378 241H649V415H378Z',513,284,study(408,295)+nursery(549,294))] : [
        room('침실2','M378 241H506V415H378Z',439,280,study(401,289)),
        room('침실3','M512 241H649V415H512Z',582,280,nursery(543,290))
      ]),
      room('드레스룸','M4 87H88V194H4Z',45,145,wardrobe(7,108,22,83,1),'plan-oak',true),
      room('욕실2','M95 114H170V197H95Z',128,135,sink(151,120,16,24)+toilet(132,153),'plan-tile',true),
      room('주방',`M176 21H350V108H${pantryEdge-4}V187H372V230H183V199H176Z`,286,107,kitchenFixtures),
      room('발코니','M358 8H445V105H358Z',399,66,laundry(388,67),'plan-tile',true),
      room('실외기실','M4 9H131V79H4Z',65,35,equipment(10,27),'plan-tile',true),
      ...(entry.corridor?[entry.corridor]:[]),entry.area,
      entry.foyer,
      room('욕실1','M566 126H649V233H566Z',611,183,bath(570,130,73,33)+sink(584,170,23,22)+toilet(610,197),'plan-tile',true)
    ],
    openings:[windowLine(40,0,51),windowLine(217,0,61),windowLine(375,0,45),windowLine(windowStart,419,123),windowLine(206,419,139),windowLine(399,419,77),windowLine(535,419,77)],
    doors:[
      entry.external,accessible?door(91,181,50,180):door(92,194,41,270),door(89,114,30,0,true),
      door(353,101,36,180),entry.swings,accessible?door(563,235,50,90,true):door(563,235,41,270),
      door(380,241,42),...(merged ? [] : [door(509,241,42)])
    ],
    widthMarks:[0,180,375,507,653],
    widths:['3,500','3,800','2,560','2,860'],
    overallWidth:'12,720',
    topMarks:[0,88,180,354,472,567,653],
    top:['1,720','1,810','3,370','2,290','1,850','1,680'],
    depthMarks:[0,84,194,342,419],
    depths:['1,640','2,140','2,860','1,500'],
    overallDepth:'8,140',
    bottom:419
  };
}

function bPlan(b2, {merged = false, kitchen="basic",island=false,fridgeStorage=false,fridgeFinish,storageOpen=false,entryDoor=false}) {
  const entry=pantryPlan(true,"basic",false,entryDoor);
  const k=756/14.71, toX=m=>+(m*k).toFixed(1), toY=z=>+(374-z*k).toFixed(1);
  const livingDatumB={...LIVING_DATUM_B,rearZ:b2?6.31:6.465};
  const livingLeftX=toX(livingDatumB.leftStruct); // living polygon spans structural faces (leftStruct..rightStruct)
  const livingRightX=toX(livingDatumB.rightStruct), livingWallCenterX=toX(livingDatumB.rightStruct+livingDatumB.wallThickness/2), thickWallStroke=+(livingDatumB.wallThickness*k).toFixed(2), livingRearY=toY(livingDatumB.rearZ);
  const axisStops=[0,3.5,6.36,livingDatumB.axisLeft,livingDatumB.axisRight,14.71];
  const shaftVoid=[toX(SHAFT_B.x0),toY(SHAFT_B.z1),+((SHAFT_B.x1-SHAFT_B.x0)*k).toFixed(1),+((SHAFT_B.z1-SHAFT_B.z0)*k).toFixed(1)];
  const rear = b2 ? 50 : 41;
  const acWall = b2 ? 748 : 750;
  const balconyY = b2 ? 244 : 245;
  const upgraded = kitchen==='upgrade';
  const kitchenFixtures = kitchenBank(526,b2?55:49,false,{upgraded,storage:!upgraded && fridgeStorage,open:storageOpen,fridgeFinish}) +
    wardrobe(700,102,41,135,1) + translated(738,116,'<g transform="rotate(90)">'+sink(0,0,46,29)+'</g>') +
    translated(738,196,'<g transform="rotate(90)">'+burner(0,0)+'</g>') +
    dining(565,158) + (island ? kitchenIsland(617,130.5,31,77,true) : '');
  return {
    silhouette:`M0 ${rear}H195V72H344V${rear}H648V0H${acWall}V96H756V374H0Z`,
    perimeter:`M${entry.dl} ${entry.dz}H195V${rear}H0V374H756V96H${acWall}V0H648V${rear}H344V${entry.dz}H${entry.dr}`,
    walls:`M81 50V141H100M134 143H177V50H81
      M249 141H220V68M220 78H249V68M220 141H191${entry.walls}M366 53H481V143H480M441 143H366V65
      M481 143H519V${b2?50:45}M648 ${b2?50:43}V96M691 96H756M648 96H663
      M180 374V199H${merged ? 391 : 279}${merged ? "" : "M326 374V199H391"}M${toX(livingDatumB.axisLeft)} 374V199H435
      M${livingRightX} ${balconyY}H652M687 ${balconyY}H756M694 ${balconyY}V294H756`,
    thickWalls:`M${livingWallCenterX} 374V${balconyY-3.5}`,thickWallStroke,livingRearY,livingDatumB,
    voids:[[181,79,36,60],[485,b2?58:54,31,b2?82:86],shaftVoid],
    rooms:[
      room('침실1','M5 146H176V370H5Z',81,225,bed(104,207,58)),
      ...(merged ? [room('침실2','M184 201H439V370H184Z',312,242,study(216,253)+nursery(342,253))] : [
        room('침실2','M184 201H323V370H184Z',253,231,study(216,249)),
        room('침실3','M330 201H439V370H330Z',383,231,nursery(342,248))
      ]),
      room('거실',`M${livingLeftX} 182H${livingRightX}V370H${livingLeftX}Z`,533,237,`<g transform="translate(${toX(livingDatumB.finishRight)} 238.8) scale(-1.154 .922)">${lounge(0,0)}</g>`+'<g transform="translate(1093 0) scale(-1 1)">'+rect(625,260,10,84,cabinetry,furnitureLine,2)+'</g>'),
      room('드레스룸',`M4 ${b2?55:47}H78V145H4Z`,43,94,wardrobe(8,58,20,81,1),'plan-oak',true),
      room('욕실2','M85 55H173V139H85Z',131,90,sink(145,62,23,23)+toilet(129,101),'plan-tile',true),
      entry.foyer,
      entry.area,
      room('욕실1','M362 56H477V139H362Z',427,95,bath(365,59,40,74)+sink(410,65,24,21)+toilet(447,64),'plan-tile',true),
      room('주방',`M523 ${b2?55:47}H645V100H752V${balconyY-3}H643V182H523Z`,662,124,kitchenFixtures),
      room('실외기실',`M652 6H${acWall-4}V92H652Z`,696,34,equipment(659,47),'plan-tile',true),
      room('발코니',`M647 ${balconyY+4}H690V298H752V370H647Z`,679,281,laundry(701,301),'plan-tile',true)
    ],
    openings:[windowLine(41,374,123),windowLine(216,374,77),windowLine(353,374,62),windowLine(toX(livingDatumB.openingLeft),374,+((livingDatumB.openingRight-livingDatumB.openingLeft)*k).toFixed(1)),windowLine(699,374,42),windowLine(756,116,62,true),windowLine(acWall,8,51,true)],
    doors:[entry.swings,entry.external,door(102,143,32,270),...(merged ? [] : [door(326,200,46,0,true)]),door(442,200,50,0,true),door(480,143,39,180),door(660,96,28),door(656,balconyY,29,180,true)],
    widthMarks:axisStops.map(toX),
    widths:axisStops.slice(1).map((stop,i)=>Math.round((stop-axisStops[i])*1000).toLocaleString('en-US')),
    overallWidth:'14,710',
    topMarks:[0,86,175,220,308,366,481,521,647,b2?743:750,756],
    top:['1,670','1,740','860','1,720','1,140','2,240','770','2,450',b2?'1,875':'2,010',''],
    depthMarks:[0,97,b2?244:245,b2?335:336,374],
    depths:[b2?'1,860':'1,885','2,870','1,780','730'],
    overallDepth:b2?'7,240':'7,265',
    bottom:374
  };
}

function dimension(marks,values,axis,position) {
  const horizontal = axis === 'x';
  const line = horizontal ? `M${marks[0]} ${position}H${marks.at(-1)}` :
    `M${position} ${marks[0]}V${marks.at(-1)}`;
  return path(line,'#b0aba1',0.8) + marks.map((mark,i) => {
    const tick = horizontal ? `M${mark-3} ${position+3}l6 -6` : `M${position-3} ${mark+3}l6 -6`;
    if(i===0) return path(tick,'#877f73');
    const midpoint = (marks[i-1]+mark)/2;
    const label = horizontal ? `x="${midpoint}" y="${position-6}"` :
      `transform="translate(${position-7} ${midpoint}) rotate(-90)"`;
    return path(tick,'#877f73')+`<text ${label} fill="#777266" font-size="13" text-anchor="middle">${values[i-1]}</text>`;
  }).join('');
}

export function planSVG(type, activeRoom='', options={}) {
  const key = String(type).toUpperCase();
  const bFamily = key.includes('55B') || /^B[12]$/.test(key);
  const layout = bFamily ? bPlan(key.endsWith('2'),options) : aPlan(/A[- ]?H/.test(key),key.endsWith('2'),options);
  const span=layout.widthMarks.at(-1),svgWidth = span + 95;
  const svgHeight = layout.bottom + 119;
  const defs = '<defs>'+
    '<pattern id="plan-oak" width="113" height="28" patternUnits="userSpaceOnUse"><rect width="113" height="28" fill="#f4f1eb"/><path d="M0 .5H113M0 14.5H113M24 0v14M75 14v14" stroke="#d9d2c7" stroke-width=".55"/><path d="M0 4h20m8 6h47m18-1h19M1 20h45m3 5h20m11-5h33" stroke="#e9e4db" stroke-width=".6" opacity=".8"/></pattern>'+
    '<pattern id="plan-tile" width="16" height="16" patternUnits="userSpaceOnUse"><rect width="16" height="16" fill="#d0cdc3"/><path d="M0 .4H16M.4 0V16" stroke="#efeee8" stroke-width=".8"/></pattern>'+
    '<pattern id="plan-entry" width="19" height="19" patternUnits="userSpaceOnUse"><rect width="19" height="19" fill="#e8e0cf"/><path d="M0 .4H19M.4 0V19" stroke="#f8f5ec" stroke-width=".8"/></pattern>'+
    '<pattern id="plan-rug" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="4" fill="#e8e0d4"/><path d="M0 0l4 4" stroke="#dbd2c5" stroke-width=".5"/></pattern>'+
    '</defs>';
  const rooms = layout.rooms.map(({name,outline,x,y,fixtures,material,small}) => {
    const mergedBedroom = Boolean(options.merged) && name === '침실2';
    const selected = name === activeRoom || (mergedBedroom && activeRoom === '침실3');
    const label = mergedBedroom ? '침실2·3' : name === '발코니' ? '세탁실' : name.endsWith(' 팬트리') ?
      `<tspan x="${x}" dy="-6">${name.split(' ')[0]}</tspan><tspan x="${x}" dy="13">팬트리</tspan>` : name;
    return `<g data-room="${name}" tabindex="0" role="button" aria-label="${mergedBedroom?'침실2·3 통합형':name==='발코니'?'세탁실 발코니':name}" aria-pressed="${selected}" style="cursor:pointer">` +
      path(outline,'none',0,`url(#${material})`) +
      (selected ? `<path d="${outline}" fill="#8dc9ae" fill-opacity=".48" stroke="#268069" stroke-width="1.2"/>` : '') +
      `<g aria-hidden="true">${fixtures}</g>`+
      `<text x="${x}" y="${y}" fill="${selected?'#106151':'#3d4038'}" stroke="${selected?'#bfe1ce':'#f4eee3'}" stroke-width="3" stroke-linejoin="round" paint-order="stroke fill" text-anchor="middle" dominant-baseline="middle" font-size="${small?11:15}" font-weight="${selected?800:700}">${label}</text></g>`;
  }).join('');
  const svg=`<svg class="floor-plan-svg" viewBox="${options.mirrored?-25:-70} -52 ${svgWidth} ${svgHeight}" width="100%" height="100%" aria-label="세대 평면도" xmlns="http://www.w3.org/2000/svg" font-family="Pretendard, Noto Sans KR, sans-serif">${defs}`+
    path(layout.silhouette,'none',0,'url(#plan-oak)')+rooms+
    '<g pointer-events="none">'+layout.voids.map(box=>rect(...box,'#777a72','#4c5049')).join('')+
    path(layout.perimeter,'#343932',10)+path(layout.walls,'#343932',7)+(layout.thickWalls?path(layout.thickWalls,'#343932',layout.thickWallStroke||9.25):'')+
    layout.openings.join('')+layout.doors.join('')+
    dimension(layout.topMarks,layout.top,'x',-23)+
    dimension(layout.widthMarks,layout.widths,'x',layout.bottom+25)+
    dimension([layout.widthMarks[0],layout.widthMarks.at(-1)],[layout.overallWidth],'x',layout.bottom+47)+
    dimension(layout.depthMarks,layout.depths,'y',-19)+
    dimension([layout.depthMarks[0],layout.depthMarks.at(-1)],[layout.overallDepth],'y',-47)+
    `<text x="${layout.widthMarks.at(-1)}" y="-40" fill="#777266" font-size="11" text-anchor="end">mm</text>`+'</g></svg>';
  if(!options.mirrored)return svg;
  return svg.replace(/<text ([^>]+)>/g,(_,attrs)=>{
    const x=attrs.match(/(?:^| )x="([-0-9.]+)"/)?.[1];
    if(x!==undefined)return `<text transform="translate(${2*Number(x)} 0) scale(-1 1)" ${attrs}>`;
    return '<text '+attrs.replace('rotate(-90)','rotate(-90) scale(1 -1)')+'>';
  }).replace(/(<svg [^>]*>)/,`$1<g transform="translate(${span} 0) scale(-1 1)">`).replace('</svg>','</g></svg>');
}

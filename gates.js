import * as THREE from 'three';
import {axis, gateLevel, rampLevel} from './levels.js';

export function addGates({local, ribbon, paint, white, warm, charcoal, stone,
  parapet, roof, walk, grass, pavingMark, beds, glazing, trim, asphalt}) {
  const frameMetal = paint(0x313835);
  const panel = paint(0x555952);
  const bronze = paint(0x8c7d64);
  const black = paint(0x252929);
  const signalRed = paint(0xb0453a);
  const signalGreen = paint(0x669e7b);
  const yellow = paint(0xd9a950);
  const light = new THREE.MeshBasicMaterial({color: 0xffe6b4});

  // Local +z faces the public road. The drawing's booth side is local +x
  // on both gates after registration to the LH site plan.
  function sign(frame, label, caption, elevation, depth) {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 160;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#353c3a';
    ctx.fillRect(0,0,1024,160);
    ctx.fillStyle = '#f5ede0';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 68px "Noto Sans KR", sans-serif';
    ctx.fillText(label,512,64);
    ctx.fillStyle = '#dbc7a3';
    ctx.font = 'bold 31px "Noto Sans KR", sans-serif';
    ctx.fillText(caption,512,121);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    frame(new THREE.MeshBasicMaterial({map}),0,elevation,depth,6.10,.953,.022,false);
  }

  function booth(frame, x, depth, frameDepth, floor, roofHeight) {
    const width = 2.50;
    const z = frameDepth/2-depth/2;
    const sill = floor+.93;
    const head = roofHeight-.53;
    const y = (sill+head)/2;
    const glassHeight = head-sill;
    frame(walk,x,floor-.16,z,width+.44,.32,depth+.38);
    frame(warm,x,(sill+floor)/2,z,width,sill-floor,depth);
    frame(warm,x,(head+roofHeight)/2,z,width,roofHeight-head,depth);
    frame(frameMetal,x,roofHeight-.095,z,width+.34,.19,depth+.34);
    frame(white,x,roofHeight-.018,z,width+.40,.054,depth+.40);
    for (const side of [-1,1]) {
      frame(glazing,x,y,z+side*depth/2,width-.12,glassHeight,.06);
      frame(frameMetal,x,y,z+side*(depth/2+.042),.07,glassHeight,.08);
      frame(glazing,x+side*width/2,y,z,.06,glassHeight,depth-.12);
      for(const split of [-1,0,1]) {
        frame(frameMetal,x+side*(width/2+.036),y,z+split*depth/4,.08,glassHeight,.075);
      }
      for (const end of [-1,1]) {
        frame(panel,x+side*(width/2-.065),y,z+end*(depth/2-.065),.15,glassHeight,.15);
      }
      frame(frameMetal,x+side*(width/2+.03),sill,z,.10,.085,depth);
      frame(frameMetal,x,sill,z+side*(depth/2+.03),width,.085,.10);
    }
    // Door and threshold at the back of the booth, sheltered from the road.
    frame(frameMetal,x+.59,floor+1.09,z-depth/2-.044,.91,2.18,.10);
    frame(glazing,x+.59,floor+1.54,z-depth/2-.102,.69,.98,.03,false);
    frame(white,x+.29,floor+1.02,z-depth/2-.135,.075,.036,.025,false);
    frame(walk,x+.59,floor-.026,z-depth/2-.26,1.16,.12,.46);
  }

  function control(frame, laneX, pedestalX, z, floor, rotate) {
    frame(walk,pedestalX,floor-.22,z,.87,.67,2.75);
    frame(charcoal,pedestalX,floor+.55,z,.34,.90,.48);
    frame(yellow,pedestalX,floor+.98,z,.36,.22,.50);
    const length = Math.abs(laneX-pedestalX)+1.35;
    const side = Math.sign(laneX-pedestalX);
    const arm = frame(white,pedestalX+side*length/2*Math.cos(rotate),
      floor+1.11+side*length/2*Math.sin(rotate),z,length,.093,.09);
    arm.rotation.z = rotate;
    for(let d=.32;d<length-.12;d+=.57) {
      const offset = (d-length/2)*side;
      const stripe = frame(signalRed,arm.position.x+offset*Math.cos(rotate),
        arm.position.y+offset*Math.sin(rotate),z,.23,.099,.097,false);
      stripe.rotation.z = rotate;
    }
    frame(frameMetal,pedestalX,floor+.63,z+.98,.105,1.24,.105);
    frame(panel,pedestalX,floor+1.25,z+.98,.24,.18,.33);
    frame(signalGreen,pedestalX,floor+1.25,z+1.156,.14,.055,.032,false);
  }

  function portal({
    point, ground, angle, span, depth, boothDepth, boothFloor, boothRoof,
    outerRoof, steelRoof, laneWidth, label, east
  }) {
    const frame = local(...point,ground,angle);
    const post = span/2;
    const soffit = steelRoof-.70;
    const skin = east ? frameMetal : panel;
    for(const side of [-1,1]) {
      frame(stone,side*post,-.38,0,1.02,1.46,depth+.66);
      frame(skin,side*post,(soffit+.12)/2,0,.78,soffit-.12,depth+.42);
      for(const face of [-1,1]) {
        const facadeZ = face*(depth/2+.223);
        frame(bronze,side*post,(soffit+.14)/2,facadeZ,.54,soffit-.14,.035);
        frame(frameMetal,side*post,(soffit+.14)/2,facadeZ+face*.023,.26,soffit-.14,.026);
        for(let y=.58;y<soffit-.20;y+=.59) {
          frame(skin,side*post,y,facadeZ+face*.024,.56,.025,.039);
        }
      }
      frame(light,side*post,soffit-.008,0,.025,.025,depth*.72,false);
    }
    frame(skin,0,(soffit+outerRoof)/2,0,span+.92,outerRoof-soffit,depth+.46);
    frame(parapet,0,outerRoof-.060,0,span+1.02,.12,depth+.52);
    for (const side of [-1,1]) {
      const z = side*(depth/2+.242);
      frame(bronze,0,soffit+.29,z,span+.64,.085,.028);
      frame(panel,0,outerRoof-.24,z,span+.64,.062,.026);
      for (const lane of [-1,1]) {
        frame(light,lane*(laneWidth*.26),soffit-.023,side*depth*.27,1.14,.045,.095,false);
      }
    }
    sign(frame,label,east?'A3  ·  GATE 01':'A3  ·  GATE 02',steelRoof+.39,depth/2+.25);
    booth(frame,post-2.09,boothDepth,depth,boothFloor,boothRoof);

    // The opposite end of portal 1 has its own enclosed stair head.
    if(east) {
      frame(warm,-post+.92, .79,0,1.10,1.73,2.25);
      frame(parapet,-post+.92,1.70,0,1.19,.13,2.33);
      frame(charcoal,-post+.92,.98,-1.138,.68,1.86,.08);
    }

    // Place controls behind the beam and keep the portal's wide shoulders clear.
    const edge = laneWidth/2;
    const roadFloor = east ? .12 : .51;
    const boothSide = east ? edge-.54 : edge+.18;
    control(frame,edge*.52,boothSide,-2.77,roadFloor,0);
    control(frame,-edge*.52,-edge-.18,-2.77,roadFloor,.67);
    const sin = Math.sin(angle), cos = Math.cos(angle);
    const planPoint = (x,z)=>[point[0]+(x*cos+z*sin)/axis,point[1]+(z*cos-x*sin)/axis];
    for (const side of [-1,1]) {
      for (const z of [-.7,1.15]) {
        const x = side > 0 ? boothSide : -edge-.37;
        frame(frameMetal,x,roadFloor+.43,z,.15,.81,.15);
        frame(yellow,x,roadFloor+.74,z,.16,.16,.16,false);
      }
      // Keep-right arrows are painted on the sloped surface of the apron.
      const lane = side*laneWidth*.238;
      const direction = -side;
      const tip = 5.25+direction*1.12;
      ribbon([planPoint(lane,tip-direction*2.25),planPoint(lane,tip)],.21,.178,pavingMark);
      for(const offset of [-.47,.47]) {
        ribbon([planPoint(lane+offset,tip-direction*.68),planPoint(lane,tip)],.21,.178,pavingMark);
      }
    }
  }

  // AS-02-01 through 03, structure PDF pages 437–439 and 444–446.
  portal({
    point:[629,957],ground:gateLevel,angle:Math.PI/2,span:18.75,depth:1.74,
    boothDepth:5.60,boothFloor:56.00-gateLevel,boothRoof:59.15-gateLevel,
    steelRoof:62.40-gateLevel,outerRoof:63.55-gateLevel,laneWidth:12.4,
    label:'주출입구',east:true
  });
  portal({
    point:[339,331],ground:63.45,angle:3*Math.PI/4,span:19.75,depth:1.55,
    boothDepth:5.25,boothFloor:.10,boothRoof:3.30,
    steelRoof:6.45,outerRoof:7.60,laneWidth:8.2,label:'부출입구',east:false
  });

  // North entrance apron, retaining wall and concrete kerbs below stair 2.
  const north=local(312,358,64,3*Math.PI/4);
  north(stone,0,2.23,-8.80,11.2,5.32,1.1);
  north(parapet,0,4.98,-8.8,11.44,.23,1.38);
  for(let i=-5;i<=5;i++)north(warm,i,2.39,-8.22,.81,4.63,.18);
  north(asphalt,0,.06,-3.9,8.2,.16,8.46);
  for(const side of [-1,1])north(walk,side*4.62,.12,-3.9,1.04,.2,8.46);
  // The public-facing end of ramp #1 (structure PDF p. 345).
  // Model the opening and short external reveal at the terrace edge.
  const mouthAngle = Math.PI/4;
  const mouth = local(581,941,rampLevel,mouthAngle);
  const top = 64-rampLevel;
  const openingHeight = 4.55;
  const width = 12.4;
  const reveal = 3.24;
  mouth(black,0,openingHeight*.5,-reveal/2,width,openingHeight,.22);
  mouth(asphalt,0,.097,-.12,width,.20,reveal+.24);
  mouth(stone,0,(top+openingHeight)/2,-.15,width,top-openingHeight,reveal);
  mouth(frameMetal,0,openingHeight+.14,1.50,width,.28,.43);
  mouth(trim,0,openingHeight+.48,1.36,width+.28,.27,.12);
  for(const side of [-1,1]) {
    mouth(warm,side*(width/2+1.25),top/2-.32,-.49,2.50,top+.64,3.96);
    mouth(parapet,side*(width/2+.17),openingHeight/2-.10,1.46,.34,openingHeight+.20,.40);
    mouth(yellow,side*(width/2+.08),.55,1.69,.16,1.10,.13);
    mouth(light,side*(width/2-.33),openingHeight-.057,.60,.077,.079,.52,false);
  }
  for(let x=-8.45;x<=8.46;x+=.65) {
    mouth(parapet,x,(top+openingHeight)/2+.24,1.52,.13,top-openingHeight-.48,.14);
  }
  mouth(roof,0,top-.055,-.44,17.46,.13,4.04);
  mouth(beds,0,top+.06,-.60,17.12,.16,3.35);
  mouth(grass,0,top+.16,-.60,17.02,.05,3.24);
  mouth(parapet,0,top+.17,1.47,17.49,.39,.29);
  mouth(pavingMark,0,top+.38,1.47,17.55,.085,.35);

  // Return the retaining wall around the southern edge of the opening.
  const outer=local(575,972,rampLevel,3*Math.PI/4);
  outer(stone,0,3.92,-1.02,11.74,8.5,2.29);
  outer(parapet,0,8.19,-.86,11.96,.32,2.57);
  for(let i=-6;i<=6;i++)outer(warm,i*.89,4,.14,.81,7.94,.18);
  outer(grass,0,8.49,-.97,11.63,.35,1.69);
  const bank=local(588,985,rampLevel,Math.PI);
  for(let i=0;i<14;i++){
    const f=i/14, h=8.2-7.92*f*f*(3-2*f);
    const x=-i*1.48-.68;
    bank(stone,x,h/2-.23,-1.13,1.51,h+.43,2.64);
    bank(warm,x,h/2-.16,.205,1.43,h+.21,.13);
    bank(parapet,x,h+.06,-1.03,1.51,.23,2.76);
    bank(grass,x,h+.33,-1.15,1.52,.36,1.9);
  }
  // Highlight the low clearance across the actual approach, above the opening.
  for(let x=-5.8;x<6;x+=.65) {
    mouth(yellow,x,openingHeight+.14,1.724,.32,.18,.018,false);
  }
}

import {addLiving,addLivingMediaWall,addLivingCeiling} from './living.js';
import {addBedrooms,fitStorage} from './bedrooms.js';
import {addPhotoBedrooms} from './bedroom-photo.js';
import {addPhotoStorage} from './bedroom-storage.js';
import {LIVING_DATUM_B} from './datum.js';

// Place the two display furniture sets within the clear wall faces from each elevation.
// The architectural envelope, window openings and built-ins use the drawing coordinates directly.
export function displayFurniture(c,obstacles,fittings){
  const {isB:B,frontT,ceiling,furniture,shell}=c;
  const cuts=B?[-2.73,-.42,1.58,4.69]:[-2.61,.76,3.09];
  const template={...c,cuts,livingX:B?3.135:-.925, blocker:(...args)=>{
    c.blocker(...args.slice(0,5));
    if(args[5])obstacles.at(-1).livingAnchor=args[5];
  }};
  function fit(fn,choose){
    const before=[furniture,ceiling,shell].map(g=>[g,g.children.length]),idx=obstacles.length;
    const result=fn(template);
    for(const [group,n] of before){
      const batches=new Map();
      for(const obj of group.children.slice(n)){
        const r=choose(obj.position.x,obj.userData.livingAnchor);
        if(!batches.has(r)){
          const batch=new c.THREE.Group();
          batch.scale.set(r.sx,1,r.sz);
          batch.position.set(r.ox,0,r.oz);
          group.add(batch);batches.set(r,batch);
        }
        batches.get(r).add(obj);
        if(group===ceiling){
          obj.position.y-=.25;
        }else if(obj.position.y>1.95){
          obj.position.y-=.235;
        }else if(obj.geometry?.parameters?.height>2.21){
          obj.scale.y*=.895;obj.position.y*=.895;
        }
      }
    }
    for(const ob of obstacles.slice(idx)){
      const r=choose(ob.x,ob.livingAnchor);
      delete ob.livingAnchor;
      ob.x=r.ox+ob.x*r.sx;ob.w*=r.sx;ob.z=r.oz+ob.z*r.sz;ob.d*=r.sz;ob.movable=true;
    }
    return result;
  }
  // Real-size furniture only (scale=1): earlier fits stretched furniture
  // to fill rooms (B lounge sx 1.275, then uniform ~1.10), overstating size.
  function bounds(left,right,x0,x1,end,anchorRight=false){
    return {sx:1,sz:1,ox:anchorRight?x1-right:x0-left,oz:frontT+4.18};
  }
  const d=c.livingDatumB??LIVING_DATUM_B;
  const lounge=B?Object.fromEntries(Object.entries(d.loungeOrigin).map(([key,ox])=>[key,{sx:1,sz:1,ox,oz:frontT+4.18}])):null;
  const loungeA=B?null:bounds(-2.53,.68,3.60,7.20,3.37,true);
  const master=bounds(-5.595,cuts[0]-.075,.11,3.40,3.27);
  const study=B?bounds(-2.655,-.495,3.60,6.30,3.31):bounds(.835,3.015,7.40,9.80,3.39);
  const nursery=B?bounds(-.345,1.505,6.42,8.52,3.31):bounds(3.165,5.595,9.92,12.61,3.39);
  if(c.photo) addLiving(c);
  else fit(addLiving,(_x,anchor)=>B?lounge[anchor??'right']:loungeA);
  addLivingMediaWall(c);
  if(c.photo){
    const photo={...c,fittings};
    addPhotoBedrooms(photo);
    addPhotoStorage(photo);
  }else{
    fit(addBedrooms,x=>x<cuts[0]?master:x<cuts[B?1:2]?study:nursery);
    const start=furniture.children.length;
    fitStorage(c);
    if(furniture.children.length>start)fittings.add(...furniture.children.slice(start));
  }
  return addLivingCeiling(c);
}

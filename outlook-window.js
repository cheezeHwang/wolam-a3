// Use a single visible glass interface per pane. The seal and outside guard
// retain an edge at grazing angles without tinting the view like a second wall.
export function photoWindow({THREE,mat}) {
  const pane=new THREE.MeshPhysicalMaterial({color:0xc6dce3,opacity:.055,transparent:true,
    depthWrite:false,roughness:.09,metalness:.18});
  const pvc=mat(0xe7e7e2,.32,.06);
  const gasket=mat(0x414843,.68);
  const guard=mat(0x626b69,.44,.42);
  return ({v,a,b,f,t,low,high,role},rail)=>{
    const center=(a+b)/2;
    for(const [l,r] of [[a+.030,center-.023],[center+.023,b-.030]]) {
      const glass=rail(v,l,r,f,.009,low+.029,high-.029,pane,false);
      glass.userData.hideInOverview=true;
      glass.receiveShadow=false;
    }
    for(const edge of [a+.014,center,b-.014]){
      rail(v,edge-.028,edge+.028,f,.102,low,high,pvc);
      rail(v,edge-.004,edge+.004,f+.049,.011,low+.025,high-.025,gasket,false);
    }
    for(const edge of [low+.013,high-.013]){
      rail(v,a,b,f,.126,edge-.021,edge+.021,pvc);
      rail(v,a+.026,b-.026,f+.060,.010,edge-.004,edge+.004,gasket,false);
    }
    const inward=role==='front'?1:-1;
    const handle=v?center-.055:center+.055;
    rail(v,handle-.014,handle+.014,f+inward*.064,.035,Math.min(high-.15,low+.63),Math.min(high-.043,low+.75),pvc);
    if(low>=.4)return;
    const outside=f-inward*(t/2+.044);
    const count=Math.ceil((b-a)/.115);
    for(let i=0;i<=count;i++){
      const p=a+(b-a)*(i+.5)/(count+1),post=i===0||i===count||i===Math.floor(count/2);
      const half=post?.014:.005;
      rail(v,p-half,p+half,outside,post?.032:.015,.135,1.05,guard);
    }
    rail(v,a,b,outside,.045,1.034,1.064,guard);
    rail(v,a,b,outside,.026,.139,.158,guard);
  };
}

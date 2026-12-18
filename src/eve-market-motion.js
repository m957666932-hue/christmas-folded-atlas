import { winterBreeze } from './winter-air.js';

const ease=(a,b,t)=>{
  const u=Math.max(0,Math.min(1,(t-a)/(b-a)));
  return u*u*(3-2*u);
};

// Flex the illustration above the scarf; keep the paws and the paper foot stationary.
function listeningFox(T,fox,effects) {
  const sheet=new T.PlaneGeometry(1,1,12,20).translate(0,.5,0);
  const vertices=sheet.attributes.position;
  const rest=vertices.array.slice();
  vertices.setUsage(T.DynamicDrawUsage);
  for(const layer of fox.pose.children)if(layer.isMesh)layer.geometry=sheet;
  let oldAngle=NaN;
  effects.push((t,on,reduced)=>{
    const phase=t%11.4;
    const attentive=ease(3.65,4.38,phase)*(1-ease(5.18,6.82,phase));
    const angle=reduced?0:.21*attentive+.026*Math.sin(t*1.66);
    if(Math.abs(angle-oldAngle)<.00015)return;
    oldAngle=angle;
    for(let i=0;i<vertices.count;i++){
      const x=rest[3*i],y=rest[3*i+1],w=ease(.47,.66,y),a=angle*w;
      const dx=(x-.045)*fox.width,dy=(y-.59)*fox.height;
      vertices.setXYZ(i,.045+(dx*Math.cos(a)-dy*Math.sin(a))/fox.width,.59+(dx*Math.sin(a)+dy*Math.cos(a))/fox.height,.065*w*Math.sin(a*2.4));
    }
    vertices.needsUpdate=true;
  });
}

function shedPowder(T,tree,index,effects) {
  // Each compact cluster disperses into separate chips as it drops from a branch.
  // A single dynamic mesh per tree follows the glue fold and its clipping plane.
  const chips=24,verts=6,geo=new T.BufferGeometry(),pos=new Float32Array(chips*verts*3);
  const attr=new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position',attr);
  const colors=new Float32Array(pos.length);
  const seeds=Array.from({length:chips},(_,i)=>{
    const h=k=>{const v=Math.sin((i+1)*29.357+index*10.331+k*11.79)*3581.817;return v-Math.floor(v);};
    const branch=i%3,level=[.64,.44,.58][branch],side=branch===1?-1:1;
    for(let j=0;j<verts;j++)colors.set([.78+h(2)*.12,.85+h(2)*.11,.90+h(2)*.08],3*(verts*i+j));
    return {x:tree.width*(side*(.41*(1-level))+.028*(h(1)-.5)),y:tree.height*(level+.043*h(2)),
      z:.048+h(3)*.06,release:3.07+.20*index+branch*.27+h(4)*.32,
      speed:.20+h(5)*.42,size:(i<5?.036:.014)+h(6)*.028,twist:h(7)*6.28};
  });
  geo.setAttribute('color',new T.BufferAttribute(colors,3));
  const snow=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,color:0xe0e9e9}));
  snow.frustumCulled=false;snow.name='Branch snow';tree.pose.add(snow);
  const shape=[[-1,-.38],[.32,-.8],[.9,.27],[-1,-.38],[.9,.27],[-.28,.86]];
  effects.push((t,on,reduced)=>{
    const phase=t%11.4;snow.visible=!reduced&&phase>=3&&phase<6.6;
    if(!snow.visible)return;
    for(let i=0;i<chips;i++){
      const s=seeds[i],a=Math.max(0,phase-s.release),y=s.y-a*a*1.19;
      const r=s.size*ease(0,.07,a)*ease(.03,.28,y),x=s.x+s.speed*a+.05*a*a;
      const z=s.z+.055*a*Math.sin(s.twist),theta=s.twist+1.8*a,cs=Math.cos(theta),sn=Math.sin(theta);
      for(let j=0;j<verts;j++){
        const [dx,dy]=shape[j];
        attr.setXYZ(i*verts+j,x+r*(dx*cs-dy*sn),y+r*(dx*sn+dy*cs),z+r*dx*.24);
      }
    }
    attr.needsUpdate=true;
  });
}

function cutBellTexture(T,map,inside){
  const canvas=document.createElement('canvas');canvas.width=map.image.width;canvas.height=map.image.height;
  const c=canvas.getContext('2d');
  c.drawImage(map.image,0,0);c.scale(canvas.width/137,canvas.height/180);
  c.globalCompositeOperation=inside?'destination-in':'destination-out';
  c.beginPath();c.moveTo(56,34);c.lineTo(115,34);c.lineTo(120,128);c.lineTo(51,129);
  c.lineTo(52,83);c.lineTo(57,62);c.closePath();c.fill();
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=map.colorSpace;tex.anisotropy=map.anisotropy;
  return tex;
}

function hangingBell(T,bell,effects,register){
  const pivot=new T.Group();pivot.position.set(.091*bell.width,.803*bell.height,.008);
  const faces=bell.pose.children.filter(m=>m.isMesh);
  bell.pose.add(pivot);
  let tapped=-Infinity,held=false;
  const strike=register(1,bell.face,(t,reduced)=>{
    tapped=t;
    held=reduced&&!held;
    return 79;
  });
  for(const plate of faces){
    const material=plate.material;
    const bellPaint=material.clone();bellPaint.map=cutBellTexture(T,material.map,true);
    const bracePaint=material.clone();bracePaint.map=cutBellTexture(T,material.map,false);
    plate.material=bracePaint;
    const moving=new T.Mesh(plate.geometry,bellPaint);moving.scale.copy(plate.scale);
    moving.position.copy(plate.position).sub(pivot.position);
    moving.position.z+=.011;
    pivot.add(moving);moving.receiveShadow=true;moving.castShadow=plate.castShadow;
    if(plate.castShadow){
      const old=plate.customDepthMaterial;
      moving.customDepthMaterial=old.clone();moving.customDepthMaterial.map=bellPaint.map;
      plate.customDepthMaterial=old.clone();plate.customDepthMaterial.map=bracePaint.map;
      moving.name='Swinging bell';
      register(1,moving,strike);
    }
  }
  let lastOn=0,armed=true,struckAt=null;
  effects.push((t,on,reduced,open)=>{
    if(t<tapped||open<.95){tapped=-Infinity;held=false;}
    if(on===0){struckAt=null;armed=true;}
    else if(on<lastOn)armed=true;
    else if(armed&&on>lastOn){struckAt=t;armed=false;}
    lastOn=on;
    const age=t-Math.max(struckAt??-Infinity,tapped);
    const swing=age<5?Math.sin(age*9.3)*Math.exp(-age*1.55):0;
    const force=tapped>=(struckAt??0) ? .57 : .32;
    pivot.rotation.z=reduced?(held ? .26 : 0):.014*Math.sin(t*1.12)+swing*force;
  });
}

function cocoaSteam(T,stall,effects){
  const c=document.createElement('canvas');c.width=64;c.height=144;
  const ctx=c.getContext('2d'),gradient=ctx.createLinearGradient(0,10,0,144);
  gradient.addColorStop(0,'rgba(255,251,235,0)');gradient.addColorStop(.35,'rgba(255,249,232,.74)');
  gradient.addColorStop(.83,'rgba(250,248,232,.69)');gradient.addColorStop(1,'rgba(250,246,230,0)');
  ctx.strokeStyle=gradient;ctx.lineCap='round';ctx.lineWidth=5;ctx.filter='blur(2px)';
  ctx.beginPath();ctx.moveTo(27,141);ctx.bezierCurveTo(2,104,60,101,39,71);ctx.bezierCurveTo(12,41,27,31,42,7);ctx.stroke();
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  const geo=new T.PlaneGeometry(1,1).translate(0,.5,0);
  for(const [i,pixel] of [172,243,317].entries()){
    const wisp=new T.Mesh(geo,new T.MeshBasicMaterial({map,transparent:true,side:T.DoubleSide,depthWrite:false}));
    const x=stall.width*(pixel/610-.5),y=stall.height*.414;
    wisp.renderOrder=2;stall.pose.add(wisp);
    effects.push(t=>{
      const p=(t*.43+i*.38)%1,swirl=Math.sin(p*Math.PI*2+i);
      wisp.position.set(x+.033*p*swirl,y+p*.20,.046);
      wisp.scale.set(.12+.12*p,.16+.28*p,1);wisp.rotation.z=-.12*swirl;
      wisp.material.opacity=.69*Math.sin(p*Math.PI);
    });
  }
}

export function installEveMarket(T,{chapters,effects,register}){
  const eve=chapters[0],market=chapters[1];
  const trees=eve.filter(c=>['fir','spruce','ribbonTree'].includes(c.name));
  trees.forEach((tree,index)=>{
    const delay=index*.12;
    effects[0].push((t,on,reduced)=>{
      const wind=winterBreeze(Math.max(0,t-delay)),phase=t-delay;
      tree.pose.rotation.z=reduced?0:-.047*wind+.010*Math.sin(phase*1.83+index)+.014*wind*Math.sin(phase*4.6);
    });
    if(tree.height>2.38)shedPowder(T,tree,index,effects[0]);
  });
  listeningFox(T,eve.find(c=>c.name==='fox'),effects[0]);
  hangingBell(T,market.find(c=>c.name==='bell'),effects[1],register);
  cocoaSteam(T,market.find(c=>c.name==='cocoa'),effects[1]);
  const lights=market.filter(c=>['garland','market'].includes(c.name)).flatMap(c=>c.pose.children
    .filter(m=>m.userData.paperGlow).map(light=>({light,x:c.x+light.position.x}))).sort((a,b)=>a.x-b.x);
  effects[1].push((t,on)=>{
    for(let i=0;i<lights.length;i++){
      const delay=.07+.73*i/(lights.length-1),lit=ease(delay,delay+.17,on);
      lights[i].light.material.opacity=.12+lit*(.78+.07*Math.sin(t*2.1+i));
    }
  });
}

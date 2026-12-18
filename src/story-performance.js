import * as T from 'three';
import {makeSpark} from '../film/spark.js';
import {createStoryLens} from './story-lens.js';
import {createInteractiveNote} from './interactive-note.js';

const byId=id=>document.getElementById(id);
const {smoothstep:s,lerp:mix,clamp}=T.MathUtils;
const station=new URL('../film/station.png',import.meta.url).href;
const first=['train','chimes','river','gear','star'];
const hints=[
  '轻点跟车，按住火车沿轨道推行',
  '手指划过灯串，逐个点亮星星',
  '轻点溪水或木桥，看看水面',
  '按住金色齿轮转一圈，再松手',
  '点一下树顶的星星，跟着星光找礼物'
];
const labels={
  train:'跟上小火车',door:'敲敲木门','0/cottage':'拆开门前的礼物',
  chimes:'拨动星星灯串',bell:'摇响铜铃',river:'轻点溪水，唤出小鱼',
  gear:'转动发条',star:'点亮树顶星星','4/under-star':'拆开星星下的礼盒',
  photo:'取出信笺',memory:'看看这张照片'
};

// The reader owns the page position. A close-up only chooses a point to
// orbit. Each object keeps simulating in its own chapter while inspected.
export function createExploration({scene,renderer,camera,scenery,dedication,enter,home,
  trigger,door,openGift,closeGift,reduced}){
  const explore=byId('explore-book'),hint=byId('explore-hint'),marker=byId('explore-marker');
  const wide=byId('wide-view'),canvas=renderer.domElement;
  const tip=byId('explore-tip');
  const note=createInteractiveNote({onRead:()=>dedication.read()});
  const spark=makeSpark(scene),sparkOffset=new T.Vector3();
  spark(-1,1);
  const {presents,air}=scenery;
  const hero=presents.parcels.find(p=>p.key==='4/under-star');
  let active=false,chapter=-1,target='',next='',currentGift='',lens;
  let sparkTime=Infinity,shown=false,substitute=false,plucking=false;
  const orbit={x:0,y:1.52,z:0,d:0,yaw:0,pitch:.4};
  const overviewDistance=()=>Math.max(16.6,14.4/(.5924*camera.aspect));
  const targetPose={...orbit};
  function prompt(name){
    next=name;
    let label=labels[name]||'回看全景';
    if(name==='gear'&&target==='gear')label='拖动齿轮上发条';
    if(name==='chimes'&&target==='chimes')label='划过灯串，弹一曲';
    if(name==='river'&&target==='river')label='再唤一次小鱼';
    if(name==='train'&&target==='train')label='再鸣一次笛';
    hint.querySelector('span').textContent=label;
    hint.hidden=name==='wide';
    tip.textContent=target?'':hints[chapter]||'';
    if(target==='gear')tip.textContent='按住齿轮转动，松手送出礼物';
    if(target==='train')tip.textContent='按住火车停下，沿轨道拖动';
    if(target==='chimes')tip.textContent=byId('sound').getAttribute('aria-pressed')==='true'
      ?'从左向右划过灯串':'点右上角扬声器，听星星的声音';
  }
  function focus(name){
    if(name!==target)home();
    target=name;
    wide.hidden=!name;
    document.body.classList.toggle('in-detail',Boolean(name));
  }
  function returnWide(){
    if(!active)return;
    note.close();closeGift();currentGift='';plucking=false;
    sparkTime=Infinity;spark(-1,1);
    if(substitute){
      presents.rewrap(hero.key);hero.photo=null;substitute=false;
    }
    focus('');prompt(first[chapter]);
  }
  function setActive(value){
    if(active===value)return;
    if(!value){
      returnWide();
      lens?.dispose();lens=null;
      air.resize(canvas.clientHeight,renderer.getPixelRatio());
      marker.hidden=true;
    }
    active=value;chapter=-1;orbit.d=0;
    document.body.classList.toggle('is-exploring',value);
    explore.setAttribute('aria-pressed',String(value));
    explore.querySelector('span').textContent=explore.title=value?'普通翻阅':'走进书里';
    if(value){lens=createStoryLens(T,renderer,scene);enter();}
    home();
  }
  function present(key){
    note.close();
    if(key===hero.key&&!hero.photo){
      hero.photo=station;substitute=true;
    }
    currentGift=key;
    focus(key);shown=false;
    openGift(key);
    prompt(key===hero.key?'photo':key==='0/cottage'&&dedication.personal?'memory':'wide');
  }
  function act(name,node=null){
    if(!active||chapter<0||hint.disabled)return;
    note.close();
    if(name==='wide'){returnWide();return;}
    if(name==='photo'){
      if(!shown)return;
      focus('photo');
      note.open(dedication.details);
      return;
    }
    if(name==='memory'){
      if(shown)dedication.read(true);
      return;
    }
    if(presents.parcels.some(p=>p.key===name)){present(name);return;}
    if(currentGift){closeGift();currentGift='';}
    if(name==='train'){
      trigger(node);
      if(chapter===0&&!reduced()){
        sparkOffset.copy(scenery.anchor(0,'train')).sub(new T.Vector3(1.26,.4,2.56));
        sparkTime=0;
      }
      focus('train');prompt(chapter===0?'door':'gear');
    }else if(name==='door'||name==='cottage'){
      door();focus('door');prompt('0/cottage');
    }else if(name==='star'||name==='festivalTree'){
      trigger(null);focus('star');prompt('4/under-star');
    }else if(name==='bell'&&chapter===1){
      trigger(node||scenery.targets(1).find(n=>n.name==='bell'));
      focus('bell');prompt('chimes');
    }else if(['chimes','river','gear'].includes(name)){
      trigger(node);focus(name);prompt(name);
    }else if(chapter===2&&['stag','Antlers and scarf'].includes(name)){
      focus('stag');prompt('river');
    }else trigger(node);
  }
  function tap(node){
    const reward=presents.rewardHits.get(node);
    if(reward){
      if(reward.key===hero.key){act('photo');return true;}
      if(reward.key==='0/cottage'&&dedication.personal){act('memory');return true;}
      return false;
    }
    act(scenery.focusName(chapter,node),node);
    return true;
  }
  function pose({dt,angle,baseTilt,zoom,aimY,holding}){
    const a=camera.aspect,portrait=a<.86;
    const scale=Math.max(1,.56/a);
    const overview=overviewDistance();
    const framing=(x,y,z,d,pitch,yaw)=>{
      Object.assign(targetPose,{x,y,z,d:d*zoom,yaw:yaw+angle-.065,
        pitch:clamp(pitch+baseTilt-(portrait?.47:.41),.065,1.21)});
    };
    if(target==='train'){
      const p=scenery.anchor(chapter,'train');
      // Follow the actual whistle, even after another tap changes its speed.
      // Lift over the trees as it rounds the rear of the circuit.
      const back=1-s(p.z,-1.7,2.3),side=s(Math.abs(p.x),2.4,5.45);
      framing(p.x*.84-.13,1.06-.39*back,p.z*.73,
        mix(6.48*scale,12.3*scale,back),.19+.89*back+.095*side,
        p.x*.119+.07);
    }else if(target==='door'){
      framing(1.25,1.29,-.22,6.25*scale,.16,-.19);
    }else if(target==='chimes'){
      const p=scenery.anchor(1,'chimes');
      framing(p.x,p.y-.64,p.z,Math.max(11.1,15.8/a),.18,0);
    }else if(target==='river'){
      framing(-2.48,1.09,1.41,6.92*scale,.32,-.25);
    }else if(target==='gear'){
      framing(portrait?2.26:1.69,1.12,.54,(portrait?9.3:7.7)*scale,.26,.12);
    }else if(target==='star'){
      framing(.72,2.22,-.48,11.27*scale,.18,-.085);
    }else if(target==='photo'){
      framing(.35,.76,2.03,7.67*scale,.225,-.10);
    }else if(currentGift){
      const p=scenery.anchor(chapter,currentGift);
      const amount=presents.amount(currentGift);
      const open=s(amount,.13,.49);
      if(p)framing(p.x,p.y+.13+open*.84,p.z+.08,mix(4.4,6.65,open)*scale,
        .32-.10*open,p.x>1?.08:-.14);
      else framing(0,1.47,0,overview,.42,.065);
    }else if(target){
      const p=scenery.anchor(chapter,target);
      framing(p.x,p.y+.15,p.z,(target==='stag'?8.9:6.1)*scale,.22,-.14);
    }else framing(0,aimY+.04,0,overview,portrait?.46:.41,.065);
    const k=holding&&orbit.d?0:orbit.d===0||reduced()?1:1-Math.exp(-dt*(target==='train'?7.6:6.9));
    for(const key in orbit)orbit[key]=mix(orbit[key],targetPose[key],k);
    const {x,y,z,d,pitch,yaw}=orbit;
    camera.position.set(x+d*Math.sin(yaw)*Math.cos(pitch),y+d*Math.sin(pitch),z+d*Math.cos(yaw)*Math.cos(pitch));
    camera.lookAt(x,y,z);camera.updateMatrixWorld();
    return d;
  }
  function update(state){
    const {position,settled,dt}=state;
    if(!settled||position!==chapter){
      if(target||note.active||sparkTime<4)returnWide();
      if(settled){
        chapter=position;prompt(first[chapter]);
      }
    }
    if(currentGift)shown=presents.amount(currentGift)>.5;
    hint.disabled=!settled||((next==='photo'||next==='memory')&&!shown);
    const distance=pose(state);
    const near=1-s(distance,6,18);
    air.resize(canvas.clientHeight*(1-.5*near),renderer.getPixelRatio());
    if(sparkTime<4){sparkTime+=dt;spark(sparkTime,canvas.height,sparkOffset);}
    let at=null;
    if(settled&&!note.active&&!plucking&&next!=='wide'&&next!=='photo'&&next!=='memory'&&
        !(target===next&&['chimes','river','gear'].includes(target))){
      at=scenery.anchor(chapter,next);
      if(next==='train'&&at.z<-.2)at=null;
    }
    marker.hidden=true;
    if(at){
      at.project(camera);
      if(Math.abs(at.x)<.94&&at.y<.78&&at.y>-.74&&at.z<1){
        marker.hidden=false;
        marker.style.transform='translate3d('+((at.x+1)*canvas.clientWidth*.5)+'px,'+
          ((1-at.y)*canvas.clientHeight*.5)+'px,0)';
      }
    }
    return orbit.yaw;
  }
  function render(clock,dawn){
    const close=1-s(orbit.d,6,17);
    lens.render(camera,{clock,focus:orbit.d,stop:.36+close*1.33,drift:0,bloom:.077,
      strength:.68+.32*close,sun:dawn});
  }
  explore.addEventListener('click',()=>setActive(!active));
  byId('sound').addEventListener('click',()=>{if(active&&target==='chimes')prompt(next);});
  wide.addEventListener('click',returnWide);
  hint.addEventListener('click',()=>act(next));
  return {setActive,returnWide,tap,update,render,overviewDistance,
    get active(){return active;},get focused(){return !!target;},
    get noted(){return note.active;},
    get guidedGift(){return currentGift;},
    get closeness(){return active?1-s(orbit.d,6,18):0;},
    gesture(kind,dragging){
      plucking=dragging;
      if(!dragging&&kind&&kind!=='train'){focus(kind);prompt(kind);}
    },
    dismiss(){if(note.active)note.close();else returnWide();}
  };
}

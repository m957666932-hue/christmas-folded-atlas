import { createWrappedBox, lightWrapping } from './wrapped-box.js';
import { keepsakes, prepareKeepsakes } from './gift-keepsakes.js';
import { createGiftGlitter } from './gift-glitter.js';
import { createPhotoCard } from './photo-card.js';

// A parcel has a stable identity even when its lid is shut or its page is hidden.
// Only the currently inspected present stays open; ownership belongs to the album.
export async function createPresents(T){
  const buildKeepsake=await prepareKeepsakes(T);
  const parcels=[], records=new Map(), hitKeys=new Map(), rewardHits=new Map();
  const targets=Array.from({length:5},()=>[]);
  const addGlitter=createGiftGlitter(T), photo=createPhotoCard(T);
  const smooth=T.MathUtils.smoothstep;
  let selected=null, awaitingReveal=false, rewinding=false, time=0;
  // A little concertina of folded paper pushes the keepsake out of its lining.
  const tab=new T.BufferGeometry(),vertices=[],shades=[],indices=[];
  for(let row=0;row<5;row++){
    const z=.04+(row%2?-.09:.015),tone=row%2?.64:.91;
    for(const x of [-.085,.085]){
      vertices.push(x,row/4,z);shades.push(tone,.92*tone,.72*tone);
    }
    const i=row*2;
    if(row<4)indices.push(i,i+1,i+2,i+1,i+3,i+2);
  }
  tab.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  tab.setAttribute('color',new T.Float32BufferAttribute(shades,3));
  tab.setIndex(indices);tab.computeVertexNormals();
  const tabStock=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});

  function make(chapter,id,style,reward,size,pool){
    const key=chapter+'/'+id, gift=keepsakes[reward];
    const box=createWrappedBox(T,style), figure=buildKeepsake(reward);
    const parcel={key,chapter,gift,photo:null};
    box.root.name='Wrapped present — '+gift.name;
    box.root.scale.setScalar(size);
    const spring=new T.Mesh(tab,tabStock);
    spring.position.y=.15;spring.scale.y=.01;spring.receiveShadow=true;
    box.root.add(figure,spring);
    figure.visible=false;
    box.setOpen(0);
    parcels.push(parcel);
    const faces=figure.children.filter(child=>child.isMesh && child.material.map);
    for(const face of faces)rewardHits.set(face,parcel);
    const light=new T.Vector4(0,0,0,Number(box.cream));
    const glitter=addGlitter(box.root,parcels.length,light,pool);
    records.set(key,{parcel,box,figure,spring,faces,light,glitter,amount:0});
    for(const mesh of box.targets){
      targets[chapter].push(mesh);
      hitKeys.set(mesh,key);
    }
    return box.root;
  }

  function preparePhoto(key){
    const r=records.get(key);
    if(r?.parcel.photo&&photo.holder.parent!==r.box.root){
      photo.mount(r.parcel,r.box.root);
      rewardHits.set(photo.card,r.parcel);
    }
  }
  function open(key){
    const r=records.get(key);
    if(!r)return;
    rewinding=r.amount>.05;
    preparePhoto(key);
    selected=key;
    awaitingReveal=true;
    return r.parcel;
  }

  function close(){
    selected=null;
    rewinding=awaitingReveal=false;
  }

  function rewrap(key){
    const r=records.get(key);
    if(!r)return;
    if(selected===key)close();
    if(photo.holder.parent===r.box.root){
      photo.holder.removeFromParent();
      rewardHits.delete(photo.card);
    }
    r.amount=0;r.box.setOpen(0);r.figure.visible=false;r.spring.scale.y=.01;
  }

  function pop(r,p,opening,reduced){
    r.amount=p;
    const lid=smooth(p,0,.35);
    const settle=Math.max(0,p-.35);
    r.box.setOpen(lid+(opening ? .07*Math.sin(24*settle)*Math.exp(-8*settle) : 0));
    // The paper spring waits for the front lip to clear, then makes a large
    // first jump and two increasingly small rebounds on the way to rest.
    const release=smooth(p,.215,.49);
    const wave=Math.max(0,p-.49);
    const extra=opening&&!reduced ? .56*release*Math.cos(wave*19)*Math.exp(-7.6*wave)*(1-smooth(p,.78,1)) : 0;
    const isCard=photo.holder.parent===r.box.root&&photo.ready;
    const prize=isCard?photo.holder:r.figure;
    r.figure.visible=!isCard&&release>.002;
    if(photo.holder.parent===r.box.root)photo.holder.visible=isCard&&release>.002;
    const resting=opening&&!reduced?smooth(p,.72,1):0;
    const rise=.87*release+extra+.026*resting*Math.sin(time*2.9);
    prize.position.set(0,.16+rise,.052+release*.085);
    prize.scale.setScalar(.12+(isCard ? .88 : .98)*release+.13*extra);
    prize.rotation.set((isCard?-.24:-.12)*release-.21*extra,
      (1-release)*-.52+.30*extra+.067*resting*Math.sin(time*1.85),
      (isCard?-.061:0)+.21*extra+.022*resting*Math.cos(time*2.2));
    r.spring.scale.y=prize.position.y-.15;
  }

  function update(position,dt,reduced,paper=1,collected,closeup=0){
    if(!reduced)time+=dt;
    let discovered=null;
    for(const [key,r] of records){
      const distance=Math.abs(position-r.parcel.chapter);
      if(distance>.035&&(r.amount||selected===key))rewrap(key);
      const active=smooth(paper*(1-distance),.89,1);
      if(selected===key&&(r.amount===0||reduced))rewinding=false;
      const opening=selected===key&&!rewinding;
      const p=reduced?Number(opening):opening?Math.min(1,r.amount+dt/1.23):Math.max(0,r.amount-dt/.38);
      if(p!==r.amount||opening)pop(r,p,opening,reduced);
      r.glitter({time,amount:p,reduced,active,opening,found:collected?.has(key),hasPhoto:!!r.parcel.photo,closeup});
      if(opening && p>=.96 && awaitingReveal){
        awaitingReveal=false;discovered=r.parcel;
      }
    }
    return discovered;
  }
  function pickableFigures(chapter){
    const record=records.get(selected);
    if(record?.parcel.chapter!==chapter||record.amount<.48||rewinding)return [];
    return photo.holder.visible&&photo.holder.parent===record.box.root?[photo.card]:record.faces;
  }
  function stow(){for(const key of records.keys())rewrap(key);}
  function lightBoxes(){
    for(const {box,light} of records.values())lightWrapping(box,light);
  }
  return {make,preparePhoto,open,close,update,stow,rewrap,lightBoxes,parcels,targets,pickableFigures,rewardHits,
    keyFor:mesh=>hitKeys.get(mesh),amount:key=>records.get(key)?.amount??0};
}

const shelf='christmas-folded-atlas.keepsakes.v1';
export function readGiftShelf(){
  try{
    const entries=JSON.parse(localStorage.getItem(shelf)??'[]');
    return new Set(Array.isArray(entries)?entries.filter(k=>typeof k==='string'):[]);
  }catch{return new Set();}
}
export function rememberGift(collected,key){
  for(const saved of readGiftShelf())collected.add(saved);
  collected.add(key);
  try{localStorage.setItem(shelf,JSON.stringify([...collected]));}catch{}
}
export {shelf as giftShelfKey};

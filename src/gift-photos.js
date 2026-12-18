import { chapters } from './ui.js';
import { readPhotos, savePhoto, removePhoto } from './gift-photo-store.js';

// Labels describe the ribbon's location without spoiling the illustrated prize.
const places = {
  cottage:'Front steps', gingerbread:'Gingerbread stall', pavilion:'Pavilion', cocoa:'Cocoa stall',
  footbridge:'Footbridge', toybench:'Toy bench', woodshop:'Woodshop', carver:'Carver’s bench',
  ribbon:'Ribbon table', delivery:'Delivery chute', 'under-star':'Front centre', 'tree-left':'Left bough',
  stocking:'Stocking', pine:'Under the pine', mantel:'Mantel', sleigh:'Sleigh', 'tree-right':'Right bough',
  hearth:'Hearth'
};
export function createPhotoGifts(parcels, onOpen, onChange) {
  const el=id=>document.getElementById('photo-'+id);
  const panel=el('drawer'), choices=el('parcel'), preview=el('preview'), file=el('file');
  const print=el('print'), actions=el('actions'), remove=el('remove'), status=el('status');
  const options=new Map();
  let parcel, pending=false, confirming=false, storageError='';
  function updateOption(p){
    options.get(p).textContent=(p.photo?'✦  ':'')+chapters[p.chapter].title.join(' ')+'  ·  '+places[p.key.split('/')[1]];
  }
  for(const p of parcels){
    const option=new Option('',p.key);
    options.set(p,option);choices.add(option);updateOption(p);
  }

  function setPhoto(p,blob){
    const old=p.photo;
    p.photo=blob?URL.createObjectURL(blob):null;
    updateOption(p);
    if(old)URL.revokeObjectURL(old);
  }
  const loaded=document.getElementById('gift-payload') ? Promise.resolve() : readPhotos().then(photos=>{
    for(const p of parcels)if(photos.has(p.key))setPhoto(p,photos.get(p.key));
  }).catch(error=>{storageError=error.message;});
  function message(text='',error=false){
    status.textContent=text;status.classList.toggle('error',error);
  }
  function busy(value){
    pending=value;
    for(const control of [choices,print,...actions.querySelectorAll('button')])control.disabled=value;
  }
  function render(){
    const filled=Boolean(parcel.photo);
    confirming=false;
    remove.textContent='Remove';
    panel.classList.remove('enlarged');
    choices.value=parcel.key;
    preview.hidden=actions.hidden=!filled;
    el('prompt').hidden=filled;
    if(filled)preview.src=parcel.photo;else preview.removeAttribute('src');
    print.setAttribute('aria-label',filled?'Enlarge photo':'Choose a photo');
    if(storageError)message(storageError,true);
    else message(filled?'Saved in this present.':'');
  }
  function show(p){
    if(!p)return;
    parcel=p;
    render();
    panel.showModal();
    panel.scrollTop=0;
  }
  choices.addEventListener('change',()=>{
    parcel=parcels.find(p=>p.key===choices.value);
    render();
  });
  print.addEventListener('click',()=>{
    if(!parcel.photo){file.click();return;}
    const zoom=panel.classList.toggle('enlarged');
    print.setAttribute('aria-label',zoom?'Reduce photo':'Enlarge photo');
    panel.scrollTop=0;
  });
  async function change(image){
    if(pending)return;
    const target=parcel;
    confirming=false;
    remove.textContent='Remove';
    busy(true);message(image?'Printing your photo…':'Removing photo…');
    try{
      const blob=image?await savePhoto(target.key,image):await removePhoto(target.key);
      onChange(target.key);
      setPhoto(target,blob);
      storageError='';
      if(parcel===target){
        render();
        if(!image)message('Photo removed. Your illustrated keepsake is still here.');
      }
    }catch(error){
      message(error.message,true);
    }finally{busy(false);}
  }
  el('change').addEventListener('click',()=>file.click());
  file.addEventListener('change',()=>{
    const selected=file.files[0];
    file.value='';
    if(selected)change(selected);
  });
  remove.addEventListener('click',()=>{
    if(confirming){change(null);return;}
    confirming=true;remove.textContent='Confirm';
    message('Remove this photo from the present? The original file will stay on your device.');
  });
  el('open').addEventListener('click',()=>{
    panel.close();
    onOpen(parcel.key);
  });
  el('close').addEventListener('click',()=>panel.close());
  panel.addEventListener('click',event=>{
    if(event.target!==panel)return;
    const r=panel.getBoundingClientRect();
    if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)panel.close();
  });
  panel.addEventListener('keydown',event=>event.stopPropagation());
  panel.addEventListener('close',()=>{
    preview.removeAttribute('src');
    el('gifts').focus({preventScroll:true});
  });
  return {show,loaded};
}

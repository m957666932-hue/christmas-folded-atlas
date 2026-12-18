import { makePaper } from '../film/type.js';

async function stock(){
  const sources=[
    new URL('../assets/stock/rag-stock.webp',import.meta.url).href,
    new URL('../assets/vector/north-seal.svg',import.meta.url).href
  ];
  return Promise.all(sources.map(async src=>{
    const image=new Image();
    image.src=src;
    await image.decode();
    return image;
  }));
}

function print(images,details){
  const {note,ticket}=makePaper(...images,details);
  if(ticket&&details.from){
    const ink=note.getContext('2d');
    ink.textAlign='right';ink.textBaseline='middle';
    ink.font='32px KaiTi,"Kaiti SC",SimSun,serif';
    ink.fillStyle='#703c29';
    ink.fillText('—— '+details.from,824,389,690);
  }
  return {note:note.toDataURL(),ticket:ticket?.toDataURL()};
}

// The exposed edge is the actual drag handle. The print above it slides
// behind the paper while the rest of the scene remains touchable.
export function createInteractiveNote({onRead}){
  const paper=stock().catch(()=>null);
  const root=document.createElement('section');
  root.id='interactive-note';root.hidden=true;root.lang='zh-CN';
  root.setAttribute('aria-label','圣诞来信');
  root.innerHTML=`
    <div class="note-pocket">
      <button type="button" class="signed-note"><img alt="" draggable="false"><span hidden></span></button>
      <button type="button" id="pull-ticket" aria-controls="unfold-letter">
        <img alt="" draggable="false">
        <span aria-hidden="true">向下抽出车票 <svg class="icon" viewBox="0 0 24 24"><path d="M12 3v17m-7-7 7 7 7-7"/></svg></span>
      </button>
    </div>
    <button type="button" id="unfold-letter">展开信件</button>`;
  document.getElementById('atlas').append(root);
  const slip=root.querySelector('.signed-note'),ticket=root.querySelector('#pull-ticket');
  const read=root.querySelector('#unfold-letter'),fallback=slip.querySelector('span');
  const front=slip.querySelector('img'),stub=ticket.querySelector('img');
  let edition=0,drag=null,ignoreClick=false;
  function settle(out){
    root.classList.toggle('ticket-out',out);
    ticket.style.removeProperty('--pull');
    ticket.setAttribute('aria-expanded',String(out));
    ticket.setAttribute('aria-label',out?'收回双人车票':'抽出双人车票');
    read.hidden=!out&&!ticket.hidden;
  }
  function close(){
    edition++;
    root.hidden=true;
    if(drag&&ticket.hasPointerCapture(drag.id))ticket.releasePointerCapture(drag.id);
    drag=null;ignoreClick=false;
    root.classList.remove('pulling');
  }
  async function open(details={}){
    close();
    const current=edition;
    root.hidden=false;
    const message=details.promise||details.caption||details.greeting||('致'+(details.to||'你'));
    slip.setAttribute('aria-label',message+'，展开信件');
    fallback.textContent=message;
    fallback.hidden=false;front.hidden=ticket.hidden=true;
    settle(false);
    const images=await paper;
    if(edition!==current||!images)return;
    const prints=print(images,details);
    front.src=prints.note;
    if(prints.ticket)stub.src=prints.ticket;
    fallback.hidden=true;front.hidden=false;ticket.hidden=!prints.ticket;
    settle(false);
  }
  function unfold(){
    if(root.hidden)return;
    close();
    onRead();
  }
  slip.addEventListener('click',unfold);
  read.addEventListener('click',unfold);
  ticket.addEventListener('pointerdown',e=>{
    if(drag||e.button!==0)return;
    ignoreClick=false;
    const start=Number(root.classList.contains('ticket-out'));
    drag={id:e.pointerId,y:e.clientY,start,progress:start,range:Math.max(32,ticket.offsetWidth*.196)};
    ticket.setPointerCapture(e.pointerId);
  });
  ticket.addEventListener('pointermove',e=>{
    if(e.pointerId!==drag?.id)return;
    const dy=e.clientY-drag.y;
    if(!ignoreClick&&Math.abs(dy)<4)return;
    ignoreClick=true;
    root.classList.add('pulling');
    drag.progress=Math.max(0,Math.min(1,drag.start+dy/drag.range));
    ticket.style.setProperty('--pull',drag.progress);
  });
  function finish(e){
    if(e.pointerId!==drag?.id)return;
    const {start,progress}=drag;
    drag=null;
    root.classList.remove('pulling');
    settle(e.type==='pointerup' ? progress>=(start ? .63 : .37) : Boolean(start));
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture'])ticket.addEventListener(event,finish);
  ticket.addEventListener('click',e=>{
    if(!ignoreClick||e.detail===0)settle(!root.classList.contains('ticket-out'));
    ignoreClick=false;
  });
  return {open,close,get active(){return !root.hidden;}};
}

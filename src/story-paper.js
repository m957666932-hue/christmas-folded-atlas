import {MathUtils} from 'three';
import {makePaper} from '../film/type.js';

const smooth=MathUtils.smoothstep;
async function paperStock(){
  const sources=[
    new URL('../assets/stock/rag-stock.webp',import.meta.url).href,
    new URL('../assets/vector/north-seal.svg',import.meta.url).href
  ];
  return Promise.all(sources.map(async url=>{
    const image=new Image();image.src=url;
    await image.decode();
    return image;
  }));
}

// All movement, including the title and ticket, is sampled from the book's
// clock. Pausing or replaying never leaves an independent transition running.
export function createStoryPaper(parent){
  const stock=paperStock().catch(()=>null);
  parent.innerHTML='<div class="opening-lines"><div class="train-line"><b></b><i>✦</i></div>'+
    '<div class="winter-title"><i>✦</i><b>寄给你的第一个冬天</b><em>Christmas Folded Atlas</em></div></div>'+
    '<div class="letter-slips"><img alt=""><img alt=""></div>';
  const [lines,slips]=parent.children;
  const [hook,title]=lines.children;
  const [note,ticket]=slips.children;
  let edition=0;
  function clear(){
    edition++;
    lines.hidden=slips.hidden=true;
    note.removeAttribute('src');ticket.removeAttribute('src');
  }
  function prepare(details={}){
    clear();
    const current=edition;
    const hasTicket=Boolean(details.promise);
    hook.firstElementChild.textContent=hasTicket?'这趟列车，只卖两张票。':'这趟列车，为你而来。';
    ticket.hidden=!hasTicket;
    slips.classList.toggle('unaccompanied',!hasTicket);
    stock.then(images=>{
      if(edition!==current||!images)return;
      const prints=makePaper(...images,details);
      note.src=prints.note.toDataURL();
      if(prints.ticket)ticket.src=prints.ticket.toDataURL();
    });
  }
  function update(t){
    lines.hidden=t>=4.16;
    if(!lines.hidden){
      const first=t<2.5;
      const opacity=first?smooth(t,-.02,.19)*(1-smooth(t,2.04,2.45)):
        smooth(t,2.52,2.89)*(1-smooth(t,3.86,4.16));
      hook.hidden=!first;title.hidden=first;
      lines.style.opacity=opacity;
      (first?hook:title).style.transform='translateY('+(1-opacity)*16+'px)';
    }
    slips.hidden=t<=13.53||t>=16.7;
    if(slips.hidden)return;
    const rise=smooth(t,13.53,14.19),slide=smooth(t,13.82,14.48);
    const release=smooth(t,16.12,16.7);
    const zoom=.92+.043*rise+.030*smooth(t,14.17,16.25)+release*.085;
    const angle=.038-.069*rise+.011*(t-14)+.07*release;
    slips.style.opacity=1-release;
    slips.style.transform='translate(-50%,'+(-release*13)+'%) rotate('+angle+'rad) scale('+zoom+')';
    note.style.transform='translateY('+132*(1-rise)+'cqh) rotateX('+42*(1-rise)+'deg)';
    ticket.style.transform='translateY('+110*(1-slide)+'cqh) rotate('+(-.11+.057*slide)+'rad)';
  }
  clear();
  return {prepare,update,clear};
}

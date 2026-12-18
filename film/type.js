import {MathUtils as M} from 'three';
const smooth=M.smoothstep,pi=Math.PI;
const song='SimSun,"Songti SC",serif',kai='KaiTi,"Kaiti SC",SimSun,serif';
const ink='#552821',gold='#e6bd76',pearl='#fff1cb';
const line=(c,x,y,u,v,color,width=2)=>{
  c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=color;c.lineWidth=width;c.stroke();
};
function text(c,word,x,y,font,fill,tracking=0){
  c.font=font;c.textAlign='center';c.fillStyle=fill;
  c.letterSpacing=tracking+'px';c.fillText(word,x+tracking/2,y);c.letterSpacing='0px';
}
function star(c,x,y,r,color){
  c.beginPath();
  for(let k=0;k<16;k++){
    const d=r*(k%2?.185:k%4?.53:1),a=k*pi/8;
    c.lineTo(x+d*Math.cos(a),y+d*Math.sin(a));
  }
  c.closePath();c.fillStyle=color;c.fill();
}
function rule(c,x,y,w,color){
  for(const side of [-1,1]){
    line(c,x+side*32,y,x+side*w,y,color,1.4);
    star(c,x+side*(w+8),y,6,color);
  }
  star(c,x,y,19,color);
}
async function image(url){
  const img=new Image();img.src=url;await img.decode();return img;
}
function stock(c,fibre,opacity){
  c.save();c.globalAlpha=opacity;c.globalCompositeOperation='multiply';
  c.fillStyle=c.createPattern(fibre,'repeat');c.fillRect(0,0,1000,920);c.restore();
}
// Measure actual glyphs, including the device's Chinese fallback font. Keep
// the whole 44-character invitation on the slip, with room for the ticket.
function inscription(c,details){
  const copy=details.promise||details.caption||details.greeting||('致'+(details.to||'你'));
  const letters=Array.from(copy.replace(/\s+/g,' ').trim());
  if(letters.length>44)letters.splice(43,letters.length,'…');
  let lines,size;
  for(size=66;size>=42;size-=2){
    c.font=size+'px '+kai;
    lines=[];
    let start=0;
    while(start<letters.length){
      let end=start+1,breakAt=start;
      while(end<letters.length&&c.measureText(letters.slice(start,end+1).join('')).width<=775){
        if(/[。！？；，、,.!?\s]/u.test(letters[end-1]))breakAt=end;
        end++;
      }
      if(end<letters.length){
        if(/[。！？；，、,.!?]/u.test(letters[end]))end++;
        else if(size>42&&breakAt-start>(end-start)*.56)end=breakAt;
      }
      lines.push(letters.slice(start,end).join('').trim());start=end;
    }
    if(lines.length<=2||lines.length===3&&size<=54)break;
  }
  c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle';
  const center=details.promise?245:247;
  const gap=Math.min(size*1.38,186/Math.max(1,lines.length-1),lines.length===3?64:88);
  lines.forEach((v,i)=>c.fillText(v,450,center+gap*(i-(lines.length-1)/2),792));
  if(!details.promise&&details.from){
    c.font='32px '+kai;c.textAlign='right';c.fillText('—— '+details.from,821,382,680);
  }
}
function departure(plan){
  const digits='零一二三四五六七八九';
  const stamp=plan.normalize('NFKC').replace(/[两〇]/g,s=>s==='两'?'二':'零')
    .replace(/[零一二三四五六七八九]/g,s=>digits.indexOf(s))
    .replace(/(\d)?十(\d)?/g,(_,a,b)=>(a||'1')+(b||'0'));
  const match=stamp.match(/([01]?\d|2[0-3])\s*(?:[:点时])\s*([0-5]?\d|半)/);
  if(!match)return '';
  const [,h,m]=match;
  return h.padStart(2,'0')+':'+(m==='半'?'30':m.padStart(2,'0'));
}
export function makePaper(fibre,seal,details){
  // Print the letter and perforated ticket separately. The ticket moves a
  // little later than the letter, like a keepsake slipping out of the fold.
  const note=document.createElement('canvas');
  note.width=900;note.height=444;
  const c=note.getContext('2d');
  const paper=c.createLinearGradient(12,0,470,380);
  paper.addColorStop(0,'#f8e3b5');paper.addColorStop(.56,'#fff5db');paper.addColorStop(1,'#e3c18f');
  c.fillStyle=paper;c.fillRect(0,0,900,444);stock(c,fibre,.09);
  c.strokeStyle='#b18b59';c.lineWidth=2;c.strokeRect(15,15,870,414);
  c.strokeStyle='#c5a26e';c.strokeRect(22,22,856,400);
  text(c,'CHRISTMAS  POST',450,83,'bold 24px Georgia','#83462f',7);
  rule(c,450,113,160,'#b18041');
  if(details)inscription(c,details);
  else{
    text(c,'周六，老车站见。',450,212,'68px '+kai,ink,4);
    text(c,'你带相机，我带热可可。',450,304,'62px '+kai,ink,2);
  }
  c.save();c.shadowColor='#5d2b1c66';c.shadowBlur=6;c.shadowOffsetY=8;
  c.drawImage(seal,741,28,126,126);c.restore();
  if(details&&!details.promise)return {note,ticket:null};
  const ticket=document.createElement('canvas');ticket.width=932;ticket.height=278;
  const g=ticket.getContext('2d');
  g.fillStyle='#d5ad68';g.fillRect(0,0,932,278);
  const pine=g.createLinearGradient(0,0,930,280);
  pine.addColorStop(0,'#173f36');pine.addColorStop(.43,'#215247');pine.addColorStop(1,'#052a28');
  g.fillStyle=pine;g.fillRect(5,5,922,268);stock(g,fibre,.38);
  for(const inset of [14,20]){
    g.strokeStyle=gold;g.lineWidth=inset===14?2:1;
    g.strokeRect(inset,inset,932-2*inset,278-2*inset);
  }
  g.save();g.globalAlpha=.19;
  for(let i=0;i<20;i++){
    g.beginPath();g.moveTo(38,135+i*5);
    for(let x=38;x<890;x+=4)g.lineTo(x,133+4*i+21*Math.sin(x*.034+i*.146));
    g.stroke();
  }
  g.restore();
  g.save();g.setLineDash([10,7]);line(g,710,20,710,258,gold,2);g.restore();
  for(const y of [0,278]){
    g.save();g.globalCompositeOperation='destination-out';
    g.beginPath();g.arc(710,y,26,0,pi*2);g.fill();g.restore();
  }
  text(g,'NORTH POLE EXPRESS',365,74,'bold 26px Georgia',gold,5);
  const time=details?departure(details.promise):'06:07';
  text(g,time||'N° 12',210,207,'italic 105px Georgia',pearl);
  text(g,'圣 诞 双 人 票',533,160,'bold 38px '+song,pearl,1);
  if(details){
    g.font='31px '+kai;g.fillStyle=gold;
    const names=[details.to,details.from].filter(Boolean).join('  &  ');
    if(g.measureText(names).width>325){
      g.font='23px '+kai;
      g.fillText(details.to||'',533,196,311);g.fillText(details.from||'',533,227,311);
    }else g.fillText(names,533,218,310);
  }else text(g,'CARRIAGE   N°  12',533,213,'24px Georgia',gold,2);
  text(g,'ADMIT',811,78,'bold 22px Georgia',gold,4);
  text(g,'02',811,189,'italic 98px Georgia',pearl);
  text(g,'SEATS',811,232,'20px Georgia',gold,4);
  for(const x of [101,625])star(g,x,64,15,gold);
  return {note,ticket};
}
export async function lettering(){
  const images=await Promise.all(['../assets/stock/rag-stock.webp','../assets/vector/north-seal.svg'].map(image));
  const {note,ticket}=makePaper(...images);
  return (c,t)=>{
    c.save();c.scale(c.canvas.width/1080,c.canvas.height/1920);
    // The first line sits above the engine. Resolve the title only after
    // the pull-back exposes the spine of the book.
    const hook=smooth(t,-.02,.19)*(1-smooth(t,2.04,2.45));
    const title=smooth(t,2.52,2.89)*(1-smooth(t,3.86,4.16));
    if(hook+title>0){
      c.save();c.globalAlpha=hook+title;
      const wash=c.createLinearGradient(0,0,0,735);
      wash.addColorStop(0,'#031626ba');wash.addColorStop(.49,'#03152480');wash.addColorStop(1,'#08121b00');
      c.fillStyle=wash;c.fillRect(0,0,1080,740);
      c.shadowColor='#140b04';c.shadowBlur=14;c.shadowOffsetY=4;
      if(hook>0){
        c.translate(0,18*(1-hook));
        text(c,'这趟列车，只卖两张票。',540,342,'bold 72px '+song,pearl,6);
        rule(c,540,397,116,gold);
      }else{
        c.translate(0,30*(1-title));
        rule(c,540,293,162,gold);
        text(c,'寄给你的第一个冬天',540,430,'bold 93px '+song,pearl,8);
        text(c,'Christmas Folded Atlas',540,529,'italic 60px Georgia',gold,1.2);
      }
      c.restore();
    }
    const f=smooth(t,13.53,14.19),slip=smooth(t,13.82,14.48);
    if(f>0){
      c.save();
      const push=Math.pow(smooth(t,16.08,16.63),2);
      c.translate(526,1210-94*push);
      const zoom=.92+.043*f+.030*smooth(t,14.17,16.25)+push*.17;
      c.scale(zoom,zoom);
      c.rotate(.038-.069*f+.011*(t-14)+.09*push);
      c.shadowColor='#32190480';c.shadowOffsetY=15;c.shadowBlur=35;
      c.drawImage(note,-450,-307+1230*(1-f));
      c.rotate(-.11+.057*slip);c.shadowOffsetY=9;c.shadowBlur=24;
      c.drawImage(ticket,-466,58+1002*(1-slip));
      c.restore();
    }
    // A short gold wash over the cut from the printed ticket to the train.
    const cut=t<0?t+18:t;
    if(cut>16.08&&cut<16.99){
      const delta=cut-16.5;
      const r=1540+3050*delta;
      if(r>0){
        const x=460+2400*delta;
        const flash=c.createRadialGradient(x,1100,0,x,1100,r*1.65);
        flash.addColorStop(0,'#fffdeb');flash.addColorStop(.46,'#fff0b9');flash.addColorStop(1,'#ffb05100');
        c.globalAlpha=Math.exp(-Math.pow(delta/.142,2));
        c.globalCompositeOperation='screen';c.fillStyle=flash;c.fillRect(0,0,1080,1920);
      }
    }
    c.restore();
  };
}

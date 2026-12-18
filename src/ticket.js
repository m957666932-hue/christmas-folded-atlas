// The souvenir uses the unpersonalized Winter Express scene. The guest's
// photo and letter remain inside the book, separate from the printable ticket.
export const printURL=new URL('../assets/keepsakes/eve-print.jpg',import.meta.url).href;
const sealURL=new URL('../assets/vector/north-seal.svg',import.meta.url).href;
const paperURL=new URL('../assets/stock/rag-stock.webp',import.meta.url).href;

async function loadImage(url){
  const img=new Image();img.src=url;
  await img.decode();return img;
}

export async function saveTicket({to,from,promise}){
  const [scene,seal,paper]=await Promise.all([printURL,sealURL,paperURL].map(loadImage));
  const canvas=document.createElement('canvas');
  canvas.width=1080;canvas.height=1350;
  const ctx=canvas.getContext('2d',{alpha:false});
  const gold='#e4c490',light='#fff0cb',pine='#174039',wine='#802c26';
  const written='"Kaiti SC", "KaiTi", "STKaiti", "Songti SC", "SimSun", serif';
  function text(label,x,y,font,color,width=880,align='center'){
    ctx.fillStyle=color;ctx.font=font;ctx.textAlign=align;
    ctx.fillText(label,x,y,width);
  }
  function rule(x,y,x2,y2,color){
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);
    ctx.strokeStyle=color;ctx.lineWidth=2;ctx.stroke();
  }
  function star(x,y,r){
    ctx.fillStyle=gold;ctx.beginPath();
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4,s=i%2?r*.21:r;
      ctx.lineTo(x+s*Math.sin(a),y+s*Math.cos(a));
    }
    ctx.fill();
  }
  ctx.fillStyle=pine;ctx.fillRect(0,0,1080,1350);
  ctx.drawImage(scene,0,142,1080,720);
  const dusk=ctx.createLinearGradient(0,0,0,392);
  dusk.addColorStop(0,'#071726');dusk.addColorStop(.38,'#071626');
  dusk.addColorStop(1,'#07162600');
  ctx.fillStyle=dusk;ctx.fillRect(0,0,1080,392);
  ctx.fillStyle='#f5e7cc';ctx.fillRect(0,856,1080,494);
  ctx.save();ctx.globalAlpha=.09;
  ctx.fillStyle=ctx.createPattern(paper,'repeat');ctx.fillRect(0,856,1080,494);ctx.restore();
  ctx.strokeStyle=gold;ctx.lineWidth=2;
  ctx.strokeRect(28,28,1024,1294);ctx.strokeRect(36,36,1008,1278);
  for(const x of [54,1026])for(const y of [54,1296])star(x,y,14);
  for(const x of [250,830])star(x,102,14);
  rule(110,102,221,102,gold);rule(859,102,970,102,gold);
  text('N O R T H   P O L E   E X P R E S S',540,112,'bold 27px Georgia',gold);
  text('For  '+to,540,228,'italic 84px Georgia,'+written,light,830);
  ctx.save();ctx.setLineDash([8,8]);rule(815,896,815,1273,'#a2825a');ctx.restore();
  text('圣 诞 双 人 车 票',92,957,'bold 35px '+written,wine,520,'left');
  text('25   /   DEC',751,955,'italic 29px Georgia',wine,160,'right');
  rule(92,984,751,984,'#b7a077');
  // A maximum of 44 characters, with room for three lines and punctuation.
  const lines=[];
  let current='';
  ctx.font='40px '+written;
  for(const c of promise){
    if(ctx.measureText(current+c).width>630&&!/[，。！？、,.!?”]/u.test(c)){
      lines.push(current);current='';
    }
    current+=c;
  }
  if(current)lines.push(current);
  lines.forEach((line,i)=>text(line,92,1102+(i-(lines.length-1)*.5)*60,
    '40px '+written,pine,665,'left'));
  rule(92,1202,751,1202,'#b7a077');
  text(to+'   &   '+from,92,1262,'34px '+written,wine,665,'left');
  text('ADMIT',927,954,'bold 24px Georgia',pine,150);
  text('02',927,1052,'italic 91px Georgia',wine,144);
  text('S E A T S',927,1095,'21px Georgia',pine,156);
  ctx.shadowBlur=6;ctx.shadowOffsetY=5;ctx.shadowColor='#3011075e';
  ctx.drawImage(seal,852,1123,150,150);
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
  if(!blob)throw new Error('Unable to print');
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);
  a.download='北极特快-圣诞双人车票.png';
  document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),60000);
}

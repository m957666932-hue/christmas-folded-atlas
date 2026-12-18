import { chapters } from './ui.js';

// Only one parcel can be inspected. Reuse one print and GPU texture for all
// eighteen locations, even with a full album of high-resolution photos.
export function createPhotoCard(T) {
  const paper=document.createElement('canvas');
  paper.width=paper.height=768;
  const ctx=paper.getContext('2d',{alpha:false});
  const map=new T.CanvasTexture(paper);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const ink=new T.MeshBasicMaterial({map,toneMapped:false});
  const stock=new T.MeshLambertMaterial({color:0xe1c493});
  const board=new T.BoxGeometry(1,1,.029);
  board.translate(0,.5,0);
  const card=new T.Mesh(board,[stock,stock,stock,stock,ink,stock]);
  card.name='A photograph on gilt-edged paper';
  card.castShadow=true;
  const holder=new T.Group();holder.add(card);holder.visible=false;
  let source;
  function print(image,chapter,recipient) {
    const ratio=image.naturalWidth/image.naturalHeight;
    const aspect=Math.max(.68,Math.min(1.52,(ratio+.10)/1.24));
    const w=768,h=w/aspect;
    // Paint in physical page proportions while keeping the texture allocation fixed.
    ctx.setTransform(1,0,0,aspect,0,0);
    const wash=ctx.createLinearGradient(w,0,0,h);
    wash.addColorStop(0,'#fffdf1');wash.addColorStop(.68,'#fff3d7');wash.addColorStop(1,'#e6cf9e');
    ctx.fillStyle=wash;ctx.fillRect(0,0,w,h);
    ctx.strokeStyle='#ba904f';ctx.lineWidth=3;
    ctx.strokeRect(11,11,w-22,h-22);
    const width=Math.min(w-68,(h-120)*ratio),height=width/ratio;
    const x=(w-width)*.5,y=(h-54-height)*.5;
    ctx.imageSmoothingQuality='high';
    ctx.drawImage(image,x,y,width,height);
    ctx.strokeStyle='#967048';ctx.strokeRect(x-2,y-2,width+4,height+4);
    // Tiny folded photo corners, with a raised gilt lip.
    for(const [a,b] of [[1,1],[1,-1],[-1,1],[-1,-1]]){
      ctx.save();ctx.translate(a===1?x:w-x,b===1?y:y+height);ctx.scale(a,b);
      ctx.beginPath();ctx.moveTo(-6,36);ctx.lineTo(-6,-6);ctx.lineTo(36,-6);ctx.closePath();
      ctx.fillStyle='#ca9c54';ctx.fill();ctx.strokeStyle='#ffe3a1';ctx.stroke();ctx.restore();
    }
    ctx.fillStyle='#783622';ctx.textAlign='center';ctx.font='italic 46px Georgia, serif';
    ctx.fillText(recipient ? 'For '+recipient : chapters[chapter].title.join(' '),w/2,h-34,w-135);
    ctx.fillStyle='#a27b38';ctx.font='38px Georgia, serif';
    for(const left of [57,w-57])ctx.fillText('✦',left,h-37);
    map.needsUpdate=true;
    const length=2.36;
    card.scale.set(length*Math.min(aspect,1),length/Math.max(1,aspect),1);
  }
  function mount(parcel,root){
    root.add(holder);
    holder.visible=card.visible=false;
    source=parcel.photo;
    const image=new Image();
    image.onload=()=>{
      if(source!==image.src)return;
      print(image,parcel.chapter,parcel.recipient);
      card.visible=true;
    };
    image.onerror=()=>{if(source===image.src)source=null;};
    image.src=source;
  }
  return {card,holder,mount,get ready(){return card.visible&&!!source;}};
}

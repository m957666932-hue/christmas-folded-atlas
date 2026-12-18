// Small bookbinder's boxes. All opaque surfaces on a box share one printed sheet:
// wrapping paper, lined interior, cut board, ribbon and the stationer's tag.
const sheetSize=1024;
const swatches={
  front:[8,8,496,248], side:[520,8,352,248], top:[8,271,496,354],
  insideLid:[520,271,352,354], lining:[8,894,376,112], band:[8,641,496,65], ribbon:[520,641,472,84],
  card:[8,740,214,132], board:[250,740,138,132], tissue:[414,740,328,236],
  seal:[762,740,142,142], thread:[922,740,66,128]
};
const schemes=[
  {paper:'#8b393a',shadow:'#602c32',ink:'#e1b66b',leaf:'#d7ad66',berry:'#ede0bd',ribbon:'#b5a06d',selvedge:'#f1d79c',style:'rosette'},
  {paper:'#2e6050',shadow:'#284a42',ink:'#ceb47d',leaf:'#9cae88',berry:'#cc7663',ribbon:'#b55a47',selvedge:'#f3c787',style:'holly'},
  {paper:'#e1d5ad',shadow:'#b2a57f',ink:'#966342',leaf:'#69856c',berry:'#a34b41',ribbon:'#86414a',selvedge:'#dfbb80',style:'pine'},
  {paper:'#49626e',shadow:'#364d59',ink:'#dad5b5',leaf:'#a7bcc0',berry:'#c5a26f',ribbon:'#9cae9d',selvedge:'#e6d8aa',style:'star'}
];
let stocks=[];
function randomSource(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}
function star(ctx,x,y,r,points=8){
  ctx.beginPath();
  for(let j=0;j<points*2;j++){
    const a=(j/points-0.5)*Math.PI,s=j%2?.29*r:r;
    const px=x+s*Math.cos(a),py=y+s*Math.sin(a);
    if(j===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);
  }
  ctx.closePath();ctx.fill();
}
function sprig(ctx,palette,kind){
  ctx.strokeStyle=palette.ink;ctx.fillStyle=palette.leaf;ctx.lineWidth=1.25;
  ctx.beginPath();ctx.moveTo(-12,18);ctx.quadraticCurveTo(5,3,10,-18);ctx.stroke();
  for(let j=0;j<4;j++){
    const x=-8+j*4.6,y=11-j*7;
    for(const s of [-1,1]){
      ctx.save();ctx.translate(x,y);ctx.rotate(s*.68);
      ctx.beginPath();ctx.moveTo(0,0);
      if(kind==='pine'){
        ctx.quadraticCurveTo(s*5,-9,s*4.5,-18);ctx.quadraticCurveTo(s*1.4,-8,0,0);
      }else{
        ctx.quadraticCurveTo(-1.8,-3,-3.3,-5);ctx.lineTo(-2.1,-7.3);
        ctx.lineTo(-3.2,-9.2);ctx.quadraticCurveTo(-1.2,-11.3,0,-14);
        ctx.quadraticCurveTo(2.4,-10.8,2.8,-9);ctx.lineTo(1.8,-7.9);
        ctx.lineTo(3.3,-5.8);ctx.quadraticCurveTo(1.6,-2,0,0);
      }
      ctx.fill();ctx.restore();
    }
  }
  ctx.fillStyle=palette.berry;
  for(const [x,y,r] of [[-2,4,2.3],[1.4,2.5,2.7],[1.8,7,2.2]]){
    ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fill();
  }
}
function pattern(ctx,w,h,palette,rnd){
  const wash=ctx.createLinearGradient(0,0,w*.76,h);
  wash.addColorStop(0,palette.paper);wash.addColorStop(.63,palette.paper);wash.addColorStop(1,palette.shadow);
  ctx.fillStyle=wash;ctx.fillRect(0,0,w,h);
  for(let j=-1;j<=Math.ceil(h/53);j++)for(let i=-1;i<=Math.ceil(w/65);i++){
    const x=i*65+(j%2===0?32:0)+rnd()*2,y=22+j*53+rnd()*3;
    ctx.save();ctx.translate(x,y);ctx.rotate((j%2===0?-.2:.3)+.12*(rnd()-.5));
    ctx.globalAlpha=.72;
    if(palette.style==='holly'||palette.style==='pine'){
      sprig(ctx,palette,palette.style);
    }else{
      ctx.fillStyle=palette.ink;star(ctx,0,0,palette.style==='star'?12:7,8);
      ctx.strokeStyle=palette.leaf;ctx.lineWidth=1;
      if(palette.style==='rosette'){
        for(let k=0;k<4;k++){
          ctx.rotate(Math.PI/2);ctx.beginPath();ctx.moveTo(0,-8);
          ctx.bezierCurveTo(9,-19,12,-11,2,-8);ctx.stroke();
        }
      }else{
        ctx.beginPath();ctx.arc(0,0,16,.19,1.75);ctx.stroke();
        star(ctx,12,-11,2.4,4);
      }
    }
    ctx.globalAlpha=.75;ctx.fillStyle=palette.ink;
    star(ctx,26,18,3.3,4);ctx.restore();
  }
  ctx.strokeStyle=palette.ink;
  ctx.lineWidth=1.35;ctx.strokeRect(4,4,w-8,h-8);
  ctx.lineWidth=.7;ctx.strokeRect(8,8,w-16,h-16);
}
function printStock(T,id){
  const palette=schemes[id],rnd=randomSource(39861+id*718);
  const canvas=document.createElement('canvas');canvas.width=canvas.height=sheetSize;
  const ctx=canvas.getContext('2d');
  function stamp(key,paint){
    const [x,y,w,h]=swatches[key];
    ctx.save();ctx.translate(x,y);ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip();paint(w,h);ctx.restore();
  }
  for(const key of ['front','side','top'])stamp(key,(w,h)=>{
    pattern(ctx,w,h,palette,rnd);
    if(key==='side'){
      ctx.lineWidth=1.8;ctx.strokeStyle='rgba(54,41,29,.26)';
      ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(w*.5,h*.51);ctx.lineTo(w,0);ctx.stroke();
      ctx.lineWidth=1;ctx.strokeStyle='rgba(255,246,220,.38)';
      ctx.beginPath();ctx.moveTo(0,2.5);ctx.lineTo(w*.5,h*.51+2.5);ctx.lineTo(w,2.5);ctx.stroke();
    }
    if(key==='top'){
      ctx.strokeStyle=palette.ink;ctx.lineWidth=2.5;
      for(const [a,b,angle] of [[12,12,0],[w-12,12,Math.PI/2],[w-12,h-12,Math.PI],[12,h-12,-Math.PI/2]]){
        ctx.save();ctx.translate(a,b);ctx.rotate(angle);ctx.beginPath();ctx.moveTo(0,40);
        ctx.bezierCurveTo(0,17,8,11,17,9);ctx.bezierCurveTo(24,9,27,17,21,18);
        ctx.bezierCurveTo(17,19,14,10,25,5);ctx.quadraticCurveTo(34,0,48,0);ctx.stroke();ctx.restore();
      }
    }
  });
  stamp('band',(w,h)=>{
    ctx.fillStyle=palette.shadow;ctx.fillRect(0,0,w,h);
    ctx.fillStyle=palette.ink;ctx.fillRect(0,5,w,5);ctx.fillRect(0,h-11,w,3);
    for(let i=0;i<w;i+=24){
      ctx.save();ctx.translate(i+10,h*.51);ctx.rotate(.78);ctx.fillRect(-2.3,-2.3,4.6,4.6);ctx.restore();
    }
  });
  function lining(w,h){
    ctx.fillStyle='#dcc9a5';ctx.fillRect(0,0,w,h);
    ctx.strokeStyle='rgba(139,103,69,.16)';ctx.lineWidth=.9;
    for(let x=-h;x<w+h;x+=18){
      ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+h,h);ctx.moveTo(x,0);ctx.lineTo(x-h,h);ctx.stroke();
    }
  }
  stamp('lining',lining);
  stamp('insideLid',(w,h)=>{
    lining(w,h);
    ctx.lineWidth=2;ctx.strokeStyle='#b89b71';ctx.strokeRect(12,12,w-24,h-24);
    ctx.lineWidth=.8;ctx.strokeRect(17,17,w-34,h-34);
    ctx.save();ctx.translate(w/2,h/2);ctx.scale(.93,1.17);
    ctx.fillStyle=palette.paper;ctx.strokeStyle=palette.shadow;ctx.lineWidth=2;
    ctx.beginPath();ctx.arc(0,0,46,0,2*Math.PI);ctx.fill();ctx.stroke();
    ctx.strokeStyle=palette.ink;ctx.lineWidth=1.5;
    ctx.beginPath();ctx.arc(0,0,40,0,Math.PI*2);ctx.stroke();
    ctx.fillStyle=palette.ink;star(ctx,0,0,25,8);
    for(let j=0;j<8;j++){const a=j*Math.PI/4;star(ctx,32*Math.cos(a),32*Math.sin(a),1.6,4);}
    for(const s of [-1,1]){
      ctx.save();ctx.scale(s,1);ctx.beginPath();ctx.moveTo(0,65);
      ctx.bezierCurveTo(36,56,61,36,64,0);ctx.strokeStyle='#99835e';ctx.stroke();
      for(let i=0;i<6;i++){
        const a=i*.235,x=59*Math.sin(a+.08),y=58*Math.cos(a);
        ctx.save();ctx.translate(x,y);ctx.rotate(.60-a);ctx.beginPath();
        ctx.ellipse(4,-3,9,2.8,-.63,0,Math.PI*2);ctx.fillStyle='#9e936f';ctx.fill();ctx.restore();
      }
      ctx.restore();
    }
    ctx.restore();
  });
  stamp('ribbon',(w,h)=>{
    ctx.fillStyle=palette.ribbon;ctx.fillRect(0,0,w,h);
    for(let x=0;x<w;x+=3){
      ctx.strokeStyle=x%2?'rgba(255,237,202,.15)':'rgba(87,61,43,.13)';
      ctx.lineWidth=1.35;ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+3,h);ctx.stroke();
    }
    ctx.fillStyle=palette.selvedge;ctx.fillRect(0,4,w,3);ctx.fillRect(0,h-7,w,3);
    for(const y of [11,h-12])for(let x=2;x<w;x+=9)ctx.fillRect(x,y,4,1.5);
  });
  stamp('card',(w,h)=>{
    ctx.fillStyle='#ebddbc';ctx.fillRect(0,0,w,h);
    ctx.strokeStyle='#ae9165';ctx.lineWidth=2;ctx.strokeRect(6,6,w-12,h-12);
    ctx.save();ctx.translate(w*.64,h*.51);ctx.rotate(-.48);ctx.scale(1.8,1.8);
    sprig(ctx,{ink:'#8c825d',leaf:'#78856d',berry:'#a45147'},'holly');ctx.restore();
    ctx.strokeStyle='#b29066';ctx.beginPath();ctx.moveTo(w*.22,h*.72);ctx.lineTo(w*.51,h*.72);ctx.stroke();
  });
  stamp('board',(w,h)=>{ctx.fillStyle='#c1a67e';ctx.fillRect(0,0,w,h);});
  stamp('tissue',(w,h)=>{
    ctx.fillStyle='#eaddc3';ctx.fillRect(0,0,w,h);
    for(let k=0;k<34;k++){
      const x=rnd()*w,y=rnd()*h;
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+(rnd()-.42)*75,y+rnd()*39);ctx.strokeStyle='rgba(129,101,74,.17)';ctx.stroke();
    }
  });
  stamp('seal',(w,h)=>{
    ctx.fillStyle='#914b40';ctx.fillRect(0,0,w,h);ctx.strokeStyle='#d89e69';ctx.lineWidth=4;
    ctx.beginPath();ctx.ellipse(w/2,h/2,w*.39,h*.39,-.1,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#deb581';star(ctx,w*.51,h*.49,h*.25,6);
  });
  stamp('thread',(w,h)=>{ctx.fillStyle='#d5ba7f';ctx.fillRect(0,0,w,h);});
  // Faint pigment gaps and rag fibres bind the ornament to the paper ground.
  const img=ctx.getImageData(0,0,sheetSize,sheetSize);
  for(let i=0;i<img.data.length;i+=4){
    if(!img.data[i+3])continue;
    const pigment=(rnd()-.5)*13;
    for(let k=0;k<3;k++)img.data[i+k]+=pigment;
  }
  ctx.putImageData(img,0,0);
  for(let i=0;i<8500;i++){
    const x=rnd()*sheetSize,y=rnd()*sheetSize;
    ctx.strokeStyle=rnd()>.36?'rgba(249,230,194,.18)':'rgba(68,59,49,.13)';
    ctx.lineWidth=.6+rnd()*.7;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+1+rnd()*5,y+.4-rnd()*.85);ctx.stroke();
  }
  // Extrude the last texel into the atlas gutters for minification.
  for(const [x,y,w,h] of Object.values(swatches)){
    ctx.drawImage(canvas,x,y,w,1,x,y-3,w,3);ctx.drawImage(canvas,x,y+h-1,w,1,x,y+h,w,3);
    ctx.drawImage(canvas,x,y,1,h,x-3,y,3,h);ctx.drawImage(canvas,x+w-1,y,1,h,x+w,y,3,h);
  }
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  return new T.MeshLambertMaterial({map:tex,side:T.DoubleSide});
}

// Store the face coordinates separately from the print atlas. The sweep uses
// the folded box coordinates before moving the lid's origin to its hinge.
const areas={front:1,side:1,top:1,band:2,ribbon:3,thread:3,board:4};
function meshBuilder(T){
  const xyz=[],uv=[],rgb=[],foil=[];
  function vertex(p,key,u,v,tone){
    const [x,y,w,h]=swatches[key];
    xyz.push(...p);uv.push((x+1+u*(w-2))/sheetSize,1-(y+1+(1-v)*(h-2))/sheetSize);
    rgb.push(tone,tone,tone);
    foil.push(u,v,areas[key]??0,p[0]+.56*p[1]+.33*p[2]);
  }
  function triangle(a,b,c,key,coords,tones=[1,1,1]){
    vertex(a,key,...coords[0],tones[0]);vertex(b,key,...coords[1],tones[1]);vertex(c,key,...coords[2],tones[2]);
  }
  function quad(a,b,c,d,key,coords=[[0,0],[1,0],[1,1],[0,1]],tones=[1,1,1,1]){
    triangle(a,b,c,key,[coords[0],coords[1],coords[2]],[tones[0],tones[1],tones[2]]);
    triangle(a,c,d,key,[coords[0],coords[2],coords[3]],[tones[0],tones[2],tones[3]]);
  }
  function geometry(){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    geo.setAttribute('parcelFace',new T.Float32BufferAttribute(foil,4));
    geo.computeVertexNormals();geo.computeBoundingSphere();return geo;
  }
  return {triangle,quad,geometry};
}
function corners(w,d,y,cut=.027){
  const x=w/2,z=d/2;
  return [[-x+cut,y,z],[x-cut,y,z],[x,y,z-cut],[x,y,-z+cut],
    [x-cut,y,-z],[-x+cut,y,-z],[-x,y,-z+cut],[-x,y,z-cut]];
}
function course(mesh,low,high,key,shades=[1,1]){
  for(let i=0;i<low.length;i++){
    const j=(i+1)%low.length;
    mesh.quad(low[i],low[j],high[j],high[i],typeof key==='function'?key(i):key,
      undefined,[shades[0],shades[0],shades[1],shades[1]]);
  }
}
function cap(mesh,ring,key,w,d){
  const centre=[0,ring[0][1],0],uv=([x,y,z])=>[x/w+.5,.5+(key==='insideLid'?z:-z)/d];
  for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length];
    mesh.triangle(centre,a,b,key,[[.5,.5],uv(a),uv(b)]);
  }
}
function wrapVertical(batch,w,d,y0,y1,rwidth){
  for(const s of [-1,1]){
    const z=s*(d/2+.0016),x=s*(w/2+.0016);
    // Ribbon is registered with the separate piece across the lid.
    batch.quad([-rwidth/2,y0,z],[rwidth/2,y0,z],[rwidth/2,y1,z],[-rwidth/2,y1,z],
      'ribbon',[[0,0],[0,1],[1,1],[1,0]]);
    batch.quad([x,y0,-rwidth/2],[x,y0,rwidth/2],[x,y1,rwidth/2],[x,y1,-rwidth/2],
      'ribbon',[[0,0],[0,1],[1,1],[1,0]]);
  }
}
function ribbonStrip(T,batch,points,width,edgeVector,dovetail=false){
  const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
  const rows=[],steps=24;
  for(let i=0;i<=steps;i++){
    const t=i/steps,centre=curve.getPointAt(t),tangent=curve.getTangentAt(t);
    const dir=edgeVector(t,tangent);
    dir.addScaledVector(tangent,-tangent.dot(dir)).normalize();
    const faceNormal=new T.Vector3().crossVectors(tangent,dir);
    const row=[];
    for(const v of [0,.25,.5,.75,1]){
      const p=centre.clone().addScaledVector(dir,(v-.5)*width);
      p.addScaledVector(faceNormal,Math.sin(v*Math.PI)*width*.072);
      if(dovetail&&i===steps)p.addScaledVector(tangent,-(1-Math.abs(v-.5)*2)*width*.57);
      row.push(p.toArray());
    }
    if(i>0)for(let j=0;j<4;j++)batch.quad(rows[i-1][j],row[j],row[j+1],rows[i-1][j+1],'ribbon',
      [[(i-1)/steps,j/4],[t,j/4],[t,(j+1)/4],[(i-1)/steps,(j+1)/4]]);
    rows.push(row);
  }
}
function tieBow(T,batch,w,d,y,variant){
  for(const s of [-1,1]){
    const tilted=variant%2===0?.93:1;
    const loop=[[.025,.05,.02],[.13,.168,-.034],[.32,.236*tilted,-.024],
      [.414,.224,0],[.439,.163,.036],[.377,.113,.057],[.239,.081,.043],[.11,.061,.032],[.02,.054,.022]];
    ribbonStrip(T,batch,loop.map(([x,h,z])=>[x*s,y+h,z+s*(x*.13-.018)]),.137,
      (t,tan)=>new T.Vector3(-tan.y*s*.66,tan.x*s*.66,.85-.26*Math.sin(t*Math.PI)));
    const tail=[[.028,.055,.032],[.128,.047,.110],[.212,.018,.187],[.255,.016,.285],[.333,.010,.352],
      [.37,-.014,.44],[.386,-.116,.47]];
    ribbonStrip(T,batch,tail.map(([x,h,z])=>[s*x,y+h,z*(d/.92)+(s<0?-.035:0)]),s<0?.114:.139,
      (t)=>new T.Vector3(1,-.22*Math.sin(t*Math.PI),-.18*s),true);
  }
  // A tiny pinched knot wraps the crossing rather than filling it with a sphere.
  // The short cylindrical knot is slightly flatter at its middle.
  let previous;
  for(let i=0;i<=5;i++){
    const f=i/5,x=(f-.5)*.14,r=.063+.009*Math.abs(f-.5)*2,row=[];
    for(let j=0;j<=14;j++){
      const a=j*Math.PI/7;row.push([x,y+.071+r*.82*Math.cos(a)-.014*f,.023+r*Math.sin(a)]);
    }
    if(previous)for(let j=0;j<14;j++)batch.quad(previous[j],row[j],row[j+1],previous[j+1],'ribbon',
      [[j/14,(i-1)/5],[j/14,f],[(j+1)/14,f],[(j+1)/14,(i-1)/5]]);
    previous=row;
  }
}
function stringAndLabel(T,batch,w,d,y){
  const z=d*.5+.013,tx=w*.265;
  const curve=new T.CatmullRomCurve3([[.054,y+.06,.026],[.16,y+.025,.16],[tx-.06,y+.012,.35],
    [tx-.022,y-.016,z],[tx,y-.065,z+.007]].map(p=>new T.Vector3(...p)));
  let prev;
  for(let i=0;i<=16;i++){
    const p=curve.getPoint(i/16),a=[p.x-.006,p.y,p.z],b=[p.x+.006,p.y,p.z];
    if(prev)batch.quad(prev[0],prev[1],b,a,'thread');
    prev=[a,b];
  }
  // A small laid-paper ticket and the vermilion sealing wafer on its cord.
  const layout=[[-.043,.015],[.035,.02],[.135,-.015],[.152,-.153],[-.045,-.189],[-.081,-.052]];
  const flat=layout.map(([u,v])=>[tx+u,y-.066+v,z+.017-.11*v]);
  const uv=layout.map(([u,v])=>[(u+.081)/.233,(v+.189)/.209]);
  for(let i=1;i<flat.length-1;i++)batch.triangle(flat[0],flat[i],flat[i+1],'card',[uv[0],uv[i],uv[i+1]]);
  const centre=[tx-.014,y-.082,z+.022],R=.033;
  for(let j=0;j<16;j++){
    const a=j*Math.PI/8,b=(j+1)*Math.PI/8;
    const face=k=>[centre[0]+R*Math.cos(k),centre[1]+R*Math.sin(k),centre[2]-.11*R*Math.sin(k)];
    batch.triangle(centre,face(a),face(b),'seal',[[.5,.5],[.5+.48*Math.cos(a),.5+.48*Math.sin(a)],[.5+.48*Math.cos(b),.5+.48*Math.sin(b)]]);
  }
}
function design(T,id){
  const w=[1.11,1.14,1.07,1.16][id],d=[.845,.87,.82,.83][id],rim=.64,strip=.145;
  const body=meshBuilder(T), lid=meshBuilder(T);
  const outer=corners(w,d,rim),inner=corners(w-.072,d-.072,rim),floor=corners(w-.072,d-.072,.077);
  const foot=corners(w-.024,d-.024,.011),wall=corners(w,d,.032);
  cap(body,foot,'board',w,d);course(body,foot,wall,'band');
  course(body,wall,outer,i=>i===0||i===4?'front':i%2===0?'side':'board');
  course(body,outer,inner,'board');course(body,inner,floor,'lining',[1,.68]);cap(body,floor,'lining',w,d);
  wrapVertical(body,w,d,.023,rim,strip);
  // Softly pleated tissue nests against the sides; the centre stays open.
  for(const s of [-1,1]){
    let prev;
    for(let i=0;i<=12;i++){
      const f=i/12,z=(f-.5)*(d-.14),wrinkle=Math.sin(i*1.91+id)*.028;
      const row=[[s*(w*.5-.054),.24+wrinkle,z],[s*(w*.5-.092+wrinkle),.53+wrinkle,z],
        [s*(w*.5-.16+wrinkle),.48-wrinkle*1.2,z],[s*(w*.5-.23),.105,z]];
      if(prev)for(let j=0;j<3;j++)body.quad(prev[j],row[j],row[j+1],prev[j+1],'tissue',
        [[(i-1)/12,j/3],[f,j/3],[f,(j+1)/3],[(i-1)/12,(j+1)/3]]);
      prev=row;
    }
  }
  const lw=w+.053,ld=d+.053,top=.718;
  course(lid,corners(lw-.01,ld-.01,.59),corners(lw,ld,.605),'board');
  course(lid,corners(lw,ld,.605),corners(lw,ld,top-.012),'band');
  course(lid,corners(lw,ld,top-.012),corners(lw-.012,ld-.012,top),'board');
  cap(lid,corners(lw-.012,ld-.012,top),'top',lw,ld);
  course(lid,corners(lw,ld,.59),corners(lw-.046,ld-.046,.59),'board');
  course(lid,corners(lw-.046,ld-.046,.59),corners(lw-.046,ld-.046,top-.027),'lining');
  cap(lid,corners(lw-.046,ld-.046,top-.027),'insideLid',lw,ld);
  wrapVertical(lid,lw,ld,.59,top,strip+.008);
  const z=ld*.5-.004,x=lw*.5-.004;
  lid.quad([-x,top+.002,-strip/2],[x,top+.002,-strip/2],[x,top+.002,strip/2],[-x,top+.002,strip/2],'ribbon');
  lid.quad([-strip/2,top+.004,z],[strip/2,top+.004,z],[strip/2,top+.004,-z],[-strip/2,top+.004,-z],
    'ribbon',[[0,0],[0,1],[1,1],[1,0]]);
  tieBow(T,lid,lw,ld,top+.005,id);stringAndLabel(T,lid,lw,ld,top);
  const material=printStock(T,id);material.vertexColors=true;
  const lidGeo=lid.geometry();lidGeo.translate(0,-rim,ld*.5);
  return {body:body.geometry(),lid:lidGeo,material,rim,pivotZ:-ld*.5};
}
export function createWrappedBox(T,variant=0){
  const id=(Math.trunc(variant)%schemes.length+schemes.length)%schemes.length;
  const form=stocks[id]??(stocks[id]=design(T,id));
  const root=new T.Group(),lid=new T.Group();
  root.name='Bookbinder’s parcel';lid.name='Hinged lid and woven bow';
  const box=new T.Mesh(form.body,form.material),top=new T.Mesh(form.lid,form.material);
  box.name='Printed box and tissue';top.name='Ribbon, label and lid';
  for(const m of [box,top]){m.castShadow=true;m.receiveShadow=true;}
  root.add(box,lid);lid.add(top);lid.position.set(0,form.rim,form.pivotZ);
  return {root,lid,cream:schemes[id].style==='pine',targets:[box,top],setOpen(progress){
    lid.rotation.x=-2.31*Math.max(0,Math.min(1,progress));
  }};
}

// Attach after the book has prepared its curved-leaf clipping shader. Both
// halves share a single material per parcel, but keep independent light cues.
export function lightWrapping(box,light) {
  const base=box.targets[0].material;
  const material=base.clone();
  material.customProgramCacheKey=()=>base.customProgramCacheKey()+'-illuminated-wrap';
  material.onBeforeCompile=function(shader,renderer){
    base.onBeforeCompile.call(this,shader,renderer);
    shader.uniforms.parcelGlow={value:light};
    shader.vertexShader='attribute vec4 parcelFace; varying vec4 vParcel;\n'+
      shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvParcel=parcelFace;');
    shader.fragmentShader='uniform vec4 parcelGlow; varying vec4 vParcel;\n'+
      shader.fragmentShader.replace('#include <opaque_fragment>',illuminate+'\n#include <opaque_fragment>');
  };
  for(const mesh of box.targets)mesh.material=material;
}

const illuminate=/* glsl */`
  // Linear light through the printed paper. Keep pigment, creases and grain
  // visible even in the shaded front wall beneath the overhanging lid.
  vec3 pigment=diffuseColor.rgb;
  float cream=parcelGlow.w;
  float phase=parcelGlow.y;
  float wave=.5+.5*cos(4.3*vParcel.w-phase);
  float sweep=pow(wave,9.);
  float part=vParcel.z;
  vec2 margin=min(vParcel.xy,1.-vParcel.xy);
  float edge=min(margin.x*1.6,margin.y);
  float aa=clamp(fwidth(edge)*.55,.004,.035);
  float piping=1.-smoothstep(.009,.024+aa,edge);
  vec3 amber=vec3(1.,.49,.086);
  vec3 gold=vec3(1.,.69,.235);
  vec3 shine;
  if(part<.5){
    shine=pigment*vec3(.31,.20,.095)+amber*parcelGlow.z*.41;
  }else if(part<1.5){
    float luma=dot(pigment,vec3(.34,.49,.17));
    float motif=mix(smoothstep(.105,.193,luma),1.-smoothstep(.30,.58,luma),cream);
    float depth=.60+.40*abs(normal.z);
    float through=(1.12+.71*wave+.62*sweep)*mix(1.,.26,cream);
    float rim=exp(-max(0.,edge)*16.);
    shine=pigment*vec3(1.19,.94,.69)*through*depth;
    shine+=amber*(.018+.10*rim+.079*sweep);
    shine+=gold*(motif*(.42+1.14*sweep)*(1.-.82*cream)+piping*(.28+.81*sweep));
  }else if(part<2.5){
    float welt=1.-smoothstep(.05,.19,margin.y);
    shine=pigment*vec3(1.75,1.39,.95)+amber*(.053+.33*welt+.22*sweep);
  }else if(part<3.5){
    float satin=pow(.5+.5*cos(6.283*vParcel.y),6.);
    float fold=.42+.58*abs(normal.z);
    shine=(pigment*vec3(1.54,1.11,.76)+gold*(.05+.35*satin+.65*sweep))*fold;
  }else{
    shine=amber*(.37+.64*sweep)+pigment*.72;
  }
  outgoingLight+=parcelGlow.x*shine;
`;



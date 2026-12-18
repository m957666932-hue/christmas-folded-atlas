// The head, scarf and white-tipped brush are cut from the same print as the
// seated fox. New furred paper pieces provide a full profile and working legs.
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=(a,b,x)=>{const f=clamp((x-a)/(b-a));return f*f*(3-2*f);};
// The porch responds to the fox's visit, not to the page-turn clock.
const visit=15.8;
export function foxAtDoor(time){
  const beat=time%visit;
  return beat>=3.62&&beat<8.65;
}

function sheet(w,h,draw){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  const ctx=c.getContext('2d');draw(ctx);return c;
}

function cutPhoto(photo,box,path,mirror=false){
  const [x,y,w,h]=box;
  return sheet(w,h,ctx=>{
    if(mirror){ctx.translate(w,0);ctx.scale(-1,1);}
    ctx.translate(-x,-y);ctx.clip(new Path2D(path));
    ctx.drawImage(photo,0,0,632,1028);
  });
}

function printedParts(photo){
  const head=cutPhoto(photo,[143,0,430,512],
    'M138 -5H577V358L508 370 493 386Q500 429 489 457Q447 497 355 507Q258 498 211 469L213 435 196 409 163 408Z');
  const tail=cutPhoto(photo,[0,730,632,286],
    'M5 823Q34 790 90 780Q177 777 248 808Q343 835 395 817Q438 801 466 774Q510 735 556 746Q600 747 623 780L645 829 642 903Q603 883 580 909Q535 966 493 983Q405 1004 315 1004Q211 1010 138 1003Q59 1003 35 977Q12 953 6 896Z',true);
  let seed=94457;
  const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  function painted(w,h,outline,stops,hairs,extra){
    return sheet(w,h,ctx=>{
      const shape=new Path2D(outline);ctx.save();ctx.clip(shape);
      const g=ctx.createLinearGradient(0,0,w*.21,h);
      for(const [p,col] of stops)g.addColorStop(p,col);
      ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
      ctx.lineCap='round';
      for(let i=0;i<hairs;i++){
        const x=rand()*w,y=rand()*h,n=rand();
        ctx.strokeStyle=n<.32?'rgba(78,42,29,.33)':n<.71?'rgba(251,212,155,.36)':'rgba(139,67,37,.28)';
        ctx.lineWidth=.25+rand()*1.05;ctx.beginPath();ctx.moveTo(x,y);
        const dx=rand()*4+1,dy=rand()*4+.3;
        ctx.quadraticCurveTo(x-dx*.6,y+.3,x-dx,y+dy);ctx.stroke();
      }
      if(extra)extra(ctx);
      ctx.restore();ctx.strokeStyle='rgba(90,55,36,.67)';ctx.lineWidth=1.8;ctx.stroke(shape);
    });
  }
  const russet=[[0,'#9b482b'],[.23,'#b7592f'],[.57,'#ca713d'],[.82,'#e5a56c'],[1,'#d7ac82']];
  const belly=painted(335,152,
    'M10 90Q1 53 29 35Q61 13 112 29Q160 40 194 26Q233 17 266 5Q294 0 311 16Q332 38 321 67Q316 92 300 116L301 126 292 119 287 131 280 124Q255 143 224 136Q194 129 166 117L165 122 153 115 148 118Q123 106 101 115Q83 123 67 133L60 132 55 138Q33 141 22 123Q12 108 10 90Z',russet,2800,ctx=>{
      const fx=photo.width/632,fy=photo.height/1028;
      ctx.drawImage(photo,64*fx,644*fy,132*fx,121*fy,0,0,335,152);
      const coat=ctx.createLinearGradient(0,0,0,152);coat.addColorStop(0,'rgba(94,51,31,.36)');
      coat.addColorStop(.45,'rgba(207,118,48,.03)');coat.addColorStop(1,'rgba(236,186,124,.39)');
      ctx.fillStyle=coat;ctx.fillRect(0,0,335,152);
      ctx.save();ctx.clip(new Path2D('M132 153Q155 119 195 113L185 121Q225 108 234 92L222 98Q249 74 259 50L258 64Q277 39 285 23L283 36 320 9 342 5V160Z'));
      ctx.drawImage(photo,281*fx,520*fy,130*fx,156*fy,135,10,204,146);ctx.restore();
    });
  const haunch=painted(87,124,'M39 4Q64 4 73 22Q83 46 64 77Q52 94 48 116Q43 124 31 119Q31 99 24 86Q5 63 8 37Q9 14 39 4Z',russet,1650);
  const shoulder=painted(65,119,'M33 5Q55 6 58 29Q56 53 41 74Q35 98 36 115Q30 121 22 114Q21 94 18 78Q7 49 10 28Q14 7 33 5Z',russet,1350);
  const shin=painted(51,109,'M19 3Q34 1 37 12Q34 35 30 55Q24 75 27 97L29 104Q20 111 15 101L14 90Q17 69 15 54Q9 29 13 12Z',
    [[0,'#af6740'],[.32,'#925638'],[.60,'#664232'],[.82,'#4e382e'],[1,'#4a382f']],1000);
  const paw=painted(64,35,'M10 3Q22 1 29 9L39 17Q51 17 59 23Q61 27 57 29L50 30 46 31 26 31Q6 31 7 22Z',
    [[0,'#6f4c37'],[.63,'#553e31'],[1,'#46372f']],260,ctx=>{
      ctx.strokeStyle='#bc9671';ctx.lineWidth=1.4;
      for(const x of [41,48,54]){ctx.beginPath();ctx.moveTo(x,22);ctx.lineTo(x+3,27);ctx.stroke();}
    });
  return {head,tail,belly,haunch,shoulder,shin,paw};
}

export function installFoxRun(T,{chapters,effects,book,relief}){
  const fox=chapters[0].find(c=>c.name==='fox');
  const art=printedParts(fox.face.material.map.image), stock=new Map();
  const runner=new T.Group(),body=new T.Group();
  fox.hinge.add(runner);runner.add(body);runner.name='Fox on the snow trail';
  const scale=.0108;runner.scale.setScalar(scale);
  function part(parent,key,w,h,ax,ay,x,y,z,far=false){
    let tex=stock.get(key);
    if(!tex){tex=new T.CanvasTexture(art[key]);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;stock.set(key,tex);}
    const joint=new T.Group();joint.position.set(x,y,z);parent.add(joint);
    const geo=new T.PlaneGeometry(w,h).translate(w*(.5-ax),h*(ay-.5),0);
    const mat=new T.MeshLambertMaterial({map:tex,alphaTest:.46,side:T.DoubleSide,color:far?0xc4b5a5:0xfff5e6});
    const mesh=new T.Mesh(geo,mat);mesh.castShadow=mesh.receiveShadow=true;
    mesh.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:tex,alphaTest:.46,side:T.DoubleSide});
    joint.add(mesh);return joint;
  }
  const brush=part(body,'tail',80,31,.94,.57,-37,2,-.6);
  const legs=[];
  for(const far of [true,false])for(const hind of [true,false]){
    const thigh=part(body,hind?'haunch':'shoulder',hind?25:18,30,.48,.10,
      (hind?-35:34)+(far?(hind?5:-5):0),hind?0:2,far?-3.5:.75,far);
    const calf=part(thigh,'shin',12,30,.47,.08,0,-24,.08,far);
    const foot=part(calf,'paw',13,7,.26,.26,0,-25,.09,far);
    legs.push({thigh,calf,foot,far,hind});
  }
  part(body,'belly',101,48,.50,.49,0,3,1.02);
  const head=part(body,'head',43,51,.44,.87,34,14,2.2);
  const shade=fox.holder.children.find(node=>node.isMesh);
  // A planted paw sweeps backward relative to its moving shoulder. In swing it
  // returns in a shallow arc. Solve both links against this target.
  function placeLeg(leg,cycle,energy,hipAboveSnow){
    const {far,hind,thigh,calf,foot}=leg;
    const p=(cycle+(hind?.06:.59)+(far?.13:0))%1,duty=.49;
    const swing=clamp((p-duty)/(1-duty)),arch=Math.sin(Math.PI*swing);
    const reach=p<duty?1-2*p/duty:2*smooth(0,1,swing)-1;
    const x=(hind?4:2)+(far?-3:1)+energy*reach*16;
    const down=Math.min(48.3,hipAboveSnow-1.4-energy*arch*13);
    const d=Math.min(48.7,Math.hypot(x,down)),a=Math.atan2(x,down);
    const upper=a+(hind?1:-1)*Math.acos(Math.max(-1,Math.min(1,(24*24+d*d-25*25)/(48*d))));
    const lower=Math.atan2(x-24*Math.sin(upper),down-24*Math.cos(upper));
    thigh.rotation.z=upper;calf.rotation.z=lower-upper;
    foot.rotation.z=-lower-.28*arch*energy;
  }
  effects[0].push((t,on,reduced,open)=>{
    fox.pose.visible=reduced;runner.visible=!reduced;
    const beat=t%visit;
    const out=smooth(.27,3.23,beat),back=smooth(8.94,12.00,beat);
    const trail=reduced?1:out-back;
    const x=-4.09+3.82*trail,z=.86-.12*trail+.60*Math.sin(Math.PI*trail);
    const pos=1-open,page=book.surface(x,z,0,pos),h=relief.offset(x,z,0,pos)+.013;
    fox.holder.position.set(page.x-Math.sin(page.angle)*h,page.y+Math.cos(page.angle)*h,z);
    fox.holder.rotation.z=page.angle;
    if(shade){
      shade.scale.x=reduced?.78:1.53;
      shade.position.x=reduced?0:-.17*Math.cos(runner.rotation.y);
    }
    if(reduced)return;
    const reverse=smooth(8.08,8.77,beat)-smooth(13.36,14.04,beat);
    runner.rotation.y=.035+Math.PI*reverse+.23*trail;
    const energy=(smooth(.27,.74,beat)*(1-smooth(2.72,3.23,beat))+
      smooth(8.94,9.41,beat)*(1-smooth(11.5,12,beat)));
    const cycle=(out+back)*6.55,osc=2*Math.PI*cycle;
    const bob=1.7*energy*Math.sin(osc-.4),breathe=.50*Math.sin(t*1.74);
    const cs=Math.cos(runner.rotation.y),sn=Math.sin(runner.rotation.y);
    const groundAt=(at,depth)=>{
      const gx=x+scale*(at*cs+depth*sn),gz=z+scale*(-at*sn+depth*cs);
      const surface=book.surface(gx,gz,0,pos);
      const gy=surface.y+Math.cos(surface.angle)*relief.offset(gx,gz,0,pos);
      const dx=gx-fox.holder.position.x,dy=gy-fox.holder.position.y;
      return (dy*Math.cos(page.angle)-dx*Math.sin(page.angle))/scale;
    };
    const fore=groundAt(34,0),aft=groundAt(-35,0);
    const pitch=Math.max(-.32,Math.min(.32,Math.atan2(fore-aft,69)));
    body.position.y=41.8+(fore+aft)/2+bob+breathe*(1-energy);
    body.rotation.z=pitch+energy*(.029*Math.sin(osc)+.018);
    const leap=energy*Math.max(0,1-((trail-.48)/.22)**2);
    runner.position.y=.46*leap*leap;
    if(shade)shade.material.opacity=1-.65*leap;
    brush.rotation.z=-.16-.11*Math.sin(osc-.6)*energy+.07*Math.sin(t*1.75)*(1-energy);
    const sniff=smooth(3.08,3.44,beat)*(1-smooth(3.58,4.03,beat));
    head.rotation.z=-.285+.052*energy*Math.sin(osc+.43)-.25*sniff
      +.24*smooth(3.72,4.31,beat)*(1-smooth(7.36,7.96,beat));
    for(const leg of legs){
      const p=leg.thigh.position,footSnow=groundAt(p.x,p.z);
      placeLeg(leg,cycle,energy,body.position.y+p.y+Math.sin(body.rotation.z)*p.x-footSnow);
    }
  });
}

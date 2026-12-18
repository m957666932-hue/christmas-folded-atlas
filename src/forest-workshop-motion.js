const clamp = x => Math.max(0, Math.min(1, x));
function ease(a,b,x) {
  const u=clamp((x-a)/(b-a));
  return u*u*(3-2*u);
}

// Trace the seam in the red scarf. The fringe stays with the front leg while the
// upper scarf, neck and antlers turn together as a single rigid illustrated piece.
function splitStagPrint(T,source,head,reverse) {
  const canvas=document.createElement('canvas');
  canvas.width=source.width;canvas.height=source.height;
  const ctx=canvas.getContext('2d');
  ctx.scale(canvas.width/386,canvas.height/456);
  const shape=new Path2D('M0 0H386V265L347 258Q321 254 303 241Q264 221 248 193Q243 183 250 172L252 164H0Z');
  if(head){
    ctx.clip(shape);
    ctx.drawImage(source,0,0,386,456);
  }else{
    ctx.drawImage(source,0,0,386,456);
    ctx.globalCompositeOperation='destination-out';
    ctx.fill(shape);
    ctx.globalCompositeOperation='destination-over';
    // A printed shoulder underlap closes the joint when the scarf moves.
    ctx.save();
    ctx.beginPath();ctx.ellipse(277,224,43,37,.28,0,2*Math.PI);ctx.clip();
    ctx.drawImage(source,155,203,75,61,230,178,94,87);
    ctx.restore();
  }
  if(reverse){
    ctx.globalCompositeOperation='source-atop';ctx.fillStyle='rgba(211,189,151,.94)';
    ctx.fillRect(0,0,386,456);
  }
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
  return texture;
}

function drinkingStag(T,card,picks,effects) {
  const source=card.face.material.map.image;
  const neck=new T.Group();
  const pivotX=card.width*(.71-.5),pivotY=card.height*(1-.48);
  card.pose.scale.x=-1;
  card.pose.add(neck);neck.position.set(pivotX,pivotY,.024);
  const bodyGeo=new T.PlaneGeometry(1,1,16,22).translate(0,.5,0);
  const rest=bodyGeo.attributes.position.array.slice();
  const plates=card.pose.children.filter(child=>child.isMesh);
  for(const plate of plates) {
    const front=plate===card.face, head=plate.clone();
    const sheet=(part,material,depth)=>{
      const map=splitStagPrint(T,source,part,!front);
      const mat=material.clone();mat.map=map;
      const shadow=depth?.clone();
      if(shadow)shadow.map=map;
      return [mat,shadow];
    };
    [head.material,head.customDepthMaterial]=sheet(true,plate.material,plate.customDepthMaterial);
    [plate.material,plate.customDepthMaterial]=sheet(false,plate.material,plate.customDepthMaterial);
    plate.geometry=bodyGeo;
    head.position.set(-pivotX,-pivotY,front?0:-.020);
    neck.add(head);
    if(front){head.name='Antlers and scarf';picks.push(head);}
  }
  // Body flex is concentrated at the shoulder. The four hooves remain printed
  // in their original position on the snow tab throughout the drinking cycle.
  let lastBend=-1;
  const pos=bodyGeo.attributes.position;
  const weights=Array.from({length:pos.count},(_,i)=>
    ease(-.30,.19,rest[3*i])*ease(.10,.48,rest[3*i+1]));
  effects.push((t,on,reduced)=>{
    const phase=t%13.6;
    const bend=reduced?0:ease(2.1,5.35,phase)*(1-ease(7.2,10.35,phase));
    if(Math.abs(bend-lastBend)>.0001){
      for(let i=0;i<pos.count;i++)
        pos.setY(i,rest[3*i+1]-weights[i]*bend*.155);
      pos.needsUpdate=true;lastBend=bend;
    }
    neck.position.y=pivotY-card.height*.155*bend;
    const sip=reduced?0:.035*bend*Math.sin(t*4.2);
    neck.rotation.z=-1.89*bend+sip+(reduced?0:.018*Math.sin(t*1.06)*(1-bend));
    neck.rotation.y=reduced?0:.11*Math.sin(t*.73)*(1-bend);
  });
}

// Woodgrain and the thin painted moulding share the same stock as the shelf
// supports. All panels are cut to fit between the two endpoints of the chute.
function chuteStock(T,painted=false) {
  const c=document.createElement('canvas');c.width=512;c.height=100;
  const g=c.getContext('2d');g.fillStyle='#ae7c50';g.fillRect(0,0,512,100);
  let seed=2717;
  const rnd=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  for(let i=0;i<125;i++){
    const x=rnd()*560-60,y=rnd()*100,len=4+rnd()*140;
    g.strokeStyle=rnd()>.5?'rgba(109,65,39,.33)':'rgba(240,200,143,.48)';
    g.lineWidth=.3+rnd()*.7;g.beginPath();g.moveTo(x,y);
    g.bezierCurveTo(x+len*.25,y+3,x+len*.65,y-2,x+len,y+.8);g.stroke();
  }
  if(painted) {
    g.fillStyle='rgba(92,44,34,.79)';g.fillRect(0,9,512,81);
    g.fillStyle='#d8b472';g.fillRect(0,14,512,3);g.fillRect(0,78,512,3);
    for(let x=0;x<512;x+=38) {
      g.beginPath();g.moveTo(x+12,49);g.lineTo(x+15,32);
      g.lineTo(x+18,49);g.lineTo(x+15,65);g.closePath();g.fill();
      g.beginPath();g.ellipse(x+33,49,1.5,5,0,0,2*Math.PI);g.fill();
    }
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  return new T.MeshLambertMaterial({map,side:T.DoubleSide});
}

function deliveryChute(T,cards,effects,relief,wrapped,register) {
  const find=name=>cards.find(item=>item.name===name);
  const wheel=find('gear'),sleigh=find('sled'),horse=find('rocker');
  const deck=chuteStock(T);
  const lip=chuteStock(T,true);
  const stock=deck.clone();stock.color.setHex(0xc7a883);
  const group=new T.Group();group.name='Gift chute';wheel.pose.add(group);
  const landing=relief.height(sleigh.x,sleigh.z,3)-relief.height(wheel.x,wheel.z,3)+.70;
  const dx=2.04,dy=landing+.10-1.35,dz=.60;
  const point=(u,v,lift=0)=>[-1.36+dx*u,1.35+dy*u+lift,-.12+dz*u+v];
  function panel(corners,mat){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(corners.flat(),3));
    geo.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));
    geo.setIndex([0,1,2,0,2,3]);geo.computeVertexNormals();
    const mesh=new T.Mesh(geo,mat);mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);
  }
  panel([point(0,-.24),point(1,-.24),point(1,.24),point(0,.24)],deck);
  for(const side of [-.24,.24]){
    panel([point(0,side,-.07),point(1,side,-.07),point(1,side,.05),point(0,side,.05)],lip);
    // Two folded trestles with a real gap visible under the chute.
    for(const u of [.13,.73]){
      const a=point(u,side,-.05),b=point(u+.05,side,-.05);
      const top=relief.height(wheel.x+a[0],wheel.z+a[2],3)-relief.height(wheel.x,wheel.z,3);
      panel([[a[0]-.12,top-.04,a[2]],[b[0]-.10,top-.04,b[2]],b,a],stock);
    }
  }
  wrapped.name='The last parcel';wrapped.scale.multiplyScalar(.93);
  group.add(wrapped);
  const soldier=find('soldier'),disk=wheel.face.parent;
  let releasedAt=null,wound=-Infinity,from=0,trackTime=0;
  const wind=register(3,wheel.face,(time,reduced)=>{
    from=trackTime;
    wound=reduced&&time===wound?-Infinity:time;
    return 72;
  });
  // The empty space between two spokes belongs to the same hand crank.
  const hub=new T.Mesh(new T.CircleGeometry(wheel.height*.56,32),
    new T.MeshBasicMaterial({visible:false,side:T.DoubleSide}));
  hub.name='Gear hub';
  hub.position.copy(disk.position);hub.position.z-=.02;
  wheel.pose.add(hub);register(3,hub,wind);
  register(3,horse.face,wind);
  register(3,soldier.face,wind);
  effects.push((t,on,reduced,open)=>{
    if(open<.92||t<wound)wound=-Infinity;
    if(on<.06)releasedAt=null;
    else if(releasedAt===null&&on>.48)releasedAt=t;
    const elapsed=releasedAt===null?0:t-releasedAt;
    const age=Math.min(t-wound,3.92),playing=age<3.92;
    // The crank rewinds the chute along its own track before release.
    let at=reduced?(on>.5?2.45:0):elapsed;
    const grip=wheel.grip;
    if(grip){
      // The hand winds the actual spring. The parcel travels back up the
      // chute as the rim turns and stays in place until release.
      wound=-Infinity;
      grip.from??=trackTime;
      at=Math.max(0,grip.from-grip.travel*.65);
      disk.rotation.z=grip.angle;
    }else if(playing){
      if(reduced)at=on>.5?0:2.45;
      else if(age<.84)at=from*(1-ease(0,.84,age));
      else at=Math.min(2.45,(age-.84)*1.38)*(on>.06?1:1-ease(2.92,3.9,age));
      disk.rotation.z+=reduced?.41:Math.PI*4*ease(0,2.75,age);
    }
    trackTime=Math.min(at,2.45);
    const roll=clamp((at-.17)/1.48),u=roll*roll;
    const drop=ease(1.65,2.13,at),settle=clamp((at-2.13)/.32);
    const [x,y,z]=point(u,0,.045);
    wrapped.position.set(x+.36*drop,y-.16*drop+Math.sin(settle*Math.PI)*.055,z+.19*drop);
    wrapped.rotation.z=Math.sin(u*Math.PI)*.10-.14*Math.sin(drop*Math.PI);
    const power=playing?ease(0,.25,age)*(1-ease(2.43,3.65,age)):0;
    horse.pose.rotation.z=reduced?(playing?.14:0):on*.075*Math.sin(t*2.8)+power*.34*Math.sin(age*9.4);
    horse.pose.position.y=reduced?0:power*.13*Math.abs(Math.sin(age*9.4));
    soldier.pose.position.y=reduced?0:power*.42*Math.abs(Math.sin(age*6.3));
    soldier.pose.rotation.z=reduced?(playing?-.14:0):power*.16*Math.sin(age*12.6);
    if(grip){
      const pull=Math.sin(grip.travel*2);
      horse.pose.rotation.z=.24*pull;
      soldier.pose.position.y=.20*Math.abs(pull);
      soldier.pose.rotation.z=-.12*pull;
    }
  });
  return wind;
}

export function installForestWorkshop(T,{chapters,picks,effects,relief,deliveryPresent,register,featured}) {
  drinkingStag(T,chapters[2].find(card=>card.name==='stag'),picks[2],effects[2]);
  featured[3]=deliveryChute(T,chapters[3],effects[3],relief,deliveryPresent,register);
}

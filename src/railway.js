import { createToyTrain } from './toy-engine.js';

// Each half of the continuous track starts and ends on the binding. The
// wheelbases, sleepers, rails and their print in the snow use the same distance.
const straight=4.00, radius=1.42, arc=radius*Math.PI/2, flank=2.44;
const half=straight*2+arc*2+flank, front=radius+flank/2, shift=-.10;
const scale=.86, gauge=.39*scale, railTop=.068;
const itineraries=[0,3];
// Limit the lower paper boughs to the inside of the rounded corners.
export function trimBranch(ch,tree,x,y,z){
  if(!itineraries.includes(ch)||y>1.32)return 1;
  const c=Math.cos(tree.pose.rotation.y),s=Math.sin(tree.pose.rotation.y);
  const dx=x*c+z*s,dz=-x*s+z*c;
  const clear=k=>{
    const u=Math.max(Math.abs(tree.x+k*dx)-straight,0);
    const v=Math.max(Math.abs(tree.z+k*dz-shift)-flank/2,0);
    return u*u+v*v < (radius-.37)**2;
  };
  if(clear(1))return 1;
  let a=0,b=1;
  for(let j=0;j<6;j++){
    const m=(a+b)*.5;
    if(clear(m))a=m;else b=m;
  }
  return a+(1-a)*Math.min(1,Math.max(0,(y-1.04)/.28));
}
// Extend only the ties over the stitched valley. Cancel the narrow dip
// in the page crown so the rails and wheel treads meet without a kink.
function bridgeHeight(x){return .115*Math.exp(-Math.abs(x)*2.6);}
function bridgeAngle(x){return Math.sign(x)*Math.atan(2.6*bridgeHeight(x));}
function track(distance, across=0) {
  const d=((distance%(2*half))+2*half)%(2*half), side=d>=half?-1:1;
  const s=d>=half?d-half:d;
  const r=radius+across;
  let x,z;
  if(s<straight){
    x=s;z=front+across;
  }else if(s<straight+arc){
    const a=(s-straight)/radius;
    x=straight+r*Math.sin(a);z=flank/2+r*Math.cos(a);
  }else if(s<straight+arc+flank){
    x=straight+r;z=flank/2-(s-straight-arc);
  }else if(s<half-straight){
    const a=(half-straight-s)/radius;
    x=straight+r*Math.sin(a);z=-flank/2-r*Math.cos(a);
  }else{
    x=half-s;z=-front-across;
  }
  return [side*x,side*z+shift];
}

export function railImpression(ctx,chapter){
  if(!itineraries.includes(chapter))return;
  ctx.beginPath();
  for(let i=0;i<256;i++){
    const [x,z]=track(i*half/128);
    if(i===0)ctx.moveTo(x,z);else ctx.lineTo(x,z);
  }
  ctx.closePath();
  // The powder darkens under the ties, with a lighter, broad penumbra.
  for(const [w,a] of [[.87,.045],[.72,.096],[.56,.115]]){
    ctx.strokeStyle='rgba(0,0,0,'+a+')';ctx.lineWidth=w;ctx.stroke();
  }
}

function makeTrack(T,book,root){
  const bed=[],rgb=[],index=[];
  const add=(d,v,y,col,shade)=>{
    const [x,z]=track(d,v),c=new T.Color(col).multiplyScalar(shade);
    rgb.push(c.r,c.g,c.b);bed.push(x,z,y);
    return bed.length/3-1;
  };
  const panel=(a,b,c,d)=>index.push(a,b,c,c,d,a);
  // Ties are stained wood, with patches of untouched snow at their ends.
  for(let hand=0;hand<2;hand++){
    const count=56,wood=[0x986544,0xa07758,0x815541,0xa2795e];
    for(let i=0;i<count;i++){
      const d=half*(hand+(i+.5)/count), w=.044+.006*Math.cos(7.78*i);
      const timber=wood[i%wood.length],end=.273+.018*Math.sin(i*1.93);
      let prev;
      for(const v of [-end,-.201,.201,end]){
        const colour=Math.abs(v)>.24&&Math.cos(d*18+5*v)>-.36?0xe3e6de:timber;
        const row=[add(d-w,v,.001,timber,.64),add(d-w,v,.037,colour,.82),
          add(d+w,v,.037,colour,1),add(d+w,v,.001,timber,.64)];
        if(prev)for(let j=0;j<3;j++)panel(prev[j],prev[j+1],row[j+1],row[j]);
        if(Math.abs(v)===end)panel(...row);
        prev=row;
      }
    }
    // Two rolled brass edges catch different values of the key light.
    for(const sign of [-1,1]){
      let prev;
      for(let i=0;i<=144;i++){
        const d=half*hand+.012+(half-.024)*i/144;
        const row=[[-.018,.032,0x604333],[-.018,.059,0x9e6239],[-.011,railTop,0xffdba2],
          [.015,railTop,0xf5c476],[.018,.058,0xa96c3f],[.018,.032,0x674335]]
          .map(([v,y,c])=>add(d,sign*gauge/2+v,y, c, .95+.05*Math.sin(d*4.8)));
        if(prev)for(let j=0;j<5;j++)panel(prev[j],prev[j+1],row[j+1],row[j]);
        prev=row;
      }
    }
  }
  const geometry=new T.BufferGeometry();
  const p=new T.Float32BufferAttribute(bed.length,3).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('position',p);
  geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  geometry.setIndex(index);
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.68,metalness:.12,side:T.DoubleSide});
  const lines=itineraries.map(ch=>{
    const mesh=new T.Mesh(geometry,book.clipPaperMaterial(mat.clone(),ch));
    mesh.receiveShadow=true;mesh.name='Bent brass rails';mesh.frustumCulled=false;
    mesh.visible=false;root.add(mesh);return mesh;
  });
  let last=-1,previousCover=-1;
  return (chapter,position,opening)=>{
    if(position===last&&opening===previousCover)return;
    last=position;previousCover=opening;
    lines.forEach((line,i)=>line.visible=itineraries[i]===chapter);
    if(chapter===null)return;
    const open=(1-Math.abs(position-chapter))*opening;
    const up=T.MathUtils.smoothstep(open,.30,.94);
    const bridge=T.MathUtils.smoothstep(open,.87,1);
    for(let j=0;j<bed.length;j+=3){
      const x=bed[j],z=bed[j+1],q=book.surface(x,z,chapter,position);
      const y=bed[j+2];
      const h=y*up+.003+(1-up)*.013+(y>.01?bridge*bridgeHeight(x):0);
      const angle=q.angle-bridge*bridgeAngle(x);
      p.setXYZ(j/3,q.x-Math.sin(angle)*h,q.y+Math.cos(angle)*h,z);
    }
    p.needsUpdate=true;geometry.computeVertexNormals();
  };
}

// An uneven, translucent tuft with a cool outer edge. Each puff remains at
// its emission point while the engine rounds a bend underneath it.
function vapour(T){
  const tile=document.createElement('canvas');tile.width=tile.height=96;
  const ctx=tile.getContext('2d');
  for(let i=0;i<17;i++){
    const a=i*2.4,r=6+12*Math.sin(i*3.9);
    const x=48+r*Math.cos(a),y=48+r*Math.sin(a),radius=24+7*Math.sin(i*1.5);
    const g=ctx.createRadialGradient(x,y,1,x,y,radius);
    g.addColorStop(0,'rgba(255,251,233,.38)');
    g.addColorStop(.62,'rgba(205,223,235,.14)');
    g.addColorStop(1,'rgba(193,215,230,0)');
    ctx.fillStyle=g;ctx.fillRect(0,0,96,96);
  }
  const map=new T.CanvasTexture(tile);map.colorSpace=T.SRGBColorSpace;return map;
}

export function createRailway(T,book,root,glow,register){
  const rails=makeTrack(T,book,root);
  const train=new T.Group();train.name='Christmas night express';root.add(train);
  const {cars,drive}=createToyTrain(T);
  train.add(...cars);
  const [engine]=cars;
  const halo=new T.Sprite(new T.SpriteMaterial({map:glow,transparent:true,depthWrite:false,
    toneMapped:false,blending:T.AdditiveBlending}));
  halo.scale.setScalar(.59);halo.position.copy(engine.userData.lamp);halo.position.x+=.056;engine.add(halo);
  const headlight=new T.PointLight(0xffaf56,0,1.92,2);
  headlight.position.copy(halo.position);headlight.position.x+=.24;engine.add(headlight);

  const vapourMap=vapour(T);
  function makePuff(){
    const m=new T.Sprite(new T.SpriteMaterial({map:vapourMap,transparent:true,depthWrite:false,toneMapped:false}));
    m.renderOrder=4;train.add(m);return m;
  }
  const puffs=Array.from({length:10},makePuff),jets=[makePuff(),makePuff()];
  // Evaluate the two bogies on the actual bowed surface. The car rides
  // the chord between their axles instead of sliding sideways on the curves.
  const smooth=T.MathUtils.smoothstep;
  const upAxis=new T.Vector3(),forward=new T.Vector3(),side=new T.Vector3();
  const fore=new T.Vector3(),aft=new T.Vector3(),matrix=new T.Matrix4();
  function wheel(at,ch,pos,to,bridge){
    const [x,z]=track(at),q=book.surface(x,z,ch,pos);
    const lift=railTop+.003+bridge*bridgeHeight(x);
    const angle=q.angle-bridge*bridgeAngle(x);
    to.set(q.x-Math.sin(angle)*lift,q.y+Math.cos(angle)*lift,z);
    return angle;
  }
  function pose(car,d,h,ch,pos,stand,bridge){
    const a=wheel(d+h*scale,ch,pos,fore,bridge),b=wheel(d-h*scale,ch,pos,aft,bridge);
    forward.subVectors(fore,aft).normalize();
    const angle=(a+b)*.5;
    upAxis.set(-Math.sin(angle),Math.cos(angle),0);
    side.crossVectors(forward,upAxis).normalize();
    upAxis.crossVectors(side,forward);
    car.position.lerpVectors(fore,aft,.5);
    car.quaternion.setFromRotationMatrix(matrix.makeBasis(forward,upAxis,side));
    car.scale.set(1,stand,.25+.75*stand).multiplyScalar(scale);
  }
  // Integrate a short acceleration into the clock, retaining the distance
  // gained. Each puff samples the same clock at its original emission time.
  let route=null,lastAge=0,advance=0,steadyLamp=false;
  const departures=[];
  function whistle(time,reduced){
    if(reduced)steadyLamp=!steadyLamp;
    else if(time-(departures.at(-1)??-Infinity)>.92)departures.push(time);
    else return false;
    return 'whistle';
  }
  const targetMaterial=new T.MeshBasicMaterial({visible:false});
  const carriageOffsets=[0,1.20*scale,2.29*scale];
  cars.forEach((car,i)=>{
    const target=new T.Mesh(new T.BoxGeometry([1.45,.86,1.21][i],1,.71),targetMaterial);
    target.position.y=.45;
    target.name='Train whistle '+(i+1);
    car.add(target);
    for(const chapter of itineraries)register?.(chapter,target,whistle);
  });
  function distance(t){
    let bonus=advance;
    for(const at of departures)bonus+=1.82*smooth(t-at,0,2.48);
    t+=bonus;
    const a=t*2*Math.PI/14.4;
    return (a-.27*Math.sin(a-1.48)-.27)*half/Math.PI-2.45;
  }
  // Keep the same point on the selected carriage under the finger. A ray
  // through its centre height is stable even on the low tracking camera.
  const plane=new T.Plane(new T.Vector3(0,1,0)),pointer=new T.Vector3();
  let grip=null,travel=0,offset=0,lastClock=0;
  function begin(ch,node,ray){
    const i=cars.indexOf(node.parent);
    if(i<0||ch!==route||!train.visible)return null;
    plane.constant=-node.getWorldPosition(pointer).y;
    if(!ray.intersectPlane(plane,pointer))return null;
    const lag=carriageOffsets[i],at=travel-lag;
    const [x,z]=track(at);
    grip={ch,kind:'train',lag,at,dx:x-pointer.x,dz:z-pointer.z};
    return grip;
  }
  function move(handle,ray){
    if(handle!==grip||!ray.intersectPlane(plane,pointer))return;
    const x=pointer.x+grip.dx,z=pointer.z+grip.dz;
    // Project onto nearby rail segments. Searching in unwrapped distance
    // lets the train roll either way past both centre seams without jumping
    // to the opposite track when a finger strays into the snow.
    const step=.125;
    let best=Infinity,nearest=grip.at;
    let [a,b]=track(grip.at-4);
    for(let i=-32;i<32;i++){
      const d=grip.at+i*step,[u,v]=track(d+step);
      const dx=u-a,dz=v-b;
      const k=T.MathUtils.clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz),0,1);
      const error=(x-a-k*dx)**2+(z-b-k*dz)**2;
      if(error<best){best=error;nearest=d+k*step;}
      a=u;b=v;
    }
    grip.at=nearest;
  }
  function release(handle=grip){
    if(!grip||handle!==grip)return;
    offset=grip.at+grip.lag-distance(lastClock);
    grip=null;
  }
  // Steam already in the air should not reverse when a carriage is pulled.
  // Remember only the positions emitted over the lifetime of a puff.
  const trail=[];
  let lastHeld=-Infinity;
  function emitted(t){
    if(!trail.length)return distance(t)+offset;
    for(let i=trail.length-1;i>=0;i--){
      const a=trail[i];
      if(t<a.time)continue;
      const b=trail[i+1];
      return b?T.MathUtils.lerp(a.at,b.at,(t-a.time)/(b.time-a.time)):a.at;
    }
    return distance(t)+trail[0].offset;
  }
  const vent=engine.userData.chimney;
  function update(position,opening,ages,activation,reduced){
    const ch=itineraries.find(i=>Math.abs(i-position)<.985&&opening>.08)??null;
    rails(ch,position,opening);
    if(route!==null&&(ages[route]<lastAge||opening===0||route!==ch)){
      grip=null;offset=0;trail.length=0;
      departures.length=0;advance=0;steadyLamp=false;route=null;
    }
    const open=ch===null?0:opening*(1-Math.abs(ch-position));
    if(open<.99)release();
    const stand=smooth(open,opening<1?.63:.81,.993);
    train.visible=stand>.003;
    if(!train.visible)return;
    route=ch;lastAge=ages[ch];
    const time=reduced?.54:lastAge;
    while(departures.length&&time-departures[0]>3.55){departures.shift();advance+=1.82;}
    const since=time-(departures.at(-1)??-Infinity);
    const pulse=reduced ? Number(steadyLamp) : (1-smooth(since,.10,.31))+
      smooth(since,.31,.39)*(1-smooth(since,.63,1.03));
    const lit=(activation[ch]+pulse)*stand;
    const d=grip?grip.at+grip.lag:distance(time)+offset;
    if(grip)lastHeld=time;
    if(grip||trail.length){
      if(!trail.length)trail.push({time:lastClock,at:travel,offset});
      while(trail.length&&time<=trail.at(-1).time)trail.pop();
      trail.push({time,at:d,offset});
      while(trail.length>1&&trail[1].time<time-1.25)trail.shift();
      if(!grip&&time-lastHeld>1.25)trail.length=0;
    }
    travel=d;lastClock=time;
    const bridge=smooth(open,.87,1);
    pose(engine,d,.41,ch,position,stand,bridge);
    pose(cars[1],d-carriageOffsets[1],.26,ch,position,stand,bridge);
    pose(cars[2],d-carriageOffsets[2],.365,ch,position,stand,bridge);
    drive(d/scale,lit);
    headlight.intensity=lit*(.93+1.05*pulse);
    halo.material.opacity=Math.min(1,.88*lit);
    halo.scale.setScalar(.59+.46*pulse);
    const plume=reduced?0:smooth(open,.945,.999);
    for(const [i,jet] of jets.entries()){
      const age=(since-.33*i)/1.18;
      jet.visible=plume>.001&&age>=0&&age<1;
      if(!jet.visible)continue;
      const [x,z]=track(emitted(time-age*1.18)+vent.x*scale);
      const q=book.surface(x,z,ch,position);
      jet.position.set(q.x+.26*age,q.y+bridgeHeight(x)+railTop+vent.y*scale+age*(2.9-age),z);
      jet.material.opacity=plume*.96*(1-smooth(age,.13,1));
      jet.material.rotation=i*2.4+age;
      jet.scale.setScalar(.35+1.34*Math.sqrt(age));
    }
    for(const [i,puff] of puffs.entries()){
      const age=(time*.83+i/puffs.length)%1;
      puff.visible=plume>.001;
      if(!puff.visible)continue;
      const s=emitted(time-age*.96)+vent.x*scale;
      const [x,z]=track(s),q=book.surface(x,z,ch,position);
      puff.position.set(q.x+age*(.16+.12*Math.sin(time*3-age*5)),q.y+bridgeHeight(x)+railTop+vent.y*stand*scale+age*(1.18+.07*Math.cos(i)),z+.08*Math.sin(3*i)*age);
      puff.material.opacity=plume*(1-age)**1.25*(.72+.17*Math.sin(i*4.2));
      puff.material.rotation=i*1.7+age*1.41;
      puff.scale.setScalar(.21+.94*age);
    }
  }
  return {update,whistle,begin,move,release};
}

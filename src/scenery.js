import { createWinterAir, winterBreeze } from './winter-air.js';
import { installCottageGlass } from './cottage-glass.js';
import { installStoryMotion } from './story-motion.js';
import { installFestiveLights } from './festive-lights.js';
import { createMidnightFlight } from './midnight-flight.js';
import { createStardust } from './stardust.js';
import { installRiverJump } from './river-jump.js';
import { installCottageDoor } from './cottage-door.js';
import { scoreCottage } from './cottage-fold.js';
import { installHouseDepth } from './house-depth.js';
import { installMarketStars } from './market-stars.js';
import { installSnowPlay, installWishingStar } from './snow-play.js';
import { installBranchFolds } from './branch-folds.js';
import { createRailway } from './railway.js';
import { bakeSnowContacts, rearSnowMist } from './snow-atmosphere.js';
import { printedPaper, finishStockShader, addCutLayers, stockThickness } from './printed-stock.js';
import { skyPapercraft } from './sky-papercraft.js';
import { createPresents } from './presents.js';
import { paperGestures } from './paper-gestures.js';

// Each cut sheet has a footprint on one page, a glue fold and an illustrated face.
// Only the two neighbouring spreads are posed while a leaf is in motion.
const collection = {
  cottage:'atelier-house', market:'village-market', stag:'north-stag', workshop:'village-workshop',
  festivalTree:'north-noel-tree', ribbonTree:'atelier-fir', lantern:'atelier-lamp',
  bridge:'north-bridge', snowman:'north-snowman', spruce:'north-pine', mountain:'north-mountain',
  woods:'north-hills', chalet:'north-cottage', soldier:'village-nutcracker', bell:'village-bell'
};
// Each rectangle is measured on an original sheet, with a small clear edge
// so a neighbour's ink never bleeds into the cutout's mip chain.
const sheets = {
  'market-toys': {
    ginger:[5,3,617,613], cocoa:[639,1,610,614],
    rocker:[1,647,625,597], cane:[761,624,339,626]
  },
  'winters-edge': {
    fence:[54,3,1344,360], holly:[85,376,1267,313], saplings:[10,697,1425,379]
  }
};
const painted = [...Object.keys(collection),'fir','fox','sled',...Object.values(sheets).flatMap(Object.keys)];
const vectors = ['gear','garland','trout'];
const base = new URL('../assets/', import.meta.url);
const clamp = (x, lo=0, hi=1) => Math.max(lo, Math.min(hi,x));
const smooth = (low, high, x) => {const f=clamp((x-low)/(high-low)); return f*f*(3-2*f);};

async function preparePrints(T) {
  const loader = new T.TextureLoader(), prints = new Map();
  const pieces=new Map();
  const stockPromise=loader.loadAsync(new URL('stock/rag-stock.webp',base).href);
  await Promise.all(Object.entries(sheets).map(async ([sheet,rectangles])=>{
    const source=await new T.ImageLoader().loadAsync(new URL('collection/'+sheet+'.png',base).href);
    for(const [name,[x,y,w,h]] of Object.entries(rectangles)){
      const canvas=document.createElement('canvas');
      canvas.width=w;canvas.height=h;
      canvas.getContext('2d').drawImage(source,x,y,w,h,0,0,w,h);
      pieces.set(name,new T.CanvasTexture(canvas));
    }
  }));
  const stock=await stockPromise;
  stock.wrapS=stock.wrapT=T.RepeatWrapping;stock.anisotropy=4;
  await Promise.all([...painted,...vectors].map(async name => {
    const isPainting=painted.includes(name);
    const file=collection[name] ? 'collection/'+collection[name]+'.webp' : isPainting ? name+'.webp' : 'vector/'+name+'.svg';
    const map=pieces.get(name)??await loader.loadAsync(new URL(file,base).href);
    map.colorSpace=T.SRGBColorSpace; map.anisotropy=4;
    // Rasterize small vector plates at print resolution before using mipmaps.
    if (!isPainting) {
      const im=map.image, cv=document.createElement('canvas');
      const ratio=Math.min(4,960/Math.max(im.width,im.height));
      cv.width=Math.round(im.width*ratio); cv.height=Math.round(im.height*ratio);
      cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);
      map.image=cv; map.needsUpdate=true;
    }
    const bump=stock.clone();
    const scale=Math.min(3.2,Math.max(1.05,map.image.height/324));
    bump.repeat.set(scale*map.image.width/map.image.height,scale);
    bump.offset.set(name.length*.117,name.charCodeAt(0)*.071);
    const mat=printedPaper(T,map,bump);
    const core=new T.MeshLambertMaterial({map,vertexColors:true,alphaTest:.12,side:T.DoubleSide});
    core.userData.paperCore=true;
    const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map,alphaTest:.42,side:T.DoubleSide});
    let reverse=null;
    if(isPainting){
      const stock=document.createElement('canvas'),scale=420/Math.max(map.image.width,map.image.height);
      stock.width=Math.max(1,Math.round(map.image.width*scale));stock.height=Math.max(1,Math.round(map.image.height*scale));
      const ink=stock.getContext('2d');ink.drawImage(map.image,0,0,stock.width,stock.height);
      ink.globalCompositeOperation='source-atop';ink.fillStyle='rgba(217,196,156,.93)';ink.fillRect(0,0,stock.width,stock.height);
      const paper=new T.CanvasTexture(stock);paper.colorSpace=T.SRGBColorSpace;
      reverse=printedPaper(T,paper,bump);
      reverse.alphaTest=.5;
    }
    prints.set(name,{map,mat,depth,reverse,core,ratio:map.image.width/map.image.height});
  }));
  return prints;
}

function softInk(T, type) {
  const c=document.createElement('canvas');c.width=c.height=128;
  const ctx=c.getContext('2d');
  if(type==='smoke'){
    const pixels=ctx.createImageData(128,128);
    for(let j=0;j<128;j++)for(let i=0;i<128;i++){
      const x=(i+.5)/64-1,y=(j+.5)/64-1,fall=Math.max(0,1-y*y);
      const centre=.19*Math.sin(3.7*y)+.105*Math.cos(6.2*y);
      const width=.16+.11*(1-y)+.045*Math.sin(7*y);
      const across=(x-centre)/width, tip=(x-centre-.24*Math.sin(3*y+1.2))/.12;
      const plume=Math.exp(-across*across),curl=Math.exp(-tip*tip);
      const tooth=.86+.09*Math.sin(i*.33+j*.12)+.05*Math.cos(i*.71-j*.24);
      pixels.data.set([227,226,212,Math.round(160*fall*fall*tooth*(.64*plume+.36*curl))],4*(j*128+i));
    }
    ctx.putImageData(pixels,0,0);
    const smoke=new T.CanvasTexture(c);smoke.colorSpace=T.SRGBColorSpace;return smoke;
  }
  const g=ctx.createRadialGradient(64,64,0,64,64,63);
  if(type==='shadow') {
    g.addColorStop(0,'rgba(53,56,51,.42)');g.addColorStop(.32,'rgba(62,60,46,.26)');
    g.addColorStop(.7,'rgba(55,57,49,.075)');g.addColorStop(1,'rgba(56,56,48,0)');
  } else {
    g.addColorStop(0,'rgba(255,237,174,1)');g.addColorStop(.12,'rgba(255,214,122,.82)');
    g.addColorStop(.4,'rgba(255,196,95,.29)');g.addColorStop(1,'rgba(255,189,94,0)');
  }
  ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
}

function cutoutRaycast(T, face, masks){
  const map=face.material.map;
  let mask=masks.get(map);
  if(!mask){
    const c=document.createElement('canvas');
    c.width=Math.max(1,Math.round(176*map.image.width/Math.max(map.image.width,map.image.height)));
    c.height=Math.max(1,Math.round(176*map.image.height/Math.max(map.image.width,map.image.height)));
    const ctx=c.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(map.image,0,0,c.width,c.height);
    const rgba=ctx.getImageData(0,0,c.width,c.height).data;
    mask={alpha:Uint8Array.from({length:c.width*c.height},(_,i)=>rgba[4*i+3]),width:c.width,height:c.height};
    masks.set(map,mask);
  }
  const candidates=[];
  face.raycast=function(ray,hits){
    candidates.length=0;
    T.Mesh.prototype.raycast.call(this,ray,candidates);
    for(const hit of candidates){
      const x=Math.min(mask.width-1,Math.floor(clamp(hit.uv.x)*mask.width));
      const y=Math.min(mask.height-1,Math.floor(clamp(1-hit.uv.y)*mask.height));
      if(mask.alpha[y*mask.width+x]>=Math.round(255*this.material.alphaTest))hits.push(hit);
    }
  };
}

export async function createScenery(T,book,relief) {
  const [prints,presents,flight]=await Promise.all([preparePrints(T),createPresents(T),createMidnightFlight(T)]);
  const root=new T.Group();
  root.add(flight.group);
  const stardust=createStardust(T,root);
  const effects=Array.from({length:5},()=>[]), chapters=Array.from({length:5},()=>[]), picks=Array.from({length:5},()=>[]);
  const lightInk=softInk(T,'light'), shadowInk=softInk(T,'shadow'), smokeInk=softInk(T,'smoke');
  // Bind actions to actual scene objects, including each moving train car.
  // Resolve hits on pointer-down for taps and the two hand-operated mechanisms.
  const actions=chapters.map(()=>new Map()),featured=[];
  function register(ch,node,action){
    actions[ch].set(node,action);
    if(!picks[ch].includes(node))picks[ch].push(node);
    return action;
  }
  const railway=createRailway(T,book,root,lightInk,register);
  featured[0]=railway.whistle;
  const flat=new T.PlaneGeometry(1,1);
  const upright=flat.clone().translate(0,.5,0);
  const cutEdge=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const pinMat=new T.MeshLambertMaterial({color:0xc5aa77,side:T.DoubleSide});
  const shadowMat=new T.MeshBasicMaterial({map:shadowInk,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
  let current=0;

  function cut(name,x,z,height,options={}) {
    const {mat,depth,ratio,reverse,core}=prints.get(name);
    const holder=new T.Group(), hinge=new T.Group(), pose=new T.Group();
    const width=height*ratio*(options.aspect??1), lift=options.lift??0;
    holder.add(hinge);hinge.add(pose); root.add(holder);
    let plate=upright;
    if(options.crease || options.foot){
      plate=new T.PlaneGeometry(1,1,8,14);
      const points=plate.attributes.position, foot=options.foot??0;
      for(let j=0;j<points.count;j++){
        const u=points.getX(j),v=points.getY(j)+.5;
        const bend=-Math.max(0,Math.abs(u)-.23)*(options.crease??0);
        points.setXYZ(j,u,Math.max(0,v-foot),bend+Math.max(0,foot-v)*height);
      }
      plate.computeVertexNormals();
    }
    const face=new T.Mesh(plate,mat);
    face.position.y=lift;face.scale.set(width,height,1);
    face.customDepthMaterial=depth;face.castShadow=true;face.receiveShadow=true;
    pose.add(face);pose.rotation.y=options.yaw??0;
    if(reverse){
      const back=new T.Mesh(plate,reverse);
      back.scale.copy(face.scale);back.position.copy(face.position);back.position.z-=stockThickness;
      back.receiveShadow=true;pose.add(back);
    }
    face.name=name;
    addCutLayers(T,name,face,height,options.crease??0,options.foot??0,depth,core);
    if(options.interactive) picks[current].push(face);
    if(lift>0.02) {
      const pin=new T.Mesh(upright,pinMat);
      pin.position.z=-.018;pin.scale.set(options.wire??.021,lift+height*.40,1);
      pose.add(pin);pin.castShadow=true;
    }
    // The running fox carries its shadow with its changing foothold.
    // Fixed cutouts are printed into the shadow atlas of their curved leaf.
    if(current===0&&name==='fox') {
      const shadow=new T.Mesh(flat,shadowMat);shadow.rotation.x=-Math.PI/2;
      shadow.scale.set(Math.min(width*.98,2.6),Math.min(.60,width*.47),1);
      shadow.position.set(0,.015,-.032);holder.add(shadow);
    }
    const item={name,x,z,height,width,lift,holder,hinge,pose,face,crease:options.crease??0,
      foot:options.foot??0,flip:options.flip??(z>1?-1:1)};
    chapters[current].push(item);
    return item;
  }
  function glow(item,rx,ry,size,animated,phase=0,delay=0) {
    const gl=new T.Mesh(flat,new T.MeshBasicMaterial({map:lightInk,transparent:true,depthWrite:false,opacity:.5,
      blending:T.AdditiveBlending,side:T.DoubleSide,toneMapped:false}));
    gl.scale.setScalar(size);gl.position.set(item.width*rx,item.lift+item.height*ry,.032);
    gl.name='Paper lamp glow';
    gl.userData.paperGlow={rx,ry,phase};item.pose.add(gl);
    effects[current].push((t,on)=>{
      const lit=smooth(delay,Math.min(1,delay+.42),on);
      gl.material.opacity=(animated?.105:.32)+(.016+.027*lit)*Math.sin(t*2.2+phase)+(animated?.48:.19)*lit;
    });
  }
  function smoke(item,rx,ry) {
    const puffs=Array.from({length:8},()=>{
      const m=new T.Mesh(flat,new T.MeshBasicMaterial({map:smokeInk,transparent:true,opacity:.15,depthWrite:false,side:T.DoubleSide}));
      item.pose.add(m);return m;
    });
    effects[current].push((t,on)=>puffs.forEach((mesh,j)=>{
      const age=(t*.31+j/puffs.length)%1, size=.20+age*.68;
      const gust=winterBreeze(Math.max(0,t-age*.78));
      const drift=age*(.24+age*(.22+gust*.97))+.08*age*Math.sin(t*1.2-age*6.6);
      mesh.position.set(item.width*rx+drift,item.height*ry+age*(1.38-gust*.26),item.face.position.z-.23);
      mesh.rotation.z=-.28-age*.40-gust*.32;mesh.scale.set(size*(1+.32*gust),size*1.47,1);
      mesh.material.opacity=Math.sin(age*Math.PI)*(.76+.24*on);
    }));
  }
  const makeSky=skyPapercraft(T);
  function sky(name,x,z,height,lift) {
    const card=makeSky(name,x,z,height,lift);
    chapters[current].push(card);root.add(card.holder);
    if(name==='cloud'){
      effects[current].push(t=>{
        card.pose.rotation.z=.045*Math.sin(t*.46+x);
        card.pose.rotation.y=.125*Math.sin(t*.29+x*.81);
        card.art.position.x=.13*Math.sin(t*.41+x);
      });
      return card;
    }
    const sun=name==='sun',large=name==='moonPlate';
    const halo=new T.Mesh(flat,new T.MeshBasicMaterial({
      map:lightInk,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false
    }));
    halo.name='Light through the sky paper';
    halo.scale.setScalar(height*(sun?3.5:2.48));
    halo.position.set(large?.16*height:0,height*(large?.57:.51),-.12);
    card.art.add(halo);
    effects[current].push((t,on,reduced,open)=>{
      const pulse=reduced?1:.96+.04*Math.sin(.84*t);
      halo.material.opacity=smooth(.64,.99,open)*pulse*(sun?.56:.20+.17*on);
    });
    return card;
  }
  // Shallow die-cut laminations from the supplied 600:454 cottage print.
  // The porch eave and planter boxes have real paper edges when viewed obliquely.
  function mountDetail(item,outline,relief,fall=0){
    const boundary=outline.map(([x,y])=>new T.Vector2(x/600,1-y/454));
    const triangles=T.ShapeUtils.triangulateShape(boundary,[]);
    const front=[], uv=[], edges=[], edgeColors=[];
    // An eave lifts farther from the wall at its lower edge; its painted
    // face stays registered to the illustration. z is local to the fold.
    const ys=boundary.map(p=>p.y), high=Math.max(...ys),low=Math.min(...ys);
    const elevation=v=>relief+fall*(high-v.y)/(high-low);
    const point=(v,depth)=>{
      const u=v.x-.5;
      return [item.width*u,item.height*Math.max(0,v.y-1/14),-Math.max(0,Math.abs(u)-.23)*1.05+depth];
    };
    for(const tri of triangles)for(const j of tri){const v=boundary[j];front.push(...point(v,elevation(v)));uv.push(v.x,v.y);}
    for(let j=0;j<boundary.length;j++){
      const a=boundary[j],b=boundary[(j+1)%boundary.length];
      const aTop=elevation(a),bTop=elevation(b);
      // A shaded spacer, a buff paper core and the pale top ply.
      for(const [near,far,tint] of [[0,.65,0x80715c],[.65,.87,0xb39f83],[.87,1,0xe3d7be]]){
        const a0=point(a,aTop*near),b0=point(b,bTop*near),a1=point(a,aTop*far),b1=point(b,bTop*far);
        edges.push(...a0,...b0,...b1,...b1,...a1,...a0);
        const color=new T.Color(tint);
        for(let k=0;k<6;k++)edgeColors.push(color.r,color.g,color.b);
      }
    }
    const faceGeo=new T.BufferGeometry(),edgeGeo=new T.BufferGeometry();
    faceGeo.setAttribute('position',new T.Float32BufferAttribute(front,3));
    faceGeo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));faceGeo.computeVertexNormals();
    edgeGeo.setAttribute('position',new T.Float32BufferAttribute(edges,3));
    edgeGeo.setAttribute('color',new T.Float32BufferAttribute(edgeColors,3));edgeGeo.computeVertexNormals();
    const top=new T.Mesh(faceGeo,item.face.material),side=new T.Mesh(edgeGeo,cutEdge);
    top.customDepthMaterial=item.face.customDepthMaterial;
    for(const mesh of [top,side]){mesh.castShadow=true;mesh.receiveShadow=true;item.pose.add(mesh);}
  }
  function trees(placements){
    for(const [x,z,h,species,yaw=0] of placements) cut(species,x,z,h,{yaw});
  }
  function lamp(x,z,h,yaw=0) {
    const lamp=cut('lantern',x,z,h,{yaw,interactive:true});
    glow(lamp,0,.746,.49*h,true,x);
    const flame=new T.PointLight(0xffad53,0,2.85,2);
    flame.position.set(0,h*.73,.39);
    lamp.pose.add(flame);
    effects[current].push((t,on,reduced,open)=>{
      const flicker=reduced?1:1+.028*Math.sin(3.7*t+x)+.018*Math.sin(7.9*t);
      flame.intensity=.69*flicker*smooth(.03,.6,on)*smooth(.74,.98,open);
    });
    return lamp;
  }
  const boxes=new Map();
  function parcel(id,x,z,h,style,reward,yaw=0){
    const holder=new T.Group(),hinge=new T.Group(),pose=new T.Group();
    const parcel=presents.make(current,id,style,reward,h,book.powder.giftAt(current,x,z,h));
    boxes.set(current+'/'+id,parcel);
    root.add(holder);holder.add(hinge);hinge.add(pose);pose.add(parcel);
    pose.rotation.y=yaw;
    chapters[current].push({name:'present',x,z,height:h,width:h*1.18,depth:h*.85,
      lift:0,holder,hinge,pose,flip:z>1?-1:1});
  }
  function meadow() {
    // The left and right horizon silhouettes can travel on different pages.
    const rear=current===0||current===3?-3.27:-3.04;
    cut('mountain',-2.77,rear,1.91,{aspect:1.28,yaw:.025,crease:.48});
    cut('woods',2.72,rear-.06,1.48,{aspect:1.04,yaw:-.045,crease:.42});
  }
  function firLights(card,amount,phase) {
    for(let j=0;j<amount;j++){
      const y=.19+(j+.4)/amount*.70, x=Math.sin(j*2.7+phase)*(.39*(1-y));
      glow(card,x,y,.14+(amount<8?.035:0),true,j*.8);
    }
  }

  meadow();
  sky('moonPlate',-2.37,-3.09,1.83,2.17);
  sky('cloud',3.68,-3.02,.39,2.68);
  trees([[-4.46,-.78,2.18,'spruce',.31],[-3.78,-1.57,3.65,'fir',-.13],[-2.54,-1.86,2.08,'spruce',.24],
    [-1.65,-1.91,1.46,'fir',-.07],[4.00,-1.61,3.31,'fir',-.25],[4.44,-.36,1.98,'spruce',.18]]);
  const eve=cut('cottage',1.22,-.68,3.64,{interactive:true,yaw:-.30,crease:1.05,foot:1/14});
  // Register the raised snow caps and the chimney lip to the painted shapes.
  mountDetail(eve,[[151,197],[152,185],[171,156],[196,124],[217,92],[244,65],[268,42],[289,18],[308,5],[325,2],[338,4],[349,13],[362,29],[380,42],[398,67],[419,77],[443,106],[458,134],[479,164],[494,188],[495,197],[491,201],[483,198],[473,180],[467,177],[466,190],[461,192],[454,181],[447,155],[441,150],[433,146],[427,132],[418,124],[411,122],[402,99],[398,86],[390,85],[384,90],[375,88],[366,78],[359,66],[351,62],[346,54],[340,51],[336,39],[329,36],[326,23],[319,22],[311,33],[307,45],[300,54],[292,59],[284,76],[278,76],[275,93],[267,101],[263,96],[259,95],[254,110],[244,119],[239,132],[231,133],[226,121],[216,138],[207,149],[198,154],[191,162],[182,173],[174,190],[166,199],[158,207],[152,204]],.043,.086);
  mountDetail(eve,[[42,149],[45,133],[57,114],[70,97],[87,81],[112,66],[128,60],[141,60],[153,67],[166,78],[178,94],[193,116],[198,128],[194,133],[185,132],[174,121],[168,119],[165,123],[157,119],[150,101],[144,96],[137,83],[131,82],[119,96],[113,112],[104,119],[98,118],[94,130],[87,137],[80,135],[76,145],[62,151],[48,152]],.029,.056);
  mountDetail(eve,[[443,31],[447,22],[454,17],[477,17],[499,14],[512,15],[518,21],[520,35],[516,40],[508,39],[501,36],[495,37],[488,35],[481,37],[475,41],[467,42],[460,38],[453,40],[446,40],[443,37]],.052,.018);
  mountDetail(eve,[[184,242],[189,226],[220,211],[260,200],[295,186],[319,180],[345,187],[362,197],[400,203],[437,216],[444,228],[437,253],[426,253],[420,244],[405,244],[385,234],[361,230],[339,209],[322,199],[311,199],[291,213],[274,217],[244,221],[221,235],[209,254],[201,255],[200,246],[191,252],[184,251]],.15);
  mountDetail(eve,[[84,366],[90,357],[112,353],[128,349],[143,353],[156,348],[171,351],[181,349],[195,359],[198,371],[183,375],[180,400],[101,400],[98,377],[83,374]],.11);
  mountDetail(eve,[[430,364],[439,355],[455,354],[466,349],[480,351],[494,348],[505,356],[520,356],[530,364],[532,372],[516,375],[513,399],[448,399],[442,375],[431,373]],.11);
  smoke(eve,.307,.882);
  glow(eve,-.266,.244,.85,true,0,.04);glow(eve,.295,.242,.82,true,.8,.37);
  glow(eve,-.275,.602,.49,true,2.2,.63);glow(eve,.045,.646,.60,true,1.6,.76);
  installCottageGlass(T,eve,fx=>effects[0].push(fx));
  const cottageDoor=installCottageDoor(T,eve,fx=>effects[0].push(fx));
  picks[0].push(...cottageDoor.targets);
  const windowBounce=new T.PointLight(0xffad5b,0,5.4,2);windowBounce.position.set(-.12,.80,.97);
  eve.pose.add(windowBounce);effects[0].push((t,on,reduced,open)=>{
    windowBounce.intensity=smooth(.71,.98,open)*(.14+smooth(.46,.96,on)*(1.55+.035*Math.sin(t*2.3)));
  });
  const lanternTree=cut('ribbonTree',-2.96,-.21,2.85,{yaw:.185});firLights(lanternTree,10,.4);
  cut('fence',-4.04,.37,.58,{yaw:.41});cut('fence',4.02,.52,.56,{yaw:-.54});
  cut('fox',-.43,.74,1.26,{yaw:.075});cut('sled',3.33,.97,1.15,{yaw:-.32});lamp(-2.05,.55,1.74);
  cut('saplings',-3.73,1.14,.64,{yaw:.23});cut('holly',4.16,1.44,.45,{yaw:-.44});
  cut('holly',-3.26,1.43,.38,{yaw:-.08});
  parcel('cottage',2.10,.96,.80,0,0,-.22);

  current=1;meadow();
  sky('cloud',-3.65,-2.77,.42,2.74);sky('cloud',3.95,-2.82,.34,2.79);
  trees([[-4.8,-2.20,2.50,'fir'],[-3.46,-2.65,1.89,'spruce'],[3.72,-2.37,2.61,'fir'],[4.76,-2.02,2.14,'spruce']]);
  cut('market',.90,-.88,3.19,{interactive:true,crease:.65});
  const ginger=cut('ginger',-3.28,-1.43,1.89,{yaw:.14});
  const cocoa=cut('cocoa',3.52,.12,1.78,{yaw:-.20,interactive:true});
  glow(ginger,-.24,.31,.48,true,.3);glow(ginger,.24,.31,.48,true,1.7,.21);
  glow(ginger,0,.66,.44,true,2.4,.41);
  glow(cocoa,-.42,.51,.42,true,.9,.42);glow(cocoa,.42,.51,.42,true,1.6,.65);
  const string=cut('garland',-2.76,-.85,.74,{lift:1.56,wire:.018,interactive:true}); 
  for(let k=0;k<11;k++){const u=(k+.5)/11;glow(string,-.47+.94*u,.73-2.38*u*(1-u),.21,true,k);}
  lamp(-4.21,.22,1.53);cut('fox',-1.31,1.55,1.05);cut('sled',2.52,1.59,.95);
  cut('bell',-1.95,.46,1.38,{interactive:true,yaw:.13});
  parcel('gingerbread',-3.87,1.46,.58,0,1,.12);
  parcel('pavilion',-3.02,1.71,.71,1,2,-.23);
  parcel('cocoa',3.77,1.24,.62,2,4,.19);
  cut('holly',-4.96,1.55,.30);cut('saplings',4.92,.91,.42);

  current=2;meadow();
  sky('moon',2.68,-2.85,.83,2.97);sky('cloud',-.83,-2.95,.43,2.65);
  trees([[-4.69,-1.99,2.66,'fir'],[-3.65,-2.37,3.41,'spruce'],[-2.47,-2.67,2.31,'spruce'],
    [-1.08,-2.6,1.94,'spruce'],[.45,-2.76,2.47,'spruce'],[2.21,-2.41,2.75,'spruce'],
    [3.69,-2.22,3.45,'fir'],[4.79,-1.5,2.34,'spruce'],[-4.29,.10,2.65,'fir'],[4.55,.13,2.07,'fir']]);
  cut('stag',-.66,-.30,3.14,{interactive:true,yaw:-.065});
  const bridge=cut('bridge',-2.33,.83,1.08,{yaw:.15});
  cut('snowman',3.1,.87,1.23,{yaw:-.13});
  const trout=cut('trout',-2.49,1.60,.41,{floating:true});
  parcel('footbridge',1.19,1.72,.68,3,6,-.18);
  featured[2]=installRiverJump(T,trout,effects[current],relief,bridge,register);
  lamp(-3.54,-.12,1.25);lamp(2.82,-.91,1.37);cut('fox',-1.0,1.70,.85,{yaw:.10});
  cut('saplings',3.94,1.93,.64,{yaw:-.26});cut('holly',-4.55,1.42,.43);
  for (const [x,z,h] of [[-2.45,-1.52,1.61],[2.46,-1.42,1.53]]){const tree=cut('spruce',x,z,h);firLights(tree,5,x);}

  current=3;meadow();
  sky('cloud',-3.70,-2.74,.44,2.76);sky('moon',-2.22,-2.96,.84,3.17);sky('cloud',3.56,-2.87,.38,2.98);
  trees([[-4.11,-1.24,2.96,'fir',.19],[-3.31,-1.87,2.24,'spruce'],[3.40,-1.85,2.19,'spruce'],[4.13,-1.43,2.98,'fir',-.14]]);
  const shop=cut('workshop',.63,-1.12,3.08,{interactive:true,crease:.83}); smoke(shop,.18,.78);
  cut('cane',-2.83,-.29,1.55,{yaw:.13});cut('cane',2.65,-.42,1.28,{yaw:-.13});
  const wheel=cut('gear',2.67,.57,1.12,{interactive:true});
  const disk=new T.Group();wheel.pose.add(disk);disk.position.y=wheel.height*.5;disk.add(wheel.face);wheel.face.position.y=-wheel.height*.5;
  let wheelPhase=0, lastWheelTime=0;
  effects[current].push((t,on)=>{
    if(t<lastWheelTime)wheelPhase=0;
    wheelPhase+=Math.min(.32,Math.max(0,t-lastWheelTime))*on*1.56;
    lastWheelTime=t;disk.rotation.z=wheelPhase;
  });
  cut('rocker',-2.09,1.42,1.14,{yaw:.07,interactive:true});cut('sled',3.76,1.3,1.10);
  cut('soldier',-1.11,.47,1.29,{yaw:.16,interactive:true});cut('bell',-3.72,-.02,1.44,{yaw:.15});
  parcel('toybench',-3.83,.87,.77,0,3,.19);parcel('woodshop',-3.14,1.30,.59,2,0,-.18);
  parcel('carver',.88,1.23,.63,1,5,-.14);parcel('ribbon',1.81,1.22,.54,3,1,.24);
  cut('holly',-4.40,1.45,.34);lamp(-4.42,-.65,1.52);
  cut('saplings',4.34,.81,.48,{yaw:-.30});

  current=4;meadow();
  sky('sun',-2.56,-2.86,1.28,2.62);sky('cloud',-4.15,-2.72,.41,2.24);sky('cloud',3.74,-2.89,.48,2.56);
  trees([[-4.46,-2,2.65,'fir'],[-3.27,-2.41,2.95,'spruce'],[-2.44,-2.35,1.91,'spruce'],
    [3.38,-2.14,2.64,'fir'],[4.67,-1.86,2.18,'spruce']]);
  const tree=cut('festivalTree',.77,-.83,4.57,{interactive:true,crease:.64});firLights(tree,26,.7);glow(tree,.003,.92,.71,true);
  cut('chalet',-2.31,-1.55,1.68,{yaw:.12,crease:.58});
  const little=cut('fir',-3.36,-.20,2.10,{interactive:true,yaw:.1});firLights(little,8,.2);
  cut('sled',-2.10,.83,1.22);cut('fox',2.35,1.10,1.17,{yaw:-.13});cut('fence',4.12,.16,.56,{yaw:-.23});
  parcel('under-star',.46,1.91,.76,0,4,-.16);
  parcel('tree-left',-1.22,.43,.76,1,3,.15);parcel('stocking',-.56,1.11,.60,2,6,-.18);
  parcel('pine',.32,.66,.63,0,0,.12);parcel('mantel',1.38,1.19,.66,2,1,.18);
  parcel('sleigh',-3.03,1.62,.54,2,2,-.19);
  parcel('tree-right',3.40,1.27,.67,1,5,-.21);parcel('hearth',4.18,1.65,.53,0,4,.23);
  lamp(-4.17,.46,1.49);cut('holly',4.88,1.06,.36);cut('saplings',-4.45,1.83,.52);

  bakeSnowContacts(T,book,chapters);
  const poseMist=rearSnowMist(T,book,root);
  const deliveryPresent=presents.make(3,'delivery',1,2,.46);
  boxes.set('3/delivery',deliveryPresent);
  installStoryMotion(T,{chapters,picks,effects,book,root,relief,deliveryPresent,register,featured});
  installBranchFolds(T,{chapters,effects});
  const chimes=installMarketStars(T,{chapters,effects,register});
  featured[1]=chimes.play;
  installSnowPlay(T,chapters,effects,register);
  featured[4]=installWishingStar(T,tree,chapters[4],effects[4],register);
  installHouseDepth(T,eve,effects[0]);
  installFestiveLights(T,{chapters,effects});
  const spreadCottage=scoreCottage(T,eve);
  const activation=Array(5).fill(0),ages=Array(5).fill(0);
  let playingChapter=-1,reduced=false;
  const gesture=paperGestures(T,chimes.keys,wheel,(ch,node)=>actions[ch].get(node)?.(ages[ch],reduced),
    angle=>{wheelPhase=angle;});
  const engine=picks[0].find(node=>actions[0].get(node)===railway.whistle);
  const wishingStar=picks[4].find(node=>actions[4].get(node)===featured[4]);
  const doorway=cottageDoor.targets[0];
  doorway.geometry.computeBoundingBox();
  const doorCentre=doorway.geometry.boundingBox.getCenter(new T.Vector3());
  // Use the mounted paper pieces as camera targets. The moving engine,
  // plucked lanterns and spring-loaded gifts retain their own local offsets.
  function anchor(ch,name){
    const p=new T.Vector3();
    if(name==='train')return engine.getWorldPosition(p);
    if(name==='door')return doorway.localToWorld(p.copy(doorCentre));
    if(name==='chimes')return chimes.keys[3].getWorldPosition(p);
    if(name==='river')return trout.hinge.localToWorld(p.set(-.12,.04,.22));
    if(name==='gear')return disk.getWorldPosition(p);
    if(name==='star')return wishingStar.getWorldPosition(p);
    if(boxes.has(name))return boxes.get(name).localToWorld(p.set(0,.72,.06));
    const card=chapters[ch]?.find(card=>card.name===name);
    if(!card)return null;
    if(name==='bell')return card.pose.localToWorld(p.set(.11*card.width,.51*card.height,.025));
    return card.pose.localToWorld(p.set(0,card.lift+card.height*.5,.02));
  }
  function focusName(ch,node){
    if(!node)return null;
    if(cottageDoor.targets.includes(node))return 'door';
    const action=actions[ch].get(node);
    if(action===railway.whistle)return 'train';
    if(chimes.keys.includes(node))return 'chimes';
    if(node.name==='Swinging bell')return 'bell';
    if(ch===2&&action===featured[2])return 'river';
    if(ch===3&&action===featured[3])return 'gear';
    if(node===wishingStar)return 'star';
    return presents.keyFor(node)??presents.rewardHits.get(node)?.key??node.name;
  }
  const hitMasks=new Map();
  for(let ch=0;ch<chapters.length;ch++){
    const materials=new Map();
    const clipped=base=>{
      if(!materials.has(base))materials.set(base,finishStockShader(book.clipPaperMaterial(base.clone(),ch)));
      return materials.get(base);
    };
    const plainDepth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});
    for(const card of chapters[ch]){
      card.holder.traverse(node=>{
        if(!node.isMesh)return;
        node.material=Array.isArray(node.material)?node.material.map(clipped):clipped(node.material);
        if(node.castShadow)node.customDepthMaterial=clipped(node.customDepthMaterial??plainDepth);
      });
    }
    // Solid picking surfaces (wire lights, train, river) have no print mask.
    for(const face of picks[ch])if(face.material?.map)cutoutRaycast(T,face,hitMasks);
    picks[ch].push(...presents.targets[ch]);
  }
  presents.lightBoxes();
  for(const face of presents.rewardHits.keys())cutoutRaycast(T,face,hitMasks);
  let lastTime=0,lastPosition=NaN,lastOpening=1;
  function stowChapter(){
    railway.release();
    wheel.grip=null;
    if(playingChapter>0)for(const fx of effects[playingChapter])fx(0,0,true,0);
    playingChapter=-1;activation.fill(0);ages.fill(0);
    presents.stow();
    cottageDoor.setOpen(false);
    for(const fx of effects[0])fx(0,0,true,0);
  }
  function startChapter(ch,reducedMotion){
    railway.release();
    wheel.grip=null;
    reduced=reducedMotion;
    if(playingChapter>=0){
      activation[playingChapter]=0;
      ages[playingChapter]=0;
      // Direct jumps and reduced motion can skip every intermediate fold.
      for(const fx of effects[playingChapter])fx(0,0,true,0);
    }
    playingChapter=ch;
    // Give one-shot paper mechanisms their resting pose before the new light cue.
    for(const fx of effects[ch])fx(0,0,reducedMotion,1);
  }
  function update(position,time,activated=[],reducedMotion=false,opening=1) {
    reduced=reducedMotion;
    const dt=Math.max(0,Math.min(.32,time-lastTime));lastTime=time;
    const movingPage=position!==lastPosition||opening!==lastOpening;
    lastPosition=position;lastOpening=opening;
    if(movingPage){poseMist(position,opening);spreadCottage(opening);}
    for(let ch=0;ch<5;ch++) {
      const dist=Math.abs(ch-position), open=(1-dist)*opening, visible=open>(opening<1?.005:.10);
      const target=Number(Boolean(activated[ch]));
      activation[ch]=reducedMotion?target:activation[ch]+(target-activation[ch])*(1-Math.exp(-dt*2.3));
      if(ch===playingChapter&&!reducedMotion)ages[ch]+=dt*smooth(.58,.99,open);
      if(movingPage)for(const item of chapters[ch]) {
        item.holder.visible=visible;if(!visible)continue;
        const point=book.surface(item.x,item.z,ch,position);
        const mountX=item.name==='bridge'?item.x+.77:item.x;
        const seated=item.inkClearance===undefined?0:
          (.017+item.inkClearance)*smooth(.63,.98,open);
        const thickness=relief.offset(mountX,item.z,ch,position)+.011-seated;
        item.holder.position.set(point.x-Math.sin(point.angle)*thickness,point.y+Math.cos(point.angle)*thickness,point.z);
        item.holder.rotation.z=point.angle;
        // Tall cards near the gutter require more opening before they can stand.
        const delay=.11+.11*(1-Math.abs(item.x)/6)+.028*item.height;
        // As the case opens, lift the ridgeline, then the cottage, then the
        // little pieces by the reader. The normal leaf timing stays independent.
        const depth=clamp((item.z+3.1)/5.4);
        const entering=opening<1;
        const start=item.name==='cottage'?.23:.065+.20*depth+.04*Math.cos(2*item.x);
        const standing=entering?smooth(start,.83+.16*depth,open):smooth(delay,.96,open);
        const fold=entering?-1:item.flip;
        item.hinge.rotation.x=fold*(1-standing)*Math.PI*.497;
        const availableDepth=3.5-fold*item.z;
        const packing=clamp(availableDepth/(item.height+item.lift),entering?.08:.32,1);
        const tab=entering?smooth(.006,.20,open):1;
        item.hinge.scale.set(1,(packing+(1-packing)*standing)*tab,.03+.97*standing);
        // Leave a small separation between folded paper parts and the printed leaf.
        item.hinge.position.y=.009+(1-standing)*(entering?.042+.067*depth:.018);
        item.holder.visible=opening===1?open>delay-.012:visible;
      }
      if(visible)for(const fx of effects[ch])fx(ages[ch],activation[ch],reducedMotion,open);
    }
    flight.update(ages[0],(1-position)*opening,reducedMotion);
    const nearest=Math.round(position);
    stardust(nearest,ages[nearest],activation[nearest],opening*(1-Math.abs(position-nearest)),reducedMotion);
    railway.update(position,opening,ages,activation,reducedMotion);
  }
  update(0,0,[]);
  const air=createWinterAir(T,book,root,chapters);
  return {root,update,startChapter,stowChapter,activation,cottageDoor,presents,air,localTime(index){return ages[index];},
    anchor,focusName,
    beginGesture(ch,node,ray){
      if(ch<0||ch!==playingChapter)return null;
      if(actions[ch].get(node)===railway.whistle)return railway.begin(ch,node,ray);
      return gesture.begin(ch,node,ray);
    },
    moveGesture(handle,ray){
      if(handle?.ch!==playingChapter)return;
      if(handle.kind==='train')return railway.move(handle,ray);
      return gesture.move(handle,ray);
    },
    endGesture(handle,cancel=false){
      if(handle?.kind==='train')return railway.release(handle);
      return gesture.end(handle,cancel||handle?.ch!==playingChapter);
    },
    interact(ch,node,reduced){
      if(ch!==playingChapter)return;
      const action=node?actions[ch].get(node):featured[ch];
      return action?.(ages[ch],reduced);
    },
    targets(index){return (picks[index]??[]).concat(presents.pickableFigures(index));}};
}

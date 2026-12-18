import * as T from 'three';
import { createBook } from './book.js';
import { createScenery } from './scenery.js';
import { setupUI } from './ui.js';
import { createGroundSupports } from './ground-supports.js';
import { northernLights } from './northern-lights.js';
import { createGiftUI } from './gift-drawer.js';
import { createMusicBox } from './music-box.js';
import { createDedication, receivedBook } from './dedication.js';
import { createOpening } from './opening.js';
import { createExploration } from './story-performance.js';
import { foxAtDoor } from './fox-run.js';
import { readGiftShelf, rememberGift, giftShelfKey } from './presents.js';

const canvas = document.querySelector('#world');
const clamp = T.MathUtils.clamp;
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
const activated = Array(5).fill(false);
let currentChapter = -1;
let position = 0, travel = null, yaw = 0, tilt = 0, zoom = 1;
let targetYaw = 0, targetTilt = 0, targetZoom = 1;
let driftTime=0,followStory=true;
let audio = null, sound = false, cottageDoor=null, doorOpen=false, manualDoor=false;
const ui = setupUI({onSeek: seek, onGo: go, onReset: reset, onSound: setSound, onAction: activate,onDoor:toggleDoor});

function showDoor(value){
  if(value===doorOpen)return;
  doorOpen=value;cottageDoor.setOpen(value);ui.setDoor(value);
  if(sound&&doorOpen)audio.chime(64);
}
function toggleDoor(){
  if(!cottageDoor||position>.025)return;
  manualDoor=true;showDoor(!doorOpen);
}

function seek(value) {
  if (!Number.isFinite(value)) return;
  travel = null;
  position = clamp(value,0,4);
}
function go(value) {
  if (!Number.isFinite(value)) return;
  const end = clamp(Math.round(value),0,4);
  const distance = Math.abs(position-end);
  if (distance < 0.0001 || motionPreference.matches) { seek(end); return; }
  travel = {start:position, end, at:performance.now(), duration:clamp(distance*1280,300,3300)};
}
function reset() { targetYaw=0; targetTilt=0; targetZoom=1;followStory=false; }
function activate(i=Math.round(position)) {
  if (i!==currentChapter || Math.abs(position-i)>.035) return;
  activated[i]=!activated[i];
  if (sound) audio.chime(activated[i]?76:69);
  ui.update(position,activated);
}
function setSound(enabled) {
  sound = Boolean(enabled);
  if(sound)audio??=createMusicBox();
  audio?.setEnabled(sound);
  if(sound&&currentChapter>=0)audio.playChapter(currentChapter);
}

async function start() {
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});
  renderer.setClearColor(0,0);
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  renderer.toneMapping=T.ACESFilmicToneMapping; renderer.toneMappingExposure=1.04;
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(33,1,.12,90);
  const sky=new T.HemisphereLight(0xc9deff,0x8793b4,.73);scene.add(sky);
  const sun=new T.DirectionalLight(0xbcd6ff,2.07);sun.position.set(-7.6,8.4,5.3);
  sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.radius=3.6;
  Object.assign(sun.shadow.camera,{left:-8,right:8,top:8,bottom:-8,near:.3,far:35});
  sun.shadow.normalBias=.014;sun.shadow.bias=-.00025;scene.add(sun);
  const rim=new T.DirectionalLight(0x91bbff,1.08);rim.position.set(4,4,-7);scene.add(rim);
  // A low, warm bounce reaches the upright prints under the eaves without
  // flooding the horizontal snow or moving the cast shadows.
  const footlights=new T.DirectionalLight(0xffd0a2,.50);
  footlights.position.set(1,.5,8);scene.add(footlights);
  const coverFill=footlights.color.clone(),coverBounce=sky.groundColor.clone();
  const coverKey=sun.color.clone(),coverRim=rim.color.clone(),coverSky=sky.color.clone();
  const snowBounce=new T.Color(0xa9c2e6);
  // Key, rim, skylight, front fill and the fraction of peach in the horizon.
  const moods=[
    ['#cce6ff','#87d0ff','#d6eaff','#ffdfb0',.045],
    ['#ffe8cf','#91c6ff','#c6e2ff','#ffdfae',.53],
    ['#bfedf9','#83e6ef','#d0ecff','#ffe5bd',.015],
    ['#ffe3ca','#abcaff','#d1e4ff','#ffdeb1',.68],
    ['#ffe9c9','#ffd396','#ffefeb','#ffebc9',0]
  ].map(([key,rim,sky,fill,peach])=>({
    key:new T.Color(key),rim:new T.Color(rim),sky:new T.Color(sky),fill:new T.Color(fill),peach
  }));
  const backdrop=document.querySelector('.landscape');
  let lastCover=-1,lastDawn=-1;
  function lightSpread(pos,cover,dawn) {
    if(pos===oldPosition&&cover===lastCover&&dawn===lastDawn)return;
    lastCover=cover;lastDawn=dawn;
    const a=moods[Math.floor(pos)],b=moods[Math.ceil(pos)],blend=pos%1;
    const open=T.MathUtils.smoothstep(cover,.14,.94);
    sun.color.lerpColors(a.key,b.key,blend).lerp(coverKey,1-open);
    rim.color.lerpColors(a.rim,b.rim,blend).lerp(coverRim,1-open);
    sky.color.lerpColors(a.sky,b.sky,blend).lerp(coverSky,1-open);
    sky.groundColor.lerpColors(coverBounce,snowBounce,open);
    footlights.color.lerpColors(a.fill,b.fill,blend).lerp(coverFill,1-open);
    sun.intensity=2.07-.25*open+.71*dawn;
    sky.intensity=.73+.42*open+.24*dawn;
    footlights.intensity=.50+.44*open-.12*dawn;
    renderer.toneMappingExposure=1.04+.15*open-.12*dawn;
    const peach=open*T.MathUtils.lerp(a.peach,b.peach,blend)+dawn;
    backdrop.style.setProperty('--sunrise',peach.toFixed(4));
    backdrop.style.setProperty('--evergreen',String(Math.max(0,1-Math.abs(pos-2))));
  }
  const book=createBook(T);scene.add(book.root);
  const supports=createGroundSupports(T,book);scene.add(supports.root);
  const [scenery,coverReady]=await Promise.all([createScenery(T,book,supports),book.ready]);scene.add(scenery.root);
  cottageDoor=scenery.cottageDoor;
  const presents=scenery.presents;
  let collected=receivedBook?new Set():readGiftShelf(),alreadyOwned=false;
  let dedication,originalPhotos,explore;
  let previewParcel=null;
  const giftUI=createGiftUI({parcels:presents.parcels,onPhotoChange:presents.rewrap,onOpen(key){
    const box=presents.parcels.find(p=>p.key===key);
    if(!box)return;
    if(box.chapter===position&&!travel){openPresent(key);return;}
    previewParcel=box;
    go(box.chapter);
  }});
  function updateGifts(){
    const chapter=Math.round(position),settled=Math.abs(chapter-position)<.035;
    giftUI.update({chapter,settled,parcels:presents.parcels,collected});
  }
  function openPresent(key){
    const parcel=presents.parcels.find(p=>p.key===key);
    if(!parcel||Math.abs(parcel.chapter-position)>=.035)return;
    alreadyOwned=collected.has(key);
    giftUI.dismissReceipt();
    presents.open(key);
    if(dedication?.personal)collected.add(key);
    else rememberGift(collected,key);
    updateGifts();
    if(sound)audio.chime(79);
  }
  window.addEventListener('storage',e=>{
    if(!dedication?.personal&&(e.key===giftShelfKey||e.key===null)){collected=readGiftShelf();updateGifts();}
  });
  const tableShade=new T.ShadowMaterial({opacity:.32});
  tableShade.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 tableCoord;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\ntableCoord=position.xy;');
    // Feather the table shadow before the back edge, even with the case upright.
    shader.fragmentShader='varying vec2 tableCoord;\n'+shader.fragmentShader.replace(
      '#include <tonemapping_fragment>',
      'gl_FragColor.a*=(1.-smoothstep(2.2,4.32,tableCoord.y))*(1.-smoothstep(6.15,8.1,abs(tableCoord.x)));\n#include <tonemapping_fragment>');
  };
  const ground=new T.Mesh(new T.PlaneGeometry(55,45),tableShade);
  ground.rotation.x=-Math.PI/2;ground.position.y=-.56;ground.receiveShadow=true;scene.add(ground);
  // A broad contact shadow keeps the book seated even outside the directional shadow frustum.
  const blot=document.createElement('canvas');blot.width=blot.height=128;
  const bc=blot.getContext('2d'), brush=bc.createRadialGradient(64,64,8,64,64,64);
  brush.addColorStop(0,'rgba(0,0,0,.96)');brush.addColorStop(.69,'rgba(0,0,0,.68)');brush.addColorStop(1,'rgba(0,0,0,0)');
  bc.fillStyle=brush;bc.fillRect(0,0,128,128);
  const shadow=new T.Mesh(new T.PlaneGeometry(17,10.5),new T.MeshBasicMaterial({map:new T.CanvasTexture(blot),transparent:true,depthWrite:false}));
  shadow.rotation.x=-Math.PI/2;shadow.position.y=-.555;scene.add(shadow);
  // Low, narrow penumbra at the four edges of the case.
  const pad=document.createElement('canvas');pad.width=pad.height=256;
  const pc=pad.getContext('2d');pc.filter='blur(6px)';
  pc.fillStyle='rgba(0,0,0,.87)';pc.fillRect(23,20,209,216);
  const contact=new T.Mesh(new T.PlaneGeometry(7.72,9.28),new T.MeshBasicMaterial({
    map:new T.CanvasTexture(pad),transparent:true,depthWrite:false,toneMapped:false
  }));
  contact.rotation.x=-Math.PI/2;contact.position.set(3,-.55,.05);scene.add(contact);
  const air=scenery.air;scene.add(air.group);
  const polarSky=northernLights(T,scene);
  // Three keys every lit material's shader by the number of visible lights.
  // Keep four slots (cottage window, door, lamp and train) through each fold
  // so a new spread doesn't stall the camera while compiling all the paper.
  const sources=[];
  scenery.root.traverse(node=>{if(node.isPointLight)sources.push(node);});
  const idleLights=Array.from({length:4},()=>new T.PointLight(0,0));
  scene.add(...idleLights);
  scene.onBeforeRender=()=>{
    let used=0;
    for(const bulb of sources){
      if(bulb.intensity<=0){bulb.visible=false;continue;}
      bulb.visible=true;
      let parent=bulb.parent;
      while(parent?.visible)parent=parent.parent;
      if(!parent)used++;
    }
    for(let i=0;i<idleLights.length;i++)idleLights[i].visible=i>=used;
  };
  const turningLeaves=book.root.children.filter(node=>node.name.startsWith('Turning leaf'));
  const ray=new T.Raycaster(), ndc=new T.Vector2();
  const plane=new T.Plane(new T.Vector3(0,1,0),0), spot=new T.Vector3();
  const at=(x,y)=>{
    const box=canvas.getBoundingClientRect();
    ndc.set(2*(x-box.left)/box.width-1,1-2*(y-box.top)/box.height);
    ray.setFromCamera(ndc,camera);
  };
  function cast(x,y,includeBook=false){
    at(x,y);
    const chapter=Math.round(position);
    const hits=Math.abs(position-chapter)<.035 ? ray.intersectObjects(scenery.targets(chapter),false) : [];
    let hasPaper=false;
    if(includeBook){
      hasPaper=(ray.ray.intersectPlane(plane,spot)&&Math.abs(spot.x)<6.13&&Math.abs(spot.z)<3.74)||
        ray.intersectObjects(turningLeaves.filter(node=>node.visible),false).length>0;
    }
    // A padded target on a passing carriage mustn't swallow a tap on a
    // visible ribbon or photo directly behind its transparent upper corners.
    let item=hits[0]?.object??null;
    if(item?.material.visible===false){
      const gift=hits.find(({object})=>presents.keyFor(object)||presents.rewardHits.has(object));
      if(gift)item=gift.object;
    }
    return {item,paper:!!hasPaper||hits.length>0};
  }
  const fingers=new Map();let drag=null, pinch=null;
  // The cover needs its own camera, but closing the book doesn't change
  // the reader's mode. Also keep the choice if the opening is interrupted.
  let resumeExploration=false;
  const opening=createOpening({
    available:coverReady,preference:motionPreference,
    onBoard(event){
      at(event.clientX,event.clientY);
      return ray.intersectObject(book.frontBoard,false).length>0;
    },
    turn(){if(sound)audio.turn();},
    onOpened(){
      if(!resumeExploration)return;
      resumeExploration=false;
      explore.setActive(true);
    },
    prepare(){
      if(explore?.active){
        resumeExploration=true;
        explore.setActive(false);
      }
      dedication?.cancel();
      fingers.clear();drag=pinch=null;
      seek(0);reset();yaw=tilt=0;zoom=1;driftTime=0;followStory=true;
      currentChapter=-1;activated.fill(false);
      previewParcel=null;scenery.stowChapter();manualDoor=false;showDoor(false);giftUI.dismissReceipt();
      ui.update(0,activated);backdrop.style.transform='';
      if(sound)audio.setEnabled(true);
    }
  });
  const span=()=>clamp(canvas.clientWidth*.42,180,680);
  function playObject(item,requestLetter=false){
    if(opening.active||travel||currentChapter<0||position!==currentChapter)return;
    const cue=scenery.interact(currentChapter,item,motionPreference.matches);
    if(!explore?.active&&currentChapter===4&&cue===88&&(requestLetter||dedication.personal||item)){
      dedication.wantLetter(scenery.localTime(4),motionPreference.matches);
    }
    if(cue===undefined){
      if(item)activate();
      return;
    }
    if(sound){
      if(cue==='whistle')audio.whistle();
      else if(typeof cue==='number')audio.chime(cue);
    }
  }
  document.getElementById('scene-play').addEventListener('click',()=>playObject(null));
  function closePresent(){
    dedication?.cancel();
    presents.close();
    giftUI.dismissReceipt();
  }
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&!event.defaultPrevented&&!opening.active&&!document.querySelector('dialog[open]')){
      if(explore?.active)explore.dismiss();else closePresent();
    }
  });
  canvas.addEventListener('pointerdown',e=>{
    if(opening.active)return;
    if(e.button!==0 && e.button!==2) return;
    fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    canvas.setPointerCapture(e.pointerId);
    if(fingers.size===2){
      followStory=false;
      const [a,b]=[...fingers.values()];pinch={start:Math.hypot(a.x-b.x,a.y-b.y),zoom:targetZoom};
      if(drag?.mechanism){
        scenery.endGesture(drag.mechanism,true);
        explore.gesture(null,false);
      }
      else if(drag?.moved&&!drag.orbit)go(Math.round(position));
      drag=null;return;
    }
    const hit=cast(e.clientX,e.clientY,true);
    const mechanism=explore?.active&&!travel&&e.button===0&&!e.shiftKey
      ?scenery.beginGesture(currentChapter,hit.item,ray.ray):null;
    drag={mechanism,id:e.pointerId,x:e.clientX,y:e.clientY,page:position,yaw:targetYaw,tilt:targetTilt,item:travel?null:hit.item,
      orbit:!!mechanism||!!explore?.focused||!hit.paper||e.shiftKey||e.button===2,
      rotateOnly:e.shiftKey||e.button===2,moved:false};
    canvas.style.cursor='grabbing';
  });
  canvas.addEventListener('pointermove',e=>{
    if(opening.active)return;
    if(fingers.has(e.pointerId)) fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pinch&&fingers.size===2){
      const [a,b]=[...fingers.values()];targetZoom=clamp(pinch.zoom*pinch.start/Math.max(16,Math.hypot(a.x-b.x,a.y-b.y)),.79,1.35);return;
    }
    if(!drag){if(e.pointerType==='mouse')canvas.style.cursor=cast(e.clientX,e.clientY).item?'pointer':'grab';return;}
    if(drag.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!drag.moved){
      if(Math.hypot(dx,dy)<(e.pointerType==='touch'?9:4))return;
      drag.page=position;
      drag.moved=true;
    }
    if(drag.mechanism){
      const g=drag.mechanism;
      explore.gesture(g.kind,true);
      at(e.clientX,e.clientY);
      const cue=scenery.moveGesture(g,ray.ray);
      if(sound){
        for(const n of g.skipped??[])audio.chime(n);
        if(typeof cue==='number')audio.chime(cue);
      }
      return;
    }
    if(drag.orbit){followStory=false;targetYaw=clamp(drag.yaw-dx*.004,-.72,.72);targetTilt=clamp(drag.tilt+dy*.003,-.13,.48);}
    else seek(drag.page-dx/span());
  });
  function end(e){
    if(opening.active)return;
    fingers.delete(e.pointerId); if(fingers.size<2)pinch=null;
    if(drag?.id===e.pointerId){
      const tap=!drag.rotateOnly&&!drag.moved&&e.type==='pointerup';
      if(drag.mechanism){
        const cue=scenery.endGesture(drag.mechanism,!drag.moved||e.type!=='pointerup');
        if(sound&&typeof cue==='number')audio.chime(cue);
        if(drag.moved)explore.gesture(e.type==='pointerup'?drag.mechanism.kind:null,false);
      }
      if(!drag.orbit&&drag.moved)go(Math.round(position));
      else if(tap&&explore?.active&&(!drag.item||explore.tap(drag.item))){
        if(!drag.item)explore.dismiss();
      }
      else if(!drag.orbit&&tap&&!drag.item)closePresent();
      else if(tap&&drag.item){
        const key=presents.keyFor(drag.item);
        const keepsake=presents.rewardHits.get(drag.item);
        if(keepsake){
          if(dedication.personal)dedication.reveal(keepsake);
          else giftUI.inspect(keepsake);
        }
        else if(key)openPresent(key);
        else if(cottageDoor.targets.includes(drag.item))toggleDoor();
        else playObject(drag.item);
      }
      drag=null;
    }
    canvas.style.cursor='grab';
    if(canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
  }
  canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  canvas.addEventListener('wheel',e=>{
    e.preventDefault();if(opening.active)return;
    followStory=false;targetZoom=clamp(targetZoom*Math.exp(e.deltaY*.0007),.79,1.35);
  },{passive:false});
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));renderer.setSize(w,h,false);
    air.resize(h,renderer.getPixelRatio());
    camera.aspect=w/h;camera.updateProjectionMatrix();
  }
  const observer=new ResizeObserver(resize);observer.observe(canvas);resize();
  // Warm the detailed spread's shadow and paper shaders behind the loader.
  camera.position.set(1,9,17);camera.lookAt(0,1.52,0);
  renderer.render(scene,camera);
  let before=performance.now(), clock=0, oldPosition=-1, paperMoving=false, wasSettled=false;
  document.addEventListener('visibilitychange',()=>{before=performance.now();});
  function frame(now) {
    const dt=Math.min(.32,Math.max(0,(now-before)/1000));before=now;
    if(!motionPreference.matches)clock+=dt;
    opening.tick(dt);
    if(travel){
      const f=clamp((now-travel.at)/travel.duration,0,1),u=f*f*(3-2*f);
      position=T.MathUtils.lerp(travel.start,travel.end,u);
      if(f===1){position=travel.end;travel=null;}
    }
    // The slow side-to-side move separates the near train, house and distant
    // treetops. Freeze while picking. Manual camera controls take precedence.
    if(!explore?.active&&followStory&&!opening.active&&!drag&&!ui.isScrubbing&&!travel){
      if(!motionPreference.matches)driftTime+=dt;
      const amount=motionPreference.matches?0:camera.aspect<1?.078:.13;
      targetYaw=amount*Math.sin(driftTime*.342);
      targetTilt=amount*.19*(1-Math.cos(driftTime*.42));
    }
    const ease=1-Math.exp(-12*dt);
    yaw+=ease*(targetYaw-yaw);tilt+=ease*(targetTilt-tilt);zoom+=ease*(targetZoom-zoom);
    const portrait=camera.aspect<.86;
    const baseTilt=(portrait?.47:.41)+tilt, angle=yaw+.065;
    const framingWidth=portrait?14.36:17.1;
    const distance=Math.max(18.65,framingWidth/(2*Math.tan(T.MathUtils.degToRad(16.5))*camera.aspect))*zoom;
    const aimY=1.52+.40*Math.sin((position%1)*Math.PI);
    if(opening.active){
      opening.pose(camera,baseTilt,angle,resumeExploration?explore.overviewDistance():distance,
        resumeExploration?aimY+.04:aimY);
    }
    else {
      camera.position.set(Math.sin(angle)*Math.cos(baseTilt)*distance,aimY+Math.sin(baseTilt)*distance,Math.cos(angle)*Math.cos(baseTilt)*distance);
      camera.lookAt(0,aimY,0);
    }
    const cover=opening.cover, paper=opening.paper;
    shadow.scale.x=.61+.39*cover;shadow.position.x=2.93*(1-cover);
    const landing=T.MathUtils.smoothstep(cover,.83,1);
    contact.scale.x=1+.96*landing;contact.position.x=3*(1-landing);
    sun.shadow.radius=3.6+7*Math.sin(cover*Math.PI);
    if(opening.active)backdrop.style.setProperty('--desk',String(opening.desk));
    book.poseCover(cover,opening.sheen);
    book.update(position);supports.update(position,paper);
    const settled=!opening.active && !travel && !(drag?.moved&&!drag.orbit) && !ui.isScrubbing && Number.isInteger(position);
    // Trigger once from the actual leaf movement, including a slow drag or slider scrub.
    if(!paperMoving && currentChapter>=0 && Math.abs(position-currentChapter)>.09){
      paperMoving=true;
      if(sound)audio.turn();
    }
    if(settled)paperMoving=false;
    const arriving=settled && position!==currentChapter;
    if(arriving){
      backdrop.style.removeProperty('--desk');
      if(currentChapter>=0)activated[currentChapter]=false;
      currentChapter=position;
      activated[currentChapter]=true;
      if(currentChapter===0){manualDoor=false;showDoor(false);}
      scenery.startChapter(currentChapter,motionPreference.matches);
      if(sound)audio.playChapter(currentChapter);
    }
    if(settled&&position===0&&!manualDoor&&!explore?.active){
      showDoor(!motionPreference.matches&&activated[0]&&foxAtDoor(scenery.localTime(0)));
    }
    scenery.update(position,clock,activated,motionPreference.matches,paper);
    if(previewParcel&&settled){
      if(position===previewParcel.chapter)openPresent(previewParcel.key);
      previewParcel=null;
    }
    const received=presents.update(position,dt,motionPreference.matches,paper,collected,explore.closeness);
    if(received&&explore.guidedGift!==received.key&&!dedication.reveal(received)&&!dedication.personal)giftUI.reveal(received,alreadyOwned);
    const skyAngle=explore.active?explore.update({position,settled,dt,baseTilt,angle,zoom,aimY,
      holding:!!drag?.mechanism}):angle;
    book.powder.update(clock,scenery.activation,0,cottageDoor.angle);
    const localTime=scenery.localTime(Math.round(position));
    air.update(clock,localTime,position,dt,!motionPreference.matches,paper,scenery.activation[Math.round(position)]);
    polarSky(clock,camera.aspect,position,paper,skyAngle);
    const morning=clamp(position-3,0,1);
    const dawn=morning*(motionPreference.matches?1:.48+.52*T.MathUtils.smoothstep(scenery.localTime(4),0,4.6));
    lightSpread(position,cover,dawn);
    if(yaw!==targetYaw||tilt!==targetTilt||position!==oldPosition){
      backdrop.style.transform='translate3d('+(-yaw*2.7).toFixed(3)+'%, '+(tilt*3).toFixed(3)+'%, 0)';
    }
    if(arriving || position!==oldPosition || wasSettled!==settled){
      ui.update(position,activated);
      dedication.passage(Math.round(position),settled);
      wasSettled=settled;
    }
    if(settled)dedication.tick(localTime);
    if(position!==oldPosition){updateGifts();oldPosition=position;}
    if(explore.active)explore.render(clock,dawn);
    else renderer.render(scene,camera);
  }
  await giftUI.loaded;
  dedication=createDedication({
    onMemory:openPresent,onWish:()=>playObject(null,true),onContinue:()=>{if(!explore?.active)go(1);},
    onEdition(gift){
      explore?.returnWide();
      // Preview is isolated from the reader's existing album, even if all
      // eighteen boxes have already been opened and contain personal photos.
      if(gift&&!originalPhotos)originalPhotos=presents.parcels.map(p=>p.photo);
      if(originalPhotos){
        presents.stow();
        presents.parcels.forEach((p,i)=>{
          p.photo=gift?(['0/cottage','4/under-star'].includes(p.key)?gift.photo:null):originalPhotos[i];
          p.recipient=gift?.to;
        });
        collected=gift?new Set():readGiftShelf();
        if(!gift)originalPhotos=null;
        updateGifts();
      }
    }
  });
  explore=createExploration({
    renderer,scene,camera,scenery,dedication,trigger:playObject,door:toggleDoor,
    openGift:openPresent,closeGift:closePresent,reduced:()=>motionPreference.matches,
    enter(){
      if(opening.active)opening.finish();
      closePresent();previewParcel=null;
      seek(Math.round(position));fingers.clear();drag=pinch=null;
      manualDoor=true;showDoor(false);
      backdrop.style.removeProperty('--desk');
    },
    home(){reset();driftTime=0;}
  });
  const qs=new URLSearchParams(location.search);
  if(qs.get('explore')==='1'||qs.get('perform')==='1')explore.setActive(true);
  frame(performance.now());
  before=performance.now();
  ui.ready();renderer.setAnimationLoop(frame);
}
start().catch(error=>{
  console.error(error);
  const errorText=document.createElement('p');errorText.setAttribute('role','alert');errorText.className='atlas-error';
  errorText.textContent=canvas.getContext('webgl2')
    ? '绘本加载失败，请重新打开完整的 HTML 文件，或刷新页面。'
    : '浏览器未能启动 WebGL 2。请用电脑上的 Edge 或 Chrome 打开，并启用图形加速。';
  document.body.append(errorText);
});

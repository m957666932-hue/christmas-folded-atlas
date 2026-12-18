// The opening uses the same camera, board and paper sockets as the reader.
// Only the time before the first spread is active belongs to this sequence.
const duration=4.65;
const smooth=(v,a,b)=>{
  const t=Math.max(0,Math.min(1,(v-a)/(b-a)));
  return t*t*(3-2*t);
};

export function createOpening({available,preference,prepare,turn,onBoard,onOpened}){
  const enter=document.querySelector('#open-book');
  const skip=document.querySelector('#skip-intro');
  const replay=document.querySelector('#replay-intro');
  const world=document.querySelector('#world');
  const readerLabel=world.getAttribute('aria-label');
  let elapsed=duration,waiting=false,idle=0;
  function showCover(){
    if(!available||waiting)return;
    prepare();
    elapsed=idle=0;
    waiting=true;
    world.style.cursor='';
    world.tabIndex=-1;
    world.setAttribute('aria-label','Christmas Folded Atlas, closed book cover');
    document.body.classList.add('is-opening','at-cover');
    if(document.activeElement!==document.body)enter.focus({preventScroll:true});
  }
  function openBook(){
    if(!waiting)return;
    world.style.cursor='';
    if(preference.matches){finish();return;}
    waiting=false;
    document.body.classList.remove('at-cover');
    if(document.activeElement===enter)skip.focus({preventScroll:true});
  }
  function finish(){
    if(elapsed===duration)return;
    waiting=false;
    elapsed=duration;
    world.style.cursor='';
    world.tabIndex=0;
    world.setAttribute('aria-label',readerLabel);
    document.body.classList.remove('is-opening','at-cover');
    if(document.activeElement===skip||document.activeElement===enter)world.focus({preventScroll:true});
    onOpened();
  }
  function tick(dt){
    if(elapsed===duration)return;
    // Snow and foil can move on the closed book without advancing its hinge.
    if(waiting){
      if(!preference.matches)idle+=dt;
      return;
    }
    const next=elapsed+dt;
    if(elapsed<1.42&&next>=1.42)turn();
    if(next>=duration)finish();
    else elapsed=next;
  }
  preference.addEventListener('change',()=>{if(!waiting&&preference.matches)finish();});
  replay.disabled=!available;
  enter.addEventListener('click',openBook);
  world.addEventListener('pointermove',event=>{
    if(waiting&&event.pointerType==='mouse')world.style.cursor=onBoard(event)?'pointer':'default';
  });
  world.addEventListener('click',event=>{if(waiting&&onBoard(event))openBook();});
  skip.addEventListener('click',finish);
  replay.addEventListener('click',showCover);
  document.addEventListener('keydown',event=>{
    if(elapsed===duration||event.altKey||event.ctrlKey||event.metaKey||event.target.closest('dialog'))return;
    const confirm=['Enter',' '].includes(event.key);
    if(confirm&&event.target.closest('button'))return;
    if(!confirm&&!['Escape','ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
    event.preventDefault();event.stopPropagation();
    if(event.repeat)return;
    if(waiting&&event.key!=='Escape')openBook();else finish();
  },true);
  showCover();
  return {
    tick,finish,
    get active(){return elapsed<duration;},
    get cover(){return smooth(elapsed,1.28,4.48);},
    get paper(){return smooth(elapsed,1.53,4.65);},
    get desk(){return 1-smooth(elapsed,1.84,3.43);},
    get sheen(){
      const glint=.64+.36*Math.sin(idle*.95);
      return glint+(1.9-glint)*smooth(elapsed,0,1.97);
    },
    pose(camera,tilt,angle,distance,aimY){
      const a=camera.aspect;
      const travel=smooth(elapsed,1.06,duration);
      const arc=Math.sin(Math.PI*travel);
      const closed=1-travel;
      const aimX=2.80*(1-smooth(elapsed,1.95,4.39));
      const aimZ=.90*(1-smooth(elapsed,.08,2.20));
      const pullback=smooth(elapsed,.12,2.93);
      const initial=Math.max(17.95,15.55/a);
      const floor=Math.max(21.35,18.1/a);
      const radius=initial+(floor-initial)*pullback+(distance-floor)*travel+1.12*arc;
      const pitch=tilt+closed*(1.06-tilt)-.045*arc;
      const azimuth=angle+closed*(.155-.072*pullback)-.15*arc;
      const height=aimY+closed*(.04-aimY)+1.20*arc;
      camera.position.set(aimX+Math.sin(azimuth)*Math.cos(pitch)*radius,
        height+Math.sin(pitch)*radius,aimZ+Math.cos(azimuth)*Math.cos(pitch)*radius);
      camera.lookAt(aimX,height,aimZ);
    }
  };
}

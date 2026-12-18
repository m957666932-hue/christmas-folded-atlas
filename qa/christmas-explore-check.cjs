// Run against the local book or pass its exported file:/// URL to this script.
// Only browser time is controlled. All actions use visible reader controls.
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const out=path.resolve(__dirname,'../previews');
const entry=process.argv[2]||process.env.ATLAS_URL||'http://127.0.0.1:4199/';
const url=path.isAbsolute(entry)?pathToFileURL(entry):new URL(entry);
if(!url.searchParams.has('perform'))url.searchParams.set('explore','1');

async function check(browser,phone){
  const viewport=phone?{width:390,height:844}:{width:1280,height:800};
  const page=await browser.newPage({viewport,isMobile:phone,hasTouch:phone,reducedMotion:'no-preference'});
  const prefix=phone?'explore-phone-':'explore-';
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,500));});
  page.on('request',r=>{
    if(/\.(mp4|webm|mov)([?#]|$)/i.test(r.url()))
      errors.push('Unexpected movie request: '+r.url().slice(0,150));
  });
  await page.addInitScript(()=>{
    let clock=0,id=0,canvas;
    const queue=new Map();
    window.requestAnimationFrame=cb=>{queue.set(++id,cb);return id;};
    window.cancelAnimationFrame=key=>queue.delete(key);
    Object.defineProperty(performance,'now',{value:()=>clock});
    window.advanceExploration=({ms,step})=>{
      const world=()=>document.getElementById('world');
      canvas??=world();
      const gl=canvas?.getContext('webgl2');
      if(!gl||gl.isContextLost())throw Error('Missing live WebGL book');
      const pages=[];
      do{
        if(ms>0){
          const dt=Math.min(ms,step);
          clock+=dt;ms-=dt;
          for(const [key,cb] of [...queue])if(queue.delete(key))cb(clock);
        }
        if(world()!==canvas||!canvas.isConnected||!canvas.getClientRects().length||
          getComputedStyle(canvas).visibility==='hidden')throw Error('The original book canvas was replaced or hidden');
        if(document.querySelector('video,body.is-performing'))throw Error('Playback took control of the page');
        if(document.querySelector('dialog[open]'))throw Error('An action opened a dialog before the reader chose to read');
        pages.push(document.getElementById('scrub').valueAsNumber);
      }while(ms>0);
      return pages;
    };
  });
  const el=id=>page.locator('#'+id);
  const wait=predicate=>page.waitForFunction(predicate,null,{polling:50,timeout:45000});
  const tick=async(ms,step=100)=>{
    const pages=[];
    // Yield to image decoders between batches of frames.
    do{
      const part=Math.min(ms,step*5);
      pages.push(...await page.evaluate(args=>window.advanceExploration(args),{ms:part,step}));
      ms-=part;
      assert.deepEqual(errors,[]);
    }while(ms>0);
    return pages;
  };
  const stay=async(chapter,ms,step)=>{
    const pages=await tick(ms,step);
    assert(pages.every(value=>value===chapter),'Unexpected page movement on chapter '+(chapter+1)+': '+pages);
  };
  const press=async id=>{
    const button=el(id);
    if(phone)await button.tap({timeout:8000});
    else{
      await button.click({timeout:8000});
      await page.mouse.move(2,2);
    }
  };
  const shot=name=>page.screenshot({path:path.join(out,prefix+name+'.jpg'),quality:95,animations:'disabled'});
  const act=async(chapter,label,ms=1300)=>{
    await press('explore-hint');
    await stay(chapter,ms);
    await shot(label);
  };
  const turn=async(from,to,label)=>{
    await press(to>from?'next':'prev');
    const pages=await tick(1700);
    assert(pages.some(v=>v>Math.min(from,to)&&v<Math.max(from,to)),'A curved turn should cross intermediate positions');
    assert.equal(pages.at(-1),to,'The selected chapter should settle');
    if(label)await shot(label);
  };
  const reopen=async(back,skip,exploring)=>{
    await press(back);
    await stay(0,300);
    assert(await page.locator('body.at-cover #mail').isVisible(),'Returned to the envelope');
    await press(phone?'mail':'open-book');
    await stay(0,500);
    assert(await el('skip-intro').isVisible(),'Opening animation started');
    if(skip)await press('skip-intro');
    await stay(0,skip?400:4600,200);
    assert.equal(await page.locator('body.is-opening').count(),0);
    assert.equal(await page.locator('body.is-exploring').count(),Number(exploring),'Restore the chosen reading mode');
    assert.equal(await el('explore-hint').isVisible(),exploring);
  };
  try{
    await page.goto(url.href);
    await wait(()=>document.body.classList.contains('atlas-ready'));
    for(let i=0;i<20&&!await page.locator('body.is-exploring:not(.is-opening)').count();i++)await tick(300,300);
    assert.equal(await page.locator('body.is-exploring:not(.is-opening)').count(),1,'Ready for interaction');
    await wait(()=>{const loader=document.querySelector('.opening');return !loader||getComputedStyle(loader).visibility==='hidden';});
    await stay(0,22000,300);
    assert.equal(await page.locator('#story-controls:visible,#pause-story:visible,#play-story:visible').count(),0);
    await shot('eve');
    await act(0,'train');
    await act(0,'door');
    await press('wide-view');
    await stay(0,1300);
    await shot('wide');

    await turn(0,1,'market');
    await act(1,'chimes',830);
    await turn(1,2,'forest');
    await act(2,'fish',670);
    await turn(2,3,'workshop');
    await act(3,'gear',920);
    await turn(3,4,'morning');
    await act(4,'star',2400);
    assert(await el('interactive-note').isHidden(),'The wish should not open a letter');
    await act(4,'gift',2400);
    assert(await el('interactive-note').isHidden(),'The reader must choose the photograph');
    await act(4,'photo',2200);
    assert(await el('interactive-note').isVisible(),'The photograph reveals the paper slip');
    if(await el('pull-ticket').isVisible()){
      assert(await el('unfold-letter').isHidden(),'The ticket begins folded');
      if(phone)await press('pull-ticket');
      else{
        const stub=await el('pull-ticket').boundingBox();
        const x=stub.x+stub.width/2,y=stub.y+stub.height/2;
        await page.mouse.move(x,y);
        await page.mouse.down();
        await page.mouse.move(x,y+82,{steps:9});
        await page.mouse.up();
        await page.mouse.move(2,2);
      }
      await stay(4,850);
      assert.equal(await el('pull-ticket').getAttribute('aria-expanded'),'true');
      await shot('ticket');
    }
    await press('unfold-letter');
    await el('correspondence').waitFor({state:'visible',timeout:5000});
    await shot('letter');
    await press('keep-letter');
    await stay(4,600);
    await turn(4,3);

    await reopen('replay-intro',false,true);
    await press('explore-hint');await stay(0,1200);
    assert(await el('wide-view').isVisible(),'The train can still be followed after reopening');
    await press('wide-view');await stay(0,1000);
    assert(await el('wide-view').isHidden());
    await reopen('prev',true,true);
    await press('explore-book');
    await reopen('replay-intro',false,false);
    assert(await el('scene-play').isVisible(),'Ordinary reading stays selected');
    assert.deepEqual(errors,[]);
    console.log(prefix+'*.jpg',viewport,'Passed five chapters, manual turns, letter, cover re-entry and reading mode persistence.');
  }catch(error){
    if(errors.length)console.error(errors);
    await shot('failed').catch(()=>{});
    throw error;
  }finally{await page.close();}
}

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.EDGE_PATH,headless:true});
  try{await check(browser,false);await check(browser,true);}
  finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});

// Rebuild the single-file maker from a running local Christmas Folded Atlas.
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const path=require('node:path');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const dir=path.resolve(__dirname,'..');
const base=process.env.ATLAS_URL||'http://127.0.0.1:4199/';
const output=path.join(dir,'Christmas-Folded-Atlas.html');

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.EDGE_PATH,headless:true});
  const giftFile=path.join(require('node:os').tmpdir(),'atlas-'+require('node:crypto').randomUUID()+'.html');
  try{
    const builder=await browser.newPage({acceptDownloads:true});
    await builder.goto(new URL('src/style.css',base).href);
    const [download]=await Promise.all([
      builder.waitForEvent('download',{timeout:120000}),
      builder.evaluate(async()=>{
        const {buildOfflineEditor}=await import('./gift-export.js');
        const a=document.createElement('a');
        a.download='Christmas-Folded-Atlas.html';
        a.href=URL.createObjectURL(await buildOfflineEditor());
        document.body.append(a);a.click();
      })
    ]);
    await download.saveAs(output);
    await builder.close();
    const offline=await browser.newContext({offline:true,acceptDownloads:true,reducedMotion:'reduce'});
    const errors=[];
    function monitor(page){
      page.on('pageerror',err=>errors.push(err.message));
      page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,240));});
      page.on('request',r=>{if(!/^(file|blob|data):/.test(r.url()))errors.push(r.url().slice(0,140));});
    }
    const ready=p=>p.locator('body.atlas-ready.at-cover #mail').waitFor({timeout:30000});
    const book=await offline.newPage();
    monitor(book);
    await book.goto(pathToFileURL(path.join(dir,'index.html')).href,{waitUntil:'commit'});
    await ready(book);
    assert.equal(book.url(),pathToFileURL(output).href);
    await book.locator('#personalize').click();
    const data={to:'小满',from:'阿岚',letter:'圣诞快乐！</script> 记得带围巾。',promise:'一起去看雪。'};
    for(const [key,value] of Object.entries(data))await book.locator('#send-'+key).fill(value);
    await book.locator('#send-photo').setInputFiles(path.join(dir,'assets','keepsakes','eve-print.jpg'));
    await book.locator('#pick-memory img').waitFor();
    const [gift]=await Promise.all([
      book.waitForEvent('download',{timeout:20000}),
      book.locator('#gift-form button[value=save]').click()
    ]);
    const guest=await offline.newPage();
    monitor(guest);
    await gift.saveAs(giftFile);
    await guest.goto(pathToFileURL(giftFile).href);
    await ready(guest);
    assert(await guest.locator('#personalize').isHidden());
    assert.equal(await guest.locator('#recipient').textContent(),data.to);
    assert.equal(await guest.locator('#offline-editor').count(),0);
    await guest.locator('#mail').click();
    await guest.locator('#read-letter').click();
    assert.equal(await guest.locator('#letter-copy').textContent(),data.letter);
    assert.equal(await guest.locator('#ticket-plan').textContent(),data.promise);
    await guest.locator('#see-memory').click();
    await guest.waitForFunction(()=>document.querySelector('#enclosed img').naturalWidth>0);
    assert.deepEqual(errors,[]);
    console.log('PASS offline index, maker, gift download, photo, escaped letter and ticket.');
  }finally{
    await browser.close();
    await require('node:fs/promises').rm(giftFile,{force:true});
  }
})().catch(e=>{console.error(e);process.exitCode=1;});

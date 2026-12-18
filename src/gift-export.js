// Make a portable book entirely in the sender's browser. Only public files in
// the project are requested. Never serialize the active DOM or browser storage.
const root=new URL('../',import.meta.url);
const keyOf=(name,base='')=>{
  const url=new URL(name,new URL(base,root));
  if(!url.href.startsWith(root.href))throw new Error('Missing local resource');
  return url.href.slice(root.href.length);
};
async function read(key){
  const response=await fetch(new URL(key,root),{mode:'same-origin',credentials:'omit',referrerPolicy:'no-referrer'});
  if(!response.ok)throw new Error('Missing book file: '+key);
  return response;
}

// The sheet and keepsake file names are computed dynamically by the renderer.
// CSS backgrounds (including the portrait images) are discovered separately.
const artwork=[
  'cover-foil.png','midnight-flight.png','fir.webp','fox.webp','sled.webp','keepsakes/eve-print.jpg',
  'collection/market-toys.png','collection/winters-edge.png','stock/rag-stock.webp',
  ...['atelier-fir','atelier-house','atelier-lamp','north-bridge','north-cottage',
    'north-hills','north-mountain','north-noel-tree','north-pine','north-snowman',
    'north-stag','village-bell','village-market','village-nutcracker','village-workshop']
    .map(id=>'collection/'+id+'.webp'),
  ...['winter-robin','gingerbread-cottage','sleigh-bells','rocking-horse',
    'starlight-lantern','toy-soldier','frost-rosette'].map(id=>'keepsakes/'+id+'.svg'),
  'vector/gear.svg','vector/garland.svg','vector/trout.svg'
];

async function packImage(key){
  let blob=await (await read(key)).blob();
  // Retain the original resolution and transparency of all sheets. Re-encode
  // the large PNGs one at a time to keep both download and peak memory small.
  if(key.endsWith('.png')&&blob.size>500000&&window.createImageBitmap){
    const image=await createImageBitmap(blob);
    const sheet=document.createElement('canvas');
    sheet.width=image.width;sheet.height=image.height;
    sheet.getContext('2d').drawImage(image,0,0);
    image.close();
    const packed=await new Promise(resolve=>sheet.toBlob(resolve,'image/webp',.94));
    sheet.width=sheet.height=1;
    if(packed&&packed.size<blob.size)blob=packed;
  }
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onerror=()=>reject(reader.error);
    reader.onload=()=>resolve(reader.result);
    reader.readAsDataURL(blob);
  });
}

// This bootstrap runs inside the saved file. Blob modules do not have a
// relative directory, so local imports are bare keys in a private import map.
function openOfflineBook(){
  const source=document.getElementById('book-files');
  const {images,styles,modules}=JSON.parse(source.textContent);
  const editor=document.getElementById('offline-editor');
  if(editor){
    // Only the maker keeps the unmodified artwork bundle for later downloads.
    modules['src/gift-export.js']=JSON.parse(editor.textContent);
  }else source.remove();
  for(const [key,uri] of Object.entries(images)){
    const bytes=atob(uri.slice(uri.indexOf(',')+1));
    const data=new Uint8Array(bytes.length);
    for(let i=0;i<bytes.length;i++)data[i]=bytes.charCodeAt(i);
    images[key]=URL.createObjectURL(new Blob([data],{type:uri.slice(5,uri.indexOf(';'))}));
  }
  window.bookPrintURL=(path,base)=>{
    const ref=new URL(path,base);
    const local=images[ref.pathname.slice(1)];
    return local?new URL(local):ref;
  };
  const css=document.createElement('style');
  css.textContent=styles.join('\n').replace(/book-image\(([^)]+)\)/g,(_,key)=>'url("'+images[key]+'")');
  document.head.append(css);
  const imports={};
  for(const [key,script] of Object.entries(modules)){
    imports[key]=URL.createObjectURL(new Blob([script],{type:'text/javascript'}));
  }
  const map=document.createElement('script');
  map.type='importmap';
  map.textContent=JSON.stringify({imports});
  document.head.append(map);
  const entry=document.createElement('script');
  entry.type='module';
  entry.textContent='import "src/main.js";';
  document.head.append(entry);
}

async function collectBook(){
  const html=await (await read('index.html')).text();
  const doc=new DOMParser().parseFromString(html,'text/html');
  const files=new Set([...artwork.map(name=>'assets/'+name),'film/station.png']);
  const modules={};
  async function visit(key){
    if(Object.hasOwn(modules,key))return;
    modules[key]='';
    // The recipient cannot re-export. No need to ship this build tool.
    if(key==='src/gift-export.js'){
      modules[key]='export async function buildGiftFile(){throw new Error("Already packaged");}';
      return;
    }
    let code=await (await read(key)).text();
    const dependencies=[];
    code=code.replace(/(\b(?:from|import)\s*\(?\s*)(['"])(\.\.?\/[^'"]+\.js)\2/g,(_,prefix,q,path)=>{
      const dependency=keyOf(path,key);
      dependencies.push(dependency);
      return prefix+q+dependency+q;
    });
    // Map dynamic artwork URLs without replacing the native URL constructor
    // used by Three.js, photo cards, or the recipient's browser.
    if(code.includes('import.meta.url')){
      code=code.replaceAll('import.meta.url',JSON.stringify('book://local/'+key))
        .replace(/\bnew URL\(/g,'window.bookPrintURL(');
    }
    modules[key]=code;
    await Promise.all(dependencies.map(visit));
  }
  const styles=await Promise.all([...doc.querySelectorAll('link[rel=stylesheet]')].map(async link=>{
    const key=keyOf(link.getAttribute('href'));
    const css=await (await read(key)).text();
    return css.replace(/url\(\s*(['"]?)(\.\.?\/[^)'"]+)\1\s*\)/g,(_,q,name)=>{
      const image=keyOf(name,key);
      files.add(image);
      return 'book-image('+image+')';
    });
  }));
  const [three,license]=await Promise.all([
    read('vendor/three.module.js').then(r=>r.text()),
    read('vendor/THREE-LICENSE.txt').then(r=>r.text()),
    visit('src/main.js')
  ]);
  modules.three=three;
  doc.querySelectorAll('link[rel=stylesheet],link[rel=preload],script[type=importmap],script[type=module]').forEach(node=>node.remove());
  const images={};
  for(const key of files)images[key]=await packImage(key);
  // No remote content, even when opened from a local file on another machine.
  const policy=doc.createElement('meta');
  policy.httpEquiv='Content-Security-Policy';
  policy.content="default-src 'none'; script-src 'unsafe-inline' blob:; style-src 'unsafe-inline'; connect-src blob: data:; img-src blob: data:; font-src blob: data:; base-uri 'none'; form-action 'none'";
  doc.head.querySelector('meta[charset]').after(policy);
  doc.head.append(doc.createComment('\n'+license+'\n'));
  return {template:doc.documentElement.outerHTML,files:{modules,styles,images}};
}

function safeJson(value){
  return JSON.stringify(value).replaceAll('<','\\u003c');
}

function packageBook(template,packed,gift,editor){
  return new Blob([
    '<!doctype html>\n',template.slice(0,template.lastIndexOf('</body>')),
    gift ? '<script type="application/json" id="gift-payload"'+(editor?' data-editable':'')+'>'+safeJson(gift)+'</script>' : '',
    editor ? '<script type="application/json" id="offline-editor">'+safeJson(editor)+'</script>' : '',
    '<script type="application/json" id="book-files">',packed,'</script>',
    '<script>(',openOfflineBook.toString(),')();</script></body></html>'
  ],{type:'text/html;charset=utf-8'});
}

function giftPayload(data){
  const gift={};
  for(const key of ['to','from','prefix','envelope','greeting','letter','caption','promise','photo']){
    gift[key]=typeof data[key]==='string'?data[key]:'';
  }
  if(gift.photo&&!/^data:image\/jpeg;base64,[a-z0-9+/]+=*$/i.test(gift.photo)){
    throw new Error('Invalid gift photo');
  }
  return gift;
}

export async function buildGiftFile(data,editable=false){
  const {template,files}=await collectBook();
  return packageBook(template,safeJson(files),giftPayload(data),editable?editorModule(template):null);
}

// Build the double-click edition while the development server is available.
// Its download button uses the original clean template, never the live DOM.
function editorModule(template){
  return [
    safeJson,openOfflineBook,packageBook,giftPayload,
    'const template='+safeJson(template)+';',
    "const author=document.getElementById('offline-editor');",
    'const editor=JSON.parse(author.textContent); author.remove();',
    "const source=document.getElementById('book-files');",
    'const packed=source.textContent; source.remove();',
    'export async function buildGiftFile(data,editable=false){return packageBook(template,packed,giftPayload(data),editable?editor:null);}'
  ].join('\n');
}

export async function buildOfflineEditor(){
  const {template,files}=await collectBook();
  return packageBook(template,safeJson(files),null,editorModule(template));
}

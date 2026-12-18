import { createServer } from 'node:http';
import { stat } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, extname, resolve, relative, isAbsolute } from 'node:path';

const root = dirname(fileURLToPath(import.meta.url));
const port = Number(process.argv[2] || 4199);
const mime = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png',
  '.jpg':'image/jpeg','.txt':'text/plain; charset=utf-8','.woff2':'font/woff2','.mp4':'video/mp4','.aac':'audio/aac'};
createServer(async (req,res)=>{
  try {
    const url = new URL(req.url,'http://localhost');
    const asset = decodeURIComponent(url.pathname).replace(/^\/+/, '') + (url.pathname.endsWith('/')?'index.html':'');
    const file = resolve(root,asset), name = relative(root,file);
    if (name.startsWith('..') || isAbsolute(name)) {res.writeHead(403).end();return;}
    const info=await stat(file);
    if(!info.isFile()){res.writeHead(404).end();return;}
    const headers={'Content-Type':mime[extname(file)] || 'application/octet-stream',
      'Content-Length':info.size,'Cache-Control':'no-cache'};
    // A player may request the end of the film first, or jump to a chapter.
    let range;
    if(extname(file)==='.mp4'){
      headers['Accept-Ranges']='bytes';
      const bytes=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range||'');
      if(bytes&&(bytes[1]||bytes[2])){
        const start=bytes[1]?Number(bytes[1]):Math.max(0,info.size-Number(bytes[2]));
        const end=bytes[1]&&bytes[2]?Math.min(info.size-1,Number(bytes[2])):info.size-1;
        if(start>end){res.writeHead(416,{'Content-Range':'bytes */'+info.size}).end();return;}
        range={start,end};
        headers['Content-Length']=end-start+1;
        headers['Content-Range']='bytes '+start+'-'+end+'/'+info.size;
      }
    }
    res.writeHead(range?206:200,headers);
    if(req.method==='HEAD'){res.end();return;}
    const stream=createReadStream(file,range);
    stream.on('error',()=>res.destroy());
    res.on('close',()=>stream.destroy());
    stream.pipe(res);
  } catch { res.writeHead(404).end(); }
}).listen(port,'127.0.0.1',()=>console.log('Christmas Folded Atlas  http://127.0.0.1:'+port+'/'));

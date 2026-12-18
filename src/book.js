import { createPagePowder } from './page-powder.js';
import { finishBoard, caseSpine } from './front-cover.js';
// A bound, Y-up folio. Each chapter uses the same sheet coordinates as its paper scenery.
const WIDTH = 6;
const DEPTH = 7.2;
const COLS = 48;
const ROWS = 12;
const PI = Math.PI;
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const titles = ["Christmas Eve","Winter Market","Reindeer Forest","Santa’s Workshop","Christmas Morning"];
const roman = ['I','II','III','IV','V'];

function randomStream(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function makeCanvas(w,h) {
  const c = document.createElement('canvas');
  c.width=w; c.height=h;
  return c;
}

function paperGrain() {
  const tile=makeCanvas(192,192), ctx=tile.getContext('2d'), rnd=randomStream(7221);
  const data=ctx.createImageData(tile.width,tile.height);
  for (let i=0;i<data.data.length;i+=4) {
    const ink=Math.floor(118+rnd()*32);
    data.data[i]=data.data[i+1]=data.data[i+2]=ink;
    data.data[i+3]=255;
  }
  ctx.putImageData(data,0,0);
  for (let i=0;i<520;i++) {
    const x=rnd()*192,y=rnd()*192, dx=1+rnd()*5,dy=rnd()*2-1;
    ctx.strokeStyle=rnd()>.5?'rgba(235,230,207,.35)':'rgba(80,81,61,.30)';
    ctx.lineWidth=.45;
    ctx.beginPath(); ctx.moveTo(x,y);ctx.quadraticCurveTo(x+dx*.3,y+dy+.45,x+dx,y+dy);ctx.stroke();
  }
  return tile;
}

function printSprig(ctx,x,y,scale,angle,color) {
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(scale,scale);
  ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=1.1;
  ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(7,-13,5,-34);ctx.stroke();
  for(let i=0;i<5;i++){
    const yy=-4-i*5, xx=2+i*.6;
    for(const s of [-1,1]){
      ctx.beginPath();ctx.moveTo(xx,yy);
      ctx.quadraticCurveTo(xx+s*5,yy-1,xx+s*(7-i*.7),yy-8);
      ctx.quadraticCurveTo(xx+s*2,yy-6,xx,yy);ctx.fill();
    }
  }
  ctx.restore();
}

function printSpread(THREE,chapter,grain) {
  const canvas=makeCanvas(1800,1080), ctx=canvas.getContext('2d');
  const title=titles[chapter];
  const W=canvas.width,H=canvas.height;
  const wash=ctx.createLinearGradient(0,0,0,H);
  wash.addColorStop(0,'#d9cbaa');wash.addColorStop(.10,'#eee6cf');wash.addColorStop(.81,'#f0e7cc');wash.addColorStop(1,'#e3d5ae');
  ctx.fillStyle=wash;ctx.fillRect(0,0,W,H);
  const grainPattern=ctx.createPattern(grain,'repeat');
  // Marginal presses, ornaments and folios are ink on paper and bend with the leaf.
  ctx.strokeStyle='#998050';ctx.lineWidth=1.65;
  for(let side=0;side<2;side++){
    const a=side*900;
    ctx.beginPath();ctx.moveTo(a+48,979);ctx.lineTo(a+852,979);ctx.stroke();
    // Mirror a small foil ornament across the two fore-edge corners.
    ctx.save();ctx.translate(side?W-25:25,1051);ctx.scale(side?-1:1,1);
    ctx.strokeStyle='#a4864d';ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(0,-165);ctx.lineTo(0,-18);ctx.quadraticCurveTo(18,-18,18,0);
    ctx.lineTo(805,0);ctx.stroke();
    printSprig(ctx,12,-12,1.35,.26,'#7a6740');
    printSprig(ctx,12,-11,1.02,1.13,'#947842');
    for(const [x,y] of [[16,-19],[23,-15],[17,-11]]){
      ctx.fillStyle='#9c493b';ctx.beginPath();ctx.arc(x,y,3.2,0,Math.PI*2);ctx.fill();
    }
    ctx.restore();
    for(const x of [a+50,a+850]){
      ctx.save();ctx.translate(x,979);ctx.rotate(PI/4);ctx.fillStyle='#9b8254';ctx.fillRect(-3,-3,6,6);ctx.restore();
    }
  }
  ctx.textBaseline='middle';ctx.fillStyle='#5a5949';
  ctx.font='italic 30px Georgia, serif';ctx.fillText(title,88,1014);
  ctx.textAlign='right';ctx.font='21px Georgia, serif';ctx.fillText('P L A T E   '+roman[chapter],W-88,1014);
  ctx.textAlign='center';ctx.font='16px Georgia, serif';
  ctx.fillStyle='#8e805e';ctx.fillText(String(chapter*2+1),840,1018);ctx.fillText(String(chapter*2+2),960,1018);
  for(const x of [61,1740]){
    printSprig(ctx,x,71,.76,x<900?1.24:-1.24,'#847f63');
    printSprig(ctx,x,71,.64,x<900?.32:-.32,'#9c8d68');
  }
  ctx.save();ctx.globalCompositeOperation='soft-light';ctx.globalAlpha=.74;ctx.fillStyle=grainPattern;ctx.fillRect(0,0,W,H);ctx.restore();
  const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=8;
  return tex;
}

// The fixed deck arches gently out of the glued gutter and eases toward the fore-edge.
function crown(r) {return .026+.115*(1-Math.exp(-r*2.6))-.076*(r/WIDTH)**1.65;}
function slope(r) {return .299*Math.exp(-r*2.6)-(.076*1.65/WIDTH)*(r/WIDTH)**.65;}

function makeBinding(THREE,root,grain,art) {
  const left=new THREE.Group();
  left.name='Hinged cover and left signatures';root.add(left);
  let gleam,frontBoard;
  const clothTex = new THREE.CanvasTexture(grain);
  clothTex.wrapS=clothTex.wrapT=THREE.RepeatWrapping;clothTex.repeat.set(11,7);
  const cloth=new THREE.MeshStandardMaterial({color:0x722438,roughness:.97,bumpMap:clothTex,bumpScale:.019});
  const leather=new THREE.MeshStandardMaterial({color:0x4b2027,roughness:.95,bumpMap:clothTex,bumpScale:.016});
  const gilding=new THREE.MeshStandardMaterial({color:0xecc478,roughness:.68,metalness:.16});
  function plate(x,y,z,w,h,d,r,mat) {
    const s=new THREE.Shape();const a=-w/2,b=-d/2;
    s.moveTo(a+r,b);s.lineTo(-a-r,b);s.quadraticCurveTo(-a,b,-a,b+r);s.lineTo(-a,-b-r);
    s.quadraticCurveTo(-a,-b,-a-r,-b);s.lineTo(a+r,-b);s.quadraticCurveTo(a,-b,a,-b-r);
    s.lineTo(a,b+r);s.quadraticCurveTo(a,b,a+r,b);
    const geo=new THREE.ExtrudeGeometry(s,{depth:h,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.019,bevelThickness:.012,curveSegments:6});
    geo.rotateX(-PI/2);const mesh=new THREE.Mesh(geo,mat);mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;
    (x<0?left:root).add(mesh);return mesh;
  }
  const spine=caseSpine(THREE,root,clothTex);
  const rnd=randomStream(5114);
  // The cut ends have an irregular nap and fine shadowed seams. Mip filtering
  // keeps the thinner leaves from aliasing into dashed bands at reading scale.
  const stock=makeCanvas(1536,128),ink=stock.getContext('2d');
  ink.fillStyle='#e5d5b2';ink.fillRect(0,0,1536,128);
  let y=0;
  while(y<128){
    const height=2+rnd()*5;
    ink.fillStyle=['#dcc7a1','#eee1c9','#e7d5ac','#f2e8cf','#efddbb'][Math.floor(rnd()*5)];
    ink.fillRect(0,y,1536,height);
    ink.beginPath();ink.moveTo(0,y);
    for(let x=0;x<=1536;x+=32)ink.lineTo(x,y+rnd()*.86);
    ink.strokeStyle='rgba(90,56,30,'+(.19+.32*rnd())+')';ink.lineWidth=.6+rnd()*.87;ink.stroke();
    y+=height;
  }
  ink.globalCompositeOperation='soft-light';ink.fillStyle=ink.createPattern(grain,'repeat');ink.fillRect(0,0,1536,128);
  const cut=new THREE.CanvasTexture(stock);cut.colorSpace=THREE.SRGBColorSpace;cut.anisotropy=8;
  const stockMat=new THREE.MeshStandardMaterial({map:cut,side:THREE.DoubleSide,vertexColors:true,roughness:1});
  for(const hand of [-1,1]){
    const board=plate(hand*3.07,-.48,0,6.12,.105,7.58,.12,cloth);
    if(hand<0){
      frontBoard=board;
      gleam=finishBoard(THREE,board,art,clothTex);
    }
    plate(hand*3.04,-.354,0,6.04,.034,7.43,.07,gilding);
    plate(hand*3.03,-.31,0,6.02,.032,7.41,.07,leather);
    const positions=[],colors=[],uv=[];
    function quad(a,b,c,d){
      for(const [x,y,z,u,t] of [a,b,d,b,c,d]){
        positions.push(x,y,z);uv.push(u,t);
        const shade=(.80+.20*Math.sin(t*2.57))*(.76+.24*Math.min(1,Math.abs(x)*1.6));
        colors.push(shade,shade,shade);
      }
    }
    const levels=12;
    const ripple=t=>.006*Math.sin(27*t)+.004*Math.cos(43*t);
    for(let j=0;j<levels;j++){
      const low=j/levels, hi=(j+1)/levels;
      const bottom=-.279;
      const get=(s,t,z,side=false)=>{
        const r=s*(WIDTH+ripple(t)),v=z*(3.596+ripple(t)*.63);
        return [hand*r,bottom+(crown(r)-bottom)*t,v,side?.5+z*.5:s,t];
      };
      for(let k=0;k<24;k++){
        const a=k/24,b=(k+1)/24;
        quad(get(a,low,1),get(b,low,1),get(b,hi,1),get(a,hi,1));
        quad(get(b,low,-1),get(a,low,-1),get(a,hi,-1),get(b,hi,-1));
      }
      quad(get(1,low,1,true),get(1,low,-1,true),get(1,hi,-1,true),get(1,hi,1,true));
    }
    const block=new THREE.BufferGeometry();
    block.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    block.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    block.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));block.computeVertexNormals();
    const edges=new THREE.Mesh(block,stockMat);
    edges.castShadow=edges.receiveShadow=true;(hand<0?left:root).add(edges);
  }
  plate(0,-.51,0,.40,.18,7.46,.10,leather);
  // A folded tail of woven crimson ribbon protrudes from the lower edge.
  const ribbonShape=new THREE.Shape();ribbonShape.moveTo(-.145,0);
  ribbonShape.lineTo(.145,0);ribbonShape.lineTo(.145,1.0);ribbonShape.lineTo(.003,.88);ribbonShape.lineTo(-.145,1.02);ribbonShape.closePath();
  const ribbonGeo=new THREE.ShapeGeometry(ribbonShape);
  const a=ribbonGeo.attributes.position;
  for(let i=0;i<a.count;i++){const l=a.getY(i);a.setXYZ(i,a.getX(i)+.67+l*.08,-.21-.43*l,3.32+l*.84);}
  a.needsUpdate=true; ribbonGeo.computeVertexNormals();
  const ribbon=new THREE.Mesh(ribbonGeo,new THREE.MeshStandardMaterial({color:0xbc3232,side:THREE.DoubleSide,roughness:.86}));
  ribbon.castShadow=ribbon.receiveShadow=true;root.add(ribbon);
  let previous;
  return {left,frontBoard,pose(open,sheen){
    gleam.value=sheen;
    if(previous===open)return;
    previous=open;
    const angle=PI*(open-1);
    // The rounded shoulders roll in toward the thread as the cover separates.
    const pivot=.144-(.144-crown(0))*THREE.MathUtils.smoothstep(open,.015,.235);
    left.rotation.z=angle;
    left.position.set(pivot*Math.sin(angle),pivot*(1-Math.cos(angle)),0);
    spine(angle,pivot);
  }};
}

export function createBook(THREE) {
  const root=new THREE.Group();root.name='Bound Christmas atlas';
  const powder=createPagePowder(THREE);
  const grain=paperGrain();
  const textures=titles.map((_,i)=>printSpread(THREE,i,grain));
  const loader=new THREE.TextureLoader();
  let loaded;
  const ready=new Promise(resolve=>{loaded=resolve;});
  const art=loader.load(new URL('../assets/cover-foil.png',import.meta.url).href,()=>loaded(true),undefined,()=>loaded(false));
  art.colorSpace=THREE.SRGBColorSpace;art.anisotropy=8;
  const binding=makeBinding(THREE,root,grain,art);
  const dx=WIDTH/COLS, count=(COLS+1)*(ROWS+1);
  const curved=new Float32Array(count*3);
  // A height field in the leaf's turning frame is single-valued throughout its arc.
  // The same field clips scenery and its shadow to the chapter's printed side.
  const samples=97, heights=new Uint16Array(samples*(ROWS+1));
  const field=new THREE.DataTexture(heights,samples,ROWS+1,THREE.RedFormat,THREE.HalfFloatType);
  field.minFilter=field.magFilter=THREE.LinearFilter;
  field.needsUpdate=true;
  const foldAxis={value:new THREE.Vector2(1,0)}, movingChapter={value:-1};
  function measureFold(n,p){
    movingChapter.value=n;
    const cos=Math.cos(PI*p),sin=Math.sin(PI*p);
    foldAxis.value.set(cos,sin);
    for(let j=0;j<=ROWS;j++){
      let k=3*j*(COLS+1);
      const end=k+3*COLS;
      const along=i=>cos*curved[i]+sin*(curved[i+1]-crown(0));
      const height=i=>-sin*curved[i]+cos*(curved[i+1]-crown(0));
      for(let s=0;s<samples;s++){
        const a=s*WIDTH/(samples-1);
        while(k<end-3&&along(k+3)<a)k+=3;
        const w=clamp((a-along(k))/(along(k+3)-along(k)),0,1);
        heights[j*samples+s]=THREE.DataUtils.toHalfFloat(height(k)*(1-w)+height(k+3)*w);
      }
    }
    field.needsUpdate=true;
  }
  function clipPaperMaterial(mat,chapter){
    mat.onBeforeCompile=shader=>{
      shader.uniforms.bookFoldField={value:field};
      shader.uniforms.bookFoldAxis=foldAxis;
      shader.uniforms.bookPast=movingChapter;
      shader.uniforms.bookChapter={value:chapter};
      shader.vertexShader='varying vec3 bookWorld;\n'+shader.vertexShader.replace(
        '#include <project_vertex>','#include <project_vertex>\nbookWorld=(modelMatrix*vec4(transformed,1.0)).xyz;');
      shader.fragmentShader='varying vec3 bookWorld;\nuniform sampler2D bookFoldField;\nuniform vec2 bookFoldAxis;\nuniform float bookPast,bookChapter;\n'+shader.fragmentShader.replace(
        '#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
        if(bookPast>=0.0){
          vec2 xy=bookWorld.xy-vec2(0.0,${crown(0).toFixed(6)});
          vec2 uv=clamp(vec2(dot(bookFoldAxis,xy)/${WIDTH.toFixed(1)},bookWorld.z/${DEPTH.toFixed(1)}+0.5),0.0,1.0);
          uv=(uv*vec2(${samples-1}.0,${ROWS}.0)+0.5)/vec2(${samples}.0,${ROWS+1}.0);
          float h=texture2D(bookFoldField,uv).r;
          float d=dot(vec2(-bookFoldAxis.y,bookFoldAxis.x),xy)-h;
          if((bookChapter>bookPast?-d:d) < -0.009) discard;
        }`);
    };
    mat.customProgramCacheKey=()=>'christmas-leaf-cut';
    return mat;
  }
  let cachedFraction=-1;
  function curl(p){
    if(cachedFraction===p)return;
    cachedFraction=p;
    const lift=Math.sin(PI*p), roll=PI*p;
    for(let row=0;row<=ROWS;row++){
      const v=row/ROWS, twist=.21*(v-.5);
      let px=0,py=crown(0);
      for(let col=0;col<=COLS;col++){
        const i=(row*(COLS+1)+col)*3, r=col*dx;
        const tangent=t=>roll+lift*(.85*(t-.48)+.17*Math.sin(PI*t)+twist)
          +Math.cos(roll)*Math.atan(slope(WIDTH*t));
        if(col){
          const mid=(col-.5)/COLS, theta=tangent(mid), span=dx*Math.hypot(1,slope(mid*WIDTH));
          px+=span*Math.cos(theta);py+=span*Math.sin(theta);
        }
        curved[i]=px;curved[i+1]=py;curved[i+2]=tangent(r/WIDTH);
      }
    }
  }
  function sample(r,z){
    const u=clamp(r/dx,0,COLS),v=clamp((z/DEPTH+.5)*ROWS,0,ROWS);
    const col=Math.min(Math.floor(u),COLS-1),row=Math.min(Math.floor(v),ROWS-1),a=u-col,b=v-row;
    const start=(row*(COLS+1)+col)*3,next=start+(COLS+1)*3;
    const at=k=>(1-b)*(curved[start+k]*(1-a)+curved[start+3+k]*a)+b*(curved[next+k]*(1-a)+curved[next+3+k]*a);
    return {x:at(0),y:at(1),angle:at(2)};
  }
  function surface(x,z,chapter,pos){
    const n=Math.floor(pos),p=pos-n;
    const oldLeaf=chapter===n&&x>0, newLeaf=chapter===n+1&&x<0;
    if(p>.00001&&p<.99999&&(oldLeaf||newLeaf)){
      curl(p);const q=sample(Math.abs(x),z);
      const angle=q.angle-(newLeaf?PI:0),pad=.009;
      return {x:q.x-Math.sin(angle)*pad,y:q.y+Math.cos(angle)*pad,z,angle};
    }
    const y=crown(Math.min(WIDTH,Math.abs(x)))+.002,angle=Math.sign(x)*Math.atan(slope(Math.max(.02,Math.abs(x))));
    if(chapter===0&&x<0&&binding.left.rotation.z!==0){
      const a=binding.left.rotation.z,c=Math.cos(a),s=Math.sin(a),o=binding.left.position;
      return {x:o.x+x*c-y*s,y:o.y+x*s+y*c,z,angle:a+angle};
    }
    return {x,y,z,angle};
  }
  function leaf(hand,back=false){
    const geo=new THREE.BufferGeometry(),coords=new Float32Array(count*3),uv=[],indices=[];
    for(let j=0;j<=ROWS;j++)for(let i=0;i<=COLS;i++){
      const u=i/COLS,v=j/ROWS,r=u*WIDTH,idx=j*(COLS+1)+i;
      coords[idx*3]=hand*r;coords[idx*3+1]=crown(r);coords[idx*3+2]=(v-.5)*DEPTH;
      uv.push(.5+(back?-1:hand)*u*.5,1-v);
      if(i===COLS||j===ROWS)continue;
      const b=idx+1,c=idx+COLS+1,d=c+1;
      if(hand>0)indices.push(idx,c,b,b,c,d);else indices.push(idx,b,c,b,d,c);
    }
    const attr=new THREE.BufferAttribute(coords,3);attr.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('position',attr);geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeVertexNormals();
    const mat=new THREE.MeshStandardMaterial({map:textures[0],side:back?THREE.BackSide:THREE.FrontSide,roughness:1,metalness:0,color:0xfffcf1});
    powder.finish(mat);
    const mesh=new THREE.Mesh(geo,mat);mesh.receiveShadow=mesh.castShadow=true;mesh.frustumCulled=false;root.add(mesh);
    return {mesh,geo,mat,attr,coords};
  }
  const left=leaf(-1),right=leaf(1),front=leaf(1),back=leaf(1,true);
  binding.left.add(left.mesh);
  left.mesh.name='Left printed page';right.mesh.name='Right printed page';
  front.mesh.name='Turning leaf recto';back.mesh.name='Turning leaf verso';
  // Ink and thread down the exposed gutter, confined to the narrow stitched signature.
  const stitches=new THREE.InstancedMesh(new THREE.CapsuleGeometry(.011,.085,2,6),new THREE.MeshStandardMaterial({color:0xab946e,roughness:1}),18);
  const needle=new THREE.Object3D();
  for(let j=0;j<18;j++){needle.position.set(0,.044,-3.35+j*.394);needle.rotation.set(PI/2,0,.48*(j%2?1:-1));needle.updateMatrix();stitches.setMatrixAt(j,needle.matrix);}
  stitches.receiveShadow=true;root.add(stitches);
  function showChapter(page,chapter){
    page.mat.map=textures[chapter];
    powder.bind(page.mat,chapter);
  }
  let last=-1;
  function update(position){
    const pos=clamp(position,0,4);if(pos===last)return;last=pos;
    const n=Math.floor(pos),p=pos-n,partial=p>.00001&&p<.99999;
    showChapter(left,n);showChapter(right,partial?n+1:n);
    front.mesh.visible=back.mesh.visible=partial;
    if(!partial){movingChapter.value=-1;return;}
    showChapter(front,n);showChapter(back,n+1);curl(p);
    measureFold(n,p);
    for(let k=0;k<count;k++){
      const t=k*3, theta=curved[t+2],normalX=-Math.sin(theta)*.006,normalY=Math.cos(theta)*.006;
      front.coords[t]=curved[t]+normalX;front.coords[t+1]=curved[t+1]+normalY+.0015;
      back.coords[t]=curved[t]-normalX;back.coords[t+1]=curved[t+1]-normalY+.0015;
    }
    for(const side of [front,back]){side.attr.needsUpdate=true;side.geo.computeVertexNormals();}
  }
  binding.pose(1,2);
  update(0);return {root,update,surface,clipPaperMaterial,powder,ready,poseCover:binding.pose,frontBoard:binding.frontBoard};
}

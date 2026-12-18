import { createGroundDetails } from './ground-details.js';
// Local print coordinates, with the gutter at x=0 and the reader at positive z.
const clamp = (v, lo=0, hi=1) => Math.max(lo, Math.min(hi, v));
function smooth(a,b,x) {
  const t=clamp((x-a)/(b-a));
  return t*t*(3-2*t);
}
const creekX = z => -2.33-.72*(z-.83)+.54*Math.sin((z-.83)*1.35);
const creekWidth = z => .55+.09*Math.cos(z*1.39);
const streetZ = x => .64+.29*x+.15*Math.sin(x*1.07);
// The world-space tops of the floor and its two treads, measured with the book open.
const shopFloor=[
  {left:-1.67,right:3.01,back:-1.79,front:.18,top:.63,bottom:.29},
  {left:-.81,right:1.81,back:.175,front:.49,top:.48,bottom:.25},
  {left:-.81,right:1.81,back:.485,front:.82,top:.335,bottom:.17},
];
function insideFloor(x,z){
  return shopFloor.find(p=>x>=p.left&&x<=p.right&&z>=p.back&&z<=p.front);
}
function press(chapter,position) {
  const open=clamp(1-Math.abs(chapter-position));
  return smooth(.24,.96,open);
}
function rng(seed) {
  return () => ((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}
function makeShopDeck(T,book,root){
  const tile=document.createElement('canvas');tile.width=768;tile.height=256;
  const ctx=tile.getContext('2d'), rand=rng(1138);
  for(let n=0;n<8;n++){
    const y=n*32;
    ctx.fillStyle=['#bb9973','#c7a884','#bfa27e','#d0af8c'][n%4];
    ctx.fillRect(0,y,768,32);
    for(let line=0;line<15;line++){
      const base=y+2+rand()*27,phase=rand()*6.28;
      ctx.beginPath();
      for(let x=0;x<=768;x+=8){
        const v=base+1.15*Math.sin(x*.014+phase)+.47*Math.sin(x*.045+phase*2);
        if(x===0)ctx.moveTo(x,v);else ctx.lineTo(x,v);
      }
      ctx.strokeStyle=rand()>.32?'rgba(99,66,43,.32)':'rgba(247,227,194,.45)';
      ctx.lineWidth=.5+rand()*.65;ctx.stroke();
    }
    ctx.fillStyle='#8a6a51';ctx.fillRect(0,y+31,768,1);
    ctx.fillStyle='#dac3a2';ctx.fillRect(0,y,768,1.1);
    for(const x of [16,227,545,751]){
      ctx.fillStyle='#795e4a';ctx.fillRect(x,y+4,2,2);ctx.fillRect(x+1,y+26,2,2);
    }
  }
  // Pale broom arcs and remnants of sifted powder along the ends of the boards.
  for(const side of [-1,1])for(let i=0;i<1100;i++){
    const y=rand()*tile.height, reach=13+8*Math.sin(y*.043+side)+rand()**3*29;
    const x=side<0?rand()*reach:768-rand()*reach;
    ctx.fillStyle='rgba(239,239,221,'+(.10+rand()*.55)+')';ctx.fillRect(x,y,1+rand()*3,1.1);
  }
  for(let i=0;i<28;i++){
    ctx.beginPath();const x=25+i*2.3;
    ctx.moveTo(x,213);ctx.bezierCurveTo(x+48,203,210+i,148,226+i,129);
    ctx.lineWidth=.65;ctx.strokeStyle='rgba(233,218,186,.41)';ctx.stroke();
  }
  const map=new T.CanvasTexture(tile);map.colorSpace=T.SRGBColorSpace;map.wrapT=T.RepeatWrapping;map.anisotropy=4;
  const mat=book.clipPaperMaterial(new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide}),3);
  const depth=book.clipPaperMaterial(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide}),3);
  const leaves=[];
  for(const side of [-1,1]){
    const rest=[],uv=[],colors=[],indices=[];
    function vertex(x,z,y,tone,v){
      const frame=book.surface(x,z,3,3);
      rest.push(x,z,y-frame.y,frame.angle);
      colors.push(tone,tone,tone);
      uv.push((x+1.67)/4.68,v);
      return colors.length/3-1;
    }
    function quad(a,b,c,d){indices.push(a,b,c,c,b,d);}
    for(const p of shopFloor){
      const left=side<0?p.left:.016,right=side<0?-.016:p.right;
      const nx=Math.ceil((right-left)/.14),nz=Math.ceil((p.front-p.back)/.22);
      const first=colors.length/3;
      for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
        const x=left+(right-left)*i/nx,z=p.back+(p.front-p.back)*j/nz;
        vertex(x,z,p.top,1,(.18-z)/1.97);
        if(i<nx&&j<nz){const a=first+j*(nx+1)+i;quad(a,a+nx+1,a+1,a+nx+2);}
      }
      // Each riser has a fine, lighter cut edge under the tread.
      function skirt(x0,z0,x1,z1,segments){
        let previous;
        for(let i=0;i<=segments;i++){
          const f=i/segments,x=x0+(x1-x0)*f,z=z0+(z1-z0)*f;
          const row=[vertex(x,z,p.top,.99,.22),vertex(x,z,p.top-.029,.88,.21),vertex(x,z,Math.min(p.bottom,book.surface(x,z,3,3).y),.54,.17)];
          if(previous){
            quad(previous[0],previous[1],row[0],row[1]);
            quad(previous[1],previous[2],row[1],row[2]);
          }previous=row;
        }
      }
      skirt(left,p.front,right,p.front,nx);skirt(right,p.back,left,p.back,nx);
      skirt(left,p.back,left,p.front,nz);skirt(right,p.front,right,p.back,nz);
    }
    const geo=new T.BufferGeometry();
    const pos=new T.Float32BufferAttribute(new Float32Array(colors.length),3);pos.setUsage(T.DynamicDrawUsage);
    geo.setAttribute('position',pos);geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);
    const mesh=new T.Mesh(geo,mat);mesh.name='Workshop porch and steps';mesh.frustumCulled=false;
    mesh.castShadow=mesh.receiveShadow=true;mesh.customDepthMaterial=depth;root.add(mesh);
    leaves.push({mesh,geo,pos,rest});
  }
  return position=>{
    const raised=press(3,position);
    for(const {mesh,geo,pos,rest} of leaves){
      mesh.visible=Math.abs(position-3)<.99;
      if(!mesh.visible)continue;
      for(let i=0;i<pos.count;i++){
        const k=4*i, x=rest[k], z=rest[k+1],page=book.surface(x,z,3,position);
        // Remove the original page crown from the fold rotation. At rest the boards
        // are horizontal. In motion each half follows the local bending frame.
        const angle=page.angle-rest[k+3],lift=.018+raised*(rest[k+2]-.018);
        pos.setXYZ(i,page.x-Math.sin(angle)*lift,page.y+Math.cos(angle)*lift,z);
      }
      pos.needsUpdate=true;geo.computeVertexNormals();
    }
  };
}

export function createGroundSupports(T,book){
  const root=new T.Group();root.name="Grounded paper props";
  function height(x,z,chapter){
    const board=chapter===3 && insideFloor(x,z);
    return board ? Math.max(0,board.top-book.surface(x,z,3,3).y) : 0;
  }
  function offset(x,z,chapter,position){return height(x,z,chapter)*press(chapter,position);}
  const posePorch=makeShopDeck(T,book,root);
  const poseDetails=createGroundDetails(T,book,root,{height,press,streetZ,creekX,creekWidth});
  let previous=-1,lastOpening=1;
  function update(position,opening=1){
    if(previous===position&&lastOpening===opening)return;
    previous=position;lastOpening=opening;posePorch(position);poseDetails(position,opening);
  }
  return {root,height,offset,update};
}

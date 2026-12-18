import { createGroundDetails } from './ground-details.js';
// Local print coordinates, with the gutter at x=0 and the reader at positive z.
const clamp = (v, lo=0, hi=1) => Math.max(lo, Math.min(hi, v));
function smooth(a,b,x) {
  const t=clamp((x-a)/(b-a));
  return t*t*(3-2*t);
}
const bell = x => Math.exp(-x*x);
const creekX = z => -2.33-.72*(z-.83)+.54*Math.sin((z-.83)*1.35);
const creekWidth = z => .55+.09*Math.cos(z*1.39);
const laneX = z => 1.22-.86*(z+.68)+.31*Math.sin(1.32*(z+.68));
const sleighX = z => 2.80+.47*(z-1.4)+.21*(z-1.4)**2;
const streetZ = x => .64+.29*x+.15*Math.sin(x*1.07);
function morningStep(i){
  const u=i/11;
  return {x:-3.46+2.17*u+.18*Math.sin(u*4.1)+(i%2?.065:-.065),
    z:2.62-1.82*u+.16*Math.sin(u*Math.PI)};
}
// The world-space tops of the floor and its two treads, measured with the book open.
const shopFloor=[
  {left:-1.67,right:3.01,back:-1.79,front:.18,top:.63,bottom:.29},
  {left:-.81,right:1.81,back:.175,front:.49,top:.48,bottom:.25},
  {left:-.81,right:1.81,back:.485,front:.82,top:.335,bottom:.17},
];
function insideFloor(x,z){
  return shopFloor.find(p=>x>=p.left&&x<=p.right&&z>=p.back&&z<=p.front);
}
const edgeZ = (x,c) => 2.76+.17*Math.sin(x*1.42+c*.68)+.105*Math.cos(x*2.55-c);
const edgeX = (z,c) => 5.70+.095*Math.sin(2.2*z+c)+.07*Math.sin(3.53*z-c);
function margin(x,z,c) {
  return Math.min(edgeX(z,c)-Math.abs(x), edgeZ(x,c)-z, z+3.48-.07*Math.cos(x*2.38+c));
}
function ledge(x,z,cx,cz,rx,rz) {
  const dx=Math.abs((x-cx)/rx), dz=Math.abs((z-cz)/rz);
  return 1-smooth(.68,1.19,(dx**4+dz**4)**.25);
}
function grainHeight(x,z,c){
  return .022*Math.sin(3.1*x+1.8*z+c)*Math.sin(z*2.1-.43*x)+.012*Math.cos(5.6*z+.8*x+2*c);
}
// A wind lip has a gradual rise and a shorter lee face. The bowed crests keep
// adjacent drifts from reading as rows of hemispheres across the page.
const eveDrifts=[
  [-4.14,1.69,1.70,.78,.49,-.16],[-3.26,2.18,1.08,.58,.56,.17],
  [-2.31,.80,.86,.47,.38,-.37],[.91,2.16,1.22,.67,.59,-.36],
  [2.00,.49,1.28,.54,.34,-.24],[4.71,1.75,.96,.66,.74,.32],
  [4.21,2.18,.79,.42,.33,-.09],[4.98,-.09,.99,.55,.42,.11]
];
function windLip(x,z,cx,cz,length,depth,rise,angle){
  const across=(x-cx+angle*(z-cz))/length;
  const forward=(z-cz-angle*(x-cx))+.28*across*across;
  const side=forward/(depth*(forward>0?.58:1.48));
  return rise*bell(across*1.22)*bell(side);
}
function rawHeight(x,z,c) {
  const roll=.10+.055*Math.sin(1.04*z+.58*x+c)+.025*Math.cos(2.1*x-z*.83);
  if(c===0){
    const ridgeX=-3.81+.74*Math.sin(z*1.15-.72)+.20*z;
    const ridge=.86*bell((x-ridgeX)/1.12)*bell((z+.91)/2.05);
    const bank=.39*bell((x-4.28+.26*z)/1.12)*bell((z+.58)/2.4);
    const street=bell((x-laneX(z))/.54)*smooth(-.58,.13,z);
    let front=0;
    for(const drift of eveDrifts) front+=windLip(x,z,...drift);
    let h=(roll+ridge+front+bank+grainHeight(x,z,c))*(1-.79*street)+.045;
    const house=ledge(x,z,1.22,-.82,3.05,1.05);
    h+=house*(.66-h);
    const porch=ledge(x,z,1.35,-.09,.96,.57);
    const sillSnow=.48-.18*smooth(-.30,.15,z);
    h+=porch*(sillSnow-h);
    // Powder gathers behind the fence, while the wind scoops out its front.
    h+=.22*bell((x+4.18)/1.13)*bell((z-.42)/.25)
      +.21*bell((x-4.34)/1.08)*bell((z-.06)/.28);
    const rail= Math.abs(x-sleighX(z))-.235;
    return h-.051*bell(rail/.074)*smooth(.18,.70,z);
  }
  if(c===1){
    const d=z-streetZ(x), shoulders=.67*bell((d+1.02)/.65)+.55*bell((d-1.02)/.53);
    const packed=bell(d/.60);
    let h=roll+.12+shoulders*(.65+.35*Math.sin(.8*x-.50))+.19*bell((x+4.25)/.99)-.10*packed;
    const stall=ledge(x,z,.90,-.93,3.0,.89);h+=stall*(.43-h);
    h+=(.083+.018*Math.sin(x*.65)-h)*(1-smooth(.33,.67,Math.abs(d)));
    return h+grainHeight(x,z,c)*(1-.83*packed);
  }
  if(c===2){
    const d=Math.abs(x-creekX(z)), w=creekWidth(z);
    const bank=smooth(w-.08,w+.36,d);
    const shelf=.36+.22*bell((d-w-.24)/.51)+.17*Math.sin(.91*z+.62*x);
    return .027+.012*Math.sin(z*.7)+bank*(shelf+.20*bell((x-3.7)/1.1)+grainHeight(x,z,c));
  }
  if(c===3){
    let h=roll+.19+.50*bell((x+4.08+.21*z)/1.1)+.45*bell((z-.88-.12*x)/.53);
    for(const p of shopFloor){
      const distance=Math.max(p.left-x,x-p.right,p.back-z,z-p.front);
      h+=(.13-h)*(1-smooth(0,.48,distance));
    }
    const broom=.23*bell((x-3.33)/.49)*bell((z+.82)/1.30)
      +.19*bell((x+1.93)/.42)*bell((z+.71)/1.16);
    return h+broom+grainHeight(x,z,c);
  }
  const crest=z+.80+.23*Math.sin(x*1.02);
  let h=roll+.12+.73*bell((x-.71)/2.51)*bell(crest/1.49);
  h+=.41*bell((z-1.47+.27*Math.sin(1.1*x))/.68)*bell((x-2.8)/2.55);
  const cairn=ledge(x,z,.77,-.83,1.63,.74);h+=cairn*(.91-h);
  const near=Math.round((x+3.46)/2.17*11);
  for(let i=Math.max(0,near-2);i<=Math.min(11,near+2);i++){
    const foot=morningStep(i),dx=x-foot.x,dz=z-foot.z;
    h-=.065*bell((dx*.74-dz*.67)/.099)*bell((dx*.67+dz*.74)/.056);
  }
  return h+.45*grainHeight(x,z,c)*(1-cairn);
}

function height(x,z,chapter) {
  const hem=smooth(-.018,.47,margin(x,z,chapter));
  // Flare gradually toward the spine so a raised terrace has no straight cut wall.
  const gutter=smooth(-.08,chapter===0?1.34:.91,Math.abs(x));
  return .013+Math.max(.025,rawHeight(x,z,chapter))*hem*gutter;
}
function press(chapter,position) {
  const open=clamp(1-Math.abs(chapter-position));
  return smooth(.24,.96,open);
}
function offset(x,z,chapter,position) {
  if(margin(x,z,chapter)<0 || Math.abs(x)<.018) return 0;
  return .013+(height(x,z,chapter)-.013)*press(chapter,position);
}

function rng(seed) {
  return () => ((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}
function powderTexture(T) {
  const canvas=document.createElement('canvas');canvas.width=canvas.height=192;
  const ctx=canvas.getContext('2d'), image=ctx.createImageData(192,192), rand=rng(70251);
  for(let i=0;i<image.data.length;i+=4){
    const n=131+(rand()+rand()+rand()-1.5)*49;
    image.data.set([n,n,n,255],i);
  }
  ctx.putImageData(image,0,0);
  const texture=new T.CanvasTexture(canvas);
  texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.repeat.set(8,4.8);
  return texture;
}

// Inks on the relief itself: individual runner ruts, little pressed tracks and grass tips.
function printTexture(T,c) {
  const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=650;
  const ctx=canvas.getContext('2d'),rand=rng(8124+c*309);
  const sx=canvas.width/12,sz=canvas.height/7.2;
  ctx.scale(sx,sz);ctx.translate(6,3.6);
  ctx.fillStyle='#ffffff';ctx.fillRect(-6,-3.6,12,7.2);
  function stroke(fn,start,end,step,color,width){
    ctx.beginPath();
    for(let t=start;t<=end+.0001;t+=step){
      const [x,z]=fn(t);if(t===start)ctx.moveTo(x,z);else ctx.lineTo(x,z);
    }
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.stroke();
  }
  function ellipse(x,z,rx,rz,rot,color){
    ctx.beginPath();ctx.ellipse(x,z,rx,rz,rot,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
  }
  function track(x,z,rx,rz,rot){
    ellipse(x,z+.012,rx*1.32,rz*1.18,rot,'#fbfcf8');
    ellipse(x,z,rx,rz,rot,'#b9cbcb');
    ellipse(x+.006,z+.008,rx*.67,rz*.70,rot,'#d0dcda');
  }
  if(c===0){
    // Broken strokes of gouache settle along the shaded lip, leaving the
    // powder on top quiet and the low trampled lane comparatively smooth.
    for(const [cx,cz,length,depth,,angle] of eveDrifts){
      for(let k=0;k<175;k++){
        const a=(rand()-.5)*1.75, v=rand();
        const x=cx+a*length, z=cz+angle*a*length-.28*a*a+
          depth*(.058+.53*v*v)+.03*Math.sin(x*7.6);
        if(Math.abs(x-laneX(z))<.45)continue;
        const run=.014+rand()*.093, opacity=.05+.14*rand();
        stroke(t=>[x+t,z+(angle-.25*a)*t],0,run,.006,
          'rgba(104,142,164,'+opacity.toFixed(3)+')',.008+rand()*.013);
      }
    }
    for(let i=0;i<12800;i++){
      const x=rand()*12-6,z=rand()*7.2-3.6;
      const size=.005+rand()*.014;
      ctx.fillStyle=i%3?'rgba(120,150,164,.12)':'rgba(203,185,153,.16)';
      ctx.fillRect(x,z,size,size*.68);
    }
    for(const side of [-1,1]){
      stroke(z=>[sleighX(z)+side*.235,z],.58,2.78,.026,'#b7cacc',.027);
      stroke(z=>[sleighX(z)+side*.235+.026,z],.58,2.78,.026,'#f7faf5',.022);
    }
    for(let i=0;i<21;i++) {
      const z=-.26+i*.149, x=laneX(z)+(i%2?.079:-.079);
      track(x,z,.042,.077,-.58+.22*Math.sin(z));
      if(i>9) {
        const pawX=x-.34;track(pawX,z,.026,.029,-.28);
        for(let toe=0;toe<3;toe++)ellipse(pawX-.013+toe*.011,z-.033-Math.sin(toe*1.57)*.006,.004,.006,0,'#a6bdbe');
      }
    }
  }
  if(c===1){
    for(let i=0;i<29;i++){
      const x=-5.16+i*.356,z=streetZ(x)+.49+(i%2?.051:-.051)+.075*Math.sin(i*.62);
      if(rand()>.25)track(x,z,.057,.028,.28+.24*(rand()-.5));
    }
    // Soil and grit in the joints turn white again at the snow-covered shoulders.
    for(let row=0;row<120;row++){
      const t=row/119,s=(t-.5)*.91,alpha=.51*(1-smooth(.29,.455,Math.abs(s)));
      stroke(x=>[x,streetZ(x)+s+.030*Math.sin(x*4.8+t*2.8)+.020*Math.cos(x*8.3-t)],
        -5.30,5.28,.047,'rgba(128,119,112,'+alpha.toFixed(3)+')',.023);
    }
    for(let i=0;i<210;i++){
      const x=rand()*10.8-5.4,z=streetZ(x)+(rand()-.5)*.91;
      ellipse(x,z,.013+rand()*.023,.008,0,'rgba(151,171,167,.24)');
    }
  }
  if(c===2){
    // Delicate fissures and small horizontal glints appear only inside the real river hollow.
    for(let i=0;i<53;i++){
      const z=-3.28+rand()*6,x=creekX(z)+(rand()-.5)*creekWidth(z)*1.42;
      ctx.beginPath();ctx.moveTo(x,z);ctx.lineTo(x+.055,z+.026);ctx.lineTo(x+.15,z-.012);
      ctx.strokeStyle='rgba(229,246,240,.65)';ctx.lineWidth=.012;ctx.stroke();
    }
    for(let i=0;i<16;i++){
      const z=2.6-i*.21;const x=creekX(z)+creekWidth(z)+.62+.20*Math.sin(z*2);
      track(x,z,.028,.07,-.25);track(x+.056,z+.013,.025,.066,-.15);
    }
  }
  if(c===4){
    for(let i=0;i<=11;i++){
      const {x,z}=morningStep(i);
      track(x,z,.048,.087,.85);
    }
  }
  for(let i=0;i<(c===4?85:380);i++){
    const x=rand()*11.5-5.75,z=rand()*6.36-3.4;
    if(c===2&&Math.abs(x-creekX(z))<creekWidth(z)+.1)continue;
    if(c===3&&ledge(x,z,.65,-.83,2.7,1.25)>.12)continue;
    const s=.009+rand()*.023;
    stroke(t=>[x+t,z-t*.32],0,s,.006,'rgba(114,143,157,.18)',.007+rand()*.008);
  }
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  return tex;
}

const snowColors=[
  [0xf3f3e9,0x7394ad],[0xfff3dd,0xa8bdc3],[0xe5f2f0,0x829eae],
  [0xf5ecd8,0xa3aeb8],[0xfff4dd,0xa5b7c9],
];
const seats=[
  [[1.22,-.68,2.27],[-2.9,.03,.74],[-1.16,1.7,.36],[2.8,1.4,.64],[-2.05,.55,.18]],
  [[.9,-.88,2.12],[-3.28,-1.43,.60],[3.34,.12,.64],[-3.65,1.56,.37]],
  [[-.66,-.30,.82],[-2.33,.83,.69],[3.1,.87,.42],[-4.29,.1,.56],[4.55,.13,.56]],
  [[.63,-1.12,2.46],[-2.09,1.42,.44],[2.67,.57,.48],[-1.11,.47,.25],[3.76,1.3,.55]],
  [[.77,-.83,1.24],[-3.36,-.2,.64],[-2.31,-1.55,.74],[.49,1.76,.62],[2.35,1.1,.37]],
];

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
          const row=[vertex(x,z,p.top,.99,.22),vertex(x,z,p.top-.029,.88,.21),vertex(x,z,p.bottom,.54,.17)];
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

export function createSnowRelief(T,book) {
  const root=new T.Group();root.name='Five hand-pressed winter landscapes';
  const poseDeck=makeShopDeck(T,book,root);
  const poseDetails=createGroundDetails(T,book,root,{height,press,streetZ,creekX,creekWidth});
  const grain=powderTexture(T), layers=[], color=new T.Color();
  const ice=new T.Color(0x57888d), deepIce=new T.Color(0x305e70);
  const nx=52,nz=46;
  const creekTime={value:0}, lanternLight={value:0};
  // The stationary page has a constant cross-section along the spine.
  // Cache its frame by column to avoid evaluating the fold for every snow vertex.
  const fixed=new Map();
  for(const side of [-1,1]){
    const columns=[];
    for(let i=0;i<=nx;i++){
      const x=side*(.019+i/nx*5.79);
      const page=book.surface(x,0,0,0);
      columns.push({x:page.x,y:page.y,nx:-Math.sin(page.angle),ny:Math.cos(page.angle)});
    }
    fixed.set(side,columns);
  }
  for(let ch=0;ch<5;ch++){
    const map=printTexture(T,ch);
    const mat=book.clipPaperMaterial(new T.MeshStandardMaterial({
      map,vertexColors:true,roughness:.94,metalness:0,bumpMap:grain,bumpScale:ch===0?.024:.010,
      side:T.FrontSide,alphaTest:.26,
    }),ch);
    if(ch===2){
      const clip=mat.onBeforeCompile;
      mat.onBeforeCompile=function(shader,renderer){
        clip.call(this,shader,renderer);
        shader.uniforms.creekTime=creekTime;
        shader.uniforms.lanternLight=lanternLight;
        shader.fragmentShader='uniform float creekTime;\nuniform float lanternLight;\n'+shader.fragmentShader.replace(
          '#include <emissivemap_fragment>',`#include <emissivemap_fragment>
          vec2 leaf=vec2((vMapUv.x-.5)*12.0,(.5-vMapUv.y)*7.2);
          float z=leaf.y, center=-2.33-.72*(z-.83)+.54*sin((z-.83)*1.35);
          float distanceToIce=abs(leaf.x-center);
          float water=1.0-smoothstep(.39,.54,distanceToIce);
          float lane=leaf.x-center;
          float wakes=sin(lane*43.0+sin(z*3.1-creekTime*.75)*2.4+sin(z*6.4-creekTime*1.9)*.95);
          float striae=smoothstep(.79,.99,wakes)*smoothstep(-.25,.87,sin(z*5.4-creekTime*1.85+lane*13.));
          totalEmissiveRadiance+=vec3(.088,.17,.18)*striae*water;
          float drift=lane+.12-.11*sin(z*6.3-creekTime*.73)-.045*cos(12.1*z-creekTime);
          float lightPool=exp(-38.0*drift*drift-1.15*(z-.87)*(z-.87));
          float ripple=sin(z*22.0+2.6*sin(lane*15.0+z*2.5)+creekTime*1.42);
          float glints=smoothstep(.52,.95,ripple)*(.71+.29*sin(z*9.1+lane*9.8-creekTime*.77));
          totalEmissiveRadiance+=vec3(.86,.47,.17)*lightPool*water*(.07+glints*.49)*lanternLight;`);
      };
      mat.customProgramCacheKey=()=>'christmas-leaf-cut-ice';
    }
    const depth=book.clipPaperMaterial(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,vertexColors:true,alphaTest:.26}),ch);
    const white=new T.Color(snowColors[ch][0]), shade=new T.Color(snowColors[ch][1]);
    for(const side of [-1,1]){
      const geo=new T.BufferGeometry(), rest=[],colors=[],uv=[],ix=[];
      for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
        const x=side*(.019+i/nx*5.79),z=-3.53+j/nz*6.64;
        const h=height(x,z,ch), rim=margin(x,z,ch);
        rest.push(x,h,z);
        const slopeX=(height(x+.055,z,ch)-height(x-.055,z,ch))/.11;
        const slopeZ=(height(x,z+.055,ch)-height(x,z-.055,ch))/.11;
        const trough=1-smooth(.09,.69,h), warp=Math.sin(x*2.1+.71*z)+.49*Math.cos(4.1*z-.7*x);
        let shadow=.13+trough*.23+.28*clamp(slopeX-slopeZ*.24,-.49,1.1)+warp*.025;
        if(ch===0){
          const lee=clamp(-slopeZ*.85-slopeX*.45,-.24,1.25);
          const packed=bell((x-laneX(z))/.49)*smooth(-.47,.3,z);
          shadow=.12+.16*trough+.54*lee+.13*packed+warp*.026;
        }
        for(const [px,pz,r] of seats[ch])
          shadow+=.33*bell((x-px)/r)*bell((z-pz-.09)/.28);
        color.copy(white).lerp(shade,clamp(shadow));
        if(ch===2){
          const river=1-smooth(creekWidth(z)-.03,creekWidth(z)+.14,Math.abs(x-creekX(z)));
          if(river>0){
            color.lerp(ice,river*.91);
            color.lerp(deepIce,river*(.12+.10*Math.sin(z*3.7+1.3*x)));
          }
        }
        const alpha=smooth(-.02,.07,rim);
        colors.push(color.r,color.g,color.b,alpha);uv.push(.5+x/12,.5-z/7.2);
        if(i<nx&&j<nz){
          const a=j*(nx+1)+i,b=a+1,c=a+nx+1,d=c+1;
          if(side>0)ix.push(a,c,b,b,c,d);else ix.push(a,b,c,b,d,c);
        }
      }
      geo.setIndex(ix);const position=new T.Float32BufferAttribute(new Float32Array(rest),3);
      position.setUsage(T.DynamicDrawUsage);geo.setAttribute('position',position);
      geo.setAttribute('color',new T.Float32BufferAttribute(colors,4));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      const mesh=new T.Mesh(geo,mat);mesh.name='Embossed snow '+(ch+1)+' '+(side<0?'verso':'recto');
      mesh.receiveShadow=true;mesh.castShadow=true;mesh.customDepthMaterial=depth;mesh.frustumCulled=false;
      root.add(mesh);layers.push({ch,side,mesh,geo,rest,position,columns:fixed.get(side)});
    }
  }
  let previous=-1,previousTime=0;
  function update(pos,time=0,activated=[]) {
    const dt=clamp(time-previousTime,0,.12), target=activated[2]?1:0;
    previousTime=time;
    creekTime.value=time;
    lanternLight.value+=dt>0 ? (target-lanternLight.value)*(1-Math.exp(-dt*3.6)) : target-lanternLight.value;
    if(previous===pos)return;
    previous=pos;
    poseDeck(pos);poseDetails(pos);
    const lower=Math.floor(pos),upper=Math.ceil(pos);
    for(const layer of layers){
      const {ch,mesh,geo,position,rest,columns,side}=layer;
      mesh.visible=ch===lower||ch===upper;
      if(!mesh.visible)continue;
      const amount=press(ch,pos);
      const turning=pos-lower>.00001&&upper-pos>.00001&&((ch===lower&&side>0)||(ch===upper&&side<0));
      for(let i=0;i<position.count;i++){
        const at=i*3, x=rest[at],z=rest[at+2],d=.013+(rest[at+1]-.013)*amount;
        if(turning){
          const page=book.surface(x,z,ch,pos);
          position.setXYZ(i,page.x-Math.sin(page.angle)*d,page.y+Math.cos(page.angle)*d,page.z);
        }else{
          const column=columns[i%(nx+1)];
          position.setXYZ(i,column.x+column.nx*d,column.y+column.ny*d,z);
        }
      }
      position.needsUpdate=true;geo.computeVertexNormals();
    }
  }
  update(0);
  function support(x,z,ch){
    const plank=ch===3&&insideFloor(x,z);
    if(!plank)return height(x,z,ch);
    const frame=book.surface(x,z,3,3);
    return (plank.top-frame.y)/Math.cos(frame.angle);
  }
  function mountOffset(x,z,ch,position){
    if(ch!==3||!insideFloor(x,z))return offset(x,z,ch,position);
    return .018+(support(x,z,ch)-.018)*press(3,position);
  }
  // The powder crossing the margin takes its ink and grain from this same spread.
  function surfaceTint(x,z,ch,out){
    const layer=layers[ch*2+(x>0?1:0)],colors=layer.geo.attributes.color;
    const u=clamp((Math.abs(x)-.019)/5.79)*nx,v=clamp((z+3.53)/6.64)*nz;
    const i=Math.min(nx-1,Math.floor(u)),j=Math.min(nz-1,Math.floor(v)),a=u-i,b=v-j;
    const k=j*(nx+1)+i;
    const channel=get=>(1-b)*((1-a)*get(k)+a*get(k+1))+b*((1-a)*get(k+nx+1)+a*get(k+nx+2));
    return out.setRGB(channel(n=>colors.getX(n)),channel(n=>colors.getY(n)),channel(n=>colors.getZ(n)));
  }
  return {root,update,height:support,offset:mountOffset,surfaceTint,ink:ch=>layers[ch*2].mesh.material.map};
}

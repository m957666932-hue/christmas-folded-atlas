/* Original die-cut sky pieces. Colours are opaque gouache on rag paper; a
   separate cut edge and back catch the light when the sheet turns. */
function randomStream(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}
function pigmentSheet(T,kind,seed){
  const size=320,canvas=document.createElement('canvas');
  canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d'),image=ctx.createImageData(size,size);
  const rnd=randomStream(seed),grid=Float32Array.from({length:64*64},rnd);
  function noise(x,y){
    const ix=Math.floor(x),iy=Math.floor(y);
    let a=x-ix,b=y-iy;a=a*a*(3-2*a);b=b*b*(3-2*b);
    const at=(dx,dy)=>grid[((ix+dx)&63)+64*((iy+dy)&63)];
    return (at(0,0)*(1-a)+at(1,0)*a)*(1-b)+(at(0,1)*(1-a)+at(1,1)*a)*b;
  }
  const celestial=kind==='moon'||kind==='sun';
  const colors={
    moon:[[146,100,53],[249,220,153]],sun:[[194,130,77],[251,224,169]],
    dusk:[[95,119,139],[199,210,207]],mist:[[151,169,174],[239,234,214]],
    pearl:[[163,165,151],[244,234,209]]
  }[kind];
  const seas=[[.19,.38,.16,.10],[.36,.47,.16,.083],[.28,.62,.13,.15],[.52,.77,.12,.08],[.29,.29,.11,.07],[.14,.56,.11,.06]];
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=x/size,v=y/size;
    const body=noise(u*4.7,v*4.7), tooth=noise(u*24,v*26);
    const grain=noise(u*63+2*body,v*48)*.7+rnd()*.3;
    let ink;
    if(celestial){
      ink=.64+.20*(1-v)+.32*(body-.5)+.18*(tooth-.5);
      if(kind==='moon')for(const [cx,cy,w,h] of seas){
        const dx=(u+.038*(tooth-.5)-cx)/w,dy=(v+.055*(body-.5)-cy)/h;
        ink-=.31*Math.exp(-2.2*(dx*dx+dy*dy))*(.65+.55*tooth);
      }
    }else{
      const sweep=v+.08*Math.sin(u*5.2+body*1.7)+.04*Math.sin(u*12.5);
      ink=.68-.42*v+.29*(noise(u*4.4,sweep*13)-.5)+.28*(body-.5)+.19*(tooth-.5);
    }
    ink=Math.max(.03,Math.min(.98,ink));
    const k=4*(x+y*size);
    for(let j=0;j<3;j++)image.data[k+j]=colors[0][j]*(1-ink)+colors[1][j]*ink+(grain-.5)*18;
    image.data[k+3]=255;
  }
  ctx.putImageData(image,0,0);
  // Narrow broken brush strokes leave dry fibres and local flecks of bare stock.
  for(let i=0;i<1750;i++){
    const x=rnd()*size,y=rnd()*size,w=.7+rnd()**2*(celestial?4:10);
    const tilt=celestial?Math.sin(x*.009-y*.019):Math.sin(x*.031)*.42-.1;
    ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+w*.41,y+tilt*w*.30,x+w,y+tilt*w*.54);
    ctx.strokeStyle=i%5===0?'rgba(79,75,59,.13)':'rgba(246,237,204,.29)';
    ctx.lineWidth=.28+rnd()*.8;ctx.stroke();
  }
  if(kind==='moon'){
    // Offset broken arcs and a few radial scratches imbue the wash with lunar relief.
    for(const [x,y,r] of [[.21,.47,.069],[.33,.66,.043],[.46,.80,.067],[.17,.32,.039],[.30,.54,.026],[.68,.86,.026]]){
      ctx.save();ctx.translate(x*size,y*size);ctx.rotate(-.4);ctx.scale(.79,1);
      const rr=r*size;
      ctx.beginPath();ctx.arc(0,0,rr,1.9,4.86);ctx.strokeStyle='rgba(114,81,43,.30)';ctx.lineWidth=Math.max(.75,rr*.115);ctx.stroke();
      ctx.beginPath();ctx.arc(.7,.4,rr,5.10,7.4);ctx.strokeStyle='rgba(252,235,181,.68)';ctx.stroke();
      for(let i=0;i<13;i++){
        const a=rnd()*6.28,s=rr*(1.1+rnd()*.6);ctx.beginPath();ctx.moveTo(s*Math.cos(a),s*Math.sin(a));
        ctx.lineTo((s+rr*.57)*Math.cos(a+.017),(s+rr*.57)*Math.sin(a+.017));
        ctx.lineWidth=.41;ctx.strokeStyle='rgba(238,221,175,.47)';ctx.stroke();
      }
      ctx.restore();
    }
  }
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  const material=new T.MeshLambertMaterial({map:tex});
  if(celestial){
    material.emissiveMap=tex;
    material.emissive.setHex(kind==='moon'?0xffe6a8:0xffd09a);
    material.emissiveIntensity=kind==='moon'?1.38:1.82;
  }
  return material;
}

// Long tapering wisps and offset scallops are cut from different coloured stocks.
const mistCut=[
  [-1.47,.22],[-1.29,.24,-1.15,.22,-1.04,.31],[-.96,.40,-.89,.44,-.78,.42],
  [-.79,.55,-.69,.66,-.56,.64],[-.44,.63,-.42,.58,-.37,.59],
  [-.31,.72,-.25,.87,-.05,.89],[.17,.91,.31,.79,.32,.67],
  [.42,.72,.53,.69,.59,.57],[.70,.58,.78,.49,.78,.43],
  [.91,.44,.96,.49,1.09,.46],[1.25,.42,1.24,.34,1.48,.36],
  [1.32,.29,1.16,.31,1.03,.28],[.81,.24,.74,.15,.55,.21],
  [.46,.14,.32,.16,.21,.21],[.06,.10,-.14,.08,-.28,.15],
  [-.45,.11,-.59,.16,-.65,.20],[-.78,.18,-.85,.14,-.99,.18],
  [-1.14,.22,-1.31,.17,-1.47,.22]
];
const ledgeCut=[
  [-1.22,.23],[-1.03,.26,-1.02,.40,-.83,.39],[-.73,.37,-.65,.39,-.61,.48],
  [-.53,.62,-.38,.65,-.26,.59],[-.18,.56,-.18,.50,-.12,.48],
  [.03,.55,.14,.48,.23,.41],[.40,.43,.44,.36,.55,.34],
  [.71,.27,.87,.32,.99,.33],[.87,.25,.71,.26,.62,.23],
  [.44,.17,.33,.16,.21,.22],[.05,.12,-.08,.13,-.17,.19],
  [-.34,.11,-.46,.13,-.56,.20],[-.73,.14,-.85,.18,-.92,.22],[-1.05,.20,-1.17,.20,-1.22,.23]
];
const wispCut=[
  [-.95,.23],[-.82,.27,-.77,.35,-.65,.33],[-.55,.31,-.50,.34,-.44,.41],
  [-.32,.53,-.19,.47,-.14,.39],[-.05,.39,-.03,.33,.08,.32],
  [.20,.30,.32,.34,.44,.33],[.37,.26,.24,.27,.12,.24],
  [.01,.21,-.10,.18,-.23,.23],[-.37,.16,-.53,.18,-.61,.23],[-.73,.20,-.86,.20,-.95,.23]
];
const featherCut=[
  [-1.62,.14],[-1.41,.18,-1.24,.20,-1.08,.26],[-1.24,.24,-1.43,.27,-1.53,.32],
  [-1.29,.30,-1.14,.30,-.94,.36],[-.74,.42,-.67,.50,-.49,.51],
  [-.38,.51,-.31,.48,-.21,.51],[-.01,.56,.04,.65,.23,.65],
  [.42,.65,.42,.55,.60,.56],[.77,.58,.86,.64,1.02,.64],
  [1.19,.62,1.31,.59,1.55,.64],[1.39,.54,1.17,.55,1.02,.51],
  [.87,.47,.78,.42,.61,.42],[.88,.39,1.05,.45,1.22,.44],
  [.94,.34,.64,.36,.49,.32],[.27,.25,.08,.20,-.13,.23],
  [-.30,.24,-.48,.17,-.69,.18],[-.54,.14,-.39,.15,-.30,.13],
  [-.57,.09,-.68,.13,-.89,.13],[-1.10,.11,-1.35,.14,-1.62,.14]
];
const featherFold=[
  [-1.23,.18],[-1.01,.21,-.85,.24,-.65,.31],[-.46,.39,-.36,.37,-.23,.39],
  [-.08,.42,.08,.51,.26,.50],[.45,.48,.58,.48,.73,.53],
  [.55,.41,.31,.43,.14,.34],[-.03,.25,-.15,.24,-.31,.27],
  [-.51,.20,-.65,.20,-.76,.22],[-.90,.20,-1.07,.15,-1.23,.18]
];
const crescent=[
  [.23,1.04],[-.10,1.09,-.47,.86,-.51,.56],[-.57,.20,-.36,-.04,-.05,-.074],
  [.20,-.11,.42,.021,.55,.22],[.34,.092,.079,.117,-.085,.28],
  [-.29,.49,-.26,.79,-.058,.94],[.044,1.01,.136,1.021,.23,1.04]
];

function traced(T,curves,seed){
  const path=new T.Shape();path.moveTo(...curves[0]);
  for(const curve of curves.slice(1))path.bezierCurveTo(...curve);
  // Sample by curve, so a thin pointed tip survives even at low screen sizes.
  const outline=path.getPoints(13);
  if(outline[0].distanceToSquared(outline.at(-1))<1e-9)outline.pop();
  for(let i=0;i<outline.length;i++){
    const wave=.0018*Math.sin(i*1.94+seed)+.0021*Math.sin(i*.37+seed);
    outline[i].x+=wave;outline[i].y+=wave*.74;
  }
  return outline;
}

export function skyPapercraft(T){
  const stock={};
  for(const [i,name] of ['moon','sun','dusk','mist','pearl'].entries())stock[name]=pigmentSheet(T,name,431+i*193);
  const edge=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  function laminate(group,outline,kind,x,y,z,sx,sy,thickness,tilt=0){
    const points=outline.map(p=>p.clone()),tri=T.ShapeUtils.triangulateShape(points,[]);
    const box=new T.Box2().setFromPoints(points),span=box.getSize(new T.Vector2());
    const heights=points.map(p=>.008*Math.sin(p.x*2.3+p.y*1.7)+.011*p.x*p.x+.008*p.x*p.y);
    const verts=[],uvs=[],walls=[],rgb=[];
    // Every face has its own orientation, and every exposed edge has a light fibre lip.
    for(const t of tri)for(const i of t){
      const p=points[i];verts.push(p.x*sx,p.y*sy,heights[i]*sy);
      uvs.push((p.x-box.min.x)/span.x,(p.y-box.min.y)/span.y);
    }
    function side(i,d,color){
      const p=points[i];walls.push(p.x*sx,p.y*sy,heights[i]*sy-d);rgb.push(color.r,color.g,color.b);
    }
    const lip=new T.Color(kind==='moon'||kind==='sun'?0xe7d5af:0xe7ddc6),core=new T.Color(0x9d907b),rear=new T.Color(0xc8b899);
    for(let i=0;i<points.length;i++){
      const j=(i+1)%points.length;
      for(const [near,far,color] of [[0,thickness*.31,lip],[thickness*.31,thickness,core]]){
        side(i,near,color);side(j,near,color);side(j,far,color);
        side(i,near,color);side(j,far,color);side(i,far,color);
      }
    }
    for(const t of tri)for(let j=2;j>=0;j--)side(t[j],thickness,rear);
    const face=new T.BufferGeometry();face.setAttribute('position',new T.Float32BufferAttribute(verts,3));face.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));face.computeVertexNormals();
    const cut=new T.BufferGeometry();cut.setAttribute('position',new T.Float32BufferAttribute(walls,3));cut.setAttribute('color',new T.Float32BufferAttribute(rgb,3));cut.computeVertexNormals();
    for(const [geo,mat] of [[cut,edge],[face,stock[kind]]]){
      const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.z=tilt;m.castShadow=m.receiveShadow=true;group.add(m);
    }
  }
  function cloud(group,x,y,z,sx,sy,seed,flip=1,feather=false){
    const layers=new T.Group();layers.name='Three torn cloud sheets';layers.position.set(x,y,z);layers.rotation.z=.035*Math.sin(seed);
    group.add(layers);
    function contour(curves,id){
      const pts=traced(T,curves,seed+id);
      for(const p of pts){
        p.y+=.025*Math.sin(p.x*2.11+seed);
        p.x*=flip;
      }
      return pts;
    }
    laminate(layers,contour(feather?featherCut:mistCut,0),'mist',0,0,0,sx,sy,.024);
    laminate(layers,contour(feather?featherFold:ledgeCut,1),'dusk',sx*.02,-.012*sy,.039,sx,sy,.022);
    if(!feather)laminate(layers,contour(wispCut,2),'pearl',-sx*.04,-.023*sy,.085,sx,sy,.018);
  }
  function disk(){
    const p=[];
    for(let i=0;i<100;i++){
      const a=i*2*Math.PI/100,r=.497+.004*Math.sin(19*a)+.003*Math.cos(35*a);
      p.push(new T.Vector2(r*Math.cos(a),r*Math.sin(a)+.5));
    }
    return p;
  }
  const wire=new T.MeshLambertMaterial({color:0x526661,side:T.DoubleSide});
  return function build(name,x,z,h,lift){
    const holder=new T.Group(),hinge=new T.Group(),pose=new T.Group(),art=new T.Group();
    holder.add(hinge);hinge.add(pose);pose.add(art);art.position.y=lift;
    const seed=Math.round((x+7)*17),flip=x<0?-1:1;
    let top=lift+.20*h,anchorX=0;
    if(name==='moonPlate'){
      const moon=traced(T,crescent,seed);
      laminate(art,moon,'moon',.15*h,.235*h,-.048,.73*h,.73*h,.042,-.12);
      cloud(art,-.22*h,.12*h,.04,.47*h,.60*h,seed,1);
      cloud(art,.54*h,.075*h,.15,.255*h,.26*h,seed+21,-1,true);
      anchorX=-.14*h;top=lift+.26*h;
    }else if(name==='moon'){
      laminate(art,traced(T,crescent,seed),'moon',0,.058*h,0,.89*h,.89*h,.033,-.22);
      cloud(art,.14*h,-.015*h,.055,.34*h,.37*h,seed,1,true);
    }else if(name==='sun'){
      laminate(art,disk(),'sun',0,.06*h,-.02,.91*h,.91*h,.034);
      cloud(art,-.15*h,.015*h,.075,.48*h,.40*h,seed,-1,true);
    }else{
      cloud(art,0,0,0,1.10*h,1.21*h,seed,flip,seed%4!==0);top=lift+.39*h;
    }
    // A narrow bent paper stay terminates behind the print. It catches little
    // light at a reading angle but reveals its long edge when the leaf turns.
    const rail=new T.BufferGeometry(),verts=[];
    for(let i=0;i<12;i++){
      const t=i/12,u=(i+1)/12;
      const px=k=>anchorX+.042*(Math.sin(k*Math.PI)*flip);
      const l=.005,r=.006,z0=-.105;
      verts.push(px(t)-l,top*t,z0,px(t)+r,top*t,z0,px(u)-l,top*u,z0,px(u)-l,top*u,z0,px(t)+r,top*t,z0,px(u)+r,top*u,z0);
    }
    rail.setAttribute('position',new T.Float32BufferAttribute(verts,3));rail.computeVertexNormals();
    pose.add(new T.Mesh(rail,wire));art.name='Gouache sky relief';
    return {name,x,z,height:h,width:h*(name==='cloud'?3.1:1.8),lift,holder,hinge,pose,art,flip:1};
  };
}

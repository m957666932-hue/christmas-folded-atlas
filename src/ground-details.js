// Low, hand-coloured inserts share the bending frame of the paper beneath them.
// Batch a chapter's stones and plant fibres into a single shadow-casting mesh.
export function createGroundDetails(T,book,root,{height,press,streetZ,creekX,creekWidth}){
  let seed=9137;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const tile=document.createElement('canvas');tile.width=tile.height=256;
  const pen=tile.getContext('2d');
  pen.fillStyle='#f2eee4';pen.fillRect(0,0,256,256);
  for(let i=0;i<20000;i++){
    const n=rand(),x=rand()*256,y=rand()*256;
    pen.fillStyle=n<.38?'rgba(102,93,78,.24)':n<.63?'rgba(255,255,248,.78)':'rgba(157,143,126,.20)';
    pen.fillRect(x,y,.5+rand()*1.35,.45+rand()*1.32);
  }
  for(let i=0;i<54;i++){
    const x=rand()*256,y=rand()*256;
    pen.beginPath();pen.moveTo(x,y);pen.lineTo(x+2,y-1);pen.lineTo(x+4+rand()*6,y-1+rand()*2);
    pen.strokeStyle=i%4?'rgba(154,148,132,.36)':'rgba(255,253,233,.91)';pen.lineWidth=.55;pen.stroke();
  }
  const mineral=new T.CanvasTexture(tile);mineral.colorSpace=T.SRGBColorSpace;
  mineral.wrapS=mineral.wrapT=T.RepeatWrapping;
  const layers=[],tint=new T.Color();
  const paving=[0xa4a29a,0xb4aa9d,0xa29a96,0xb2a99c,0xa6a79e,0xbdb5ab,0xaaa698];
  const pebbles=[0x708486,0x8a9390,0x899389,0x778582,0x998e80];
  // A thin dusting remains at the ends and chipped nosings of the two stone
  // treads. The boot-worn middle exposes the warm grey limestone.
  const tread=document.createElement('canvas');tread.width=512;tread.height=224;
  const brush=tread.getContext('2d'),pigment=brush.createImageData(tread.width,tread.height);
  let grainSeed=8137;
  const stoneGrain=()=>((grainSeed=(Math.imul(grainSeed,1664525)+1013904223)>>>0)/4294967296);
  const noise=new Float32Array(64*64);
  for(let i=0;i<noise.length;i++)noise[i]=stoneGrain();
  function mineralNoise(x,y){
    const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy;
    const at=(dx,dy)=>noise[((iy+dy)&63)*64+((ix+dx)&63)];
    const a=fx*fx*(3-2*fx),b=fy*fy*(3-2*fy);
    return (at(0,0)*(1-a)+at(1,0)*a)*(1-b)+(at(0,1)*(1-a)+at(1,1)*a)*b;
  }
  for(let j=0;j<tread.height;j++)for(let i=0;i<tread.width;i++){
    const u=(i+.5)/tread.width,v=(j+.5)/tread.height;
    const blot=mineralNoise(u*12,v*6),chips=mineralNoise(u*55,v*19);
    const edge=Math.min(u,1-u)*1.8+Math.min(v,1-v)*.37;
    const cover=T.MathUtils.smoothstep(.33-edge+.24*(blot-.5)+.14*(chips-.5),-.06,.095);
    const grit=(stoneGrain()-.5)*8,band=(blot-.5)*18+(chips-.5)*8;
    const base=[151+band,147+band,137+band],frost=[226,231,229];
    const k=4*(i+j*tread.width);
    for(let n=0;n<3;n++)pigment.data[k+n]=base[n]*(1-cover)+frost[n]*cover+grit;
    pigment.data[k+3]=255;
  }
  brush.putImageData(pigment,0,0);
  const limestone=new T.CanvasTexture(tread);limestone.colorSpace=T.SRGBColorSpace;
  limestone.anisotropy=4;
  for(let ch=0;ch<3;ch++){
    const rest=[],rgb=[],uv=[],indices=[];
    function vertex(x,z,h,color,tone=1){
      rest.push(x,h,z);tint.setHex(color).multiplyScalar(tone);
      rgb.push(tint.r,tint.g,tint.b);uv.push(x*1.77+h*.28,z*1.77+h*.61);
      return rest.length/3-1;
    }
    function block(cx,cz,w,d,lift,color,options={}){
      const start=rest.length/3;
      const {angle=0,level,round=false,snow=false}=options;
      const cos=Math.cos(angle),sin=Math.sin(angle);
      const outline=round?Array.from({length:11},(_,i)=>{
        const a=i*2*Math.PI/11,r=.91+.13*rand();return [Math.cos(a)*r,Math.sin(a)*r];
      }):[[.77,-1],[1,-.70],[1,.64],[.77,1],[-.70,1],[-1,.73],[-1,-.68],[-.77,-1]];
      const knots=outline.map(([x,z])=>{const dx=x*w*(.965+.05*rand())/2,dz=z*d*(.965+.05*rand())/2;
        return [dx*cos-dz*sin,dx*sin+dz*cos];});
      const base=(x,z)=>height(x,z,ch);
      const above=(x,z)=>level===undefined?base(x,z)+lift:level-book.surface(x,z,ch,ch).y;
      const rings=[];
      for(const [k,scale] of [1,1,round?.78:.93,round?.42:.76].entries()){
        const ring=[];
        for(const [dx,dz] of knots){
          const x=cx+dx*scale,z=cz+dz*scale;
          const y=k===0?Math.min(base(x,z)-.06,above(x,z)-.06):above(x,z)-
            (k===1?(round?lift*.63:.032):k===2?(round?lift*.22:.006):0);
          const c=snow&&k>=2&&dx<.25*w?0xe6e9dd:color;
          ring.push(vertex(x,z,y,c,(k===0?.60:k===1?.83:k===2?.96:1)*(.98+.035*rand())));
        }
        rings.push(ring);
      }
      for(let k=0;k<3;k++)for(let i=0;i<knots.length;i++){
        const n=(i+1)%knots.length,a=rings[k],b=rings[k+1];
        indices.push(a[i],b[i],a[n],a[n],b[i],b[n]);
      }
      const cap=vertex(cx,cz,above(cx,cz)+(round?.015:.003),snow?0xf0f0e5:color);
      const last=rings[3];
      for(let i=0;i<last.length;i++)indices.push(cap,last[(i+1)%last.length],last[i]);
      if(ch===0){
        for(let i=start;i<rest.length/3;i++){
          const x=rest[3*i]-cx,z=rest[3*i+2]-cz;
          uv[2*i]=.5+(x*cos+z*sin)/w;
          uv[2*i+1]=.5+(x*sin-z*cos)/d;
        }
      }
    }
    function sprigs(cx,cz,count,size){
      for(let j=0;j<count;j++){
        const x=cx+(rand()-.5)*.34,z=cz+(rand()-.5)*.22,base=height(x,z,ch);
        const lean=(rand()-.45)*.16,h=(.07+rand()*.18)*size;
        const a=vertex(x-.009,z,base-.025,0x767665),b=vertex(x+.010,z,base-.025,0x887b61);
        const c=vertex(x+lean*.43,z+.018,base+h*.65,0xac9672),tip=vertex(x+lean,z+.036,base+h,0xc8b185);
        indices.push(a,b,c,c,b,tip);
      }
    }
    if(ch===0){
      // Two worn slabs run across the doorway with their ends bedded in powder.
      block(1.24,-.32,1.56,.54,.20,0xffffff,{level:book.surface(1.24,-.32,0,0).y+.065,angle:.30});
      block(1.12,.078,1.76,.48,.19,0xffffff,{level:book.surface(1.12,.078,0,0).y+.031,angle:.30});
      [[-4.49,.82],[-3.85,.69],[4.68,.37],[-2.50,-1.92],[3.42,-1.89]].forEach(([x,z])=>sprigs(x,z,8,.91));
    }
    if(ch===1){
      for(let row=0;row<4;row++){
        let x=-5.38+rand()*.19;
        while(x<5.25){
          const width=.25+rand()*.20,cx=x+width/2;
          const z=streetZ(cx)+(row-1.5)*.214+.018*Math.sin(cx*2.2+row);
          const fringed=row===0||row===3;
          const buried=fringed&&(.5+.5*Math.sin(cx*2.3+row*1.9))<.40;
          if(Math.abs(cx)>width*.5+.034&&!buried){
            block(cx,z,width*.96,.208,.020+rand()*.020,paving[Math.floor(rand()*paving.length)],
              {angle:.18+.13*Math.cos(cx*1.07)+(rand()-.5)*.055});
          }
          x+=width;
        }
      }
    }
    if(ch===2){
      // Stones break the waterline in small groups, leaving long stretches of clean bank.
      for(const [z0,side,count] of [[2.15,1,7],[1.34,-1,4],[.22,1,5],[-.60,-1,6],[-1.97,1,4]]){
        for(let i=0;i<count;i++){
          const z=z0+(rand()-.5)*.78,x=creekX(z)+side*(creekWidth(z)-.08+.11*rand());
          const width=.14+rand()*.31;
          block(x,z,width,width*(.53+.42*rand()),width*(.23+.18*rand()),pebbles[i%pebbles.length],
            {round:true,snow:i%3!==1,angle:rand()*2});
        }
        sprigs(creekX(z0)+side*(creekWidth(z0)+.21),z0,5,1.0);
      }
    }
    const geo=new T.BufferGeometry(),pos=new T.Float32BufferAttribute(rest.length,3);
    pos.setUsage(T.DynamicDrawUsage);geo.setAttribute('position',pos);
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));geo.setIndex(indices);
    const mat=book.clipPaperMaterial(new T.MeshStandardMaterial({map:ch===0?limestone:mineral,roughness:.97,vertexColors:true,side:T.DoubleSide}),ch);
    const mesh=new T.Mesh(geo,mat);mesh.name=['Doorstep and winter grass','Hand-laid market setts','Riverbank stones and rushes'][ch];
    mesh.customDepthMaterial=book.clipPaperMaterial(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}),ch);
    mesh.receiveShadow=mesh.castShadow=true;mesh.frustumCulled=false;root.add(mesh);
    layers.push({ch,rest,mesh,geo,pos});
  }
  return (position,opening=1)=>{
    for(const {ch,rest,mesh,geo,pos} of layers){
      mesh.visible=Math.abs(position-ch)<.84&&opening>.1;if(!mesh.visible)continue;
      const open=press(ch,position)*press(0,1-opening);
      for(let i=0;i<pos.count;i++){
        const j=i*3,x=rest[j],z=rest[j+2],d=.019+(rest[j+1]-.019)*open;
        const page=book.surface(x,z,ch,position);
        pos.setXYZ(i,page.x-Math.sin(page.angle)*d,page.y+Math.cos(page.angle)*d,z);
      }
      pos.needsUpdate=true;geo.computeVertexNormals();
    }
  };
}

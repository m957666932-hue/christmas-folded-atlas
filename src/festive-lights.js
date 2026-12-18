// Coordinates are in pixels of the unscaled prints, measured from the top left.
// Each cord span ends at a tack. Values after x and y give bulb count, sag
// and (for the raised porch) a minimum standoff from the wooden facade.
const facades = [
  {
    chapter: 0, name: 'cottage',
    cords: [
      [[45,404], [307,407,5,10], [532,332,5,6,.16], [740,409,5,5,.16], [957,404,4,9]],
      [[291,349], [542,59,7,10], [787,346,7,11]],
    ],
    lanterns: [[532,389,.45]],
  },
  {
    chapter: 1, name: 'market',
    // Under the gable and below the counter the illustration already has a wire.
    bulbs: [
      [322,276],[353,253],[377,242],[417,221],[469,191],[524,155],[642,83],
      [714,127],[766,168],[814,200],[867,230],[912,241],[948,264],
      [413,615],[459,614],[498,628],[532,596],[742,593],[780,618],[844,598],
    ],
    lanterns: [[278,388,.61],[644,360,.71],[1172,149,.95]],
  },
  {
    chapter: 3, name: 'workshop',
    cords: [[[255,250],[427,49,7,9],[610,250,7,9]]],
    bulbs: [[389,254],[394,213],[476,254],[515,200]],
    lanterns: [[155,160,.64],[192,353,.72],[431,158,.80],[656,281,.68],
      [282,350,.44],[584,346,.44],[482,334,.55]],
  },
];

// One atlas holds both the tiny pear-shaped bulbs and the diffuse light on the
// printed lantern glass. The warm penumbra falls off before the edge of a tile.
function lightAtlas(T) {
  const canvas=document.createElement('canvas');
  canvas.width=256;canvas.height=128;
  const ctx=canvas.getContext('2d');
  for(const x of [64,192]){
    const halo=ctx.createRadialGradient(x,64,0,x,64,62);
    halo.addColorStop(0,'rgba(255,207,101,.66)');
    halo.addColorStop(.17,'rgba(255,160,57,.38)');
    halo.addColorStop(.45,'rgba(255,131,35,.135)');
    halo.addColorStop(1,'rgba(255,114,31,0)');
    ctx.fillStyle=halo;ctx.fillRect(x-64,0,128,128);
  }
  ctx.beginPath();ctx.ellipse(64,64,7.7,9.4,0,0,2*Math.PI);
  ctx.fillStyle='#ffe191';ctx.fill();
  ctx.beginPath();ctx.ellipse(63.5,65,5.8,6.7,0,0,2*Math.PI);
  ctx.fillStyle='#fff8d5';ctx.fill();
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  return map;
}

function dressFacade(T,card,design,effects,atlas) {
  const {width,height,foot,pose,face}=card;
  const print=face.material.map.image;
  const cordVertices=[],faces=[],uvs=[],colors=[],bulbs=[];
  // Sample the actual folded paper and raised snow layers once in local space.
  // The lights then ride the same hinge as the print, including during page turns.
  const layers=[];
  pose.traverse(node=>{if(node.isMesh&&node.material===face.material)layers.push(node);});
  pose.updateWorldMatrix(true,true);
  const down=new T.Vector3(0,0,-1).transformDirection(pose.matrixWorld);
  const ray=new T.Raycaster();
  function mount(x,y,standoff=0){
    const u=x/print.width-.5,v=1-y/print.height-foot;
    const origin=new T.Vector3(width*u,height*v,1);
    ray.set(pose.localToWorld(origin),down);
    const hit=ray.intersectObjects(layers,false)[0];
    const fold=-Math.max(0,Math.abs(u)-.23)*card.crease;
    const z=hit?pose.worldToLocal(hit.point).z:fold;
    return new T.Vector3(width*u,height*v,Math.max(z,fold+standoff)+.012);
  }
  function wire(a,b,thickness){
    const edge=new T.Vector3(b.y-a.y,a.x-b.x,0).setLength(thickness*.5);
    const i=a.clone().add(edge),j=b.clone().add(edge);
    const k=a.clone().sub(edge),l=b.clone().sub(edge);
    for(const p of [i,j,k,k,j,l])cordVertices.push(p.x,p.y,p.z);
  }
  function addLight(p,size,lantern=false){
    const radius=size*.5;
    const left=lantern?.5:0;
    const index=bulbs.length;
    const tint=new T.Color([0xfff4df,0xffce91,0xffe3b8,0xfff8ef][index%4]);
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
      faces.push(p.x+(2*u-1)*radius,p.y+(2*v-1)*radius,p.z+.009);
      uvs.push(left+u*.5,v);
      colors.push(tint.r,tint.g,tint.b,0);
    }
    bulbs.push({lantern,phase:index*2.397});
  }
  for(const spans of design.cords??[]){
    for(let i=1;i<spans.length;i++){
      const [ax,ay]=spans[i-1],[bx,by,count,sag,standoff]=spans[i];
      let prev=mount(ax,ay,standoff);
      for(let step=1;step<=count*2;step++){
        const u=step/(count*2);
        const p=mount(ax+(bx-ax)*u,ay+(by-ay)*u+4*u*(1-u)*sag,standoff);
        wire(prev,p,.012);prev=p;
        if(step%2===0)continue;
        const stem=p.clone();stem.y-=.027;
        wire(p,stem,.026);
        stem.y-=.016;
        addLight(stem,.37+.028*Math.sin(step*1.7));
      }
    }
  }
  for(const [x,y] of design.bulbs??[])addLight(mount(x,y),.36);
  for(const [x,y,size] of design.lanterns)addLight(mount(x,y),size,true);

  if(cordVertices.length){
    const cord=new T.BufferGeometry();
    cord.setAttribute('position',new T.Float32BufferAttribute(cordVertices,3));
    const wireMesh=new T.Mesh(cord,new T.MeshBasicMaterial({color:0x885625,side:T.DoubleSide}));
    wireMesh.name='Copper wire and sockets';pose.add(wireMesh);
  }
  const geometry=new T.BufferGeometry(),indices=[];
  for(let i=0;i<bulbs.length;i++){
    const a=i*4;
    indices.push(a,a+1,a+2,a,a+2,a+3);
  }
  const tint=new T.Float32BufferAttribute(colors,4).setUsage(T.DynamicDrawUsage);
  geometry.setIndex(indices);
  geometry.setAttribute('position',new T.Float32BufferAttribute(faces,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
  geometry.setAttribute('color',tint);
  const lights=new T.Mesh(geometry,new T.MeshBasicMaterial({
    map:atlas,vertexColors:true,blending:T.AdditiveBlending,transparent:true,depthWrite:false,toneMapped:false,
  }));
  lights.name='Eave lights and lanterns';lights.renderOrder=3;pose.add(lights);
  effects.push((time,on,reduced,open)=>{
    const unfold=T.MathUtils.smoothstep(open,.70,.96);
    lights.visible=unfold>0&&on>.002;
    if(!lights.visible)return;
    const progress=1-Math.pow(1-on,.43);
    bulbs.forEach(({phase,lantern},i)=>{
      const delay=lantern?.05+.15*(i%3):.03+.57*i/bulbs.length;
      const lit=T.MathUtils.smoothstep(progress,delay,delay+.15);
      const shimmer=reduced?1:.91+.045*Math.sin(time*1.71+phase)
        +.13*Math.pow(Math.max(0,Math.sin(time*1.2+phase)),20);
      const alpha=unfold*lit*shimmer*(lantern?.72:1);
      for(let j=0;j<4;j++)tint.setW(i*4+j,alpha);
    });
    tint.needsUpdate=true;
  });
}

export function installFestiveLights(T,{chapters,effects}){
  const atlas=lightAtlas(T);
  for(const design of facades){
    const card=chapters[design.chapter].find(item=>item.name===design.name);
    dressFacade(T,card,design,effects[design.chapter],atlas);
  }
}

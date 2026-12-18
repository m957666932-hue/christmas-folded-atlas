// The aperture follows the inner edge of the stone archivolt on the supplied print.
const printW=1004, printH=760, left=448, right=615, bottom=681, top=419;
function opening(ctx){
  ctx.moveTo(left,bottom);ctx.lineTo(left,504);
  ctx.bezierCurveTo(left,459,482,420,530,top);
  ctx.bezierCurveTo(577,419,614,454,right,504);
  ctx.lineTo(right,bottom);ctx.closePath();
}
function canvas(w,h){
  const c=document.createElement('canvas');c.width=w;c.height=h;return c;
}
function texture(T,c){
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex;
}
function cutAperture(T,layer){
  const mat=layer.material.clone(),im=mat.map.image,c=canvas(im.width,im.height),ctx=c.getContext('2d');
  ctx.drawImage(im,0,0);ctx.scale(c.width/printW,c.height/printH);ctx.globalCompositeOperation='destination-out';
  ctx.beginPath();opening(ctx);ctx.fill();
  mat.map=texture(T,c);layer.material=mat;
  if(layer.customDepthMaterial){
    const depth=layer.customDepthMaterial.clone();depth.map=mat.map;layer.customDepthMaterial=depth;
  }
}

function parlour(T){
  const c=canvas(432,464),p=c.getContext('2d');
  const wall=p.createLinearGradient(0,0,432,464);
  wall.addColorStop(0,'#463b32');wall.addColorStop(.46,'#a96e43');wall.addColorStop(1,'#713626');
  p.fillStyle=wall;p.fillRect(0,0,432,464);
  const rect=(x,y,w,h,color)=>{p.fillStyle=color;p.fillRect(x,y,w,h);};
  function path(d,color){p.fillStyle=color;p.fill(new Path2D(d));}
  function dot(x,y,r,color){p.fillStyle=color;p.beginPath();p.arc(x,y,r,0,2*Math.PI);p.fill();}
  function bar(x,y,w,h){
    rect(x+2,y+3,w,h,'#503a2d');rect(x,y,w,h,'#a87850');rect(x+1,y+1,w-2,2,'#dcad74');
  }
  for(let row=0;row<14;row++)for(let k=0;k<15;k++){
    const x=k*32+(row%2)*16,y=row*25;
    p.save();p.translate(x,y);path('M0 5Q-2 0-6-1 Q-7-5-3-6Q-1-4 0 0Q1-4 3-6Q7-5 6-1Q2 0 0 5Z','rgba(236,204,139,.19)');p.restore();
  }
  // Painted rail, a shelf with ordinary books, and an oval family miniature.
  rect(0,302,432,162,'#62432e');bar(0,306,432,8);
  for(let x=4;x<440;x+=31)rect(x,316,2,150,'#95653e');
  bar(0,425,432,15);bar(314,159,118,9);
  ['#6f3029','#37564b','#d0a162','#4e443a','#88573f','#425546'].forEach((v,i)=>{
    const x=319+i*13,h=29+((i*17)%19);rect(x,158-h,11,h,v);rect(x+1,160-h,9,2,'#d7b988');
  });
  p.fillStyle='#513c31';p.beginPath();p.ellipse(120,127,36,43,-.07,0,2*Math.PI);p.fill();
  p.fillStyle='#c1975e';p.beginPath();p.ellipse(120,124,34,41,-.07,0,2*Math.PI);p.fill();
  p.fillStyle='#4f5650';p.beginPath();p.ellipse(120,124,28,35,-.07,0,2*Math.PI);p.fill();
  path('M97 137Q106 126 110 119Q111 104 122 103Q129 101 133 113L138 119L132 122Q134 131 125 132L139 145Q122 160 103 148Z','#dbc799');
  // Brick hearth with a recess, cast-iron grate and separate painted flames.
  const aura=p.createRadialGradient(190,328,18,183,300,185);
  aura.addColorStop(0,'rgba(255,218,115,.70)');aura.addColorStop(1,'rgba(253,184,78,0)');
  p.fillStyle=aura;p.fillRect(0,60,408,392);
  rect(63,208,210,216,'#c29b72');
  for(let j=0;j<11;j++)for(let i=0;i<6;i++){
    const x=64+39*i-((j%2)*19),y=212+19*j;
    if(x<62||x>266)continue;
    rect(x,y,Math.min(36,272-x),16,['#b27f59','#bb8e68','#bb8259','#c1936c'][(i+j)%4]);
  }
  path('M91 410V304Q93 251 165 248Q231 247 245 306V410Z','#5e4130');
  path('M101 408V308Q108 265 165 260Q223 262 234 309V408Z','#382b26');
  bar(51,196,230,13);bar(60,209,212,7);bar(56,405,219,16);
  p.save();p.translate(162,403);
  path('M-48-6Q-56-31-31-66Q-31-38-20-31Q-19-78 3-99Q0-67 17-51Q30-70 30-78Q51-48 42-19Q31 0 12 1Z','#e37c3c');
  path('M-30-4Q-34-30-21-43Q-20-30-11-28Q-10-57 5-74Q3-47 16-37Q23-42 26-50Q33-29 23-11Q6 1-9-1Z','#ffd174');
  path('M-11-3Q-10-21-1-39Q-1-23 10-18Q15-13 9-4Z','#fff1b1');
  p.restore();
  for(let x=110;x<230;x+=20)rect(x,377,3,27,'#593c2f');
  bar(98,390,138,5);
  for(let i=0;i<34;i++){
    const x=63+i*6.18,y=195+Math.sin(i*.27)*5;dot(x,y,5,'#405946');
    if(i%4===0)dot(x+1,y+3,2.6,'#994435');
  }
  for(const x of [77,245]){
    rect(x,169,5,22,'#f4d4a1');dot(x+2,166,3.3,'#ffe9a6');
  }
  // Upholstered wing chair with a folded blanket and turned walnut feet.
  rect(295,395,8,34,'#493427');rect(365,393,8,36,'#493427');
  path('M284 375Q271 350 285 338Q291 331 300 342L297 304Q297 271 325 269Q348 261 361 281Q367 300 365 334Q382 319 387 341Q389 360 375 379L369 402H300Z','#503f32');
  path('M291 371Q279 350 292 343L306 352L303 304Q304 280 327 276Q352 270 356 296L354 352Q375 323 380 347L370 379L366 393H304Z','#686d4d');
  path('M309 365Q337 352 365 364L369 376Q338 387 307 379Z','#a29368');
  path('M318 286Q330 279 340 280L337 350L322 363Z','#a44735');
  for(let j=0;j<8;j++)rect(322,294+j*8,14,1.3,'#dbaf79');
  let seed=61377;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(let i=0;i<24000;i++){
    p.fillStyle=rand()>.5?'rgba(253,225,179,.075)':'rgba(50,36,30,.063)';
    p.fillRect(rand()*432,rand()*464,.45+rand()*1.8,1.15);
  }
  return texture(T,c);
}

export function installCottageDoor(T,cottage,register){
  const front=cottage.face,source=front.material.map.image;
  const width=cottage.width*(right-left)/printW,height=cottage.height*(bottom-top)/printH;
  const toX=x=>cottage.width*(x/printW-.5),toY=y=>cottage.height*(1-y/printH-1/14);
  const area=new T.Group();area.name='Cottage entry';area.position.set(toX(left),toY(bottom),.004);cottage.pose.add(area);
  const back=cottage.pose.children.find(obj=>obj!==front&&obj.geometry===front.geometry&&obj.position.z<0);
  cutAperture(T,front);if(back)cutAperture(T,back);
  const shape=new T.Path();opening(shape);
  const outline=shape.getPoints(20).map(pt=>new T.Vector2((pt.x-left)*width/(right-left),(bottom-pt.y)*height/(bottom-top)));
  if(outline[0].distanceToSquared(outline.at(-1))<1e-10)outline.pop();
  const geo=new T.BufferGeometry(),verts=[],uv=[],trim=[];
  for(const p of outline){verts.push(p.x,p.y,0);uv.push(p.x/width,p.y/height);}
  geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(T.ShapeUtils.triangulateShape(outline,[]).flat());
  geo.computeVertexNormals();
  const crop=canvas(336,524),ctx=crop.getContext('2d');
  ctx.drawImage(source,left*source.width/printW,top*source.height/printH,(right-left)*source.width/printW,(bottom-top)*source.height/printH,0,0,crop.width,crop.height);
  const doorMap=texture(T,crop);
  const pivot=new T.Group();pivot.position.z=.010;area.add(pivot);
  const leaf=new T.Mesh(geo,new T.MeshLambertMaterial({map:doorMap,side:T.DoubleSide,color:0xfffcf1}));
  leaf.name='Wreath door';leaf.castShadow=leaf.receiveShadow=true;pivot.add(leaf);
  const thickness=.025;
  for(let i=0;i<outline.length;i++){
    const a=outline[i],b=outline[(i+1)%outline.length];trim.push(a.x,a.y,0,b.x,b.y,0,b.x,b.y,-thickness,a.x,a.y,0,b.x,b.y,-thickness,a.x,a.y,-thickness);
  }
  const trimGeo=new T.BufferGeometry();trimGeo.setAttribute('position',new T.Float32BufferAttribute(trim,3));trimGeo.computeVertexNormals();
  const endGrain=new T.Mesh(trimGeo,new T.MeshLambertMaterial({color:0xb99066,side:T.DoubleSide}));
  endGrain.castShadow=true;pivot.add(endGrain);
  const trigger=new T.Mesh(geo,new T.MeshBasicMaterial({map:doorMap,visible:false,side:T.DoubleSide}));
  trigger.name='Doorway';trigger.position.z=.033;area.add(trigger);

  const roomMap=parlour(T),depth=width*1.06;
  const room=new T.Mesh(new T.PlaneGeometry(width*1.90,height*1.13),
    new T.MeshBasicMaterial({map:roomMap,color:0xffebd0,side:T.DoubleSide,toneMapped:false}));
  const interior=new T.Group();area.add(interior);
  room.position.set(width*.76,height*.55,-depth);interior.add(room);
  function lining(points,color){
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals();
    interior.add(new T.Mesh(g,new T.MeshBasicMaterial({color,side:T.DoubleSide})));
  }
  lining([0,0,0,0,height,0,-width*.19,height*1.10,-depth,-width*.19,0,-depth],0x76533b);
  lining([width,0,0,width,height,0,width*1.71,height*1.10,-depth,width*1.71,0,-depth],0x5f4637);
  // A level floor keeps the terrain outside the cutaway room. The woven hearth rug
  // gives the eye a horizontal surface between the threshold and the fireplace.
  const cloth=canvas(200,180),rug=cloth.getContext('2d');
  rug.fillStyle='#976746';rug.fillRect(0,0,200,180);
  for(let x=5;x<200;x+=31){rug.fillStyle='#714c38';rug.fillRect(x,0,1,180);}
  rug.fillStyle='#883e31';rug.fillRect(27,27,154,119);
  for(const offset of [3,8]){
    rug.strokeStyle='#d3ab70';rug.lineWidth=2;rug.strokeRect(27+offset,27+offset,154-2*offset,119-2*offset);
  }
  for(let j=0;j<3;j++)for(let i=0;i<5;i++){
    rug.fillStyle=j%2?'#c59d70':'#5c6a50';rug.beginPath();
    const x=50+i*25,y=51+j*31;rug.moveTo(x,y-6);rug.lineTo(x+5,y);rug.lineTo(x,y+6);rug.lineTo(x-5,y);rug.fill();
  }
  const floorGeo=new T.BufferGeometry();
  floorGeo.setAttribute('position',new T.Float32BufferAttribute([0,.005,0,width,.005,0,width*1.71,.014,-depth,-width*.19,.014,-depth],3));
  floorGeo.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));floorGeo.setIndex([0,1,2,0,2,3]);floorGeo.computeVertexNormals();
  interior.add(new T.Mesh(floorGeo,new T.MeshBasicMaterial({map:texture(T,cloth),side:T.DoubleSide})));
  const spill=new T.PointLight(0xffb054,0,3.9,2);
  spill.position.set(width*.63,height*.42,.42);area.add(spill);
  let wanted=false,current=0,last=0;
  register((time,on,reduced,open)=>{
    const target=Number(wanted);
    const dt=Math.max(0,Math.min(.28,time-last));
    current=reduced||time<last?target:current+(target-current)*(1-Math.exp(-dt*3.8));
    last=time;
    const stand=T.MathUtils.smoothstep(open,.78,.98);
    const eased=current*current*(3-2*current);
    pivot.rotation.y=1.38*eased*stand;
    spill.intensity=eased*stand*(2.0+.055*Math.sin(time*3.6));
    interior.visible=stand>.02;
    // Stow the little room inside the card before the scenery itself folds flat.
    area.scale.z=.025+.975*stand;
  });
  return {targets:[trigger,leaf],get angle(){return pivot.rotation.y/1.38;},setOpen(value){wanted=Boolean(value);}};
}

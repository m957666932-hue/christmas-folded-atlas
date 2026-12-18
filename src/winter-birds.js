// Watercolour on three moving leaves: a fixed body, a nodding head and paired wings.
// Each mesh has the same alpha cut for the print and its cast shadow.
function paintedPieces(T){
  function drawPiece(width,height,draw){
    const canvas=document.createElement('canvas');canvas.width=width*3;canvas.height=height*3;
    const c=canvas.getContext('2d');c.scale(3,3);c.lineJoin='round';c.lineCap='round';
    function fill(path,colour,line,weight=1){
      const shape=new Path2D(path);c.fillStyle=colour;c.fill(shape);
      if(line){c.lineWidth=weight;c.strokeStyle=line;c.stroke(shape);}
    }
    function line(path,colour,weight=1){
      c.lineWidth=weight;c.strokeStyle=colour;c.stroke(new Path2D(path));
    }
    function wash(y0,y1,...colours){
      const g=c.createLinearGradient(0,y0,0,y1);
      colours.forEach((v,i)=>g.addColorStop(i/(colours.length-1),v));return g;
    }
    draw(c,fill,line,wash);
    c.globalCompositeOperation='source-atop';
    let seed=width*height;
    const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    for(let i=0;i<width*height*.46;i++){
      c.fillStyle=rand()>.56?'rgba(255,239,193,.20)':'rgba(48,47,42,.14)';
      c.fillRect(rand()*width,rand()*height,.28+rand()*.86,.18+rand()*.56);
    }
    const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
    return {
      material:new T.MeshLambertMaterial({map:texture,side:T.DoubleSide,alphaTest:.36}),
      depth:new T.MeshDepthMaterial({map:texture,side:T.DoubleSide,alphaTest:.36,depthPacking:T.RGBADepthPacking}),
      width,height
    };
  }
  const body=drawPiece(188,107,(c,fill,line,wash)=>{
    line('M97 77Q99 88 96 98l-11 2m11-2 9 3m12-24-3 18 12 3m-12-3-9 4','#695341',2);
    fill('M78 54Q45 52 7 33Q14 44 22 48L8 45Q23 57 67 69L83 69Z',
      wash(32,70,'#4d564f','#847e67','#aa9471'),'#615d50',1);
    line('M16 39q28 18 53 21m-45-12q24 14 40 15','#c3b59b',1.2);
    fill('M42 56Q56 53 68 42Q92 21 118 24Q140 19 151 29Q164 38 162 53Q158 76 142 85Q122 96 101 88Q78 83 62 71Z',
      wash(25,93,'#716d5a','#9a8c73','#d7cbb1','#efdfbf'),'#837861',1);
    fill('M111 28Q145 15 157 32Q166 40 160 56Q155 70 145 75L142 72 138 76 134 72 132 77Q115 70 107 59Q100 45 111 28Z',
      wash(24,79,'#945038','#c97a45','#c17749','#d7a273'));
    for(let j=0;j<20;j++){
      const x=80+(j*17)%64,y=69+(j*11)%15;
      line('M'+x+' '+y+'q3 2 5 1',j%3?'#c2ae91':'#e9dac0',.85);
    }
  });
  const head=drawPiece(80,70,(c,fill,line,wash)=>{
    fill('M13 60Q5 53 8 35Q6 20 18 11Q31 1 46 7Q59 10 61 21L66 27Q60 42 55 48Q51 58 38 62L30 59 24 61 22 57Z',
      wash(4,64,'#665f50','#9a8a70','#aa8a68','#bd7950'),'#796953',.8);
    fill('M22 33Q29 22 40 24Q48 21 61 24L66 29Q61 38 56 44Q51 56 43 61Q32 63 26 56Q18 47 22 33Z',
      wash(21,61,'#b16740','#d3864e','#c87b49'));
    fill('M55 29l23 3-19 6-7-2Z','#494b43','#544f40',.7);
    line('M58 33l17-.8','#b8a780',.9);
    fill('M34 22q4-4 10-.2l3 2-3 4-7 1-3-3Z','#d4b384');
    c.fillStyle='#302f2c';c.beginPath();c.ellipse(40.6,25.6,4.5,4.3,0,0,Math.PI*2);c.fill();
    c.fillStyle='#fff2ca';c.beginPath();c.arc(41.6,24.1,1.3,0,Math.PI*2);c.fill();
    line('M13 25q2-5 7-8m-6 13q4-6 9-7m-4 11q3-4 6-5','#aa9a7e',1);
  });
  const wing=drawPiece(119,135,(c,fill,line,wash)=>{
    fill('M104 130Q84 128 63 109Q44 90 28 67Q16 48 3 12Q13 21 29 37L13 5Q27 15 47 35L30 4Q48 14 65 36L52 9Q67 17 84 39L78 20Q97 34 106 55Q116 76 116 94Q116 117 104 130Z',
      wash(2,130,'#4c5853','#697264','#8b8972','#a39274'),'#615e50',1);
    const tips=[[7,17],[18,10],[35,9],[56,16],[81,26]];
    tips.forEach(([x,y],i)=>{
      line('M104 119Q'+(60+i*9)+' 82 '+x+' '+y,'#525953',1.4);
      line('M103 116Q'+(60+i*9)+' 79 '+(x+5)+' '+(y+7),'#c8b99a',1);
    });
    fill('M59 76Q65 70 72 78Q75 74 80 81Q84 77 91 85Q94 81 99 89Q101 87 106 92L109 99Q90 98 76 88Z','#d2c4a1');
    for(let k=0;k<9;k++){
      const x=70+(k%3)*11+Math.floor(k/3)*3.3,y=91+Math.floor(k/3)*7.7+(k%3)*3;
      line('M'+x+' '+y+'q3 4 7 5','#776e5a',1.1);
    }
  });
  return {body,head,wing};
}

function artMesh(T,part,pivotX,pivotY){
  const geo=new T.PlaneGeometry(part.width,part.height);
  geo.translate(part.width*.5-pivotX,pivotY-part.height*.5,0);
  const mesh=new T.Mesh(geo,part.material);mesh.castShadow=true;mesh.receiveShadow=true;
  mesh.customDepthMaterial=part.depth;return mesh;
}
function birdFigure(T,parts,size){
  const bird=new T.Group(),paper=new T.Group();bird.add(paper);paper.scale.setScalar(size/200);
  const body=artMesh(T,parts.body,96,100),head=artMesh(T,parts.head,26,53);
  head.position.set(33,66,1.6);
  paper.add(body,head);
  const wings=[-1,1].map(side=>{
    const h=new T.Group(),face=artMesh(T,parts.wing,102,120);
    h.position.set(12,54,side*3.3);h.add(face);paper.add(h);return h;
  });
  return {bird,head,wings};
}
const smooth=x=>{const v=Math.min(1,Math.max(0,x));return v*v*(3-2*v);};
function mount(T,parts,stage,ch,anchor,roost,away,schedule){
  const [delay,duration,rest,cycle,arc,size,alarm,arriving=false]=schedule;
  const {bird,head,wings}=birdFigure(T,parts,size);
  bird.name='Paper robin';anchor.hinge.add(bird);
  let lastOn=0,frightAt=null;
  stage.effects[ch].push((t,on,reduced,opening)=>{
    if(on===0)frightAt=null;
    else if(alarm&&lastOn<.12&&on>=.12)frightAt=t;
    lastOn=on;
    const clock=reduced?0:t%cycle;
    const out=smooth((clock-delay)/duration),back=smooth((clock-delay-duration-rest)/duration);
    const path=arriving?1-out+back:out-back,airborne=Math.sin(Math.PI*path);
    const unfold=reduced?0:smooth((opening-.76)/.23);
    const startled=frightAt===null?0:(t-frightAt)/2.15;
    const flush=startled>0&&startled<1?Math.sin(Math.PI*startled)**1.3:0;
    const fraction=path*unfold;
    const flap=Math.max(airborne,flush)*unfold;
    const wingbeat=(t*5.5+delay)*Math.PI*2;
    bird.position.set(roost[0]+(away[0]-roost[0])*fraction-.93*flush*unfold,
      roost[1]+(away[1]-roost[1])*fraction+(arc*airborne+1.04*flush)*unfold+.032*flap*Math.sin(wingbeat),
      roost[2]+(away[2]-roost[2])*fraction+airborne*.23*unfold);
    const direction=((away[0]>roost[0])!==arriving)?0:Math.PI;
    const reverse=smooth((clock-delay-duration-.38)/.32)-smooth((clock-cycle+.65)/.35);
    bird.rotation.y=direction+Math.PI*reverse+.06;
    bird.rotation.z=flap*.075*Math.sin(wingbeat-.6);
    head.rotation.z=reduced?0:.09*Math.sin(1.75*t+delay)*(1-flap)-.05*flap;
    for(const [i,h] of wings.entries()){
      const beat=Math.sin(wingbeat+i*.12);
      h.rotation.x=(i?1:-1)*(.22+flap*(.88+.96*beat));
      h.rotation.z=1.09*(1-flap)+flap*(.12+.15*Math.cos(wingbeat));
      h.scale.setScalar(.59+.31*flap);
    }
  });
}

// Sample the actual opaque print along a vertical line, so a bird lands on the
// painted roof or branch even when the source image has a transparent margin.
function perch(T,stage,ch,anchor,card,u,foot=0,crease=0){
  const cv=document.createElement('canvas');cv.width=1;cv.height=256;
  const cx=cv.getContext('2d',{willReadFrequently:true}),img=card.face.material.map.image;
  cx.drawImage(img,u*img.width,0,1,img.height,0,0,1,256);
  const ink=cx.getImageData(0,0,1,256).data;let top=0;
  while(top<255&&ink[4*top+3]<120)top++;
  const point=new T.Vector3((u-.5)*card.width,(1-top/256-foot)*card.height,
    .018-Math.max(0,Math.abs(u-.5)-.23)*crease);
  const axisY=new T.Vector3(0,1,0),axisZ=new T.Vector3(0,0,1);
  point.applyAxisAngle(axisY,card.pose.rotation.y);
  function footFrame(item){
    const page=stage.book.surface(item.x,item.z,ch,ch),h=stage.relief.offset(item.x,item.z,ch,ch)+.020;
    return {centre:new T.Vector3(page.x-Math.sin(page.angle)*h,page.y+Math.cos(page.angle)*h,item.z),angle:page.angle};
  }
  const target=footFrame(card),origin=footFrame(anchor);
  return point.applyAxisAngle(axisZ,target.angle).add(target.centre).sub(origin.centre)
    .applyAxisAngle(axisZ,-origin.angle).toArray();
}

export function installWinterBirds(T,stage){
  const parts=paintedPieces(T);
  const eve=stage.chapters[0],market=stage.chapters[1];
  const lamp=eve.find(c=>c.name==='lantern'),roof=eve.find(c=>c.name==='cottage');
  // The front bird rests on the iron finial; the farther one starts at the snow cap
  // of the chimney. Local glue points fold with their respective printed cards.
  const fir=eve.find(c=>c.name==='fir'&&c.x>0);
  mount(T,parts,stage,0,lamp,perch(T,stage,0,lamp,lamp,.52),perch(T,stage,0,lamp,fir,.52),
    [6.18,1.90,4.9,22.8,1.50,.70,false,true]);
  const pine=eve.find(c=>c.name==='fir'&&c.x<0);
  mount(T,parts,stage,0,roof,perch(T,stage,0,roof,roof,.803,1/14,1.05),perch(T,stage,0,roof,pine,.57),
    [.75,1.70,6.75,22.8,.79,.58,false]);
  const cocoa=market.find(c=>c.name==='cocoa');
  const stall=market.find(c=>c.name==='market');
  mount(T,parts,stage,1,cocoa,perch(T,stage,1,cocoa,cocoa,.52),perch(T,stage,1,cocoa,stall,.5,0,.65),
    [2.2,1.61,3.4,15.4,.86,.66,true]);
  // The stream is a quiet interval between the market and the workshop.
  // The robin crosses the water, settles on the snowman, then flies home.
  const forest=stage.chapters[2],snowman=forest.find(c=>c.name==='snowman');
  const leftFir=forest.find(c=>c.name==='fir'&&c.z>0&&c.x<0);
  mount(T,parts,stage,2,snowman,perch(T,stage,2,snowman,snowman,.50),
    perch(T,stage,2,snowman,leftFir,.52),[3.73,2.51,5.76,17.4,1.64,.72,false,true]);
  const morning=stage.chapters[4],house=morning.find(c=>c.name==='chalet');
  const easternPine=morning.find(c=>c.name==='fir'&&c.x>0);
  mount(T,parts,stage,4,house,perch(T,stage,4,house,house,.47,0,.58),
    perch(T,stage,4,house,easternPine,.52),[3.9,2.07,3.65,15.7,1.15,.64,false]);
}

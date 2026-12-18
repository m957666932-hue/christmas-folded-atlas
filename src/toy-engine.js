// The Christmas mail train. X runs along the boiler, Y=0 is the rail head.
// All the metalwork on each moving part is pressed into one indexed mesh.
const red=0xb62929, berry=0x7f2325, pine=0x146252, fir=0x113d34;
const soot=0x262129, iron=0x453b3a, brass=0xe8a64c, gold=0xffda86;
const copper=0xa15931, cream=0xffe8b4, snow=0xfff6e9;
const halfPi=Math.PI/2, along=[0,0,-halfPi], axle=[halfPi,0,0];

function workshop(T){
  const block=new T.BoxGeometry(), ball=new T.SphereGeometry(1,10,7);
  const p=new T.Vector3(),v=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler();
  const m=new T.Matrix4(),nm=new T.Matrix3(),c=new T.Color();
  // A little fleck in the enamel and foil, fixed to the local coordinates.
  const fleck=new Uint8Array(96*96*4);
  let seed=440;
  for(let i=0;i<fleck.length;i+=4){
    seed=(1664525*seed+1013904223)>>>0;
    const h=210+(seed>>>24)*.176;
    fleck.set([h,h,h,255],i);
  }
  const tooth=new T.DataTexture(fleck,96,96);
  tooth.wrapS=tooth.wrapT=T.RepeatWrapping;
  tooth.generateMipmaps=true;tooth.minFilter=T.LinearMipmapLinearFilter;
  tooth.magFilter=T.LinearFilter;tooth.needsUpdate=true;
  const enamel=new T.MeshStandardMaterial({vertexColors:true,map:tooth,roughness:.54,metalness:.08});
  const foil=new T.MeshStandardMaterial({vertexColors:true,map:tooth,roughness:.36,metalness:.23});
  const glass=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
  const lamps=[];

  function part(){
    const xyz=[],normal=[],rgb=[],uv=[],indices=[];
    function add(geo,tint,x,y,z,rot=[0,0,0],size=[1,1,1]){
      q.setFromEuler(e.set(...rot));
      m.compose(p.set(x,y,z),q,v.set(...size));
      nm.getNormalMatrix(m);
      const offset=xyz.length/3,{position:a,normal:b}=geo.attributes;
      c.set(tint);
      for(let i=0;i<a.count;i++){
        p.fromBufferAttribute(a,i).applyMatrix4(m);
        v.fromBufferAttribute(b,i).applyNormalMatrix(nm);
        xyz.push(p.x,p.y,p.z);normal.push(v.x,v.y,v.z);
        uv.push((p.x+.69*p.z)*2,(p.y-.73*p.z)*2);
        // A warm reflected edge on top, shade underneath the running boards.
        const value=.95+.15*v.y+.07*Math.cos(19*p.x+11*p.y);
        rgb.push(value*c.r,value*c.g,value*c.b);
      }
      const count=geo.index?geo.index.count:a.count;
      for(let i=0;i<count;i++)indices.push(offset+(geo.index?geo.index.getX(i):i));
    }
    function box(color,x,y,z,w,h,d,rot){add(block,color,x,y,z,rot,[w,h,d]);}
    function bead(color,x,y,z,rx,ry=rx,rz=rx,rot){add(ball,color,x,y,z,rot,[rx,ry,rz]);}
    function turn(color,x,y,z,profile,rot,steps=24){
      add(new T.LatheGeometry(profile.map(pt=>new T.Vector2(...pt)),steps),color,x,y,z,rot);
    }
    function disc(color,x,y,z,r,h,rot,steps=20){
      add(new T.CylinderGeometry(r,r,h,steps),color,x,y,z,rot);
    }
    function ring(color,x,y,z,r,t,rot){
      add(new T.TorusGeometry(r,t,6,24),color,x,y,z,rot);
    }
    function wire(color,r,points){
      const path=new T.CatmullRomCurve3(points.map(pt=>new T.Vector3(...pt)));
      add(new T.TubeGeometry(path,points.length*2,r,6),color,0,0,0);
    }
    function stamp(color,x,y,z,shape,depth,rot){
      const geo=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:5});
      geo.translate(0,0,-depth*.5);add(geo,color,x,y,z,rot);
    }
    function attach(parent,name,mat=enamel){
      const geo=new T.BufferGeometry();
      for(const [key,data,stride] of [['position',xyz,3],['normal',normal,3],['color',rgb,3],['uv',uv,2]])
        geo.setAttribute(key,new T.Float32BufferAttribute(data,stride));
      geo.setIndex(indices);
      const mesh=new T.Mesh(geo,mat);
      mesh.name=name;
      if(mat===glass)lamps.push(mesh);
      else mesh.castShadow=mesh.receiveShadow=true;
      parent.add(mesh);
      return mesh;
    }
    return {box,bead,turn,disc,ring,wire,stamp,attach};
  }
  return {part,lamps,foil,glass};
}

// Stamped arched lights, recessed into three successively smaller surrounds.
function arch(T,w,h){
  const a=new T.Shape(),r=w/2;
  a.moveTo(-r,0);a.lineTo(r,0);a.lineTo(r,h-r);
  a.absarc(0,h-r,r,0,Math.PI);a.closePath();
  return a;
}
function windowPane(T,body,trim,light,x,y,z,w,h){
  const s=Math.sign(z);
  trim.stamp(gold,x,y,z,arch(T,w,h),.023);
  body.stamp(iron,x,y+.008,z+.012*s,arch(T,w-.018,h-.018),.014);
  light.stamp(0xffae49,x,y+.022,z+.021*s,arch(T,w-.039,h-.043),.007);
  light.box(0xffe69d,x,y+h*.37,z+.026*s,w-.059,h*.40,.006);
  body.box(copper,x,y+h*.46,z+.031*s,.011,h*.82,.008);
  body.box(copper,x,y+h*.651,z+.032*s,w-.028,.012,.008);
  trim.box(brass,x,y,z+.018*s,w+.017,.019,.043);
}

function roof(T,body,trim,x,y,length,tint){
  // Barrel-vaulted roof. The white edge has irregular scallops where
  // powder has slid down from the crown of the roof.
  const lid=new T.Shape();
  lid.moveTo(-.287,0);lid.lineTo(.287,0);lid.lineTo(.287,.037);
  lid.quadraticCurveTo(0,.180,-.287,.037);lid.closePath();
  body.stamp(tint,x,y,0,lid,length,[0,halfPi,0]);
  const cap=new T.Shape();
  cap.moveTo(-.268,.040);cap.quadraticCurveTo(0,.168,.268,.040);
  cap.lineTo(.284,.070);cap.quadraticCurveTo(0,.224,-.284,.070);cap.closePath();
  body.stamp(snow,x,y,0,cap,length-.012,[0,halfPi,0]);
  for(const s of [-1,1]){
    trim.box(gold,x,y+.01,s*.285,length+.012,.019,.013);
    for(let j=0;j<length*14;j++){
      const f=(j+.5)/Math.ceil(length*14);
      body.bead(snow,x+length*(f-.5),y+.069,.263*s,
        .034+.016*Math.abs(Math.cos(4*j)),.023+.012*Math.sin(j*2.3+s),.032);
    }
  }
}

function crest(T,trim,x,y,z,r){
  const star=new T.Shape();
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8,k=r*(i%2?.36:i%4?.72:1);
    star[i?'lineTo':'moveTo'](Math.cos(a)*k,Math.sin(a)*k);
  }
  star.closePath();trim.stamp(gold,x,y,z,star,.008);
}

function runningBoard(body,trim,x,y,length,color){
  body.box(iron,x,y-.055,0,length-.13,.106,.31);
  body.box(soot,x,y-.007,0,length+.008,.058,.50);
  body.box(color,x,y+.018,0,length,.049,.49);
  for(const s of [-1,1]){
    trim.box(brass,x,y+.026,s*.25,length+.004,.014,.021);
    body.box(berry,x+s*(length/2-.015),y-.016,0,.057,.108,.482);
    for(const sign of [-1,1]){
      trim.disc(copper,x+s*(length/2+.028),y-.017,sign*.165,.031,.039,along,10);
      body.disc(soot,x+s*(length/2+.055),y-.017,sign*.165,.046,.019,along,12);
    }
  }
}

function makeEngine(T,k,car){
  const b=k.part(),t=k.part(),light=k.part();
  runningBoard(b,t,-.015,.30,1.172,red);
  // Firebox and the brass-banded bottle-green boiler.
  b.turn(pine,0,.513,0,[[0,-.243],[.151,-.243],[.186,-.183],[.175,.36],[0,.36]],along,32);
  b.turn(soot,0,.513,0,[[0,.338],[.181,.338],[.181,.484],[.152,.516],[0,.516]],along,32);
  for(const x of [-.15,.07,.297,.465]){
    t.disc(brass,x,.513,0,.189-x*.011,.029,along,32);
    t.disc(gold,x+.008,.513,0,.191-x*.011,.008,along,32);
  }
  for(const s of [-1,1]){
    t.disc(gold,.10,.488,s*.197,.011,.596,along,8);
    for(const x of [-.153,.064,.372])t.disc(copper,x,.488,s*.179,.015,.045,axle,8);
    b.disc(berry,.281,.185,s*.212,.057,.186,along);
    for(const x of [.204,.36])t.disc(brass,x,.185,s*.212,.062,.017,along);
  }
  // Bell, steam dome and the flared rim of the smoke stack.
  t.turn(brass,-.068,.664,0,[[.083,0],[.09,.032],[.069,.044],[.069,.114],[.052,.14],[0,.15]]);
  t.bead(gold,-.068,.818,0,.025,.01,.025);
  t.turn(gold,.144,.68,0,[[.064,0],[.052,.017],[.035,.081],[.019,.092],[0,.094]]);
  b.wire(berry,.011,[[.075,.67,0],[.09,.798,0],[.143,.813,0],[.203,.798,0],[.215,.67,0]]);
  b.turn(soot,.376,.657,0,[[.094,0],[.094,.039],[.067,.068],[.063,.168],
    [.113,.252],[.110,.294],[.083,.299],[.073,.25],[.044,.161],[0,.151]]);
  for(const [r,h] of [[.093,.044],[.077,.172],[.115,.275],[.113,.305]])
    t.ring(gold,.376,.657+h,0,r,.013,axle);
  car.userData.chimney=new T.Vector3(.376,.973,0);
  // Smokebox door, head lamp and gold-rimmed lens.
  t.ring(brass,.518,.513,0,.153,.013,[0,halfPi,0]);
  b.disc(berry,.524,.513,0,.112,.026,along);
  t.disc(gold,.542,.513,0,.057,.027,along);
  b.box(iron,.541,.630,0,.058,.161,.086);
  b.disc(soot,.551,.700,0,.083,.111,along);
  t.ring(brass,.609,.701,0,.080,.014,[0,halfPi,0]);
  light.bead(0xffe39a,.614,.701,0,.026,.069,.069);
  car.userData.lamp=new T.Vector3(.641,.701,0);
  // Splayed pilot slats, tied to a V-shaped brass bar.
  for(let j=-4;j<=4;j++){
    const z=j*.051,x=.685-.43*Math.abs(z);
    b.wire(red,.017,[[.532,.261,z],[x-.022,.14,z],[x,.063,z]]);
  }
  t.wire(brass,.012,[[.589,.064,-.218],[.686,.064,0],[.589,.064,.218]]);
  // The cab is deep red with a snow-laden green roof and a stamped badge.
  b.box(red,-.411,.557,0,.405,.492,.438);
  b.box(berry,-.411,.416,0,.408,.140,.457);
  for(const s of [-1,1]){
    for(const x of [-.601,-.22])t.box(brass,x,.568,s*.22,.026,.46,.036);
    for(const y of [.37,.48,.777])t.box(brass,-.411,y,s*.229,.394,.015,.015);
    for(const x of [-.493,-.329])windowPane(T,b,t,light,x,.507,s*.226,.141,.246);
    t.bead(brass,-.411,.427,s*.232,.112,.049,.012);
    b.bead(fir,-.411,.427,s*.237,.093,.038,.013);
    crest(T,t,-.411,.427,s*.252,.039);
    for(const x of [-.471,-.351])t.disc(gold,x,.427,s*.251,.01,.008,axle,8);
    for(const x of [-.616,-.206]){
      t.box(brass,x,.67,s*.119,.018,.169,.122);
      light.box(0xffbc63,x+.012*Math.sign(x+.4),.67,s*.119,.015,.135,.091);
    }
  }
  roof(T,b,t,-.415,.790,.517,fir);
  b.attach(car,'Locomotive • enamel');
  t.attach(car,'Locomotive • brasswork',k.foil);
  light.attach(car,'Headlamp and firebox light',k.glass);
}

function makeTender(T,k,car){
  const b=k.part(),t=k.part();
  runningBoard(b,t,0,.208,.732,fir);
  b.box(pine,0,.337,0,.68,.223,.447);
  for(const s of [-1,1]){
    for(const y of [.275,.439])t.box(brass,0,y,.224*s,.698,.024,.036);
    for(const x of [-.325,-.166,.166,.325])t.box(brass,x,.354,.225*s,.017,.165,.021);
    b.disc(berry,0,.351,.227*s,.075,.025,axle);
    t.ring(gold,0,.351,.238*s,.073,.008);
    crest(T,t,0,.351,.246*s,.056);
  }
  // Parcel cords and two actual ribbon loops on every box.
  for(const [x,z,w,h,d,wrap,lace] of [
    [-.184,-.043,.239,.28,.234,cream,red],[.052,-.102,.211,.21,.174,red,gold],
    [.222,.066,.165,.150,.196,cream,red],[-.027,.104,.266,.168,.178,red,gold]
  ]){
    const y=.444+h;
    b.box(wrap,x,y-h*.5,z,w,h,d);b.box(wrap,x,y-.031,z,w+.015,.062,d+.015);
    t.box(lace,x,y-h*.5,z,w+.018,h+.006,.036);
    t.box(lace,x,y-h*.5,z,.035,h+.007,d+.019);
    for(const s of [-1,1])t.wire(lace,.012,[[x,y,z],[x+s*w*.255,y+.074,z+s*.024],
      [x+s*w*.346,y+.022,z],[x,y,z-.007]]);
    t.bead(lace,x,y+.013,z,.025);
  }
  b.attach(car,'Mail wagon • parcels');t.attach(car,'Mail wagon • ribbon and trim',k.foil);
}

function makeCoach(T,k,car){
  const b=k.part(),t=k.part(),light=k.part();
  runningBoard(b,t,0,.206,1.058,red);
  b.box(berry,0,.46,0,1.013,.449,.451);
  for(const s of [-1,1]){
    b.box(red,0,.346,.23*s,.972,.121,.012);
    for(const y of [.288,.405,.652])t.box(brass,0,y,.234*s,1.023,.017,.023);
    for(const x of [-.49,-.245,0,.245,.49])t.box(brass,x,.467,s*.235,.015,.364,.017);
    for(const x of [-.3675,-.1225,.1225,.3675]){
      windowPane(T,b,t,light,x,.429,s*.228,.196,.219);
      crest(T,t,x,.345,s*.241,.048);
      for(const side of [-1,1])t.box(gold,x+side*.071,.346,.244*s,.062,.008,.005);
    }
    // A pine swag with little red berry clusters at its three suspension points.
    for(const x of [-.245,.245])b.wire(pine,.022,[[x-.245,.619,.268*s],
      [x-.117,.562,.269*s],[x,.546,.269*s],[x+.117,.562,.269*s],[x+.245,.619,.268*s]]);
    for(const x of [-.475,0,.475]){
      b.bead(red,x,.606,s*.273,.036,.031,.022);
      t.bead(gold,x,.583,s*.273,.016);
    }
    b.box(fir,s*.509,.461,0,.028,.421,.187);
    t.box(brass,s*.526,.518,0,.012,.205,.159);
    light.box(0xffc976,s*.535,.518,0,.01,.177,.129);
  }
  roof(T,b,t,0,.665,1.105,fir);
  for(const x of [-.352,.352]){
    t.disc(brass,x,.824,0,.035,.077);
    b.disc(iron,x,.866,0,.060,.018);
    b.bead(snow,x,.878,0,.06,.014,.06);
  }
  b.attach(car,'Carriage • enamel and garland');t.attach(car,'Carriage • gilt panels',k.foil);
  light.attach(car,'Carriage • lanterns',k.glass);
}

function wheelSet(k,r){
  const b=k.part();
  b.disc(iron,0,0,0,.023,.405,axle,10);
  for(const s of [-1,1]){
    const z=s*.195;
    b.turn(iron,0,0,z,[[r*.74,-.021],[r*.96,-.021],[r,-.014],[r,.015],[r*.95,.021],
      [r*.74,.021],[r*.74,-.021]],axle);
    b.ring(brass,0,0,z+s*.02,r*.86,.008);
    for(let i=0;i<4;i++)b.box(red,0,0,z,r*1.57,.021,.026,[0,0,i*Math.PI/4]);
    b.disc(berry,0,0,z,r*.32,.05,axle,12);
    b.disc(gold,0,0,z+s*.029,r*.17,.014,axle,12);
    b.bead(brass,r*.45,0,z+s*.022,.018);
  }
  return b;
}

export function createToyTrain(T){
  const k=workshop(T),cars=['North Star • locomotive','Christmas mail','Carriage No. 1'].map(name=>{
    const group=new T.Group();group.name=name;return group;
  });
  const [engine,tender,coach]=cars;
  makeEngine(T,k,engine);makeTender(T,k,tender);makeCoach(T,k,coach);
  const wheels=[],sets=new Map();
  function axleAt(car,x,r){
    let wheel=sets.get(r);
    if(wheel){wheel=wheel.clone();car.add(wheel);}
    else{wheel=wheelSet(k,r).attach(car,'Spoked wheelset');sets.set(r,wheel);}
    wheel.position.set(x,r,0);wheels.push(wheel);
  }
  const radius=.148;
  axleAt(engine,-.41,radius);axleAt(engine,-.058,radius);axleAt(engine,.41,.103);
  for(const sign of [-1,1]){
    axleAt(tender,sign*.26,.10);axleAt(coach,sign*.365,.10);
  }
  // Equal crank radii keep the coupling rod parallel to the track. The
  // piston slides horizontally while the crosshead link has constant length.
  const bar=k.part(),link=k.part();
  for(const s of [-1,1]){
    bar.box(brass,-.234,0,s*.242,.356,.03,.014);
    for(const x of [-.41,-.058]){
      bar.disc(gold,x,0,s*.242,.031,.023,axle,12);
      bar.disc(iron,x,0,s*.258,.013,.013,axle,10);
    }
    link.box(gold,.136,0,s*.259,.272,.023,.014);
    link.disc(copper,.272,0,s*.259,.023,.017,axle,10);
  }
  const rod=bar.attach(engine,'Coupling rods',k.foil),arm=link.attach(engine,'Piston links',k.foil);
  function drive(distance,lit){
    for(const wheel of wheels)wheel.rotation.z=-distance/wheel.position.y;
    const angle=-distance/radius,offset=radius*.45;
    rod.position.set(offset*Math.cos(angle),radius+offset*Math.sin(angle),0);
    arm.position.set(rod.position.x-.058,rod.position.y,0);
    arm.rotation.z=Math.asin((.185-arm.position.y)/.272);
    for(const light of k.lamps)light.material.color.setScalar(.13+lit*.99);
  }
  drive(0,1);
  return {cars,drive};
}

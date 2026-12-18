// Snow lives on both sides of the paper cutouts. Draw the airborne flakes
// and the small plumes shaken loose from the pines in the same depth pass.
const vertex=/* glsl */`
  attribute vec4 grain;
  uniform float clock, drift, breeze, speed, pageWind, pixels, scale, open;
  uniform float branchTime, morning, portrait;
  uniform vec4 lamps[8];
  uniform vec3 boughs[2];
  varying vec4 ink;
  varying vec4 ellipse;
  varying vec3 profile;

  // The slow field bends a whole pocket of air. The shorter oscillation
  // makes a light flake rock from side to side as it turns edge-on.
  vec3 fall(float t,float wind,float mass) {
    float phase=grain.y*6.28318;
    float y=mod(position.y-t*(.43+.67*mass+.27*grain.w),20.)-.55;
    float x=mod(position.x+wind*(.67+.52*grain.z-.21*mass),28.)-14.;
    float eddy=1.06*t-.72*x+.61*y+.53*position.z;
    float roll=(1.5+1.45*grain.z)*t+phase;
    float sway=.28+.22*breeze+.16*(1.-mass);
    vec3 flow=vec3(sway*sin(eddy)+.13*sin(roll),.47*sway*cos(eddy)+.048*cos(roll),
                   .42*sin(.72*t+phase)+.17*cos(eddy));
    // A turning leaf only displaces air close to the book.
    float local=exp(-.028*x*x-.065*position.z*position.z-.09*y*y);
    flow.xy+=vec2(-pageWind,.58*abs(pageWind))*local;
    return vec3(x,y,position.z)+flow;
  }

  // Two separate gusts pass the left and right trees. The snow starts on
  // the actual branch, fans out in depth and sags under gravity.
  vec3 shed(float age,int side){
    float spin=grain.y*6.28318+.42*(clock-age);
    float radius=(.08+.30*age);
    return boughs[side]+vec3(age*(.69+.79*grain.z)+radius*cos(spin+age*2.3),
      age*(.38-.46*grain.x)-(.36+.26*grain.x)*age*age+radius*sin(spin+age*1.73),
      .14+age*(grain.w-.22));
  }

  void main(){
    float mass=grain.x*grain.x;
    float visibility;
    vec3 p,previous;
    const float shutter=.028;
    bool powder=position.z>20.;
    bool mist=powder && fract(8.27*grain.x+4.71*grain.w)<.24;
    if(powder){
      int side=int(position.x);
      float age=branchTime-2.56-.97*position.x-.79*grain.w;
      visibility=open*smoothstep(0.,.22,age)*(1.-smoothstep(.62,2.,age));
      age=clamp(age,0.,2.);
      p=shed(age,side);
      previous=shed(age-shutter,side);
      mass*=.28;
    }else{
      p=fall(clock,drift,mass);
      previous=fall(clock-shutter,drift-shutter*speed,mass);
      visibility=(1.-smoothstep(11.8,13.9,abs(p.x)))*(1.-smoothstep(17.,18.9,p.y));
    }
    visibility*=smoothstep(-.35,.30,p.y);
    vec4 eye=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*eye;
    float distanceToEye=max(.2,-eye.z);
    float focus=-(modelViewMatrix*vec4(0.,1.52,0.,1.)).z;
    float front=smoothstep(2.1,11.,focus-distanceToEye);
    float farSnow=smoothstep(1.2,10.,distanceToEye-focus);
    visibility*=smoothstep(3.,6.8,distanceToEye);
    // In portrait the camera sees a much taller column. Thin the column
    // progressively towards the sky, keeping a few close, bright flakes.
    float sky=smoothstep(.04,.71,gl_Position.y/distanceToEye);
    visibility*=1.-portrait*sky*(.19+.81*(1.-smoothstep(.35,.66,grain.w)));

    // Project the distance travelled during one short exposure. Thumb-sized
    // blurred flakes nearest the lens have no hard outline or repeated motif.
    vec3 travel=mat3(modelViewMatrix)*(p-previous);
    float ppw=pixels*.5*projectionMatrix[1][1]/distanceToEye;
    vec2 motion=(travel.xy+eye.xy*travel.z/distanceToEye)*ppw;
    float streak=min(6.*scale,length(motion));
    float turn=clock*(1.25+grain.z*1.85)+grain.y*35.;
    float flutter=sin(turn);
    vec2 axis=normalize(motion+vec2(.001,-.002));
    float defocus=front*front*(.42+mass*.68);
    float diameter=ppw*(.039+.124*mass)*(.88+.12*flutter);
    if(mist)diameter=ppw*(.42+.58*grain.z);
    float width=max(2.15*scale,diameter)+scale*(1.1*farSnow+(31.-11.*portrait)*defocus);
    float lengthPx=width+streak*(.88-.54*front);
    gl_PointSize=min(72.*scale,1.18*lengthPx);
    ellipse=vec4(axis,gl_PointSize/lengthPx,gl_PointSize/width);
    profile=vec3(front,flutter,cos(turn));

    // Look up the lit windows and lantern glass in the same space as the
    // falling snow. No golden screen overlay when a spread is folded away.
    float warmth=0.;
    for(int i=0;i<8;i++){
      vec3 d=p-lamps[i].xyz;
      warmth=max(warmth,lamps[i].w*exp(-.52*dot(d,d)));
    }
    warmth=clamp(warmth+.18*morning,0.,1.);
    float beam=.5+.5*sin(.67*p.x-.35*p.y+.61*p.z-.36*clock);
    float scatter=.58+.31*beam+.11*flutter;
    vec3 ice=mix(vec3(.51,.72,.97),vec3(.98,1.,1.),scatter);
    vec3 tint=mix(ice,vec3(1.,.67,.29),warmth);
    float coverage=(.48+.52*grain.z+.20*mass)*scatter+.40*warmth;
    coverage*=1.-.33*farSnow;
    coverage*=mix(1.,.19+.18*mass,front);
    if(mist)coverage*=.094;
    ink=vec4(tint,min(.98,coverage)*visibility);
  }
`;

const fragment=/* glsl */`
  varying vec4 ink;
  varying vec4 ellipse;
  varying vec3 profile;
  void main(){
    vec2 coord=vec2(gl_PointCoord.x-.5,.5-gl_PointCoord.y)*2.;
    vec2 axis=ellipse.xy;
    vec2 p=vec2(dot(coord,axis),dot(coord,vec2(-axis.y,axis.x)))*ellipse.zw;
    // A crumbling, tumbling edge in focus, a smooth circle of confusion
    // in the foreground. The falloff goes to zero within the point square.
    float blur=profile.x;
    p.y+=(1.-blur)*(.16*profile.y*p.x+.12*profile.z*(p.x*p.x-.25));
    float r=dot(p,p);
    float body=exp(-2.75*r)*(1.-smoothstep(.43,1.15,r));
    float veil=exp(-2.05*r)*(1.-smoothstep(.24,1.12,r));
    float a=ink.a*mix(body,veil,blur);
    if(a<.003)discard;
    gl_FragColor=vec4(ink.rgb,a);
    #include <colorspace_fragment>
  }
`;

function sources(T,cards){
  const lights=[];
  const add=(card,x,y,power)=>{
    const offset=new T.Vector3(x*card.width,y*card.height,.18);
    lights.push({card,offset,power});
  };
  for(const card of cards){
    switch(card.name){
      case 'cottage': add(card,-.266,.244,1);add(card,.295,.242,1);break;
      case 'ribbonTree': case 'festivalTree': add(card,0,.58,1.24);break;
      case 'market': case 'workshop': add(card,0,.52,1.25);break;
      case 'cocoa': case 'ginger': case 'chalet': add(card,0,.45,.94);break;
    }
  }
  const trees=cards.filter(c=>c.name==='fir'||c.name==='spruce').sort((a,b)=>b.height-a.height);
  const branches=[-1,1].map(side=>{
    const card=trees.find(tree=>tree.x*side>0);
    return {card,offset:new T.Vector3(.105*card.width,.76*card.height,.11)};
  });
  return {lights,branches};
}

export function createSnowfall(T,root,chapters,random){
  const spreads=chapters.map(cards=>sources(T,cards));
  const bulbs=[];
  root.traverse(node=>{if(node.isPointLight)bulbs.push(node);});
  const geometry=new T.BufferGeometry(),points=[],grains=[];
  // Fill a tall volume so portrait views still see snow above the book.
  for(const [count,start,depth] of [[1490,-11,9],[852,-2,6.5],[292,4.5,7.5]]){
    for(let n=0;n<count;n++){
      points.push(random()*28,random()*20,start+random()*depth);
      grains.push(random(),random(),random(),random());
    }
  }
  // The two extra sources store a branch index in x and a z flag outside
  // the snowfall volume. The shader places them after the paper is posed.
  for(let i=0;i<128;i++){
    points.push(i%2,0,21);
    grains.push(random(),random(),random(),random());
  }
  geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geometry.setAttribute('grain',new T.Float32BufferAttribute(grains,4));
  const u={
    clock:{value:0},drift:{value:0},breeze:{value:0},speed:{value:0},pageWind:{value:0},
    branchTime:{value:0},pixels:{value:1},scale:{value:1},portrait:{value:0},open:{value:0},morning:{value:0},
    lamps:{value:Array.from({length:8},()=>new T.Vector4(0,0,0,0))},
    boughs:{value:[new T.Vector3(),new T.Vector3()]}
  };
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,toneMapped:false,
    uniforms:u,vertexShader:vertex,fragmentShader:fragment});
  const flakes=new T.Points(geometry,mat);
  flakes.name='Drifting snow and windblown pine boughs';
  flakes.frustumCulled=false;flakes.renderOrder=5;
  const point=new T.Vector3();
  // Read the final world matrices, including the swinging door spill and
  // the moving locomotive. Hidden carriages can retain their last intensity.
  let spread=spreads[0],illumination=0;
  flakes.onBeforeRender=()=>{
    const lamps=u.lamps.value;
    let n=0;
    if(u.open.value>0){
      for(const {card,offset,power} of spread.lights){
        if(n>=lamps.length)break;
        point.copy(offset).applyMatrix4(card.pose.matrixWorld);
        lamps[n++].copy(point).setW(power*illumination*u.open.value);
      }
      for(const bulb of bulbs){
        if(bulb.intensity<=0||n>=lamps.length)continue;
        let parent=bulb;
        while(parent && parent.visible)parent=parent.parent;
        if(parent)continue;
        point.setFromMatrixPosition(bulb.matrixWorld);
        lamps[n++].copy(point).setW(Math.min(1.56,1.85*bulb.intensity)*u.open.value);
      }
      spread.branches.forEach(({card,offset},i)=>{
        u.boughs.value[i].copy(offset).applyMatrix4(card.pose.matrixWorld);
      });
    }
    for(;n<lamps.length;n++)lamps[n].w=0;
  };
  return {flakes,
    resize(h,dpr){
      const portrait=Math.max(1,Math.min(2.4,1.16*h/window.innerWidth));
      u.portrait.value=T.MathUtils.smoothstep(h/window.innerWidth,.97,1.86);
      u.pixels.value=Math.min(h,1000)*dpr*portrait;
      u.scale.value=dpr*Math.max(.72,Math.min(1.3,h/800));
    },
    update(t,localTime,position,dt,gust,turn,opening,active){
      const chapter=Math.round(position);
      spread=spreads[chapter];
      illumination=active;
      const open=T.MathUtils.smoothstep((1-Math.abs(chapter-position))*opening,.63,.98);
      u.open.value=open;
      u.clock.value=t;
      u.branchTime.value=localTime%11.4;
      u.breeze.value+=(gust-u.breeze.value)*(1-Math.exp(-dt*3.6));
      u.speed.value=.14+.17*Math.sin(t*.62)+1.08*u.breeze.value;
      u.drift.value+=dt*u.speed.value;
      u.pageWind.value+=(T.MathUtils.clamp(turn,-1,1)-u.pageWind.value)*(1-Math.exp(-dt*4.1));
      u.morning.value=Math.max(0,position-3)*open;
    }
  };
}

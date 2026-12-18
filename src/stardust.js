import { winterBreeze } from './winter-air.js';

// The flying lights follow the open spread in three dimensions. Negative z
// puts a turn of the trail behind the cutouts, positive z brings it back out.
// Each spread has two alternating flights with a short pause between them.
const flights=[
  [
    // Out of the lamp, around the ribbon fir and on to the attic window.
    [[-2.04,1.52,.68],[-2.99,1.02,1.06],[-4.24,1.45,.04],[-3,1.86,-.7],[-1.88,2.14,.23],[-2.88,2.52,.85],[-3.63,2.92,.16],[-2.88,3.42,-.23],[-1.41,3.17,-.74],[.15,2.26,-.33]],
    // Across the porch and above the snow-capped roof.
    [[2.6,1.19,.16],[3.22,1.9,.13],[3.84,2.25,-.71],[3.16,3.09,-1.32],[1.47,3.84,-.47],[.29,3.47,-.17],[-.54,2.68,.11],[-1.67,2.31,.6],[-2.04,1.52,.68]]
  ],[
    // A rising arpeggio from the bell to the hanging stars.
    [[-1.87,1.13,.63],[-2.46,1.71,.21],[-3.91,2.48,-.61],[-3.64,3.61,-1.82],[-2.32,3.93,-1.93],[-.12,3.4,-1.02],[1.88,3.89,-1.8],[3.21,3.65,-1.73],[3.72,2.42,-.47],[3.47,1.25,.26]],
    [[3.78,1.1,.25],[4.32,1.88,.26],[3.31,2.27,-.05],[2.12,2.53,-.48],[.93,3.57,-1.26],[-.41,2.85,-.52],[-1.8,1.86,.18],[-3.13,2.61,-.12],[-4.2,1.43,.28]]
  ],[
    // A reflection skims the water, slips under the arch and climbs
    // through the antlers. The second pass returns via the snowy bank.
      [[-3.51,.24,3],[-2.58,.48,1.96],[-2.24,.31,.76],[-2.68,.68,-.52],[-3.52,1.3,-.04],[-2.82,2.45,.37],[-1.38,3.26,.16],[-.79,3.52,-.4],[.62,3.66,-1.22],[2.71,3.58,-2.65]],
    [[2.84,1.29,-.74],[3.52,1.86,.22],[3.61,2.47,-.44],[2.51,2.57,-.76],[1.07,1.4,-.18],[.45,.92,1.01],[-.67,1.16,1.64],[-2.3,1.5,1.33],[-3.29,.85,2.4],[-3.51,.24,3]]
  ],[
    // The brass wheel winds up a loop and sends it to the rocking horse.
    [[2.68,.9,.8],[3.24,1.13,.87],[3.24,1.86,.64],[2.56,1.91,.27],[2.2,1.33,.42],[2.73,1.08,1.02],[3.21,1.81,1.15],[2.32,2.49,.6],[.76,1.95,.21],[-.9,1.99,.93],[-2.05,1.28,1.56]],
    [[-3.8,1.18,.14],[-3.12,2.02,.07],[-2.33,1.56,.61],[-2.12,.89,-.17],[-2.95,1.78,-.83],[-1.44,2.47,-.62],[.14,3.24,-.28],[1.39,3.62,-1.24],[2.56,2.57,-.93],[2.69,1,.67]]
  ]
];

// Pockets of drifting gold dust near lit windows, ornaments and lamps.
// Each tuple is centre x/y/z, horizontal spread, height and fraction of ice blue.
const pockets=[
  [[-2.95,2,.23,1.58,2.95,0],[1.49,2.12,.2,2.65,2.95,0],[-1.36,3.5,-2.1,2.69,1.41,.12]],
  [[-3.09,2.33,-.25,1.66,2.6,0],[.41,3.54,-1.38,3.67,1.45,0],[2.79,1.88,.52,1.93,2.27,0]],
  [[-2.79,1.02,1.77,1.29,1.49,.96],[-.91,2.86,-.13,1.9,2.26,.32],[2.93,1.99,-.14,1.66,2.75,.19]],
  [[-2.91,1.68,.75,1.44,1.84,0],[.35,3.2,-.9,2.26,1.91,0],[2.49,1.78,.96,1.58,1.85,0]],
  [[-2.31,1.93,-.31,1.71,2.67,0],[.73,3.22,-.31,1.73,2.71,0],[2.46,1.63,.33,1.88,2.25,0]]
];

function makeCloud(T,root){
  const geometry=new T.BufferGeometry();
  // 208 motes + 30 diffuse halos + 204 trailing grains + 51 secondary
  // grains + the leading star's halo all share one draw call.
  const capacity=512;
  const positions=new T.BufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage);
  const style=new T.BufferAttribute(new Float32Array(capacity*4),4).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('position',positions);
  geometry.setAttribute('spark',style);
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending,
    uniforms:{drawing:{value:new T.Vector2()},strength:{value:0}},
    vertexShader:`
      uniform vec2 drawing;
      attribute vec4 spark;
      varying vec3 detail;
      void main(){
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        float scale=drawing.y*.5*projectionMatrix[1][1]/max(.01,gl_Position.w);
        // Preserve the small cores when the entire book fits a phone screen.
        float portrait=clamp(1.1-drawing.x/drawing.y,0.,.62);
        gl_PointSize=max(2.2,scale*spark.x*(1.+.68*portrait));
        detail=spark.yzw;
      }`,
    fragmentShader:`
      uniform float strength;
      varying vec3 detail;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        float r=dot(p,p);
        if(r>=1.)discard;
        float halo=exp(-4.5*r)*(1.-r);
        float grain=exp(-12.*r);
        if(detail.z>-.5){
          float a=detail.z;
          vec2 q=abs(mat2(cos(a),-sin(a),sin(a),cos(a))*p);
          q.x*=1.18;
          float along=max(q.x,q.y);
          float edge=.023+.093*exp(-6.*along);
          float d=min(q.x,q.y),aa=max(.008,fwidth(d)*.6);
          float ray=(1.-smoothstep(edge-aa,edge+aa,d))*(1.-smoothstep(.13,.94,along));
          grain=max(exp(-r*44.),ray);
        }
        vec3 glow=mix(vec3(1.,.145,.003),vec3(.04,.48,1.),detail.y);
        vec3 center=mix(vec3(1.,.76,.28),vec3(.47,.98,1.),detail.y);
        vec3 ink=mix(glow,center,grain);
        gl_FragColor=vec4(ink,detail.x*strength*max(grain,.31*halo));
        #include <colorspace_fragment>
      }`
  });
  const cloud=new T.Points(geometry,material);
  cloud.name='Winter stardust';
  cloud.visible=false;cloud.frustumCulled=false;cloud.renderOrder=6;
  cloud.onBeforeRender=renderer=>renderer.getDrawingBufferSize(material.uniforms.drawing.value);
  root.add(cloud);
  let n=0;
  function emit(x,y,z,size,brightness,ice=0,angle=-1){
    if(brightness<.012)return;
    positions.setXYZ(n,x,y,z);
    style.setXYZW(n++,size,brightness,ice,angle);
  }
  function draw(strength){
    cloud.visible=n>0&&strength>.005;
    if(cloud.visible){
      material.uniforms.strength.value=strength;
      geometry.setDrawRange(0,n);
      positions.needsUpdate=style.needsUpdate=true;
    }
    n=0;
  }
  return {emit,draw};
}

export function createStardust(T,root){
  const {emit,draw}=makeCloud(T,root);
  const {sin,cos,PI}=Math,smooth=T.MathUtils.smoothstep;
  // Equal arc length samples keep the head at a steady speed through bends.
  const paths=flights.map(pair=>pair.map(knots=>{
    const curve=new T.CatmullRomCurve3(knots.map(p=>new T.Vector3(...p)));
    return curve.getSpacedPoints(256);
  }));
  const p=new T.Vector3();
  // Independent phases keep the drifting specks from marching in rows.
  let seed=22824;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  const grains=Array.from({length:208},()=>{
    return {a:random()*2*PI,x:2*random()-1,z:2*random()-1,offset:random(),speed:.057+.124*random()};
  });
  function drift(ch,t){
    const gust=winterBreeze(t);
    for(let i=0;i<grains.length;i++){
      const {a,x,z,offset,speed}=grains[i];
      const [cx,cy,cz,w,h,ice]=pockets[ch][i%3];
      const u=(offset+t*speed)%1;
      const flicker=.5+.5*sin(t*(1.71+speed*6)+a*3.44);
      const flare=flicker**6;
      const bloom=i%7===0;
      const px=cx+x*w*(.8+.15*cos(a))+.17*sin(a+t*1.2)+u*gust*.45;
      const py=cy+h*(u-.5)+.078*sin(t+a);
      const pz=cz+.64*z+.23*cos(t*.91+a);
      const intensity=sin(PI*u)**.76*(.14+.51*flicker+.37*flare);
      const size=bloom ? .13+.36*flare : .075+.122*flicker;
      emit(px,py,pz,size,intensity,ice,bloom ? .39+.28*sin(t+a) : -1);
      if(bloom)emit(px,py,pz,.69,.21*intensity*flare,ice);
    }
  }
  function flight(ch,t){
    const period=6.75,leg=Math.floor(t/period),clock=t%period;
    const path=paths[ch][leg%2];
    const span=ch===1?5.07:4.76;
    for(let i=0;i<204;i++){
      const age=(i/204)**1.28;
      const u=(clock-age*1.76)/span;
      if(u<0||u>=1)continue;
      const d=u*256,index=Math.floor(d);
      p.lerpVectors(path[index],path[index+1],d-index);
      const seed=i*2.39996;
      const wind=age*(.12+.28*age)*(.67+.5*cos(seed*5));
      const x=p.x+wind*sin(seed+t*1.3);
      const y=p.y+wind*cos(seed+t*1.3)-.27*age*age;
      const z=p.z+wind*sin(seed*3.42);
      const ice=ch===2?(leg%2?smooth(u,.15,.89):1-smooth(u,.23,.8)):0;
      const alpha=smooth(u,0,.048)*(1-smooth(u,.92,1));
      const flicker=.5+.5*cos(t*6.5-seed*4.62);
      const star=i%21===0;
      const brightness=alpha*(1-age)**.83;
      const size=i===0 ? .71 : star ? .21+.19*flicker : .056+.096*flicker;
      emit(x,y,z,size,brightness*(star?1:.16+.72*flicker),ice,star ? .33+.28*sin(t*2+seed) : -1);
      if(i===0)emit(x,y,z,1.12,.37*brightness,ice);
      // A finer strand curls around the leading trail, loosening as it fades.
      if(i%4===0){
        const angle=u*PI*6.5+.78;
        const radius=.26*sin(PI*u)+.08;
        emit(x+radius*.56*cos(angle),y+radius*sin(angle),z+radius*cos(angle),
          i===0 ? .38 : .10+.06*flicker,brightness*.7,ice,i===0 ? .66 : -1);
      }
    }
  }
  return (chapter,time,on,open,reduced)=>{
    const power=smooth(open,.94,.998)*smooth(on,.025,.72);
    if(reduced||power<.005){draw(0);return;}
    drift(chapter,time);
    if(chapter<paths.length)flight(chapter,time);
    draw(power);
  };
}

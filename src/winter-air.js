import { createSnowfall } from './snowfall.js';

const clamp01 = v => Math.max(0, Math.min(1, v));
function smooth(a,b,v) {
  const f = clamp01((v-a)/(b-a));
  return f*f*(3-2*f);
}

// The smoke, tree branches and powder respond to the same passing gust.
export function winterBreeze(t) {
  const phase=t%11.4;
  return smooth(1.85,3.65,phase)*(1-smooth(3.85,6.35,phase));
}

export function createWinterAir(T,book,root,chapters) {
  const group=new T.Group();group.name='Falling snow and page-turn powder';
  let seed=14111;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const snow=createSnowfall(T,root,chapters,random);
  group.add(snow.flakes);
  const slots=112, dust=new Float32Array(slots*3), velocity=new Float32Array(slots*3), ages=new Float32Array(slots);
  const opacity=new Float32Array(slots),grainSize=new Float32Array(slots);
  const wakeGeo=new T.BufferGeometry();
  for(const [key,data,n] of [['position',dust,3],['lifeOpacity',opacity,1],['grainSize',grainSize,1]])
    wakeGeo.setAttribute(key,new T.BufferAttribute(data,n).setUsage(T.DynamicDrawUsage));
  const wakeMat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{pixelScale:{value:940}},
    vertexShader:`attribute float lifeOpacity; attribute float grainSize;
      uniform float pixelScale; varying float vOpacity;
      void main(){vOpacity=lifeOpacity;vec4 eye=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*eye;gl_PointSize=clamp(grainSize*pixelScale/max(.1,-eye.z),1.,9.);}`,
    fragmentShader:`varying float vOpacity;
      void main(){float r=length(gl_PointCoord-.5)*2.;float a=(1.-smoothstep(.18,1.,r))*vOpacity;
      if(a<.012)discard;gl_FragColor=vec4(.83,.90,1.,a);
      #include <colorspace_fragment>
      }`
  });
  const wake=new T.Points(wakeGeo,wakeMat);wake.frustumCulled=false;wake.renderOrder=7;group.add(wake);
  let cursor=0, prev=0, accumulated=0;
  function spawn(position,speed) {
    const n=Math.floor(position);
    if(position-n<.035 || position-n>.965 || n>=4)return;
    const x=5.10+random()*.80,z=(random()-.5)*5.8, point=book.surface(x,z,n,position);
    const k=cursor++%slots,j=k*3,s=Math.sign(speed);
    const lift=.045+.12*random();
    dust[j]=point.x-Math.sin(point.angle)*lift;
    dust[j+1]=point.y+Math.cos(point.angle)*lift;
    dust[j+2]=point.z;
    const strength=Math.min(3,Math.abs(speed))*.50;
    velocity[j]=-s*(.3+random())*strength+.16; velocity[j+1]=.40+random()*.72;
    velocity[j+2]=(random()-.5)*.7;ages[k]=.60+random()*.42;grainSize[k]=.026+random()*.043;
  }
  return {group,resize(h,dpr){
    wakeMat.uniforms.pixelScale.value=h*dpr*1.45;
    snow.resize(h,dpr);
  },
    update(t,localTime,position,dt,motion,opening,illumination){
      const speed=dt>.0001?(position-prev)/dt:0;
      const gust=winterBreeze(localTime), step=motion?dt:0;
      snow.update(t,localTime,position,step,gust,speed,opening,illumination);
      const delta=Math.abs(position-prev);
      if(motion&&delta<.48&&Math.abs(speed)>.56){
        accumulated+=Math.min(.14,delta)*83;
        while(accumulated>=1){spawn(position,speed);accumulated--;}
      }else accumulated=0;
      prev=position;
      let visible=false;
      for(let k=0;k<slots;k++){
        ages[k]=motion?Math.max(0,ages[k]-step):0;
        opacity[k]=smooth(0,.48,ages[k])*.71;
        if(ages[k]<=0)continue;
        visible=true;const j=k*3;
        velocity[j+1]-=1.52*step;velocity[j]+=.19*step;
        dust[j]+=velocity[j]*step;dust[j+1]+=velocity[j+1]*step;dust[j+2]+=velocity[j+2]*step;
      }
      wake.visible=visible;
      if(visible)for(const attr of Object.values(wakeGeo.attributes))attr.needsUpdate=true;
    }};
}

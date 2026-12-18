import { installEveMarket } from './eve-market-motion.js';
import { installForestWorkshop } from './forest-workshop-motion.js';
import { installFoxRun } from './fox-run.js';
import { installWinterBirds } from './winter-birds.js';

// A single spark winds up the boughs. The tree itself hides the back of the
// spiral, so the trail still wraps around the branches when the view turns.
function treeSpark(T,tree) {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=64;
  const ctx=canvas.getContext('2d'),glow=ctx.createRadialGradient(32,32,0,32,32,32);
  for(const [r,a] of [[0,1],[.16,.92],[.32,.26],[.62,.06],[1,0]])
    glow.addColorStop(r,'rgba(255,255,255,'+a+')');
  ctx.fillStyle=glow;ctx.fillRect(0,0,64,64);
  ctx.beginPath();
  for(let j=0;j<8;j++){
    const a=j*Math.PI/4,r=j%2?4:30;
    ctx.lineTo(32+Math.cos(a)*r,32+Math.sin(a)*r);
  }
  ctx.fillStyle='rgba(255,255,255,.78)';ctx.fill();
  const count=112,geom=new T.BufferGeometry();
  const xyz=new T.BufferAttribute(new Float32Array(3*count),3).setUsage(T.DynamicDrawUsage);
  const rgba=new T.BufferAttribute(new Float32Array(4*count),4).setUsage(T.DynamicDrawUsage);
  geom.setAttribute('position',xyz);geom.setAttribute('color',rgba);
  const sparks=new T.Points(geom,new T.PointsMaterial({
    map:new T.CanvasTexture(canvas),size:.34,vertexColors:true,transparent:true,
    depthWrite:false,toneMapped:false,blending:T.AdditiveBlending
  }));
  sparks.name='A spark for the treetop';sparks.frustumCulled=false;
  tree.pose.add(sparks);
  let start=0,lastOn=0;
  const smooth=T.MathUtils.smoothstep;
  return (time,on,reduced,open)=>{
    if(time===0||on>lastOn&&lastOn<.12)start=time;
    lastOn=on;
    // Give the star and the light from the presents a few quiet seconds
    // between ascents. Relighting still starts the first ascent immediately.
    const t=(time-start-.42)%9.8;
    sparks.visible=!reduced&&open>.94&&t>=0&&t<5.4&&on>.1;
    if(!sparks.visible)return 0;
    const strength=on*smooth(open,.94,1)*(time-start<9.8?1:.84);
    for(let i=0;i<count;i++){
      const age=(i/(count-1))**1.35,step=t-1.33*age;
      const u=Math.max(0,Math.min(1,step/4)),a=2.9-u*5.6*Math.PI;
      const r=(1-u)*(1.87+.16*Math.sin(u*Math.PI)),drift=age*(.24+.12*u);
      xyz.setXYZ(i,Math.cos(a)*r+drift*Math.sin(i*8.32)-.035*u,
        tree.height*(.13+.744*u)+drift*Math.cos(i*4.31)-age*age*.21,
        .24+.78*r*Math.sin(a)+drift*Math.sin(i*5.3));
      const pulse=.55+.45*Math.sin(i*7.89+time*8.2);
      const alpha=(i<3?.95:.18+.67*pulse)*(1-age)*smooth(step,0,.15)*(1-smooth(step,3.95,4.06));
      rgba.setXYZW(i,1,.49+.39*pulse,.15+.24*pulse,alpha*strength);
    }
    xyz.needsUpdate=rgba.needsUpdate=true;
    return strength*smooth(t,3.76,4.02)*(1-smooth(t,4.02,5.32));
  };
}

// Register the mechanical parts before the scene binds each material to a printed leaf.
export function installStoryMotion(T,stage) {
  installEveMarket(T,stage);
  installFoxRun(T,stage);
  installWinterBirds(T,stage);
  installForestWorkshop(T,stage);

  const tree=stage.chapters[4].find(item=>item.name==='festivalTree');
  const sparkle=treeSpark(T,tree);
  const lights=tree.pose.children.filter(node=>node.userData.paperGlow);
  // Coordinates follow the painted wire from the star down to the bottom bough.
  const bulbs=[
    [267,105], [282,283],[248,309],[231,325],[210,339],[245,365],[290,376],
    [344,392],[369,402],[348,416],[304,431],[248,442],[202,451],[156,457],
    [120,478],[164,489],[220,504],[288,523],[345,533],[418,541],[373,552],
    [297,567],[227,574],[138,592],[206,603],[333,618],[453,629],
  ];
  const palette=[0xffe8b2,0xffd288,0xffe3a6];
  // The diffuse spill reaches the wrapping paper only after the lower boughs light up.
  const candle=new T.PointLight(0xffbe74,0,5.6,2);
  candle.position.set(-.20,1.28,.98);tree.pose.add(candle);
  const smooth=T.MathUtils.smoothstep;
  lights.forEach((bulb,i)=>{
    const [px,py]=bulbs[i],x=px/548-.5;
    bulb.position.set(x*tree.width,(1-py/832)*tree.height,.037-Math.max(0,Math.abs(x)-.23)*.64);
    bulb.scale.setScalar(i===0?.81:.18+(i%3)*.015);
    bulb.material.color.setHex(palette[i%3]);
  });
  stage.effects[4].push((time,on,reduced,open)=>{
    const crown=sparkle(time,on,reduced,open);
    lights[0].scale.setScalar(.81+.62*crown);
    const phase=1-Math.pow(1-on,.30);
    lights.forEach((bulb,i)=>{
      const delay=i/lights.length*.67;
      const lit=smooth(phase,delay,delay+.13);
      const shimmer=.95+.05*Math.sin(1.45*time+i*1.71);
      bulb.material.opacity=(i===0?.17:.08)+.80*lit*shimmer;
    });
    candle.intensity=.15+3.6*smooth(phase,.61,.87);
  });
}

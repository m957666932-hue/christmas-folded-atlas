// A paper trout breaks the surface downstream of the bridge. Its foot stays attached
// to the river's page; the two rings sit at the take-off and landing points.
export function installRiverJump(T,fish,effects,relief,bridge,register){
  const start={x:fish.x,z:fish.z},end={x:-3.09,z:2.38};
  const base=relief.height(start.x,start.z,2),anchor=fish.hinge;
  // Follow the painted river's centreline, leaving the banks draggable.
  const river=new T.PlaneGeometry(1,1,1,26);
  const pos=river.attributes.position;
  for(let i=0;i<pos.count;i++){
    const z=1.42+pos.getY(i)*3.63, d=z-.83;
    const x=-2.33-.72*d+.54*Math.sin(d*1.35)+pos.getX(i)*1.13;
    pos.setXYZ(i,x-start.x,relief.height(x,z,2)-base+.024,z-start.z);
  }
  const water=new T.Mesh(river,new T.MeshBasicMaterial({visible:false,side:T.DoubleSide}));
  water.name='Trout stream';anchor.add(water);
  let called=-Infinity;
  const call=register(2,water,(time,reduced)=>{
    called=reduced&&called===time?-Infinity:time;
    return 74;
  });
  register(2,bridge.face,call);
  const ripples=[];
  const ring=new T.RingGeometry(.93,1,55);
  for(let i=0;i<4;i++){
    const water=new T.MeshBasicMaterial({color:0xc4dcd8,transparent:true,depthWrite:false,side:T.DoubleSide});
    const line=new T.Mesh(ring,water);line.rotation.x=-Math.PI/2;anchor.add(line);ripples.push(line);
  }
  const rain=new T.PlaneGeometry(.031,.058),drops=[];
  for(let i=0;i<26;i++){
    const drop=new T.Mesh(rain,new T.MeshBasicMaterial({color:i%3?0xb9e2eb:0xfff7da,side:T.DoubleSide}));
    anchor.add(drop);drops.push(drop);
  }
  const sheet=new T.PlaneGeometry(1,1,16,4).translate(0,.5,0),pts=sheet.attributes.position;
  const source=pts.array.slice();fish.face.geometry=sheet;
  effects.push((time,on,reduced,open)=>{
    if(time<called||open<.94)called=-Infinity;
    const invited=Number.isFinite(called);
    const phase=invited?(reduced?1.39:(time-called+.76)%8.7):time%8.7;
    const big=invited&&time-called<3.7, duration=big?1.27:1.12;
    const t=(phase-.78)/duration,progress=Math.min(1,Math.max(0,t));
    const show=open>.99&&(!reduced||invited);
    const rise=4*progress*(1-progress);
    const x=start.x+(end.x-start.x)*progress,z=start.z+(end.z-start.z)*progress;
    fish.pose.visible=show&&t>0&&t<1;
    if(fish.pose.visible){
      fish.pose.position.set(x-start.x,relief.height(x,z,2)-base-.22+rise*(big?1.73:.98),z-start.z);
      fish.pose.rotation.z=-.72+progress*1.55;
      fish.pose.rotation.y=.14*Math.sin(2*Math.PI*progress);
      // The tail wriggles while the head follows the ballistic arc.
      for(let i=0;i<pts.count;i++){
        const k=i*3,tail=Math.max(0,(source[k]-.12)/.38);
        pts.setZ(i,tail*tail*.11*Math.sin(progress*15-.8*tail));
      }
      pts.needsUpdate=true;
      fish.pose.scale.setScalar((big?1.42:1)*Math.min(1,t/.12,(1-t)/.12));
    }
    ripples.forEach((line,i)=>{
      const atEnd=i>1,where=atEnd?end:start;
      const age=phase-(atEnd?.78+duration:.73)-(i%2)*.19;
      line.visible=show&&age>=0&&age<1.32;
      if(!line.visible)return;
      const spread=.055+Math.min(1,age/1.32)*(big?.58:.40);
      line.position.set(where.x-start.x,relief.height(where.x,where.z,2)-base+.018,where.z-start.z);
      line.scale.set(spread*.74,spread,1);line.material.opacity=.72*(1-age/1.32);
    });
    drops.forEach((drop,i)=>{
      const takeoff=i%2===0;
      const age=phase-.78-(takeoff?0:duration)+.02-(i%5)*.031;
      const life=big?.62+.29*Math.sin(1.77*i):.49;
      drop.visible=show&&(big||i<9)&&age>=0&&age<life;
      if(!drop.visible)return;
      const where=takeoff?start:end,angle=i*2.40;
      const vx=Math.cos(angle)*(big?.84:.54)-(big&&takeoff?.38:0);
      drop.position.set(where.x-start.x+age*vx,
        relief.height(where.x,where.z,2)-base+.017+age*(life-age)*(big?5.1:3.0),
        where.z-start.z+age*.46*Math.sin(angle));
      drop.rotation.z=-vx*(life-2*age);
      drop.scale.setScalar(big?1.35*(1-(age/life)**3):1-age/life);
    });
  });
  return call;
}

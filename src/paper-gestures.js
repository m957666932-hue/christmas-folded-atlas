// Work in the plane of each paper mechanism. The same hand movement works
// from a tilted camera and before or after moving closer to a spread.
export function paperGestures(T,keys,wheel,play,setPhase){
  const disk=wheel.face.parent;
  const localRay=new T.Ray(),inverse=new T.Matrix4();
  const plane=new T.Plane(new T.Vector3(0,0,1),0),point=new T.Vector3();
  function hit(node,ray){
    node.updateWorldMatrix(true,false);
    inverse.copy(node.matrixWorld).invert();
    return localRay.copy(ray).applyMatrix4(inverse).intersectPlane(plane,point);
  }
  function locate(ray,padding,captured=false){
    let closest=-1,dist=Infinity;
    for(const [i,key] of keys.entries()){
      const p=hit(key,ray);
      if(!p||Math.abs(p.y)>padding)continue;
      const pastEnd=captured&&((i===0&&p.x<0)||(i===keys.length-1&&p.x>0));
      if(!pastEnd&&Math.abs(p.x)>.55)continue;
      if(Math.abs(p.x)<dist){closest=i;dist=Math.abs(p.x);}
    }
    return closest;
  }
  function onWheel(ray){
    const p=hit(wheel.pose,ray);
    return p&&p.sub(disk.position);
  }
  function begin(ch,node,ray){
    if(ch===1){
      const initial=node?keys.indexOf(node):locate(ray,.57);
      return initial<0?null:{ch,kind:'chimes',initial,last:null,skipped:[]};
    }
    if(ch===3&&(!node||node===wheel.face||node.name==='Gear hub')){
      const p=onWheel(ray);
      if(p&&p.length()<=wheel.height*.59){
        return {ch,kind:'gear',previous:p.clone(),travel:0};
      }
    }
    return null;
  }
  function pluck(g,ray){
    g.skipped.length=0;
    // Once the string is caught, allow a wider arc so a straight finger
    // stroke still reaches the ends of the bowed, bouncing garland.
    const index=locate(ray,1.12,true);
    if(index<0||index===g.last)return;
    const prev=g.last??g.initial,dir=Math.sign(index-prev);
    const first=g.last===null?prev:prev+dir;
    for(let i=first;i!==index;i+=dir)g.skipped.push(play(1,keys[i]));
    g.last=index;
    return play(1,keys[index]);
  }
  function crank(g,ray){
    const p=onWheel(ray);
    if(!p)return;
    const a=g.previous;
    // At the axle an angular position is undefined. Treat a drag there
    // as rolling the rim under one finger, without a half-turn jump.
    const change=Math.min(p.lengthSq(),a.lengthSq())<.015
      ? ((p.y-a.y)-(p.x-a.x))/(wheel.height*.48)
      : Math.atan2(a.x*p.y-a.y*p.x,a.x*p.x+a.y*p.y);
    a.copy(p);
    if(!wheel.grip){wheel.grip=g;g.angle=disk.rotation.z;}
    g.angle+=change;
    g.travel+=Math.abs(change);
    disk.rotation.z=g.angle;
  }
  return {begin,
    move(g,ray){
      if(g.kind==='chimes')return pluck(g,ray);
      crank(g,ray);
    },
    end(g,cancel){
      if(!g||wheel.grip!==g)return;
      wheel.grip=null;
      setPhase(g.angle);
      if(!cancel)return play(3,wheel.face);
    }
  };
}

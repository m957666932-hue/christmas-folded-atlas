import { winterBreeze } from './winter-air.js';

// A pair of turned poles socketed into the paper firs. The narrow gilt
// collars and pointed finials are part of the same lathed profile.
function finial(T){
  const knots=[[.022,0],[.022,2.78],[.036,2.79],[.036,2.85],[.021,2.86],
    [.018,3.84],[.042,3.86],[.038,3.92],[.024,3.93],[.024,4.01],
    [.057,4.045],[.061,4.086],[.046,4.12],[.022,4.14],[0,4.205]];
  const g=new T.LatheGeometry(knots.map(([r,y])=>new T.Vector2(r,y)),12);
  const ink=[];
  for(let i=0;i<g.attributes.position.count;i++){
    const row=i%knots.length;
    const color=new T.Color([0,1,4,5].includes(row)?0x805138:0xffca71);
    ink.push(color.r,color.g,color.b);
  }
  g.setAttribute('color',new T.Float32BufferAttribute(ink,3));
  return new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.52,metalness:.17}));
}

function halos(T){
  const page=document.createElement('canvas');
  page.width=page.height=96;
  const ctx=page.getContext('2d'),brush=ctx.createRadialGradient(48,48,0,48,48,47);
  brush.addColorStop(0,'#fff6cf');
  brush.addColorStop(.13,'rgba(255,205,103,.72)');
  brush.addColorStop(.45,'rgba(252,145,44,.25)');
  brush.addColorStop(1,'rgba(255,120,40,0)');
  ctx.fillStyle=brush;ctx.fillRect(0,0,96,96);
  const map=new T.CanvasTexture(page);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}

// The garland lives in the left tree's coordinates. Its far end follows the
// other leaf until the thread goes slack and packs against the branch.
export function installMarketStars(T,{chapters,effects,register}){
  const firs=chapters[1].filter(item=>item.name==='fir');
  const rod=finial(T);
  const poles=firs.map((fir,i)=>{
    const pole=i?rod.clone():rod;
    pole.position.set(.02,0,-.09);fir.pose.add(pole);
    return pole;
  });
  const holder=firs[0].holder;
  const group=new T.Group();group.name='Star lanterns over the Christmas market';
  group.visible=false;holder.add(group);
  const count=30,stars=new Map([[6,.156],[10,.12],[15,.192],[20,.12],[24,.156]]);
  const attachments=Array.from({length:count+1},()=>new T.Vector3());
  const a=new T.Vector3(),b=new T.Vector3();
  const smooth=T.MathUtils.smoothstep;

  // A pentatonic run from the bulbs on the left to those on the right.
  // Each touch area includes the intervening thread, even as it bounces.
  const notes=[67,69,72,74,76,79,81],sites=[2,...stars.keys(),28];
  const keyPlane=new T.PlaneGeometry(1,1);
  const keyStock=new T.MeshBasicMaterial({visible:false,side:T.DoubleSide});
  const strikes=[];
  let accent=-1,lastTime=0;
  const chimes=[];
  const tune=[2,4,5,4,3,2,1,0];
  let noteIndex=0;
  const keys=sites.map((site,index)=>{
    const key=new T.Mesh(keyPlane,keyStock);
    key.name='Market chime '+(index+1);
    group.add(key);
    const play=(time,reduced)=>{
      if(reduced)accent=site;
      else {
        if(strikes.length===8)strikes.shift();
        strikes.push({site,time});
      }
      return notes[index];
    };
    chimes.push(play);
    register(1,key,play);
    return key;
  });

  // The thread, copper bulb sockets and creased paper star facets share a
  // vertex-coloured batch. Their soft candle reflections are a second draw.
  function batch(n,glow){
    const g=new T.BufferGeometry();
    const positions=new T.BufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage);
    const colors=new T.BufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage);
    g.setAttribute('position',positions);g.setAttribute('color',colors);
    if(glow){
      const uv=[];
      for(let i=0;i<n/6;i++)uv.push(0,0,1,0,1,1,0,0,1,1,0,1);
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    }
    const mesh=new T.Mesh(g,new T.MeshBasicMaterial({
      map:glow?halos(T):null,blending:glow?T.AdditiveBlending:T.NormalBlending,
      transparent:true,depthWrite:false,vertexColors:true,side:T.DoubleSide,toneMapped:false
    }));
    mesh.renderOrder=glow?4:3;mesh.frustumCulled=false;
    mesh.material.forceSinglePass=true;group.add(mesh);
    let cursor=0;
    function point(x,y,z,color,intensity=1){
      positions.setXYZ(cursor,x,y,z);colors.setXYZ(cursor,color.r*intensity,color.g*intensity,color.b*intensity);
      cursor++;
    }
    function square(x,y,z,w,h,c,light=1){
      point(x-w,y-h,z,c,light);point(x+w,y-h,z,c,light);point(x+w,y+h,z,c,light);
      point(x-w,y-h,z,c,light);point(x+w,y+h,z,c,light);point(x-w,y+h,z,c,light);
    }
    return {point,square,finish(alpha){
      g.setDrawRange(0,cursor);cursor=0;
      positions.needsUpdate=colors.needsUpdate=true;mesh.material.opacity=alpha;
    }};
  }
  const metal=batch(count*18+stars.size*48,false),glow=batch(count*6,true);
  const copper=new T.Color(0xc09252),gold=new T.Color(0xffc460),pale=new T.Color(0xffebaa);
  const flare=new T.Color(),left=new T.Vector3(),right=new T.Vector3();
  const glass=[0xffda81,0xffebbf,0xffac55,0xfff6c8].map(c=>new T.Color(c));
  effects[1].push((time,on,reduced,open)=>{
    const unfold=smooth(open,.83,.98);
    if(time<lastTime||open<.96)noteIndex=0;
    if(time<lastTime||open<.96||reduced)strikes.length=0;
    if(!reduced||open<.96)accent=-1;
    lastTime=time;
    while(strikes.length&&time-strikes[0].time>3.7)strikes.shift();
    group.visible=unfold>.001;
    if(!group.visible)return;
    const t=reduced?0:time;
    holder.worldToLocal(poles[0].localToWorld(a.set(0,3.968,0)));
    holder.worldToLocal(poles[1].localToWorld(b.set(0,3.968,0)));
    const gust=winterBreeze(t);
    const current=1-Math.pow(1-on,.38);
    for(let i=0;i<=count;i++){
      const u=i/count,arch=4*u*(1-u),p=attachments[i];
      p.lerpVectors(a,b,u);
      // The light and the displaced string travel both ways from each pluck.
      // A new strike can cross a fading one without resetting its swing.
      let glowWave=accent===i?1:0,bounce=0,sway=0;
      for(const strike of strikes){
        const gap=Math.abs(i-strike.site);
        const age=t-strike.time-gap*.049;
        if(age<0||age>2.28)continue;
        const power=Math.exp(-2.21*age-.038*gap);
        bounce+=power*Math.sin(10.2*age);
        sway+=power*Math.sin(12*age)*(i<strike.site?-1:1);
        glowWave=Math.max(glowWave,power*(1-smooth(age,.18,.73)));
      }
      p.y-=arch*(.43+.016*Math.cos(t*1.45-u*6)+.64*(1-unfold));
      p.y+=Math.min(1,arch*3)*.43*Math.tanh(bounce);
      p.z+=arch*(.55+.11*Math.sin(t*1.68-u*3)+gust*.16);
      if(i===0)continue;
      const q=attachments[i-1];
      const r=.008;
      metal.point(q.x,q.y-r,q.z,copper);metal.point(p.x,p.y-r,p.z,copper);
      metal.point(p.x,p.y+r,p.z,copper);metal.point(q.x,q.y-r,q.z,copper);
      metal.point(p.x,p.y+r,p.z,copper);metal.point(q.x,q.y+r,q.z,copper);
      if(i===count)continue;
      const radius=stars.get(i),drop=radius ? .105 : .037;
      const swing=.125*Math.sin(t*2.28-i*.43)+.23*gust+1.12*Math.tanh(sway);
      const light=smooth(current,.62*u,.62*u+.17)*(.90+.10*Math.cos(t*2.7-i*1.23))+glowWave*1.24;
      const x=p.x+drop*Math.sin(swing),y=p.y-drop*Math.cos(swing),z=p.z;
      const w=radius ? .006 : .013;
      metal.point(p.x-w,p.y,z,copper);metal.point(x-w,y,z,copper);metal.point(x+w,y,z,copper);
      metal.point(p.x-w,p.y,z,copper);metal.point(x+w,y,z,copper);metal.point(p.x+w,p.y,z,copper);
      if(!radius){
        metal.square(x,y-.023,z,.022,.029,glass[i%4],.14+light*1.31);
        const reach=.185+.28*glowWave;
        glow.square(x,y-.023,z,reach,reach,flare.copy(pale).lerp(gold,Math.min(1,glowWave*3)),light);
        continue;
      }
      const yaw=.52*Math.sin(t*1.55+i*1.79)+gust*.37;
      const cx=x+radius*Math.sin(swing),cy=y-radius*Math.cos(swing);
      // Each ray of a star has two ridges meeting at a raised centre.
      for(let k=0;k<16;k++){
        const c=k%2?gold:pale,tint=(k%2 ? .64 : 1)*(.32+.87*light+.18*Math.sin(yaw+k*.785));
        metal.point(cx,cy,z+radius*.31,c,tint);
        for(let j=k;j<=k+1;j++){
          const angle=j*Math.PI/8-swing,len=radius*(j%2 ? .36 : j%4 ? .68 : 1);
          const dx=len*Math.sin(angle);
          metal.point(cx+dx*Math.cos(yaw),cy+len*Math.cos(angle),z-dx*Math.sin(yaw),c,tint);
        }
      }
      const reach=radius*1.95+.41*glowWave;
      glow.square(cx,cy,z+.05,reach,reach,gold,.66*light);
    }
    keys.forEach((key,j)=>{
      const site=sites[j],p=attachments[site];
      if(j)left.copy(right);else left.copy(a);
      if(j+1<sites.length)right.lerpVectors(p,attachments[sites[j+1]],.5);
      else right.copy(b);
      const dx=right.x-left.x,dz=right.z-left.z;
      key.position.lerpVectors(left,right,.5);
      key.position.y=p.y-(stars.has(site) ? .15 : .06);
      key.rotation.y=-Math.atan2(dz,dx);
      key.scale.set(Math.hypot(dx,dz)+.04,1,1);
    });
    metal.finish(unfold);glow.finish(unfold);
  });
  return {keys,play:(time,reduced)=>chimes[tune[noteIndex++%tune.length]](time,reduced)};
}

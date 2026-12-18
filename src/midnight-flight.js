// A single gilt silhouette, flexing at the two leather traces. The team flies
// behind the cutouts so the trees, roofs and paper moon occlude it naturally.
export async function createMidnightFlight(T) {
  const map=await new T.TextureLoader().loadAsync(new URL('../assets/midnight-flight.png',import.meta.url).href);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  const group=new T.Group();
  group.name='Midnight crossing';
  const width=3.06, height=width*map.image.height/map.image.width;
  const sheet=new T.PlaneGeometry(width,height,64,1);
  const points=sheet.attributes.position;
  const rest=points.array.slice();
  points.setUsage(T.DynamicDrawUsage);
  const team=new T.Mesh(sheet,new T.MeshBasicMaterial({
    map,transparent:true,depthWrite:false,toneMapped:false,side:T.DoubleSide
  }));
  team.name='Gilded sleigh and team';
  team.material.color.setRGB(1.52,1.38,1.14);
  group.add(team);

  // The glow is behind the paper. Keep a trace of the carved navy silhouette
  // against the dark trees, even as the team leaves the central clearing.
  const canvas=document.createElement('canvas');
  canvas.width=128;canvas.height=128;
  const c=canvas.getContext('2d'),falloff=c.createRadialGradient(64,64,0,64,64,64);
  falloff.addColorStop(0,'#ffe2a6');
  falloff.addColorStop(.36,'rgba(255,200,121,.60)');
  falloff.addColorStop(1,'rgba(255,169,62,0)');
  c.fillStyle=falloff;c.fillRect(0,0,128,128);
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
  const halo=new T.Mesh(new T.PlaneGeometry(4.25,1.82),new T.MeshBasicMaterial({
    map:texture,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false
  }));
  halo.position.z=-.06;
  halo.renderOrder=-1;
  group.add(halo);

  const count=72,positions=new T.BufferAttribute(new Float32Array(count*3),3);
  const colors=new T.BufferAttribute(new Float32Array(count*4),4);
  const trailGeometry=new T.BufferGeometry();
  trailGeometry.setAttribute('position',positions.setUsage(T.DynamicDrawUsage));
  trailGeometry.setAttribute('color',colors.setUsage(T.DynamicDrawUsage));
  const dust=new T.Points(trailGeometry,new T.PointsMaterial({
    map:texture,vertexColors:true,size:.23,transparent:true,depthWrite:false,
    blending:T.AdditiveBlending,toneMapped:false
  }));
  dust.frustumCulled=false;group.add(dust);
  const smooth=T.MathUtils.smoothstep;
  function update(time,open,reduced){
    const phase=(time%16.8-.45)/7.6;
    group.visible=!reduced&&phase>0&&phase<1&&open>.84;
    if(!group.visible)return;
    const opacity=smooth(open,.84,.99)*smooth(phase,0,.15)*(1-smooth(phase,.84,1));
    const arc=Math.sin(Math.PI*phase);
    const step=8*time;
    group.position.set(-6.7+13.4*phase,1.75+1.94*arc+.039*Math.sin(step),-3.92);
    group.rotation.z=Math.cos(phase*Math.PI)*.31-.075;
    team.material.opacity=opacity;
    halo.material.opacity=opacity*.29;
    for(let i=0;i<points.count;i++){
      const u=sheet.attributes.uv.getX(i);
      const leader=smooth(u,.64,.78),harness=smooth(u,.32,.47);
      const bounce=(1-leader)*Math.sin(step+.86)+leader*Math.sin(step-.64);
      points.setY(i,rest[i*3+1]+.049*harness*bounce);
    }
    points.needsUpdate=true;
    for(let i=0;i<count;i++){
      const age=(i*.618+time*.97)%1;
      const x=-1.22-1.93*age;
      const y=-.28-.25*age*age+Math.sin(i*3.42+time)*(.04+.14*age);
      positions.setXYZ(i,x,y,-.01);
      const flicker=.55+.45*Math.sin(i*3.1+time*7.4);
      colors.setXYZW(i,1,.86,.54,opacity*(1-age)*flicker);
    }
    positions.needsUpdate=colors.needsUpdate=true;
  }
  return {group,update};
}

// A shared point shader keeps the light attached to the box as its page moves.
// Each active parcel uses a single draw for the amber haze, gilding and stars.
export function createGiftGlitter(T) {
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,toneMapped:false,
    uniforms:{halfHeight:{value:1}},
    vertexShader:`
      uniform float halfHeight;
      attribute vec4 glint;
      varying vec3 gleam;
      void main(){
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        float pixels=halfHeight*projectionMatrix[1][1]*length(modelViewMatrix[0].xyz)/max(.01,gl_Position.w);
        gl_PointSize=max(2.,glint.x*pixels);
        gleam=glint.yzw;
      }`,
    fragmentShader:`
      varying vec3 gleam;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        float r=dot(p,p);
        if(r>=1.)discard;
        float halo=exp(-4.8*r)*(1.-r);
        float core=0.;
        if(gleam.y>-.5){
          core=exp(-r*8.);
          if(gleam.y>.5){
            float c=cos(gleam.z),s=sin(gleam.z);
            vec2 q=abs(mat2(c,-s,s,c)*p);
            q.x*=1.24;
            float fall=max(0.,1.-max(q.x,q.y));
            float ray=min(q.x,q.y);
            float edge=.035+.24*fall*fall*fall;
            float aa=max(.01,fwidth(ray)*.55);
            core=max(exp(-r*19.),(1.-smoothstep(edge-aa,edge+aa,ray))*smoothstep(.0,.42,fall));
          }
        }
        vec3 amber=vec3(1.,.39,.055),gold=vec3(1.,.79,.3),ivory=vec3(1.,.985,.81);
        vec3 ink=mix(amber,gold,halo);
        ink=mix(ink,ivory,smoothstep(.26,.93,core));
        float a=gleam.y<-.5?halo:max(.65*halo,core);
        gl_FragColor=vec4(ink,clamp(a*gleam.x,0.,1.));
        #include <colorspace_fragment>
      }`
  });
  const view=new T.Vector2(),smooth=T.MathUtils.smoothstep;
  function scaleToScreen(renderer){
    material.uniforms.halfHeight.value=renderer.getDrawingBufferSize(view).y*.5;
  }
  return function attach(root,index,light,pool){
    const geometry=new T.BufferGeometry();
    const xyz=new T.BufferAttribute(new Float32Array(48*3),3).setUsage(T.DynamicDrawUsage);
    const glint=new T.BufferAttribute(new Float32Array(48*4),4).setUsage(T.DynamicDrawUsage);
    geometry.setAttribute('position',xyz);geometry.setAttribute('glint',glint);
    const lights=new T.Points(geometry,material);
    lights.name='Gilded ribbon and Christmas sparks';
    lights.onBeforeRender=scaleToScreen;
    lights.visible=false;lights.frustumCulled=false;
    root.add(lights);
    const seed=2.4*index;
    let count=0,macro=0;
    function point(x,y,z,size,alpha,shape,angle=0){
      // In a tracking close-up the soft amber discs overlap several parcels.
      // Narrow their footprint, keeping the catches on the ribbon bright.
      if(macro){
        size*=1-.22*macro;
        if(shape<0)alpha*=1-.65*macro;
      }
      if(alpha<.005)return;
      xyz.setXYZ(count,x,y,z);
      glint.setXYZW(count++,size,alpha,shape,angle);
    }
    return function update({time,amount,reduced,active,opening,found,hasPhoto,closeup=0}){
      macro=closeup;
      lights.visible=active>.005;
      if(!lights.visible){
        light.x=0;
        if(pool)pool.w=0;
        return;
      }
      count=0;
      const t=reduced?0:time;
      const phase=seed+t*(found&&!hasPhoto?2.27:2.73);
      const pulse=.5+.5*Math.cos(phase);
      const breath=reduced ? .66 : .5+.5*Math.sin(t*2.63+seed);
      const bloom=opening&&!reduced?smooth(amount,.08,.31)*(1-smooth(amount,.31,.76)):0;
      const wish=root.parent?.userData.wish??0;
      light.x=active*(.72+.50*breath+.43*bloom+.64*wish)*(1-.18*macro);
      light.y=t*2.72+seed;
      light.z=smooth(amount,.08,.45)+bloom;
      if(pool)pool.w=light.x*(1.05+.39*bloom+.63*wish);
      if(wish>.02)point(0,1.13,.29,1.48,active*wish,1,.23);
      // Glow from behind the silhouette. Opaque paper blocks the centre,
      // leaving a feathered halo that follows the corners at any view angle.
      const halo=light.x*(1-.31*amount);
      point(0,.43,0,2.69,halo*.58,-1);
      for(const side of [-1,1]){
        point(side*.50,.39,.21,1.28,halo*.43,-1);
        point(side*.42,.65,.32,.84,halo*.33,-1);
        const wink=(.5+.5*Math.cos(phase*1.36+side*1.8))**4;
        point(side*.55,.085+(side+1)*.245,.421,.17+.26*wink,active*(.28+.70*wink),1,side*.17);
      }
      const glimmer=active*(1-smooth(amount,0,.21));
      if(glimmer>0){
        // Short, staggered catches on the lower wrapping, away from the bow.
        for(let i=0;i<5;i++){
          const x=.46*Math.sin(i*4.17+seed+.61),y=.13+.37*(i*.61%1);
          const wink=(.5+.5*Math.cos(phase*1.65+i*2.51))**10;
          point(x,y,.451,.115+.20*wink,glimmer*wink,1,.18*Math.sin(i*3.7));
        }
        // The knot and both loops catch the light in succession.
        point(0,.85,.16,1.35,glimmer*(.16+.12*pulse),-1);
        point(0,.85,.155,.31+.31*pulse,glimmer*(.80+.3*pulse),1,.11*Math.sin(phase));
        for(let i=-1;i<=1;i+=2){
          const flash=(.5+.5*Math.sin(phase*1.38+i*1.61))**3;
          point(i*.36,.965,.09+i*.043,.26+.24*flash,glimmer*(.22+.87*flash),1,i*.18);
        }
        const slide=(t*.51+index*.34)%1;
        point(.012,.69-.48*slide,.476,.30,glimmer*Math.sin(slide*Math.PI)**3,1,.16);
        for(let i=0;i<11;i++){
          const a=i*2.4+seed+t*.57,life=(t*.59+i*.37+index*.31)%1;
          const x=Math.cos(a)*(.43+.22*life),y=.73+life*(.62+.19*Math.cos(i*7.4));
          const shine=glimmer*Math.sin(life*Math.PI)*(.68+.3*Math.cos(i+phase*1.78));
          point(x,y,.37*Math.sin(a),i%4?.105:.25,shine,i%4?0:1,a*.35);
        }
      }
      if(amount>.08){
        const open=active*smooth(amount,.08,.37);
        const flash=opening&&!reduced?open*(1-smooth(amount,.33,.74)):0;
        point(0,.77,.31,1.46,open*(.43+.05*pulse)+flash*.35,-1);
        point(0,.91,.3,1.09,flash,1,.17);
        if(opening&&!reduced&&amount<1){
          // Different launch times and apex heights give the burst a soft fall.
          for(let i=0;i<33;i++){
            const age=(amount-.21-(i%6)*.027)/(.635+.024*Math.sin(i));
            if(age<=0||age>=1)continue;
            const a=i*2.4+seed;
            const radius=.09+(.81+.51*Math.sin(i*3.4)**2)*age;
            const rise=(1.16+.68*Math.cos(i*7.3))*age*(3.7-2.92*age);
            const shine=open*smooth(age,0,.14)*(1-smooth(age,.52,1));
            point(radius*Math.cos(a),.71+rise,.15+.64*radius*Math.sin(a),
              i%4?.137:.34,shine*(.86+.24*Math.cos(age*13+i)),i%4?0:1,a+age*.6);
          }
        }
      }
      geometry.setDrawRange(0,count);
      xyz.needsUpdate=glint.needsUpdate=true;
    };
  };
}

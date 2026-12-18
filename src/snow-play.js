// All positions live in the paper mechanism's coordinate system. A puff is
// released from the branch, so it follows the page but not the tree's recoil.
function flecks(T,parent,n,name){
  const geometry=new T.BufferGeometry();
  const xyz=new T.BufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage);
  const grain=new T.BufferAttribute(new Float32Array(n*4),4).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('position',xyz);geometry.setAttribute('grain',grain);
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,toneMapped:false,
    uniforms:{viewport:{value:new T.Vector2()}},
    vertexShader:`
      attribute vec4 grain;
      varying vec3 detail;
      uniform vec2 viewport;
      void main(){
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        gl_PointSize=max(1.4,grain.x*viewport.y*.5*projectionMatrix[1][1]/gl_Position.w);
        detail=grain.yzw;
      }`,
    fragmentShader:`
      varying vec3 detail;
      void main(){
        vec2 xy=gl_PointCoord*2.-1.;
        float r=dot(xy,xy);
        if(r>1.)discard;
        float alpha=1.-smoothstep(.07,.95,r);
        vec3 ink=mix(vec3(.61,.78,.98),vec3(1.),alpha);
        if(detail.y<-.5){
          // Fine powder behind the loose grains.
          alpha=exp(-r*4.)*(1.-r);
        }else if(detail.y>.5){
          float c=cos(detail.z),s=sin(detail.z);
          vec2 p=abs(mat2(c,-s,s,c)*xy);
          float ray=min(p.x,p.y)+.095*max(p.x,p.y);
          float star=1.-smoothstep(.05,.16,ray);
          alpha=max(alpha*.47,max(star,exp(-r*8.))*(1.-r));
          ink=mix(vec3(1.,.38,.035),vec3(1.,.99,.75),alpha);
        }
        gl_FragColor=vec4(ink,alpha*detail.x);
        #include <colorspace_fragment>
      }`
  });
  const points=new T.Points(geometry,material);
  points.name=name;points.visible=false;points.frustumCulled=false;points.renderOrder=6;
  points.onBeforeRender=renderer=>renderer.getDrawingBufferSize(material.uniforms.viewport.value);
  parent.add(points);
  let cursor=0;
  return {
    point(x,y,z,size,opacity,kind=0,angle=0){
      if(opacity<=.006)return;
      xyz.setXYZ(cursor,x,y,z);
      grain.setXYZW(cursor++,size,opacity,kind,angle);
    },
    draw(){
      points.visible=cursor>0;
      if(cursor){
        geometry.setDrawRange(0,cursor);
        xyz.needsUpdate=grain.needsUpdate=true;
      }
      cursor=0;
    }
  };
}

export function installSnowPlay(T,chapters,effects,register){
  const smooth=T.MathUtils.smoothstep;
  chapters.forEach((cards,ch)=>{
    for(const tree of cards){
      if(!['fir','spruce','ribbonTree'].includes(tree.name))continue;
      const {height:h,width:w,hinge,face}=tree;
      let loose,start=-Infinity,side=1;
      // Reuse the alpha contours of the printed trees for picking. Holes
      // between the boughs stay transparent to objects on the next layer.
      register(ch,face,(time,reduced)=>{
        loose??=flecks(T,hinge,154,'Powder from the boughs');
        start=reduced&&start===time?-Infinity:time;
        side*=-1;
        return tree.name==='ribbonTree'?83:tree.x<0?76:79;
      });
      effects[ch].push((time,on,reduced,open)=>{
        if(!loose)return;
        if(open<.96||time<start)start=-Infinity;
        const t=time-start;
        hinge.rotation.z=0;
        if(t<2.15){
          const shake=reduced?0:side*.17*Math.sin(t*17)*Math.exp(-3.1*t);
          hinge.rotation.z=shake;
          for(let i=0;i<154;i++){
            const sign=i%2?1:-1,tier=(i%7)/7;
            const high=.23+.69*tier;
            const seed=i*2.39996+tree.x;
            const delay=(1-tier)*.19+.064*Math.sin(seed*5)+.074;
            const age=reduced?.045:t-delay;
            if(age<0)continue;
            const fog=i<29;
            if(reduced&&(fog||i%4===0))continue;
            const speed=1.19+.52*Math.cos(seed*3);
            const u=age/(fog?.75:1.58);
            const spread=(1-high)*(.24+.18*Math.sin(seed))+.08;
            const x=sign*(w*spread+speed*(1-Math.exp(-age*1.5))*.71);
            const y=h*high+speed*.51*age-age*age*(fog?1.7:2.96);
            const z=.18+.29*Math.sin(seed*6)+age*(.32+.54*Math.cos(seed));
            const fade=smooth(age,0,.072)*(1-smooth(u,.42,.98))*smooth(y,0,.22);
            const size=fog?.37+.87*age:.033+.077*(.5+.5*Math.cos(seed*5));
            loose.point(x,y,z,size,fade*(fog?.32:.94));
          }
        }
        loose.draw();
      });
    }
  });
}

// A tap on the gilt star sends a separate comet to every real gift. A tap
// lower on the print still switches the tree's electric lights on and off.
export function installWishingStar(T,tree,cards,effects,register){
  const target=new T.Mesh(new T.BoxGeometry(1.04,1.07,.5),new T.MeshBasicMaterial({visible:false}));
  target.name='Wishing star';target.position.set(-.04,3.99,.13);tree.pose.add(target);
  const dust=flecks(T,tree.pose,800,'Starlight to the presents');
  const boxes=cards.filter(item=>item.name==='present').sort((a,b)=>a.x-b.x);
  const paths=boxes.map(item=>({item,end:new T.Vector3()}));
  let began=-Infinity;
  function clearWish(){
    began=-Infinity;
    for(const {item} of paths){
      item.pose.userData.wish=0;
      item.pose.position.y=item.pose.rotation.z=0;
    }
    dust.draw();
  }
  const wish=register(4,target,(time,reduced)=>{
    if(reduced&&began===time){clearWish();return 88;}
    if(began!==-Infinity)clearWish();
    began=time;
    for(const {item,end} of paths){
      item.pose.localToWorld(end.set(0,item.height*.89,.04));
      tree.pose.worldToLocal(end);
    }
    return 88;
  });
  const smooth=T.MathUtils.smoothstep;
  effects.push((time,on,reduced,open)=>{
    if(began===-Infinity)return;
    if(open<.97||time<began||time-began>=3.2){clearWish();return;}
    const t=time-began;
    const origin=target.position;
    paths.forEach(({item,end},i)=>{
      const start=i*.115;
      const duration=.99+Math.abs(end.x)*.054;
      const land=t-start-duration;
      const flash=reduced&&t===0?1:smooth(land,-.15,0)*(1-smooth(land,.02,.67));
      item.pose.userData.wish=flash;
      const jump=!reduced&&land>0&&land<.46?Math.sin(Math.PI*land/.46):0;
      item.pose.position.y=.175*jump;
      item.pose.rotation.z=jump ? .095*jump*Math.cos(land*13) : 0;
      if(reduced)return;
      for(let j=0;j<74;j++){
        const lag=j/74;
        const u=(t-start-lag*.48)/duration;
        if(u<=0||u>1)continue;
        const wiggle=lag*.22*Math.sin(Math.PI*u);
        const x=T.MathUtils.lerp(origin.x,end.x,u)+Math.sin(u*Math.PI)*(end.x*.49+.36*Math.cos(i*2.3));
        const y=T.MathUtils.lerp(origin.y,end.y,u*u)+Math.sin(Math.PI*u)*.26;
        const z=T.MathUtils.lerp(origin.z,end.z,u)+Math.sin(u*Math.PI)*.95;
        const light=(1-lag)*smooth(u,0,.08)*(1-smooth(u,.91,1));
        dust.point(x+wiggle*Math.cos(j*6.78),y+wiggle*Math.sin(j*5.1),z,
          j===0?.59:j%9===0?.25:.086,light,1,lag*3.5+t);
      }
    });
    dust.draw();
  });
  return wish;
}

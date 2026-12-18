// A thread of light from the train lamp, over the window sills to the moon.
// The ribbon is sampled in world space so the roof and trees occlude it.
import * as T from 'three';
export function makeSpark(scene){
  const path=new T.CatmullRomCurve3([
    [1.26,.83,2.56],[1.24,1.32,2.25],[.47,1.47,1.75],[-.06,1.1,.19],
    [.35,.87,.53],[1.71,1.28,.66],[2.59,1.13,.2],[3.11,1.48,.09],
    [2.62,2.10,.33],[1.55,2.28,.46],[.54,2.04,.34],[-.21,2.29,-.06],
    [-.49,2.78,.13],[.34,3.14,.05],[1.22,3.52,-.1],[.61,3.95,-.35],
    [-.52,4.10,-1.1],[-2.24,3.27,-2.95]
  ].map(a=>new T.Vector3(...a)));
  const arc=path.getPoints(512);
  const geo=new T.BufferGeometry();
  const count=290,xyz=new T.BufferAttribute(new Float32Array(count*3),3);
  const fleck=new T.BufferAttribute(new Float32Array(count*3),3);
  geo.setAttribute('position',xyz);geo.setAttribute('fleck',fleck);
  const mat=new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    uniforms:{size:{value:1},turn:{value:0}},
    vertexShader:`
      attribute vec3 fleck;
      varying vec2 props;
      uniform float size;
      void main(){
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        gl_PointSize=clamp(size*fleck.x/max(.1,gl_Position.w),1.8,size*.14);
        props=fleck.yz;
      }`,
    fragmentShader:`
      varying vec2 props;uniform float turn;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        float rr=dot(p,p),c=cos(turn),s=sin(turn);
        vec2 q=abs(mat2(c,-s,s,c)*p);
        float flare=exp(-min(q.x,q.y)*43.)*max(0.,1.-sqrt(rr));
        float core=exp(-rr*9.);
        float a=props.x*(.21*exp(-rr*3.)+core+props.y*flare*1.8);
        gl_FragColor=vec4(mix(vec3(1.65,.48,.04),vec3(1.8,1.21,.53),core),a);
      }`
  });
  const sparks=new T.Points(geo,mat);sparks.frustumCulled=false;sparks.renderOrder=6;
  scene.add(sparks);
  const p=new T.Vector3();
  return (t,height,source)=>{
    const pos=(t-.008)/2.72;
    sparks.visible=pos>=0&&pos<1.22;if(!sparks.visible)return;
    mat.uniforms.size.value=height;
    mat.uniforms.turn.value=.32*Math.sin(6*t);
    for(let i=0;i<count;i++){
      const age=(i/count)**1.35;
      const u=pos-.208*age,idx=T.MathUtils.clamp(u*512,0,511.99);
      const a=Math.floor(idx);
      p.lerpVectors(arc[a],arc[a+1],idx-a);
      if(source)p.addScaledVector(source,1-T.MathUtils.smoothstep(u,0,.37));
      const tail=i%3===0?1:.12;
      const r=tail*(age*.25+.012);
      const phase=2.4*i+4*t;
      xyz.setXYZ(i,p.x+r*Math.cos(phase),p.y+r*Math.sin(phase)-.18*age*age,p.z+.4*r*Math.cos(i*1.6));
      const fade=T.MathUtils.smoothstep(u,0,.035)*(1-T.MathUtils.smoothstep(u,.924,1));
      const wink=Math.pow(.5+.5*Math.cos(i*5.19-6*t),4);
      const flash=i%27===0;
      const a0=(1-age)**1.72*fade;
      fleck.setXYZ(i,i===0?.86:flash?.19:.045+.048*wink,a0*(i===0?1.14:tail===1?.22+wink:.195),flash?1:0);
    }
    xyz.needsUpdate=fleck.needsUpdate=true;
  };
}

// An in-place version of the film's lens. The forest and desk live in CSS,
// so all the way to the canvas the frame must retain its coverage channel.
const vertexShader = /* glsl */`
  varying vec2 st;
  void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}
`;

const diffusion = /* glsl */`
  varying vec2 st;
  uniform sampler2D frame;
  uniform vec2 stepUV;
  uniform bool extract;
  void main(){
    vec3 sum=vec3(0.);
    float total=0.;
    for(int i=-4;i<=4;i++){
      float x=float(i);
      vec3 c=texture2D(frame,st+x*stepUV).rgb;
      // The threshold is in linear light, above the diffuse snow.
      if(extract)c*=smoothstep(.86,1.83,dot(c,vec3(.27,.64,.09)));
      float weight=exp(-.14*x*x);
      sum+=min(c,vec3(4.))*weight;
      total+=weight;
    }
    gl_FragColor=vec4(sum/total,1.);
  }
`;

const finish = /* glsl */`
  varying vec2 st;
  uniform sampler2D frame,zmap,glow;
  uniform vec2 clipRange,aperture;
  uniform float focus,stop,drift,bloom,sun,clock,strength;
  float grain(vec2 p){
    vec3 b=fract(p.xyx*vec3(.1031,.11369,.13787));
    b+=dot(b,b.yzx+19.19);
    return fract((b.x+b.y)*b.z);
  }
  void main(){
    vec4 c=texture2D(frame,st);
    float z=texture2D(zmap,st).r;
    float d=clipRange.x*clipRange.y/mix(clipRange.y,clipRange.x,z);
    // Sky and free-falling flakes have no solid surface behind them.
    // Keep the optical softness already computed by the snow shader.
    float coc=z<.999999?clamp((abs(focus/d-1.)-.042)*stop,0.,1.)*strength:0.;
    vec2 travel=vec2(1.,.32*(st.y-.5))*drift*strength;
    if(coc>.045||abs(travel.x)>.0003){
      float angle=grain(gl_FragCoord.xy)*6.2831853;
      vec2 v=vec2(cos(angle),sin(angle));
      const mat2 spin=mat2(-.73737,.67549,-.67549,-.73737);
      vec4 sum=c;
      for(int i=0;i<TAPS;i++){
        float f=(float(i)+.5)/float(TAPS);
        vec2 offset=v*sqrt(f)*aperture*coc+travel*(f-.5);
        sum+=texture2D(frame,st+offset);
        v=spin*v;
      }
      c=sum/(float(TAPS)+1.);
    }
    c.rgb+=texture2D(glow,st).rgb*bloom*strength;
    vec2 v=(st-.5)*vec2(1.,1.12);
    vec3 balance=mix(vec3(.99,1.,1.045),vec3(1.02,.99,.96),sun);
    c.rgb*=mix(vec3(1.),balance*(1.-.37*smoothstep(.10,.67,dot(v,v))),strength);

    // Defocus averages premultiplied pixels. Unassociate once for ACES and
    // sRGB. Additive sparks can carry more light than their own coverage.
    float a=clamp(c.a,0.,1.);
    float weight=clamp(max(a,max(c.r,max(c.g,c.b))),.0001,1.);
    gl_FragColor=vec4(c.rgb/weight,a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    gl_FragColor.rgb+=.013*strength*(grain(gl_FragCoord.xy+mod(clock*100.,444.))-.5);
    gl_FragColor.rgb*=weight;
  }
`;

export function createStoryLens(T,renderer,scene){
  // Keep the reader's usual tone mapping on hardware without HDR targets.
  if(!renderer.extensions.has('EXT_color_buffer_float')&&!renderer.extensions.has('EXT_color_buffer_half_float')){
    return {render:camera=>renderer.render(scene,camera),dispose(){}};
  }
  const compact=(navigator.deviceMemory??8)<=4||renderer.capabilities.maxTextureSize<=4096;
  const budget=compact?900000:2100000;
  const size=new T.Vector2(),lens=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const type=T.HalfFloatType;
  const layer=new T.WebGLRenderTarget(1,1,{type,depthTexture:new T.DepthTexture(1,1)});
  const hot=new T.WebGLRenderTarget(1,1,{type,depthBuffer:false});
  const soft=new T.WebGLRenderTarget(1,1,{type,depthBuffer:false});
  const geometry=new T.PlaneGeometry(2,2);
  function pass(fragmentShader,uniforms,toneMapped){
    const mat=new T.ShaderMaterial({
      uniforms,vertexShader,fragmentShader,toneMapped,depthTest:false,depthWrite:false,
      blending:T.NoBlending,defines:{TAPS:compact?8:14}
    });
    const mesh=new T.Mesh(geometry,mat);
    mesh.frustumCulled=false;
    return mesh;
  }
  const spread={frame:{value:layer.texture},stepUV:{value:new T.Vector2()},extract:{value:true}};
  const u={frame:{value:layer.texture},zmap:{value:layer.depthTexture},glow:{value:soft.texture},
    clipRange:{value:new T.Vector2()},aperture:{value:new T.Vector2()},
    focus:{value:8},stop:{value:0},drift:{value:0},bloom:{value:.12},sun:{value:0},
    clock:{value:0},strength:{value:1}};
  const blur=pass(diffusion,spread,false),grade=pass(finish,u,true);
  // Draw the first curved leaf into the tiny offscreen target before
  // playback. Its clipped paper and depth variants only exist mid-turn.
  function prime(camera){
    const previous=renderer.getRenderTarget();
    try{
      renderer.setRenderTarget(layer);renderer.render(scene,camera);
    }finally{
      renderer.setRenderTarget(previous);
    }
  }
  function render(camera,{focus,stop=0,drift=0,bloom=.12,sun=0,clock=0,strength=1}){
    renderer.getDrawingBufferSize(size);
    if(strength<=0||!size.x||!size.y)return renderer.render(scene,camera);
    const scale=Math.min(1,Math.sqrt(budget/(size.x*size.y)));
    const w=Math.max(1,Math.round(size.x*scale)),h=Math.max(1,Math.round(size.y*scale));
    if(w!==layer.width||h!==layer.height){
      layer.setSize(w,h);
      hot.setSize(Math.ceil(w/4),Math.ceil(h/4));
      soft.setSize(hot.width,hot.height);
      const radius=Math.min(w,h)*.013;
      u.aperture.value.set(radius/w,radius/h);
    }
    u.clipRange.value.set(camera.near,camera.far);
    u.focus.value=focus;u.stop.value=stop;u.drift.value=drift;
    u.bloom.value=bloom;u.sun.value=sun;u.clock.value=clock;u.strength.value=strength;
    const previous=renderer.getRenderTarget();
    try{
      renderer.setRenderTarget(layer);renderer.render(scene,camera);
      spread.frame.value=layer.texture;spread.extract.value=true;
      spread.stepUV.value.set(1.9/hot.width,0);
      renderer.setRenderTarget(hot);renderer.render(blur,lens);
      spread.frame.value=hot.texture;spread.extract.value=false;
      spread.stepUV.value.set(0,1.9/hot.height);
      renderer.setRenderTarget(soft);renderer.render(blur,lens);
    }finally{
      renderer.setRenderTarget(previous);
    }
    renderer.render(grade,lens);
  }
  function dispose(){
    layer.dispose();hot.dispose();soft.dispose();
    blur.material.dispose();grade.material.dispose();geometry.dispose();
  }
  return {prime,render,dispose};
}

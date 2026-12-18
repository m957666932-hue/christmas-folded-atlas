// A veil behind the die cuts. The bright lower hem folds back on itself
// where the bands overlap. Long vertical fibres fade toward the zenith.
export function northernLights(T,root){
  const time={value:0},horizon={value:.72},strength={value:0},parallax={value:0};
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,toneMapped:false,
    uniforms:{time,horizon,strength,parallax},
    vertexShader:`
      varying vec2 sky;
      uniform float horizon;
      void main(){
        sky=vec2(uv.x,horizon+(uv.y-.5)*.48);
        gl_Position=vec4(sky*2.-1.,.99999,1.);
      }`,
    fragmentShader:`
      varying vec2 sky;
      uniform float time,horizon,strength,parallax;
      float grain(float x) {
        vec2 n=floor(x)+vec2(0.,1.);
        vec2 f=fract(sin(n*41.83)*985.64);
        return mix(f.x,f.y,smoothstep(0.,1.,fract(x)));
      }
      float curtain(vec2 p,float t){
        float u=p.x*10.+t*.41-.7*p.y;
        float stream=.038*sin(u*1.31-.71*t)+.020*sin(u*2.24+.21*t)+.007*cos(u*4.71-.51*t);
        float v=p.y-stream;
        float filaments=.41+.29*grain(5.*u)+.23*grain(24.*u+.21*t)+.07*grain(90.*u);
        float core=smoothstep(-.027,.012,v)*exp(-19.*max(0.,v));
        float wash=exp(-abs(v)*14.)*.34;
        return (core*filaments+wash)*(.62+.38*sin(1.72*u+.23*t));
      }
      void main(){
        vec2 p=sky-vec2(.50+parallax,horizon);
        float edge=(1.-smoothstep(.13,.39,abs(p.x)))*(1.-smoothstep(.084,.189,abs(p.y)));
        float light=curtain(p,.72*time)+.40*curtain(p*vec2(-1.36,.79)+vec2(.71,.022),.59*time+2.);
        vec3 ink=mix(vec3(.12,.99,.71),vec3(.30,.49,1.),smoothstep(-.031,.074,p.y));
        gl_FragColor=vec4(ink,strength*light*edge);
        #include <colorspace_fragment>
      }`
  });
  const sky=new T.Mesh(new T.PlaneGeometry(2,2),mat);
  sky.name='Aurora behind the forest';sky.frustumCulled=false;sky.renderOrder=-10;
  root.add(sky);
  return (clock,aspect,pos,opening,angle)=>{
    time.value=clock;
    horizon.value=aspect<1?.673:.718;
    const forest=Math.max(0,1-Math.abs(pos-2)),eve=Math.max(0,1-pos);
    strength.value=(.59*forest+.29*eve)*T.MathUtils.smoothstep(opening,.5,.95);
    parallax.value=-angle*.07;
    sky.visible=strength.value>.002;
  };
}

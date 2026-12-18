// One continuous pattern in the spread's rest coordinates. The recto and
// verso already carry the appropriate half of this UV space through the fold.
const declarations = /* glsl */`
uniform sampler2D snowGrain;
uniform sampler2D snowContact;
uniform float snowChapter;
uniform float snowClock;
uniform float snowLight;
uniform float doorLight;
uniform vec4 giftPools[8];
uniform int giftCount;

float snowPool(vec2 p, vec2 centre, vec2 radius) {
  vec2 d = (p-centre)/radius;
  return exp(-dot(d,d)*1.8);
}

// Penumbra widens with distance from a sash. The muntins only interrupt
// the near part of the projection, leaving diffuse light beyond the panes.
float sashLight(vec2 p, float slant) {
  float depth=max(0.,p.y);
  float x=abs(p.x-depth*slant);
  float width=.32+.32*depth;
  float blur=.06+.15*depth;
  float pane=1.-smoothstep(width-blur,width+blur,x);
  float frame=1.-.56*exp(-x*x/(blur*blur))-.26*exp(-100.*(depth-.64)*(depth-.64));
  float reach=smoothstep(-.08,.25,p.y)*(1.-smoothstep(.65,1.86,depth));
  return pane*frame*reach+.45*snowPool(p,vec2(0.,.58),vec2(.96,1.22));
}

float laneAt(float z) {
  return 1.30 - .96*z + .26*sin(z*2.25+.3) - .22*smoothstep(1.3,2.7,z);
}

// The centres alternate across a single track. Two adjacent samples keep the
// soft heel and toe continuous at the changing closest-step boundary.
float bootAt(vec2 p, float id) {
  float z = .28+id*.331;
  float handed = mod(id,2.)*2.-1.;
  vec2 centre = vec2(laneAt(z)+handed*.112,z);
  vec2 along = normalize(vec2(-.96+.585*cos(z*2.25+.3)+handed*.13,1.));
  vec2 d = p-centre;
  vec2 boot = vec2(dot(d,vec2(along.y,-along.x)),dot(d,along));
  float toe = dot(boot/vec2(.071,.115),boot/vec2(.071,.115));
  boot.y-=.100;
  float heel = dot(boot/vec2(.047,.062),boot/vec2(.047,.062));
  return exp(-min(toe,heel)*1.35);
}

// Differentiate in the current viewing frame so the shallow powder relief
// follows both the stationary pages and the outward face of a turning leaf.
vec3 snowNormal(vec3 n, vec3 pos, float h) {
  vec3 dx=dFdx(pos), dy=dFdy(pos);
  vec3 r1=cross(dy,n), r2=cross(n,dx);
  float det=dot(dx,r1);
  vec3 slope=sign(det)*(dFdx(h)*r1+dFdy(h)*r2);
  vec3 gradient=slope/max(abs(det),1e-8);
  return normalize(n-gradient*min(1.,.31/max(.0001,length(gradient))));
}
`;

const surface = /* glsl */`
vec2 sp=(vMapUv-.5)*vec2(12.,-7.2);
// A broken dusting at the perimeter leaves the book's warm margin and folios legible.
float cloud=texture2D(snowGrain,sp*.093+vec2(.17,.46)).r;
float bank=texture2D(snowGrain,sp*vec2(.15,.26)+vec2(.035*sp.y,.22)).r;
float tuft=texture2D(snowGrain,sp*.62+vec2(cloud*.05,.52)).r;
// Grains occupy several pixels at reading distance. Sample the smaller
// agglomerates on rotated axes so the two scales never line up in rows.
mat2 grainTurn=mat2(.837,.547,-.547,.837);
vec2 grainUV=sp*.282+vec2(tuft*.041,bank*.071);
vec4 clumps=texture2D(snowGrain,grainUV);
vec4 grains=texture2D(snowGrain,grainTurn*sp*.76+vec2(.41,.12));
float powderBody=.62*clumps.g+.38*grains.g;
float snowPores=1.-smoothstep(.13,.58,powderBody);
float looseTops=smoothstep(.53,.88,powderBody);
float edge=min(5.79-abs(sp.x),min(sp.y+3.40,2.74-sp.y));
float lip=edge+(bank-.5)*.18+(tuft-.5)*.11+(clumps.a-.5)*.095;
float dustLine=lip+(grains.g-.45)*.052;
float snowCover=smoothstep(-.035,.038,dustLine);
// A pressed, feathered edge catches light on top and shades the exposed
// cotton paper below it. Keep that few-millimetre ledge in the page UVs.
float rimWidth=max(.018,fwidth(dustLine)*.62);
float rimTop=1.-smoothstep(0.,rimWidth*2.9,abs(dustLine-.048));
float paperShade=1.-smoothstep(0.,rimWidth*3.6,abs(dustLine+.032));
float fibre=texture2D(snowGrain,grainTurn*sp*1.04).a-.50;
diffuseColor.rgb*=(1.+.24*fibre+.11*(clumps.a-.5))*(1.-.24*paperShade);
float pathInk=0., footInk=0., verge=0., water=0., waterEdge=0., ripple=0.;
// The diffuse light is projected into the paper's local coordinates before
// shading. The slight irregularity belongs to the crust, not to the camera.
vec2 crustUV=sp+vec2(bank-.5,tuft-.5)*.09;
float spill=0.;
float lit=smoothstep(.06,.90,snowLight);
if(snowChapter<.5) {
  float pathDist=abs(sp.x-laneAt(sp.y))*(.72+.07*sin(sp.y*2.25));
  float width=mix(.27,.46,smoothstep(-.25,2.7,sp.y))+(cloud-.5)*.13+(tuft-.5)*.040;
  pathInk=(1.-smoothstep(width*.42,width+.16,pathDist))*
      smoothstep(-.38,.08,sp.y);
  float nearStep=clamp(floor((sp.y-.28)/.331),0.,6.);
  footInk=max(bootAt(sp,nearStep),bootAt(sp,nearStep+1.));
  float shoulder=(pathDist-width-.04)/.125;
  verge=exp(-shoulder*shoulder)*smoothstep(-.12,.36,sp.y)*(.32+.68*bank);
  float leftPane=sashLight(crustUV-vec2(-.04,-1.06),-.41);
  float rightPane=sashLight(crustUV-vec2(2.61,-.28),-.10);
  spill=leftPane*smoothstep(.05,.44,snowLight)+rightPane*smoothstep(.42,.81,snowLight);
  // A widening wedge of lamplight follows the swinging edge of the door.
  vec2 stepUV=crustUV-vec2(1.30,-.45);
  float reach=max(0.,stepUV.y);
  float threshold=abs(stepUV.x+.46*reach-.27*(1.-doorLight));
  float jamb=(.40+.24*reach)*doorLight;
  spill+=doorLight*1.32*(1.-smoothstep(jamb*.57,jamb+.035+.11*reach,threshold))*
    smoothstep(-.09,.23,stepUV.y)*(1.-smoothstep(.63,2.37,reach));
  spill+=lit*(1.09*snowPool(crustUV,vec2(-2.05,.64),vec2(1.14,1.37))+
              .39*snowPool(crustUV,vec2(-2.95,.14),vec2(1.39,1.01)));
} else if(snowChapter<1.5) {
  float street=.64+.29*sp.x+.15*sin(sp.x*1.07);
  pathInk=(1.-smoothstep(.20,.73,abs(sp.y-street)))*.67;
  // Follow the left-to-right lighting of the market garland.
  float start=.10+.64*smoothstep(-4.,3.4,sp.x);
  spill=smoothstep(start,start+.24,snowLight)*(
         snowPool(crustUV,vec2(-4.21,.33),vec2(1.26,1.16))+
         .81*snowPool(crustUV,vec2(.90,-.31),vec2(2.85,1.36))+
         .72*snowPool(crustUV,vec2(3.34,.51),vec2(1.11,1.32))+
         .38*snowPool(crustUV,vec2(-2.79,-.52),vec2(1.63,.95)));
} else if(snowChapter<2.5) {
  float z=sp.y-.83;
  float middle=-2.33-.72*z+.54*sin(z*1.35);
  float shore=abs(sp.x-middle)-(.55+.09*cos(sp.y*1.39))+(tuft-.5)*.045;
  water=1.-smoothstep(-.085,.025,shore);
  waterEdge=exp(-abs(shore+.055)*21.);
  // Moving striations run downstream. The calm water at the banks
  // holds a narrow strip of reflected light between bands of ice.
  float channel=(sp.x-middle)/(.55+.09*cos(sp.y*1.39));
  float wave=sp.y*18.-snowClock*4.8+2.8*channel*channel+tuft*4.;
  float fleck=sin(1.91*wave+channel*6.-snowClock*1.7);
  ripple=smoothstep(.78,1.25,sin(wave)+fleck*.37)*(.35+.65*bank);
  spill=lit*(snowPool(crustUV,vec2(-3.54,-.06),vec2(1.22,1.38))+
             snowPool(crustUV,vec2(2.82,-.81),vec2(1.17,1.29)));
} else if(snowChapter<3.5) {
  spill=lit*(snowPool(crustUV,vec2(-4.42,-.55),vec2(1.18,1.32))+
             .81*snowPool(crustUV,vec2(.54,.69),vec2(2.44,1.30)));
} else {
  float branches=1.-pow(max(0.,1.-snowLight),.30);
  spill=lit*(snowPool(crustUV,vec2(-4.17,.57),vec2(1.18,1.24))+
             .46*snowPool(crustUV,vec2(-2.31,-1.18),vec2(1.31,1.42)))+
        .77*smoothstep(.39,.84,branches)*snowPool(crustUV,vec2(.77,-.30),vec2(2.96,2.04));
}
float contact=texture2D(snowContact,vMapUv).r;
contact*=.86+.14*texture2D(snowContact,vMapUv,2.6).r;
contact=pow(contact,1.24);
float snowPacked=clamp(.78*pathInk+footInk,0.,1.);
// Broad changes in deposited powder stay visible at book scale. Higher bands
// progressively average to their mip levels when the leaf turns edge-on.
float wind=sin(sp.y*4.8+sp.x*.83+cloud*4.8+bank*2.4);
float drift=clamp(.49+1.05*(cloud-.5)+.75*(bank-.5)+.15*wind,0.,1.);
vec3 white=mix(vec3(.463,.593,.684),vec3(.890,.875,.832),drift);
white+=(tuft-.5)*.087;
// Fine wind crust breaks up the compacted shoulder; its leeward flank
// stays blue in shade while the raised grains catch the key light.
vec2 windUV=vec2(.76*sp.x-.20*sp.y,sp.y*1.7+sp.x*.28+cloud*.95);
float flutes=texture2D(snowGrain,windUV*.205+vec2(.44,.12)).r;
float crust=1.-smoothstep(.016,.115,abs(flutes-.49+(clumps.a-.5)*.036));
float scour=crust*smoothstep(.32,.65,bank)*(.36+.64*tuft);
white+=vec3(.14,.136,.122)*scour*(1.-pathInk);
white=mix(white,vec3(.321,.443,.538)+.073*drift,pathInk*.80);
white+=vec3(.100,.105,.103)*verge;
white*=1.-.43*footInk;
white+=vec3(.13,.126,.119)*rimTop;
// Cold interstices and illuminated, milk-white snow clumps carry texture
// chiefly in the diffuse component. Compaction fills the gaps between clumps.
// Wind-polished flats alternate with a few pockets of untouched granular snow.
float shelter=smoothstep(.29,.64,.39*bank+.32*tuft+.29*cloud+.055*(wind-1.));
float loose=(.40+.60*shelter)*(1.-.72*snowPacked)*(1.-water);
white*=1.-snowPores*loose*vec3(.27,.215,.16);
white+=looseTops*loose*vec3(.095,.092,.082);
white+=(grains.a-.5)*(.13-.053*snowPacked)*(1.-water);
vec3 creek=mix(vec3(.021,.107,.185),vec3(.117,.385,.433),bank);
creek+=vec3(.18,.23,.24)*ripple+waterEdge*vec3(.31,.30,.23);
white=mix(white,creek,water);
white*=mix(vec3(.22,.36,.47),vec3(1.),contact);
diffuseColor.rgb=mix(diffuseColor.rgb,white,snowCover);
float snowHeight=snowCover*((.017*bank+.022*cloud+.004*wind+.004*tuft+
    .005*scour+.0075*clumps.g+.0019*grains.g)*loose-.018*pathInk+.010*verge-.009*footInk+.0012*ripple*water+.0025*rimTop);
float crystal=smoothstep(.12,.73,clumps.b)*snowCover*loose;
`;

// Add the indirect amber component in linear light. Applying this as a tint
// to albedo would lose most of its red channel under a cool moonlit key.
const scatter = /* glsl */`
// The old cream paper catches the amber reflection from the cloth binding.
outgoingLight+=diffuseColor.rgb*vec3(.18,.068,.012)*(1.-snowCover);
float shadow=1.-smoothstep(.035,.36,reflectedLight.directDiffuse.g);
float moonlight=(.18+.51*shadow+.19*smoothstep(1.05,3.2,abs(sp.y)))*(1.-.80*lit*step(3.5,snowChapter));
outgoingLight*=1.-snowCover*moonlight*vec3(.225,.108,.015);
float scatterWeight=snowCover*contact*(.86+.19*powderBody+.11*drift-.15*footInk);
float warmth=spill*scatterWeight*(1.-.65*water);
// Each folded parcel casts amber onto the same local snow coordinates.
// Preserve the dark contact directly below the box.
float giftLight=0.;
for(int i=0;i<8;i++){
  if(i>=giftCount)break;
  vec4 gift=giftPools[i];
  vec2 d=(sp-gift.xy)*gift.z;
  float falloff=max(0.,1.-dot(d,d));
  giftLight+=falloff*falloff*gift.w;
}
warmth+=min(giftLight,1.35)*scatterWeight;
outgoingLight.b*=1.-.49*smoothstep(.015,1.10,warmth);
outgoingLight+=vec3(1.08,.47,.062)*warmth/(1.+outgoingLight.r*.79);
// A sparse set of stable facets catches the light in passing. Mip filtering
// removes glints as the curved leaf approaches a grazing angle.
float tilt=dot(normal,normalize(vViewPosition));
float flash=max(0.,sin(tilt*6.+dot(sp,vec2(6.7,4.1))+snowClock*1.52+bank*19.));
flash*=flash;flash*=flash;
outgoingLight+=mix(vec3(.63,.84,1.),vec3(1.,.84,.49),min(1.,warmth))*
               crystal*contact*(.038+.51*flash*flash);
`;

// Store clump height, small-scale ice scatter and sparse facets in a periodic
// tile. The mip chain averages the powder smoothly as a page turns edge-on.
function grainTexture(T) {
  const size=512;
  let seed=98374;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  function field(cells){
    const v=Float32Array.from({length:cells*cells},random);
    function at(x,y){return v[(y%cells)*cells+x%cells];}
    return (i,j)=>{
      const xx=i*cells/size,yy=j*cells/size,x=Math.floor(xx),y=Math.floor(yy);
      const a=xx-x,b=yy-y,s=a*a*(3-2*a),t=b*b*(3-2*b);
      return (at(x,y)*(1-s)+at(x+1,y)*s)*(1-t)+(at(x,y+1)*(1-s)+at(x+1,y+1)*s)*t;
    };
  }
  const broad=field(5),small=field(13),fine=field(83),group=field(24);
  const cells=48;
  const clusters=Array.from({length:cells*cells},()=>({
    x:.04+.92*random(),y:.04+.92*random(),
    strength:.58+.42*random(),width:1.15+random()*.85,shape:.68+random()*.63
  }));
  function clumpAt(x,y){
    const cx=Math.floor(x),cy=Math.floor(y);
    let highest=0;
    for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
      const crystal=clusters[((cy+j+cells)%cells)*cells+(cx+i+cells)%cells];
      const dx=x-cx-i-crystal.x,dy=y-cy-j-crystal.y;
      const d=(dx*dx*crystal.shape+dy*dy/crystal.shape)*crystal.width;
      const h=crystal.strength*Math.max(0,1.-d);
      highest=Math.max(highest,h*h);
    }
    return highest;
  }
  const bytes=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=(y*size+x)*4;
    const fineValue=fine(x,y),groupValue=group(x,y);
    const body=clumpAt(x*cells/size+.23*(groupValue-.5),y*cells/size+.20*(fineValue-.5));
    bytes[i]=255*(broad(x,y)*.64+small(x,y)*.36);
    bytes[i+1]=255*(body*.8+groupValue*.2);
    // Keep each reflective facet a few texels across so it survives the
    // first mip levels while the reader still sees individual snow grains.
    bytes[i+2]=body>.59&&groupValue>.81?255:0;
    bytes[i+3]=255*(fineValue*.69+groupValue*.21+random()*.10);
  }
  const map=new T.DataTexture(bytes,size,size);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
  map.anisotropy=4;map.needsUpdate=true;
  return map;
}

export function createPagePowder(T) {
  const grain=grainTexture(T);
  const blank=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1);
  blank.needsUpdate=true;
  const contacts=Array(5).fill(blank), bindings=new Map();
  const pools=Array.from({length:5},()=>Array.from({length:8},()=>new T.Vector4(0,0,0,0)));
  const count=Array(5).fill(0);
  function giftAt(chapter,x,z,height){
    const pool=pools[chapter][count[chapter]++].set(x,z,1/(1.41*height),0);
    // The opening spread is already bound before scenery is constructed.
    for(const u of bindings.values())if(u.chapter.value===chapter)u.giftCount.value=count[chapter];
    return pool;
  }
  const clock={value:0},door={value:0};
  function finish(material){
    const chapter={value:0},occlusion={value:contacts[0]},light={value:0};
    const giftPools={value:pools[0]},giftCount={value:count[0]};
    bindings.set(material,{chapter,occlusion,light,giftPools,giftCount});
    material.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,{snowGrain:{value:grain},snowChapter:chapter,snowContact:occlusion,
        snowClock:clock,snowLight:light,doorLight:door,giftPools,giftCount});
      shader.fragmentShader=declarations+shader.fragmentShader
        .replace('#include <map_fragment>','#include <map_fragment>\n'+surface)
        .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
          roughnessFactor=mix(roughnessFactor,mix(.985-.030*snowPacked,.69,water)-.145*crystal,snowCover);`)
        .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
          normal=snowNormal(normal,-vViewPosition,snowHeight);`)
        .replace('#include <opaque_fragment>',scatter+'\n#include <opaque_fragment>');
    };
    material.customProgramCacheKey=()=>'folio-moonlit-powder-4';
    return material;
  }
  function bind(material,chapter){
    const u=bindings.get(material);
    u.chapter.value=chapter;u.occlusion.value=contacts[chapter];
    u.giftPools.value=pools[chapter];u.giftCount.value=count[chapter];
  }
  function setContacts(chapter,texture){
    contacts[chapter]=texture;
    for(const u of bindings.values())if(u.chapter.value===chapter)u.occlusion.value=texture;
  }
  function update(time,activation=[],lanternOn=0,doorAngle=0){
    clock.value=time;door.value=doorAngle;
    // Older readers passed only the cottage and forest controls.
    if(typeof activation==='number')activation=[activation,0,lanternOn];
    for(const {chapter,light} of bindings.values())light.value=activation[chapter.value]??0;
  }
  return {finish,bind,setContacts,update,giftAt};
}

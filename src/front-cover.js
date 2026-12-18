// The outside of the left board faces down as the book comes to rest.
// Bind the artwork to its actual bottom cap, keeping the rounded bevel in cloth.
export function finishBoard(T,board,art,linen){
  const geo=board.geometry;
  const {position,uv,normal}=geo.attributes;
  const cloth=board.material;
  const gleam={value:-.4};
  const foil=new T.MeshStandardMaterial({
    map:art, bumpMap:linen, bumpScale:.013, roughness:.88, metalness:0
  });
  foil.onBeforeCompile=shader=>{
    shader.uniforms.foilSweep=gleam;
    shader.fragmentShader='uniform float foilSweep;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`#include <map_fragment>
        // Select warm gold ink in linear light. The red cloth stays diffuse.
        float foilInk=smoothstep(.038,.30,diffuseColor.g)*smoothstep(.16,.52,diffuseColor.r);
        float hinge=vMapUv.x-.022;
        float press=1.-.52*exp(-hinge*hinge*195000.)+.19*exp(-pow(abs(hinge+.005)*310.,2.));
        float weave=texture2D(bumpMap,vBumpMapUv*.36).r-.5;
        diffuseColor.rgb*=mix(vec3(.94,.8,1.22),vec3(1.,.97,.91),foilInk)*press;
        diffuseColor.rgb*=1.+.8*weave;
      `)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        roughnessFactor=mix(.93,.37+weave*.38,foilInk);`)
      .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
        metalnessFactor=foilInk*.34;`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        vec2 impression=vec2(dFdx(foilInk),dFdy(foilInk));
        normal=normalize(normal-vec3(impression*.26,0.));`)
      .replace('#include <opaque_fragment>',`
        float sweep=vMapUv.x+.40*(1.-vMapUv.y)-foilSweep+weave*.17;
        float reflection=.32+.57*exp(-sweep*sweep*15.)+1.08*exp(-sweep*sweep*190.);
        vec3 gold=mix(diffuseColor.rgb,vec3(1.,.57,.16),.39);
        outgoingLight+=gold*foilInk*reflection*(.63+.52*clamp(dot(normal,normalize(vViewPosition)),0.,1.));
        outgoingLight+=diffuseColor.rgb*vec3(.13,.048,.052)*(1.-foilInk);
        // The north star catches a short glint as the light passes over the title.
        vec2 star=abs((vMapUv-vec2(.5,.9))*vec2(1.,1.25));
        float peak=exp(-pow(abs(foilSweep-.64)*4.1,2.));
        float rays=exp(-min(star.x,star.y)*370.-length(star)*19.);
        outgoingLight+=vec3(1.,.69,.30)*peak*(rays*2.1+.36*exp(-length(star)*24.));
        // The tiny windows echo the house behind the cover.
        vec2 panes=vec2(abs(vMapUv.x-.494)-.099,(vMapUv.y-.222)*1.24);
        float light=smoothstep(.48,1.46,foilSweep)*exp(-dot(panes,panes)*570.);
        outgoingLight+=vec3(1.,.42,.051)*light*(.24+.83*foilInk);
        #include <opaque_fragment>`);
  };
  // ExtrudeGeometry is non-indexed. Its top and bottom caps share a draw group.
  geo.clearGroups();
  let start=0,material=0;
  for(let i=0;i<position.count;i+=3){
    const face=normal.getY(i)<-.9999?1:0;
    if(face!==material){
      if(i>start)geo.addGroup(start,i-start,material);
      start=i;material=face;
    }
    if(face)for(let k=i;k<i+3;k++)uv.setXY(k,.5-position.getX(k)/6.12,.5-position.getZ(k)/7.58);
  }
  geo.addGroup(start,position.count-start,material);
  board.material=[cloth,foil];
  board.name='Christmas Folded Atlas · gilt front board';
  return gleam;
}

// The rounded back of the case flexes around the signatures as the cover lifts.
// Each pair of narrow gold bands follows the same changing cross section.
export function caseSpine(T,root,cloth){
  const steps=28;
  const cuts=[-3.76,3.76];
  for(const band of [-3.39,-2.14,2.14,3.39])
    for(const offset of [-.086,-.060,-.027,.027,.060,.086])cuts.push(band+offset);
  cuts.sort((a,b)=>a-b);
  const ids=[],uv=[],colors=[];
  for(let j=0;j<cuts.length;j++){
    const d=Math.min(Math.abs(Math.abs(cuts[j])-3.39),Math.abs(Math.abs(cuts[j])-2.14));
    const c=new T.Color(d<.04?0xf5ce83:d<.08?0xa45537:0x60162a);
    for(let i=0;i<=steps;i++){
      colors.push(c.r,c.g,c.b);uv.push(i/steps*.15,cuts[j]*.13);
      if(i===steps||j===cuts.length-1)continue;
      const k=j*(steps+1)+i;
      ids.push(k,k+1,k+steps+1,k+1,k+steps+2,k+steps+1);
    }
  }
  const geo=new T.BufferGeometry(),xyz=new T.BufferAttribute(new Float32Array(colors.length),3);
  geo.setAttribute('position',xyz.setUsage(T.DynamicDrawUsage));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ids);
  const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.82,bumpMap:cloth,bumpScale:.012}));
  mesh.name='Flexible spine with raised bands';mesh.frustumCulled=false;
  mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);
  return (angle,pivot)=>{
    mesh.visible=angle<-.0001;
    if(!mesh.visible)return;
    for(let j=0;j<cuts.length;j++){
      const d=Math.min(Math.abs(Math.abs(cuts[j])-3.39),Math.abs(Math.abs(cuts[j])-2.14));
      const radius=pivot+.493+Math.max(0,.085-d)*.22;
      for(let i=0;i<=steps;i++){
        const a=i/steps*angle;
        xyz.setXYZ(j*(steps+1)+i,radius*Math.sin(a),pivot-radius*Math.cos(a),cuts[j]);
      }
    }
    xyz.needsUpdate=true;geo.computeVertexNormals();
  };
}

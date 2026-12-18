// Shallow paper pieces cut from the original print. Coordinates are percentages
// measured on each plate, with the origin at its top-left corner. Each piece
// is glued at the upper edge and lifted a little at the hanging edge.
const pieces={
  fir:[
    [[42,15],[48,9],[51,8],[56,14],[65,18],[61,19],[55,17],[55,20],[49,18],[46,21],[42,21],[38,23],[34,22]],
    [[23,36],[37,31],[46,27],[51,22],[54,24],[56,29],[66,31],[72,34],[73,37],[67,36],[61,37],[54,33],[52,37],[45,39],[40,41],[38,39],[29,43],[25,43],[22,45],[19,43]],
    [[15,56],[27,50],[36,46],[47,42],[50,44],[52,49],[48,51],[43,50],[41,54],[38,54],[37,52],[31,56],[27,55],[23,59],[21,58],[14,61],[10,61]],
    [[50,64],[58,59],[62,53],[66,51],[69,54],[72,54],[78,58],[87,61],[88,64],[82,63],[80,65],[73,62],[69,64],[65,61],[61,66],[57,65],[54,68],[50,69]],
    [[13,76],[22,72],[30,68],[39,64],[45,64],[49,67],[43,69],[44,73],[39,72],[35,76],[32,75],[28,79],[24,79],[21,81],[19,79],[14,83],[11,82]],
    [[53,82],[61,77],[66,74],[71,75],[77,76],[82,79],[91,83],[97,88],[91,87],[87,89],[82,85],[78,88],[73,85],[70,88],[67,85],[62,89],[60,87],[55,90],[53,88]]
  ],
  spruce:[
    [[25,31],[37,26],[46,23],[52,17],[55,16],[62,22],[71,25],[78,28],[74,29],[67,28],[63,30],[59,27],[54,30],[51,28],[47,32],[44,31],[41,34],[36,33],[31,35],[27,34],[21,36]],
    [[19,44],[29,37],[42,33],[48,29],[54,26],[57,33],[60,38],[55,39],[51,38],[48,42],[43,41],[39,45],[36,43],[33,47],[28,46],[24,48],[20,47],[16,50]],
    [[4,58],[16,54],[29,52],[40,48],[48,44],[52,43],[49,51],[45,53],[40,53],[37,56],[32,56],[27,58],[22,58],[17,61],[14,60],[9,62],[6,61]],
    [[26,71],[39,65],[47,60],[53,53],[57,55],[60,62],[68,67],[73,73],[70,76],[66,74],[64,77],[60,74],[57,78],[54,75],[51,78],[48,76],[45,79],[41,76],[37,78],[36,76],[30,79],[26,78],[21,79]]
  ],
  ribbonTree:[
    [[27,28],[44,25],[48,17],[51,17],[53,25],[60,28],[65,32],[60,33],[54,31],[50,32],[48,29],[44,33],[41,33],[37,35],[33,34],[28,36],[24,35]],
    [[18,44],[34,39],[45,33],[49,29],[49,40],[46,46],[42,50],[37,49],[33,51],[28,51],[24,53],[19,53],[16,52],[12,54]],
    [[48,43],[51,34],[55,36],[60,42],[68,45],[76,50],[74,53],[68,54],[62,52],[59,54],[53,52],[49,50]],
    [[42,65],[48,53],[50,46],[53,53],[56,60],[60,68],[64,73],[64,78],[59,79],[52,77],[47,76],[44,73],[41,72]]
  ],
  festivalTree:[
    [[21,41],[33,36],[43,33],[49,29],[57,35],[64,39],[71,41],[74,44],[70,45],[65,44],[61,46],[56,44],[51,47],[45,45],[39,47],[34,46],[29,47],[26,45],[21,46]],
    [[20,54],[36,48],[45,44],[51,42],[55,46],[62,49],[72,52],[81,55],[82,57],[75,58],[70,56],[67,59],[61,58],[58,60],[54,59],[48,61],[44,59],[39,61],[35,59],[29,61],[25,60],[18,62],[15,60]],
    [[30,69],[40,62],[48,56],[52,54],[58,59],[66,64],[75,67],[79,70],[75,72],[70,71],[66,73],[62,72],[57,74],[52,73],[47,76],[42,73],[37,76],[33,75],[28,77],[26,75]]
  ],
  mountain:[[[0,95],[4,72],[7,78],[14,50],[18,70],[22,52],[27,74],[31,64],[34,69],[37,54],[40,67],[44,61],[47,76],[51,65],[55,81],[61,74],[66,86],[72,80],[76,87],[80,85],[86,76],[90,64],[93,74],[96,65],[100,71],[100,100],[0,100]]],
  woods:[[[4,90],[9,86],[16,81],[24,82],[31,81],[37,85],[43,86],[51,80],[57,81],[64,78],[70,82],[76,82],[82,80],[89,80],[96,82],[97,100],[4,100]]],
  market:[[[13,36],[22,33],[31,24],[43,16],[51,9],[57,11],[64,21],[71,28],[79,33],[80,36],[71,35],[65,29],[58,21],[51,16],[45,20],[34,28],[24,36],[15,39]],
    [[17,36],[75,36],[76,40],[74,43],[71,44],[68,42],[66,44],[63,44],[60,42],[57,45],[55,44],[52,43],[49,45],[47,44],[45,42],[42,45],[39,44],[37,42],[34,44],[31,44],[29,42],[26,44],[23,44],[21,42],[19,43],[17,41]],
    [[20,66],[75,66],[76,69],[57,70],[50,80],[41,70],[20,70]]],
  workshop:[[[5,58],[14,37],[19,33],[24,42],[32,53],[30,56],[21,45],[18,40],[16,45],[10,55],[7,60]],
    [[25,54],[34,34],[42,16],[47,4],[50,1],[54,6],[60,22],[67,37],[72,51],[70,57],[66,49],[59,31],[51,12],[48,10],[43,23],[36,39],[29,56],[26,58]]]
};

const stockThickness=.031;
const cutEdges=new Map();
const hasShell=new Set(['cottage','mountain','woods','fir','spruce','ribbonTree','festivalTree',
  'market','workshop','ginger','cocoa','chalet','bridge','snowman','lantern','fence','sled','gifts',
  'holly','saplings','cane','rocker']);

export function printedPaper(T,map,bump){
  const mat=new T.MeshStandardMaterial({map,side:T.DoubleSide,alphaTest:.42,color:0xfffcf7,
    metalness:0,roughness:.97,bumpMap:bump,bumpScale:.0036});
  mat.userData.printedStock=true;
  return mat;
}

// The rag-stock channels encode pressed ridges, the laid pattern and pale
// fibres. A softer mip of the actual print raises snow and uninked highlights
// as a continuous shape instead of embossing every stroke or branch.
const printRelief=`
  vec3 rag=texture2D(bumpMap,vBumpMapUv).rgb;
  float laid=texture2D(bumpMap,vBumpMapUv*vec2(.68,1.43)+vec2(.31,.17)).g;
  vec4 wash=texture2D(map,vMapUv,1.35);
  vec3 ink=diffuseColor.rgb;
  vec3 weights=vec3(.2126,.7152,.0722);
  float value=dot(ink,weights);
  float raised=smoothstep(.16,.72,dot(wash.rgb,weights));
  float cut=1.-smoothstep(.33,.96,wash.a);
  float dry=.34*rag.b+.115*max(.0,rag.r-.48);
  // Keep the ink hues distinct in the shade. The gain tapers out before the
  // raised areas of unprinted paper, leaving their fibre pattern intact.
  ink=max(vec3(0.),mix(vec3(value),ink,1.085));
  ink*=1.+.11*smoothstep(.012,.10,value)*(1.-smoothstep(.17,.55,value));
  ink*=.976+.34*(rag.g-.52)+.20*(laid-.52);
  ink+=vec3(.34,.29,.23)*(dry+.007)*(1.-smoothstep(.12,.72,value));
  ink*=mix(vec3(.98,.975,.99),vec3(1.055,1.065,1.075),raised);
  diffuseColor.rgb=mix(ink,vec3(.83,.70,.50),.068*cut);

  // Convert height differences to slope in book units before the alpha test.
  // Clamp close-ups and oblique folds to keep the paper soft and matte.
  float relief=.007*raised-.0035*cut+bumpScale*(rag.r+.45*laid+.24*rag.b);
  vec2 pixelSize=vec2(length(dFdx(vViewPosition)),length(dFdy(vViewPosition)));
  vec2 stockSlope=clamp(vec2(dFdx(relief),dFdy(relief))/max(pixelSize,vec2(.006)),-.135,.135);
`;

// The chapter clipping hook and its material uniforms remain in the program.
export function finishStockShader(material){
  const edge=material.userData.paperCore;
  if(!edge&&!material.userData.printedStock)return material;
  const clip=material.onBeforeCompile, key=material.customProgramCacheKey();
  material.onBeforeCompile=function(shader,renderer){
    clip.call(this,shader,renderer);
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
      '#include <map_fragment>\n'+(edge?'diffuseColor.rgb=vec3(1.0);':printRelief));
    if(!edge)shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',
      'normal=perturbNormalArb(-vViewPosition,normal,stockSlope,faceDirection);');
  };
  material.customProgramCacheKey=()=>key+(edge?'-stock-cut':'-stock-print');
  return material;
}

function contour(map){
  if(cutEdges.has(map))return cutEdges.get(map);
  const im=map.image,c=document.createElement('canvas'),k=210/Math.max(im.width,im.height);
  c.width=Math.max(12,Math.round(im.width*k));c.height=Math.max(12,Math.round(im.height*k));
  const ctx=c.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(im,0,0,c.width,c.height);
  const pixels=ctx.getImageData(0,0,c.width,c.height).data;
  const W=c.width,H=c.height,lines=[];
  const opacity=(x,y)=>x<0||y<0||x>=W||y>=H?0:pixels[4*(y*W+x)+3];
  for(let y=-1;y<H;y++)for(let x=-1;x<W;x++){
    const corners=[[x,y],[x+1,y],[x+1,y+1],[x,y+1]];
    const a=corners.map(([cx,cy])=>opacity(cx,cy));
    const points=[];
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      if((a[i]>=107)===(a[j]>=107))continue;
      const t=(107-a[i])/(a[j]-a[i]);
      points.push([(corners[i][0]+.5+t*(corners[j][0]-corners[i][0]))/W,
        (corners[i][1]+.5+t*(corners[j][1]-corners[i][1]))/H]);
    }
    for(let i=0;i<points.length;i+=2)lines.push([points[i],points[i+1]]);
  }
  cutEdges.set(map,lines);return lines;
}

export function addCutLayers(T,name,face,height,crease,foot,depth,core){
  if(!hasShell.has(name))return;
  const tops=[],topUV=[],sides=[],sideUV=[],tints=[];
  const vertex=(p,z)=>[p[0]-.5,Math.max(0,1-p[1]-foot),
    z-Math.max(0,Math.abs(p[0]-.5)-.23)*crease+Math.max(0,foot-(1-p[1]))*height];
  const uv=p=>[p[0],1-p[1]];
  function edge(a,b,base,za,zb,split,shade,lip){
    // The compressed pulp at the root of a lifted piece is in shade even
    // when it is too small for a shadow-map texel. The cut lip catches light.
    const rootOcclusion=base<0?.22:.50;
    for(const [lo,hi,color] of [[0,split,shade],[split,1,lip]]){
      for(const [p,h,f] of [[a,za,lo],[b,zb,lo],[b,zb,hi],
        [a,za,lo],[b,zb,hi],[a,za,hi]]){
        sides.push(...vertex(p,base+(h-base)*f));sideUV.push(...uv(p));
        const light=1.-rootOcclusion*(1.-f);
        tints.push(color.r*light,color.g*light,color.b*light);
      }
    }
  }
  const bevel=new T.Color(0xb6a585),pulp=new T.Color(0xf1e5ca),fold=new T.Color(0x887c6c);
  for(const [a,b] of contour(face.material.map))edge(a,b,-stockThickness,0,0,.67,bevel,pulp);
  for(const loop of (pieces[name]??[])){
    const path=loop.map(([x,y])=>[x*.01,y*.01]),ys=path.map(p=>p[1]),lo=Math.min(...ys),hi=Math.max(...ys);
    const rise=(p)=>height*(.004+.051*(p[1]-lo)/(hi-lo));
    const triangles=T.ShapeUtils.triangulateShape(path.map(p=>new T.Vector2(p[0],1-p[1])),[]);
    for(const tri of triangles)for(const i of tri){
      tops.push(...vertex(path[i],rise(path[i])));topUV.push(...uv(path[i]));
    }
    for(let i=0;i<path.length;i++){
      const a=path[i],b=path[(i+1)%path.length];
      edge(a,b,.001,rise(a),rise(b),.84,fold,pulp);
    }
  }
  function sheet(points,uvs,colors,material,label){
    if(!points.length)return;
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(points,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
    if(colors)g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    g.computeVertexNormals();
    const mesh=new T.Mesh(g,material);mesh.name=label;
    mesh.castShadow=mesh.receiveShadow=true;mesh.customDepthMaterial=depth;
    face.add(mesh);
  }
  sheet(tops,topUV,null,face.material,'Lifted print layers');
  sheet(sides,sideUV,tints,core,'Cut paper core');
}

export { stockThickness };


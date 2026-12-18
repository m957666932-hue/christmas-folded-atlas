// Each bank is a closed sweep. Its cross-section curls back underneath the nose.
// The same sweep flattens against the tangent of the leaf when the book turns.
const banks = [
  [['front',-2.79,1.49,1.78,.41,.23],['front',3.54,1.09,1.88,.27,.14],['right',.85,1.31,1.50,.39,.18]],
  [['front',2.59,1.63,1.49,.38,.23],['left',1.03,1.46,1.26,.38,.18]],
  [['front',-2.06,1.04,1.34,.42,.19],['right',1.22,1.57,1.68,.53,.26]],
  [['front',-2.34,1.28,1.58,.36,.25],['right',.74,1.35,1.38,.46,.23]],
  [['front',2.95,1.85,1.77,.54,.27],['left',.83,1.57,1.60,.51,.25]],
];
const clamp=v=>Math.max(0,Math.min(1,v));
function smooth(a,b,v){const t=clamp((v-a)/(b-a));return t*t*(3-2*t);}

function snowGrain(T){
  const c=document.createElement('canvas');c.width=c.height=192;
  const ctx=c.getContext('2d'),data=ctx.createImageData(c.width,c.height);
  let seed=14653;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(let i=0;i<data.data.length;i+=4){
    const value=124+(rand()+rand()+rand()-1.5)*51;
    data.data.set([value,value,value,255],i);
  }
  ctx.putImageData(data,0,0);
  const tex=new T.CanvasTexture(c);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(7.0,4.2);return tex;
}

export function createSnowLips(T,book,relief){
  const root=new T.Group();root.name='Powder cornices at the fore-edge';
  const grain=snowGrain(T),layers=[],edges=banks.map(()=>[]);
  const white=new T.Color('#f1f3ea'),blue=new T.Color('#839eb2'),color=new T.Color(),soil=new T.Color();
  for(const [ch,spread] of banks.entries()){
    const mat=book.clipPaperMaterial(new T.MeshStandardMaterial({map:relief.ink(ch),vertexColors:true,roughness:.97,
      bumpMap:grain,bumpScale:.021,side:T.DoubleSide}),ch);
    const depthMat=book.clipPaperMaterial(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide}),ch);
    for(const [id,[edge,center,half,run,rise,over]] of spread.entries()){
      const front=edge==='front',sign=edge==='left'?-1:1,limit=front?3.6:6,rows=38;
      const coords=(along,out)=>front?[along,out]:[out*sign,along];
      const rest=[],colors=[],uv=[],indices=[];
      // inward-to-outward profiles across the top, round the edge and along its underside
      const sections=[0,.10,.22,.36,.49,.63,.75,.84,.91,.96,.99,1,1.01,1,.975,.94,.86,.60,.26,0];
      const cols=sections.length;
      for(let i=0;i<=rows;i++){
        const u=2*i/rows-1;
        const phase=ch*1.31+id*2.77;
        const scallop=.70+.15*Math.sin(u*5.1+phase)+.11*Math.cos(u*9.1-phase);
        const envelope=Math.pow(Math.max(0,1-u*u),.70);
        const tongue=envelope*(.76+.24*scallop);
        const along=center+half*u;
        const tip=limit-.99+(1.04+over)*tongue+envelope*(.12*Math.sin(u*6.5+phase)+.046*Math.sin(15*u+phase));
        const heel=limit-run-.27+Math.abs(u)*.21;
        const drop=smooth(limit-.13,limit+.09,tip);
        for(const [j,q] of sections.entries()){
          const out=heel+(tip-heel)*q;
          const [x,z]=coords(along,out);
          const ground=relief.height(x,z,ch);
          const lip=(.66+.34*scallop)*rise*envelope;
          let height,shade;
          if(j<=11){
            const cap=smooth(.17,.75,q)*(1-.57*smooth(.82,1,q));
            const fold=.045*Math.sin(10*u+phase+4*q)*Math.sin(Math.PI*q);
            height=ground-.045+(lip*cap+fold*envelope)*smooth(.08,.35,q);
            shade=.07+.11*(1-envelope)+.12*Math.sin(5*u+4*q+phase)**2+.21*smooth(.83,1,q);
          }else{
            const eave= [ .18,-.06,-.24,-.33,-.19,0,0,0 ][j-12];
            const throat=rise*envelope*eave;
            // Inside the margin the lower crust meets the paper, beyond it the crust hangs free.
            // A buried underside cannot cut through the crest when the hillside changes grade.
            height=j===12?ground-.037+throat:j===13?-.009+throat*drop:-.065+throat*drop;
            shade=j<14?.34:.62+.14*drop;
          }
          rest.push(x,height,z);
          color.copy(white).lerp(blue,clamp(shade));
          if(j<=11)color.lerp(relief.surfaceTint(x,z,ch,soil),1-smooth(.28,.79,q)*envelope);
          colors.push(color.r,color.g,color.b);
          uv.push(.5+x/12,.5-z/7.2);
          if(i<rows&&j<cols-1){
            const a=i*cols+j,b=a+cols,c=a+1,d=b+1;
            if(front||sign<0)indices.push(a,c,b,b,c,d);else indices.push(a,b,c,b,d,c);
          }
        }
        if(i===Math.round(rows/2)){
          const [x,z]=coords(along,tip-.004);
          edges[ch].push({x,z,y:book.surface(x,z,ch,ch).y-.06*drop});
        }
      }
      const geo=new T.BufferGeometry(),pos=new T.Float32BufferAttribute(new Float32Array(rest.length),3);
      pos.setUsage(T.DynamicDrawUsage);geo.setAttribute('position',pos);
      geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(indices);
      const mesh=new T.Mesh(geo,mat);mesh.name='Overhanging snow '+edge;mesh.frustumCulled=false;
      mesh.castShadow=mesh.receiveShadow=true;mesh.customDepthMaterial=depthMat;root.add(mesh);
      layers.push({mesh,geo,pos,rest,ch});
    }
  }
  let prev=-1;
  function update(p){
    if(p===prev)return;prev=p;
    for(const {mesh,geo,pos,rest,ch} of layers){
      const open=1-Math.abs(p-ch);mesh.visible=open>.14;
      if(!mesh.visible)continue;
      const expansion=smooth(.19,.96,open);
      for(let i=0;i<pos.count;i++){
        const j=3*i,rx=rest[j],rz=rest[j+2];
        // Draw the lip inside the paper outline as the book closes.
        const innerX=Math.max(-5.97,Math.min(5.97,rx));
        const x=innerX+(rx-innerX)*expansion;
        const z=Math.min(rz,3.56)+Math.max(0,rz-3.56)*expansion;
        const anchorX=Math.max(-6,Math.min(6,x)),page=book.surface(anchorX,z,ch,p),ext=x-anchorX;
        const d=.018+(rest[j+1]-.018)*expansion;
        const cs=Math.cos(page.angle),sn=Math.sin(page.angle);
        pos.setXYZ(i,page.x+cs*ext-sn*d,page.y+sn*ext+cs*d,z);
      }
      pos.needsUpdate=true;geo.computeVertexNormals();
    }
  }
  update(0);
  return {root,update,edges};
}

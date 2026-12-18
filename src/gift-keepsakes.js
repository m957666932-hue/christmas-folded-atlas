// Each illustration is a pair of registered gouache prints. The second sheet
// stands a little proud of the first, like a glued-on wing or a saddle blanket.
const designs=[
  ['winter-robin','Winter Robin'],
  ['gingerbread-cottage','Gingerbread Cottage'],
  ['sleigh-bells','Sleigh Bells'],
  ['rocking-horse','Rocking Horse'],
  ['starlight-lantern','Starlight Lantern'],
  ['toy-soldier','Toy Soldier'],
  ['frost-rosette','Frost Rosette']
];
export const keepsakes=designs.map(([id,name])=>({
  id,name,image:new URL('../assets/keepsakes/'+id+'.svg',import.meta.url).href
}));

async function printLayer(doc,removeId){
  const copy=doc.documentElement.cloneNode(true);
  copy.querySelector('#'+removeId).remove();
  const blob=new Blob([new XMLSerializer().serializeToString(copy)],{type:'image/svg+xml'});
  const url=URL.createObjectURL(blob);
  try{
    const image=new Image();image.src=url;await image.decode();
    const sheet=document.createElement('canvas');sheet.width=sheet.height=384;
    sheet.getContext('2d').drawImage(image,0,0,384,384);
    return sheet;
  }finally{URL.revokeObjectURL(url);}
}

function relief(T,base,inlay){
  const preview=document.createElement('canvas');preview.width=preview.height=96;
  const ctx=preview.getContext('2d',{willReadFrequently:true});
  const layers=[base,inlay].map(image=>{
    ctx.clearRect(0,0,96,96);ctx.drawImage(image,0,0,96,96);
    return ctx.getImageData(0,0,96,96).data;
  });
  let top=96,bottom=0,left=96,right=0;
  for(let i=0;i<96*96;i++)if(layers.some(data=>data[4*i+3]>100)){
    const x=i%96,y=Math.floor(i/96);left=Math.min(x,left);right=Math.max(x+1,right);
    top=Math.min(y,top);bottom=Math.max(y+1,bottom);
  }
  const height=bottom-top,middle=(right+left)/2;
  const board=new T.PlaneGeometry(96/height,96/height);
  board.translate((48-middle)/height,(bottom-48)/height,0);
  const edgeMaterial=new T.MeshLambertMaterial({color:0xcbb58f,side:T.DoubleSide});
  const parts=[];
  for(const [n,sheet] of [base,inlay].entries()){
    const map=new T.CanvasTexture(sheet);
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    const ink=new T.MeshLambertMaterial({map,alphaTest:.42,side:T.DoubleSide});
    const depth=new T.MeshDepthMaterial({map,alphaTest:.42,depthPacking:T.RGBADepthPacking,side:T.DoubleSide});
    const z=n*.033,verts=[],data=layers[n];
    const inside=(x,y)=>x>=0&&y>=0&&x<96&&y<96&&data[(y*96+x)*4+3]>108;
    function edge(ax,ay,bx,by){
      const a=(ax-middle)/height,b=(bottom-ay)/height,c=(bx-middle)/height,d=(bottom-by)/height;
      verts.push(a,b,z,c,d,z,c,d,z-.019,a,b,z,c,d,z-.019,a,b,z-.019);
    }
    for(let y=top;y<bottom;y++)for(let x=left;x<right;x++){
      if(!inside(x,y))continue;
      if(!inside(x-1,y))edge(x,y,x,y+1);
      if(!inside(x+1,y))edge(x+1,y+1,x+1,y);
      if(!inside(x,y-1))edge(x+1,y,x,y);
      if(!inside(x,y+1))edge(x,y+1,x+1,y+1);
    }
    const cuts=new T.BufferGeometry();cuts.setAttribute('position',new T.Float32BufferAttribute(verts,3));
    cuts.computeVertexNormals();parts.push({ink,depth,board,cuts,z});
  }
  return ()=>{
    const group=new T.Group();
    for(const p of parts){
      const front=new T.Mesh(p.board,p.ink);front.position.z=p.z;
      front.castShadow=front.receiveShadow=true;front.customDepthMaterial=p.depth;
      const wall=new T.Mesh(p.cuts,edgeMaterial);wall.receiveShadow=true;
      group.add(front,wall);
    }
    return group;
  };
}

export async function prepareKeepsakes(T){
  const prints=await Promise.all(keepsakes.map(async design=>{
    const response=await fetch(design.image);
    if(!response.ok)throw new Error('Could not load '+design.name);
    const doc=new DOMParser().parseFromString(await response.text(),'image/svg+xml');
    const [base,inlay]=await Promise.all([printLayer(doc,'inlay'),printLayer(doc,'base')]);
    return relief(T,base,inlay);
  }));
  return index=>{
    const i=((index%prints.length)+prints.length)%prints.length;
    const group=prints[i]();group.name=keepsakes[i].name;return group;
  };
}

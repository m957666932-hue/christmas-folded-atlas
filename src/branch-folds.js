import {winterBreeze} from './winter-air.js';
import { trimBranch } from './railway.js';

// The first point of each cutting line is the pin on the trunk. The rest
// follow the outside of one spray, in percent of its original watercolour.
// Avoid repeating the ornaments, tree stand and gifts in the back layers.
const sprays={
  fir:[
    [51,10, 43,10, 32,16, 35,18, 41,17, 39,20, 46,17, 51,15],
    [52,22, 61,24, 70,25, 78,32, 72,33, 65,32, 63,34, 60,32, 57,34, 52,29],
    [50,35, 42,38, 27,41, 17,45, 12,51, 19,54, 22,52, 24,53, 31,49, 34,51, 41,46, 50,43],
    [52,49, 65,49, 78,50, 85,54, 91,61, 81,61, 78,60, 76,64, 71,62, 69,65, 65,62, 61,65, 54,60],
    [46,57, 31,57, 17,61, 3,73, 7,76, 13,73, 16,75, 21,71, 23,72, 28,68, 32,69, 36,66, 44,62],
    [51,73, 65,75, 79,76, 91,81, 100,89, 95,92, 88,90, 84,92, 80,90, 76,91, 72,88, 67,92, 63,89, 59,91, 51,83]
  ],
  spruce:[
    [51,15, 42,19, 34,23, 42,23, 44,22, 49,24, 52,21],
    [54,19, 64,21, 78,22, 83,30, 75,31, 73,34, 68,31, 66,34, 60,32, 56,30],
    [50,27, 38,31, 27,37, 12,48, 12,53, 21,52, 24,49, 29,50, 33,47, 37,47, 42,43, 50,40],
    [54,32, 77,33, 95,38, 88,42, 84,40, 84,43, 80,42, 78,46, 73,43, 71,46, 65,42, 59,42],
    [49,48, 35,51, 20,53, 3,60, 7,62, 12,61, 8,66, 15,65, 16,68, 21,65, 25,66, 30,63, 34,64, 47,57],
    [56,50, 67,55, 84,55, 98,60, 100,66, 88,65, 89,68, 83,66, 76,69, 71,66, 69,68, 66,64, 57,59]
  ],
  ribbonTree:[
    [52,15, 44,19, 30,26, 37,26, 40,25, 46,26, 51,22],
    [53,20, 65,24, 76,32, 70,34, 64,32, 63,34, 58,31, 53,29],
    [49,32, 36,36, 19,40, 16,45, 28,44, 32,43, 37,44, 44,41, 49,40],
    [54,38, 68,40, 81,44, 92,53, 83,55, 76,53, 70,56, 63,54, 62,52, 54,50],
    [49,52, 36,54, 16,57, 1,67, 11,68, 17,66, 22,68, 28,67, 35,64, 40,66, 46,61],
    [52,60, 75,65, 90,68, 100,76, 96,78, 90,77, 84,80, 77,78, 74,76, 69,78, 61,72, 55,73]
  ],
  festivalTree:[
    [46,32, 33,31, 19,36, 16,43, 22,45, 28,43, 27,45, 35,44, 41,40, 45,40],
    [54,37, 65,38, 73,40, 83,46, 77,48, 74,47, 75,50, 70,51, 64,49, 61,50, 52,45],
    [46,43, 31,47, 17,51, 10,56, 9,61, 15,62, 21,60, 24,61, 28,58, 32,59, 38,54, 44,53],
    [53,45, 69,49, 78,50, 89,58, 85,60, 81,60, 82,62, 74,60, 71,61, 65,58, 57,58],
    [46,56, 30,60, 18,61, 4,66, 0,71, 10,71, 7,74, 12,73, 16,74, 23,72, 29,72, 38,66, 44,65],
    [54,62, 67,64, 85,65, 94,69, 100,80, 91,80, 86,76, 85,79, 80,78, 74,74, 65,74, 59,71]
  ]
};

// z is measured in book units, x and y are normalized within the print.
// The centre score comes forward. The outer shoulder folds back more
// steeply. Fade the fold above the trunk and below the star / bird perch.
function crown(tree){
  const {width,name,crease}=tree;
  const base={fir:.16,spruce:.22,ribbonTree:.30,festivalTree:.32}[name];
  const tip={fir:.96,spruce:.97,ribbonTree:.86,festivalTree:.80}[name];
  return (x,y)=>{
    const r=Math.abs(x);
    const foot=Math.max(0,Math.min(1,y/base));
    const top=Math.max(0,Math.min(1,(tip-y)/.18));
    const rise=.205*Math.min(1,(tip-y)/(tip-.39));
    const depth=width*(rise-.47*r-.47*Math.max(0,r-.20));
    return foot*top*depth-Math.max(0,r-.23)*crease;
  };
}

// Old die cuts contain a few very long triangles straddling the tree's
// centre. Split those spans before lifting, so the middle score cannot
// poke through an overhanging piece. Interpolate UVs in the flat print.
function subdivide(T,g){
  const pos=[],uv=[],attr=g.attributes.position;
  function vertex(i){return [attr.getX(i),attr.getY(i),attr.getZ(i)];}
  function triangle(a,b,c){
    const corners=[a,b,c];
    for(let i=0;i<3;i++){
      const p=corners[i],q=corners[(i+1)%3],r=corners[(i+2)%3];
      if(Math.abs(p[0]-q[0])<.085&&Math.abs(p[1]-q[1])<.085)continue;
      const mid=[(p[0]+q[0])*.5,(p[1]+q[1])*.5,(p[2]+q[2])*.5];
      triangle(p,mid,r);triangle(mid,q,r);return;
    }
    for(const p of corners){pos.push(...p);uv.push(p[0]+.5,p[1]);}
  }
  for(let i=0;i<attr.count;i+=3)triangle(vertex(i),vertex(i+1),vertex(i+2));
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.deleteAttribute('normal');
}

function foldPrint(T,tree,profile,ch){
  const {face,pose,height,crease}=tree;
  const back=pose.children.find(m=>m.isMesh&&m!==face&&m.geometry===face.geometry);
  const plate=new T.PlaneGeometry(1,1,20,24).translate(0,.5,0);
  // The original flat plate is shared with the other figures in the book.
  face.geometry=plate;
  if(back)back.geometry=plate;
  const layers=face.getObjectByName('Lifted print layers');
  const edges=face.getObjectByName('Cut paper core');
  subdivide(T,layers.geometry);
  for(const g of [plate,layers.geometry,edges.geometry]){
    const xyz=g.attributes.position;
    for(let i=0;i<xyz.count;i++){
      const x=xyz.getX(i),y=xyz.getY(i),curve=profile(x,y);
      const lift=g===plate?0:xyz.getZ(i)+Math.max(0,Math.abs(x)-.23)*crease;
      const k=trimBranch(ch,tree,x*tree.width,y*height,curve);
      xyz.setXYZ(i,x*k,y+.15*curve/height,curve*k+(lift>0?lift*1.21:lift));
    }
    g.computeVertexNormals();
  }
  // Register lights to the first sheet under each bulb, including the
  // elevated snow tabs. All work is done once, before applying page poses.
  const bulbs=pose.children.filter(m=>m.userData.paperGlow);
  if(bulbs.length){
    const ribbon=[[419,334],[205,474],[269,501],[533,565],[418,643],[352,660],
      [107,681],[388,350],[301,486],[224,451]];
    const ray=new T.Raycaster();
    pose.updateWorldMatrix(true,true);
    ray.ray.direction.set(0,0,-1).transformDirection(pose.matrixWorld);
    bulbs.forEach((bulb,i)=>{
      const p=bulb.position;
      if(tree.name==='ribbonTree'&&ribbon[i]){
        const [px,py]=ribbon[i];
        p.set((px/675-.5)*tree.width,(1-py/1000)*height,0);
        bulb.scale.setScalar(.25);
      }
      const z=profile(p.x/tree.width,p.y/height);
      p.y+=.15*z;
      ray.ray.origin.copy(p).setZ(2).applyMatrix4(pose.matrixWorld);
      const hit=ray.intersectObjects([face,layers],false)[0];
      p.z=(hit?pose.worldToLocal(hit.point).z:z)+.036;
    });
  }
  const powder=pose.getObjectByName('Branch snow');
  if(powder)powder.position.z=.21*tree.width;
}

// A second fan opens behind the carrier. Each tier swings around its
// own V fold with a small time lag. One indexed mesh per tree includes
// all the movable boughs, with the same ink and shadow cut as the front.
function fan(T,tree,profile,effects,phase,ch){
  const {height,width,face,pose}=tree;
  const uv=[],triangles=[],boughs=[];
  for(const [i,outline] of sprays[tree.name].entries()){
    const first=uv.length/2,path=[];
    for(let j=0;j<outline.length;j+=2){
      const x=outline[j]*.01,y=1-outline[j+1]*.01;
      path.push(new T.Vector2(x,y));uv.push(x,y);
    }
    for(const tri of T.ShapeUtils.triangulateShape(path,[]))triangles.push(...tri.map(k=>k+first));
    const pin=path[0],side=i%2?1:-1;
    const x=(pin.x-.5)*width,z=profile(pin.x-.5,pin.y)-.04;
    const y=height*pin.y+.15*z;
    const points=path.map(p=>[Math.abs(pin.x-p.x)*width,(p.y-pin.y)*height]);
    boughs.push({first,x,y,z,side,points});
  }
  const g=new T.BufferGeometry();
  const pos=new T.BufferAttribute(new Float32Array(uv.length/2*3),3).setUsage(T.DynamicDrawUsage);
  g.setIndex(triangles);g.setAttribute('position',pos);g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  const mesh=new T.Mesh(g,face.material);
  mesh.name='Hinged branch fan';mesh.customDepthMaterial=face.customDepthMaterial;
  mesh.castShadow=mesh.receiveShadow=true;
  pose.add(mesh);
  const yaw=pose.rotation.y;
  effects.push((t,on,reduced,open)=>{
    const wind=reduced?0:winterBreeze(Math.max(0,t-.32-.07*phase));
    const spread=T.MathUtils.smoothstep(open,.55,.965);
    const sway=reduced?0:spread*(.008*Math.sin(t*1.42+phase)+.025*wind);
    if(ch!==0)pose.rotation.z=-sway;
    pose.rotation.y=yaw+sway*.92;
    for(let i=0;i<boughs.length;i++){
      const {first,x,y,z,side,points}=boughs[i];
      const gust=reduced?0:spread*(.028*Math.sin(t*2.12+phase+i)+wind*.066*Math.cos(t*3.3-i*.48));
      const angle=1.42+spread*(-.68+.09*Math.sin(i*4.1+phase))+gust;
      const dx=Math.cos(angle)*1.38*side,dz=-Math.sin(angle)*1.38;
      for(let k=0;k<points.length;k++){
        const [run,drop]=points[k];
        const px=x+dx*run,py=y+drop+run*(gust-.13),pz=z+dz*run;
        const length=trimBranch(ch,tree,px,py,pz);
        pos.setXYZ(first+k,px*length,py,pz*length);
      }
    }
    pos.needsUpdate=true;
    g.computeVertexNormals();
    g.boundingSphere=null;
  });
}

export function installBranchFolds(T,{chapters,effects}){
  chapters.forEach((cards,ch)=>{
    for(const tree of cards){
      if(!Object.hasOwn(sprays,tree.name))continue;
      const profile=crown(tree);
      foldPrint(T,tree,profile,ch);
      fan(T,tree,profile,effects[ch],tree.x*.52+3.15,ch);
    }
  });
}

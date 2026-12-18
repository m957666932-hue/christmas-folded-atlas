// Part of the wide facade reaches across the gutter. Fold its left wing toward
// the porch along a vertical score, preserving the scale of the door and roof.
// The print, relief layers, glass and paper core all share this score even
// though each has its own local coordinates.
export function scoreCottage(T,card){
  const score=-.205*card.width;
  const pieces=[];
  const p=new T.Vector3();
  const pose=card.pose;
  pose.updateWorldMatrix(true,true);
  const relative=pose.matrixWorld.clone().invert();
  pose.traverse(node=>{
    if(!node.isMesh||node.material.blending===T.AdditiveBlending)return;
    const src=node.geometry.attributes.position;
    const toPose=new T.Matrix4().multiplyMatrices(relative,node.matrixWorld);
    const fromPose=toPose.clone().invert();
    const folded=[];
    for(let i=0;i<src.count;i++){
      p.fromBufferAttribute(src,i).applyMatrix4(toPose);
      if(p.x<score)folded.push([i,p.x-score,p.y,p.z]);
    }
    if(!folded.length)return;
    const geo=node.geometry=node.geometry.clone();
    const xyz=geo.attributes.position;
    xyz.setUsage(T.DynamicDrawUsage);
    pieces.push({geo,xyz,fromPose,folded,rest:src.array,normals:geo.attributes.normal?.array.slice()});
  });
  let previous=1;
  return open=>{
    const spread=T.MathUtils.smoothstep(open,.46,.93);
    if(spread===previous)return;
    previous=spread;
    const theta=1.85*(1-spread),c=Math.cos(theta),s=Math.sin(theta);
    for(const {geo,xyz,fromPose,folded,rest,normals} of pieces){
      if(spread===1){
        xyz.array.set(rest);
        if(normals){
          geo.attributes.normal.array.set(normals);
          geo.attributes.normal.needsUpdate=true;
        }
      }else{
        for(const [i,x,y,z] of folded){
          p.set(score+x*c+z*s,y,z*c-x*s).applyMatrix4(fromPose);
          xyz.setXYZ(i,p.x,p.y,p.z);
        }
        if(normals)geo.computeVertexNormals();
      }
      xyz.needsUpdate=true;
      geo.boundingSphere=null;
    }
  };
}

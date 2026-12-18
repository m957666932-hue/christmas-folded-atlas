// Bake the lower silhouette of each stationary cutout into the same coordinate
// system as the printed spread. The diffuse shadow follows a curling sheet.
import { railImpression } from './railway.js';

export function bakeSnowContacts(T,book,chapters){
  const profiles=new Map();
  function lowerEdge(image){
    if(profiles.has(image))return profiles.get(image);
    const c=document.createElement('canvas');
    c.width=72;c.height=80;
    const ctx=c.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(image,0,0,c.width,c.height);
    const {data}=ctx.getImageData(0,0,c.width,c.height);
    const result=Array.from({length:c.width},(_,x)=>{
      for(let y=c.height-1;y>=0;y--){
        if(data[4*(y*c.width+x)+3]>115)return 1-(y+.5)/c.height;
      }
      return 1;
    });
    profiles.set(image,result);return result;
  }
  function ellipse(ctx,x,z,rx,rz,alpha,yaw=0){
    ctx.save();ctx.translate(x,z);ctx.rotate(-yaw);ctx.scale(rx,rz);
    const g=ctx.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,'rgba(0,0,0,'+alpha+')');
    g.addColorStop(.46,'rgba(0,0,0,'+alpha*.48+')');
    g.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
  }
  chapters.forEach((cards,ch)=>{
    const c=document.createElement('canvas');c.width=960;c.height=576;
    const ctx=c.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);
    ctx.setTransform(80,0,0,80,480,288);
    railImpression(ctx,ch);
    for(const card of cards){
      const {name,width,height,face,x,z,lift,crease,foot}=card;
      if(lift>0||name==='trout'||(name==='fox'&&ch===0))continue;
      const yaw=card.pose.rotation.y;
      if(name==='present'){
        card.inkClearance=0;
        ellipse(ctx,x+.025,z+.014,width*.82,card.depth*.91,.32,yaw);
        ellipse(ctx,x,z,width*.60,card.depth*.66,.31,yaw);
        continue;
      }
      const image=face.material.map.image;
      const contour=lowerEdge(image);
      // Remove the transparent pixel border around a resting print. The
      // half-sample compensates for measuring at the centre of the last texel.
      card.inkClearance=Math.min(.045,Math.max(0,Math.min(...contour)-.5/80-foot)*height);
      let first=1,last=0;
      for(let i=0;i<contour.length;i++){
        const u=(i+.5)/contour.length-.5;
        const above=Math.max(0,contour[i]-foot)*height;
        if(above>.32)continue;
        first=Math.min(first,u);last=Math.max(last,u);
        // Apply the same wing crease and yaw as the lower edge of the paper.
        const localZ=-Math.max(0,Math.abs(u)-.23)*crease+Math.max(0,foot-contour[i])*height;
        const px=x+Math.cos(yaw)*width*u+Math.sin(yaw)*localZ;
        const pz=z-Math.sin(yaw)*width*u+Math.cos(yaw)*localZ;
        const fade=Math.exp(-7.2*above);
        ellipse(ctx,px,pz+.012,.072+width/72,.063+.12*fade,(.073+.084*fade)*fade,yaw);
      }
      if(first>last)continue;
      const center=(first+last)*width*.5;
      const radius=.12+.54*(last-first)*width;
      // Raised branches and eaves block a broad strip of sky. Their shade
      // extends well outside the narrow contact left by the paper tab.
      const baseX=x+Math.cos(yaw)*center,baseZ=z-Math.sin(yaw)*center;
      const canopy=Math.min(.74,height*.19);
      ellipse(ctx,baseX+.035,baseZ-.026,radius+.13,.17+canopy*.70,.23,yaw);
      if(height>1.1)ellipse(ctx,baseX,baseZ,radius+canopy,.30+canopy,.15,yaw);
    }
    const map=new T.CanvasTexture(c);map.colorSpace=T.NoColorSpace;map.anisotropy=4;
    book.powder.setContacts(ch,map);
  });
}

// A single translucent wisp per half-spread sits between the backdrop and
// the evergreens. Its lower edge samples the same fold as the scenery feet.
export function rearSnowMist(T,book,root){
  const c=document.createElement('canvas');c.width=768;c.height=80;
  const ctx=c.getContext('2d'),pixels=ctx.createImageData(c.width,c.height);
  for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
    const u=x/(c.width-1),v=y/(c.height-1),i=4*(y*c.width+x);
    const ridge=.63+.10*Math.sin(19*u)+.07*Math.cos(37*u+.6);
    const g=Math.exp(-((v-ridge)**2)/.043);
    const ends=Math.min(1,16*u,16*(1-u),8*v,8*(1-v));
    const strength=.52+.21*Math.sin(13*u)+.13*Math.cos(28*u)+.08*Math.cos(46*u);
    pixels.data.set([176,208,232,Math.round(255*ends*g*strength)],i);
  }
  ctx.putImageData(pixels,0,0);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  const bands=[];
  for(let chapter=0;chapter<5;chapter++)for(const hand of [-1,1]){
    const segments=24,geo=new T.PlaneGeometry(1,1,segments,1);
    const xyz=geo.attributes.position,uv=geo.attributes.uv;
    xyz.setUsage(T.DynamicDrawUsage);
    for(let j=0;j<uv.count;j++){
      const s=(j%(segments+1))/segments;uv.setX(j,.5+hand*.476*s);
    }
    const mat=book.clipPaperMaterial(new T.MeshBasicMaterial({
      map,transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false
    }),chapter);
    const mesh=new T.Mesh(geo,mat);mesh.name='Low mist at tree line';
    mesh.frustumCulled=false;mesh.renderOrder=1;root.add(mesh);
    bands.push({chapter,hand,mesh,xyz,segments});
  }
  return (position,opening=1)=>{
    for(const {chapter,hand,mesh,xyz,segments} of bands){
      const opacity=T.MathUtils.smoothstep((1-Math.abs(chapter-position))*opening,.50,.90);
      mesh.visible=opacity>.001;if(!mesh.visible)continue;
      mesh.material.opacity=.18*opacity;
      for(let i=0;i<=segments;i++){
        const x=hand*(.0001+5.715*i/segments);
        const z=-2.63+.11*Math.sin(x*1.2+chapter);
        const p=book.surface(x,z,chapter,position);
        for(let row=0;row<2;row++){
          const h=row===0?(.56+.09*Math.cos(1.52*x))*opacity:.005;
          xyz.setXYZ(i+row*(segments+1),p.x-Math.sin(p.angle)*h,
            p.y+Math.cos(p.angle)*h,z);
        }
      }
      xyz.needsUpdate=true;
    }
  };
}

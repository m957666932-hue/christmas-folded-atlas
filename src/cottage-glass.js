// Cut four translucent window inserts out of the same photograph as the facade.
// Keeping the original mullions makes the warm light read as light inside the house.
export function installCottageGlass(T,cottage,register) {
  const source=cottage.face.material.map.image;
  const unlit=new T.Color('#887b58'), lit=new T.Color('#fff6c4');
  const panes=[[106,271,177,350,.05],[446,271,508,350,.42],[114,129,156,176,.64],[300,94,351,146,.76]];
  for(const [left,top,right,bottom,delay] of panes){
    const c=document.createElement('canvas');c.width=(right-left)*2;c.height=(bottom-top)*2;
    const ctx=c.getContext('2d');
    ctx.drawImage(source,left*source.width/600,top*source.height/454,
      (right-left)*source.width/600,(bottom-top)*source.height/454,0,0,c.width,c.height);
    const pixels=ctx.getImageData(0,0,c.width,c.height);
    for(let i=0;i<pixels.data.length;i+=4){
      const r=pixels.data[i],g=pixels.data[i+1],b=pixels.data[i+2];
      const highlight=Math.min((r-155)/38,(g-92)/38,(r-b-45)/47);
      pixels.data[i+3]=Math.round(255*Math.max(0,Math.min(1,highlight)));
    }
    ctx.putImageData(pixels,0,0);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
    const mat=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false});
    const geo=new T.PlaneGeometry(right-left,bottom-top,4,2);
    const attr=geo.attributes.position;
    for(let i=0;i<attr.count;i++){
      const x=((left+right)/2+attr.getX(i))/600-.5;
      const v=1-((top+bottom)/2-attr.getY(i))/454;
      attr.setXYZ(i,cottage.width*x,cottage.height*(v-1/14),.022-Math.max(0,Math.abs(x)-.23)*1.05);
    }
    geo.computeVertexNormals();
    const glass=new T.Mesh(geo,mat);glass.renderOrder=2;cottage.pose.add(glass);
    register((t,on)=>{
      const f=T.MathUtils.smoothstep(on,delay,Math.min(1,delay+.30));
      glass.material.color.copy(unlit).lerp(lit,f).multiplyScalar(.97+f*(.34+.025*Math.sin(t*2.1+left)));
    });
  }
}

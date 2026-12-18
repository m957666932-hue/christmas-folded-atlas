// The cottage folds like two paper bellows. The large one behind the original
// print forms the rooms and roofs. The smaller one opens towards the reader.
// Templates use the coordinates of atelier-house: x, y down, depth into the book.
export function installHouseDepth(T,eve,effects){
  const {pose,face,width,height,foot,crease}=eve;
  const unit=height/760;
  const fold=x=>Math.max(0,Math.abs(x/1004-.5)-.23)*crease/unit;
  const body=new T.Group(),porch=new T.Group();
  body.name='Folding timber cottage';porch.name='Porch concertina';
  body.position.z=-.32;
  pose.add(body,porch);

  // UV patches come from the house's own snow, joinery, plaster and brick.
  // Keep all of the stock on each moving support in a single draw call.
  const snow=[845,250,927,320],oak=[380,508,407,602],plaster=[89,456,113,600];
  const stone=[363,641,412,693],tile=[883,353,940,371];
  function sheet(parent){
    const positions=[],uv=[],tint=[],index=[];
    function vertex([x,y,d],u,v,c){
      positions.push((x/1004-.5)*width,(1-y/760-foot)*height,-d*unit-parent.position.z);
      uv.push(u/1004,1-v/760);
      tint.push(c,c,c);
    }
    function panel(vertices,patch,shade=1){
      const base=positions.length/3;
      const [l,t,r,b]=patch;
      const coords=Array.isArray(l)?patch:[[l,t],[r,t],[r,b],[l,b]];
      vertices.forEach((p,i)=>{
        vertex(p,...coords[i],Array.isArray(shade)?shade[i]:shade);
        if(i>1)index.push(base,base+i-1,base+i);
      });
    }
    // The snow uses shared vertices across a whole drape. Each strip keeps
    // its smooth normals after the score flexes the left half of the house.
    function drape(nx,ny,at){
      for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
        const [p,shade]=at(i/nx,j/ny);
        const n=positions.length/3;
        // Mirror small patches of the painted fibres so that long stretches
        // between the front and back of the roof do not smear the brushwork.
        const [x,y,d]=p;
        const weave=a=>Math.abs((a+1024)%128-64);
        vertex(p,848+weave(.84*x+.23*d),248+weave(.67*d+.54*y),shade);
        if(i&&j)index.push(n-nx-2,n-nx-1,n-1,n-1,n-nx-1,n);
      }
    }
    function mount(name,material,casts=true){
      const geometry=new T.BufferGeometry();
      geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
      geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      if(material.vertexColors)geometry.setAttribute('color',new T.Float32BufferAttribute(tint,3));
      geometry.setIndex(index);
      geometry.computeVertexNormals();
      const mesh=new T.Mesh(geometry,material);
      mesh.name=name;
      mesh.castShadow=mesh.receiveShadow=casts;
      if(casts)mesh.customDepthMaterial=face.customDepthMaterial;
      parent.add(mesh);
      return mesh;
    }
    return {panel,mount,drape};
  }
  const shell=sheet(body),glass=sheet(body),entry=sheet(porch);
  const panel=shell.panel;
  const stock=face.material.clone();
  stock.vertexColors=true;

  // Hut returns. The front edge follows the existing vertical score on
  // each wing. A second score under each eave joins the two roof slopes.
  const ridge=199,rear=344;
  const mix=(a,b,t)=>a+(b-a)*t;
  // A rounded ridge pressing through a soft cap. The side folds share
  // this contour with the front and back fields, including both ends.
  const crestY=x=>106+4*Math.sin(.036*x)+2.2*Math.cos(.084*x)+
    26*Math.exp(-Math.min(x-32,972-x)/28);
  const swell=x=>10+.8*Math.sin(.021*x)+1.5*Math.sin(.079*x);
  for(const side of [-1,1]){
    const X=x=>side===1?x:1004-x;
    const wall=X(935),start=fold(wall)+1;
    const at=(d,y,out=0)=>[wall+side*out,y,d];
    function returnPanel(target,d0,d1,top,base,out,patch,shade){
      target.panel([at(d0,top,out),at(d1,top,out),at(d1,base,out),at(d0,base,out)],patch,shade);
    }
    returnPanel(shell,start,rear,408,705,0,[95,409,355,704],[.69,.69,.93,.93]);
    // Narrow strips let out the light from the same four glazed panes,
    // leaving the transom, shutters, planter and stone arch in shadow.
    const along=x=>start+(x-95)*(rear-start)/260;
    const down=y=>408+(y-409)*297/295;
    for(const [x0,x1] of [[186,232],[244,289]])for(const [y0,y1] of [[466,505],[518,588]]){
      returnPanel(glass,along(x0),along(x1),down(y0),down(y1),1,[x0,y0,x1,y1]);
    }
    panel([at(start,410),at(ridge,121),at(rear,410)],plaster,.82);
    for(const [a,b] of [[start,start+15],[rear-16,rear]]){
      returnPanel(shell,a,b,401,691,2,oak);
      returnPanel(shell,a-2,b+2,632,703,3,stone);
    }
    returnPanel(shell,start,rear,391,414,4,[357,308,493,333]);
    returnPanel(shell,ridge-8,ridge+8,144,395,3,oak);
    for(const end of [start,rear]){
      const d=end<ridge?1:-1;
      panel([at(end,402,3),at(ridge,130,3),at(ridge,158,3),at(end+16*d,402,3)],oak);
      panel([at(end+32*d,399,4),at(ridge,299,4),at(ridge,319,4),at(end+53*d,399,4)],oak);
    }
    returnPanel(shell,ridge-34,ridge+34,237,314,5,[195,210,267,295]);
    returnPanel(shell,ridge-38,ridge+38,311,320,6,snow);

    // Trace the irregular snow line at the outer ends of the painted roof.
    // The folded return gains width at the ridge, then narrows to the corner.
    const profile=side>0?
      [[853,137],[877,157],[905,189],[929,222],[936,248],[946,276],[958,302],[964,329],[986,372],[999,401]]:
      [[780,104],[826,120],[856,145],[884,173],[904,201],[930,237],[944,276],[963,320],[984,363],[1000,401]];
    const front=profile.map(([x,y])=>[X(x),y,fold(X(x))+2]);
    const rake=profile.map((_,i)=>{
      const u=i/(profile.length-1);
      return [X(972+23*u),mix(crestY(X(972)),399,u),ridge-(ridge-36)*u];
    });
    const far=[X(992),399,361];
    for(let i=1;i<front.length;i++){
      const a=front[i-1],b=front[i],c=rake[i],d=rake[i-1];
      if(i===8)panel([a,b,c,d],tile,[.88,.93,1,1]);
      else shell.drape(3,10,(u,v)=>{
        const p=a.map((x,k)=>mix(mix(x,b[k],u),mix(d[k],c[k],u),v));
        const t=(i-1+u)/(front.length-1);
        p[1]-=Math.sin(v*Math.PI)*(swell(X(972))+4*Math.sin(t*17))*(1-t);
        return [p,.91+.13*Math.sin(v*Math.PI)];
      });
    }
    // Multi-ply rakes: top snow, cut cream core and the oak board underneath.
    for(const [tip,end] of [[rake[0],rake.at(-1)],[rake[0],far]]){
      const strip=[];
      for(let i=0;i<=12;i++){
        const u=i/12;
        const [x,y,d]=tip.map((v,k)=>v+(end[k]-v)*u);
        const lip=15+3*Math.sin(i*1.6)+2*Math.sin(i*3.83);
        strip.push([[x,y,d],[x,y+lip,d],[x-side*3,y+lip+3,d],
          [x-side*3,y+32,d],[wall-side*4,y+32,d]]);
      }
      for(let i=1;i<strip.length;i++){
        const a=strip[i-1],b=strip[i];
        for(let j=0;j<4;j++){
          panel([a[j],b[j],b[j+1],a[j+1]],j<2?snow:oak,[1.16,.86,.92,.58][j]);
        }
      }
    }
    panel([at(38,399,58),at(361,399,57),at(361,414,2),at(38,414,2)],oak,.52);
  }

  // The broad roof meets a transverse gable. Split it at the gutter score
  // so the left end can tuck in with the front instead of spanning the hinge.
  const crown=[[224,104,32],[257,111,140],[282,115,226],[296,113,296],[318,111,318],
    [385,118,385],[435,118,435],[542,116,542],[643,122,643],[727,126,727],
    [804,136,850],[853,137,972]];
  // Interpolate forward and rear contours separately to gather a little
  // extra stock around the dormer, without the old diagonal panel seam.
  function crownLine(u){
    const k=u*(crown.length-1),i=Math.min(Math.floor(k),crown.length-2);
    return crown[i].map((a,j)=>mix(a,crown[i+1][j],k-i));
  }
  const columns=(crown.length-1)*6;
  shell.drape(columns,10,(u,v)=>{
    const [x,y,rx]=crownLine(u);
    const h=mix(y,crestY(rx),v)-Math.sin(v*Math.PI)*swell(rx);
    return [[mix(x,rx,v),h,mix(fold(x)+2,ridge,v)],.93+.18*Math.sin(v*Math.PI)];
  });
  shell.drape(columns,10,(u,v)=>{
    const x=crownLine(u)[2];
    const height=mix(crestY(x),399,v)-14*Math.sin(Math.PI*v)*Math.sin(Math.PI*u);
    return [[x+(x-502)*20/470*v,height,mix(ridge,361,v)],.96-.15*v];
  });
  const peak=[[418,126],[454,89],[494,46],[522,16],[540,7],[557,9],[578,20],
    [603,46],[635,73],[678,131]];
  shell.drape(36,14,(u,v)=>{
    const k=u*(peak.length-1),i=Math.min(Math.floor(k),peak.length-2);
    const [x,y]=peak[i].map((a,j)=>mix(a,peak[i+1][j],k-i));
    const drift=3*Math.sin(v*9+u)+2*Math.sin(v*17+3*u);
    return [[x,y+v*14+drift-6*Math.sin(v*Math.PI),mix(3,ridge,v)],.97+.08*Math.sin(v*6)];
  });
  panel([[68,406,rear],[936,406,rear],[936,705,rear],[68,705,rear]],plaster,.66);

  // Brick flue and returning cornice. The top lies just below the source of smoke.
  for(const [x,sign] of [[762,-1],[853,1]]){
    const d=fold(x)+1,p=(y,depth,lip=0)=>[x+sign*lip,y,depth];
    panel([p(81,d),p(81,121),p(226,121),p(226,d)],[763,84,852,218]);
    panel([p(55,d,6),p(55,127,6),p(85,127,6),p(85,d,6)],[758,69,855,83]);
  }
  // Loft a crooked, rounded cornice around the square brick stack. The
  // lower edge overhangs the lintel by a different amount on every side.
  const courses=[[.96,64,.72],[1,61,.93],[1.02,52,1],[.95,33,1.06],
    [.82,24,1.08],[.55,20,1.07],[.24,18,1.02],[0,18,1.02]];
  shell.drape(40,courses.length-1,(u,v)=>{
    const [r,y,t]=courses[Math.round(v*(courses.length-1))];
    const a=Math.PI*2*u;
    const corner=n=>Math.sign(n)*Math.sqrt(Math.abs(n));
    const x=807.5+62*r*corner(Math.cos(a));
    const front=fold(x)+3;
    const d=mix(front,132,.5+.5*r*corner(Math.sin(a)));
    const lip=r*(2.6*Math.sin(5*a)+1.7*Math.cos(8*a));
    return [[x,y+lip,d],t];
  });
  panel([[762,62,121],[853,62,121],[853,208,121],[762,208,121]],[763,84,852,218]);

  // Porch posts, masonry feet and a stepped threshold. The original arch
  // remains clear for the door to swing inward and reveal the lit room.
  function project(x0,y0,x1,y1,depth,base,patch){
    entry.panel([[x0,y0,-depth],[x1,y0,-depth],[x1,y1,-depth],[x0,y1,-depth]],[x0,y0,x1,y1]);
    for(const x of [x0,x1]){
      entry.panel([[x,y0,-base],[x,y0,-depth],[x,y1,-depth],[x,y1,-base]],patch);
    }
    entry.panel([[x0,y0,-base],[x1,y0,-base],[x1,y0,-depth],[x0,y0,-depth]],patch);
  }
  for(const x of [392,669]){
    project(x-17,410,x+17,626,63,0,oak);
    project(x-20,481,x+20,502,68,0,oak);
    project(x-27,627,x+27,702,74,0,stone);
    project(x-29,612,x+29,630,77,0,snow);
  }
  project(418,682,647,703,78,0,[435,686,645,701]);

  // Bent snowy awning with a scalloped, painted lip. Its front shares the
  // print material so the festive-light rig can seat the wire on the new fold.
  const upper=[[310,398],[321,380],[350,364],[396,347],[447,332],[491,314],
    [527,303],[545,304],[577,315],[605,326],[668,342],[713,359],[740,381]];
  const lower=[[313,416],[330,408],[350,421],[395,382],[450,367],[493,347],
    [529,323],[545,327],[578,346],[610,354],[668,380],[713,410],[737,419]];
  for(let i=1;i<upper.length;i++){
    const a=upper[i-1],b=upper[i],c=lower[i],d=lower[i-1];
    const lip=p=>[...p,-91],wall=p=>[...p,-29];
    entry.panel([lip(a),lip(b),lip(c),lip(d)],[a,b,c,d]);
    entry.panel([wall(a),wall(b),lip(b),lip(a)],snow);
    entry.panel([wall(d),wall(c),lip(c),lip(d)],oak);
  }
  for(const i of [0,upper.length-1]){
    const a=upper[i],b=lower[i];
    entry.panel([[...a,-29],[...a,-91],[...b,-91],[...b,-29]],snow);
  }
  shell.mount('Snow roofs, half timber returns and brick flue',stock);
  entry.mount('Canopy, threshold and carved posts',face.material);
  const panes=glass.mount('Light behind the side shutters',new T.MeshBasicMaterial({
    map:face.material.map,side:T.DoubleSide,transparent:true,depthWrite:false,toneMapped:false
  }),false);
  effects.push((time,on,reduced,open)=>{
    const spread=T.MathUtils.smoothstep(open,.73,.98);
    const reach=T.MathUtils.smoothstep(open,.86,.995);
    body.visible=spread>.002;
    body.scale.z=.002+.998*spread;
    porch.visible=reach>.002;
    porch.scale.z=.002+.998*reach;
    const light=T.MathUtils.smoothstep(on,.22,.68);
    panes.material.opacity=spread*light*(.91+(reduced?0:.055*Math.sin(time*2.6)));
    panes.material.color.setScalar(1.48);
  });
}

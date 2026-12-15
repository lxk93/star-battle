'use strict';
const T=THREE, V=T.Vector3, PI=Math.PI, rand=Math.random;
const group=()=>new T.Group(), solid=c=>new T.MeshBasicMaterial({color:c});
const mesh=(parent,geo,mat,x=0,y=0,z=0)=>{
 const obj=new T.Mesh(geo,mat);obj.position.set(x,y,z);parent.add(obj);return obj;
};
function texture(draw,size=256){
 const el=document.createElement('canvas');el.width=el.height=size;
 draw(el.getContext('2d'),size);
 const t=new T.CanvasTexture(el);t.colorSpace=T.SRGBColorSpace;return t;
}
const halo=texture((c,s)=>{
 let g=c.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);
 for(let [r,a] of [[0,1],[.09,.87],[.24,.36],[.5,.094],[1,0]])g.addColorStop(r,'rgba(255,255,255,'+a+')');
 c.fillStyle=g;c.fillRect(0,0,s,s);
});
function glow(g,color,w,h,x=0,y=0,z=0,opacity=1){
 let o=new T.Sprite(new T.SpriteMaterial({map:halo,color,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity}));
 o.scale.set(w,h,1);o.position.set(x,y,z);g.add(o);return o;
}
const plate=texture((c,s)=>{
 c.fillStyle='#f6f5f3'; c.fillRect(0,0,s,s);
 for(let i=0;i<25000;i++){
  c.fillStyle='rgba(35,28,24,'+rand()*.19+')';c.fillRect(rand()*s,rand()*s,rand()*2,rand()*4);
 }
 for(let i=0;i<52;i++){
  let x=rand()*s,y=rand()*s,w=rand()*130,h=rand()*90;
  c.fillStyle='rgba(10,12,14,'+rand()*.065+')';c.fillRect(x,y,w,h);
  c.strokeStyle='#271c1836';c.lineWidth=.6;c.strokeRect(x,y,w,h);
  c.fillStyle='#271d1762';for(let j=0;j<4;j++)c.fillRect(x+2+5*j,y+2,1.4,1.4);
 }
},512);
plate.wrapS=plate.wrapT=T.RepeatWrapping;plate.anisotropy=4;
const armor=new T.TextureLoader().load(surfaces.plates);
armor.colorSpace=T.SRGBColorSpace;armor.wrapS=armor.wrapT=T.RepeatWrapping;armor.anisotropy=8;
const metal=(color,roughness=.45,metalness=.47)=>new T.MeshStandardMaterial({color,map:armor,bumpMap:armor,bumpScale:.026,roughness,metalness,side:T.DoubleSide,envMapIntensity:.51});
const white=metal(0xe8e4d9),gray=metal(0x788693),iron=metal(0x343f50),black=metal(0x111a24),orange=metal(0xff5415),gold=metal(0xf9a035),blue=solid(0x70efff),red=solid(0xff3b15),glass=metal(0x122d46,.17,.7);
glass.map=glass.bumpMap=null;glass.envMapIntensity=1.42;
glass.onBeforeCompile=shader=>{
 shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',[
 'vec3 reflection=reflect(-normalize(vViewPosition),normal);',
 'float glint=pow(max(0.,dot(reflection,normalize(vec3(-.56,.8,-.2)))),16.);',
 'outgoingLight+=vec3(.18,.33,.56)*smoothstep(.48,.84,reflection.y)+glint*vec3(2.,1.45,.95);',
 '#include <opaque_fragment>'].join('\n'));
};
function box(g,m,x,y,z,w,h,d,rx=0,ry=0,rz=0){
 let b=mesh(g,new T.BoxGeometry(w,h,d),m,x,y,z);b.rotation.set(rx,ry,rz);return b;
}
function pipe(g,m,x,y,z,r,d,r2=r,N=12){
 const o=mesh(g,new T.CylinderGeometry(r,r2,d,N),m,x,y,z);o.rotation.x=PI/2;return o;
}
// Rigid parts are batched by surface. Keep moving, emissive sprites separate.
function batch(g){
 const byMaterial=new Map();
 for(let o of [...g.children]){
  if(!o.isMesh)continue;
  const m=o.material;
  if(!byMaterial.has(m))byMaterial.set(m,{p:[],uv:[],normal:[]});
  const b=byMaterial.get(m);o.updateMatrix();
  const a=(o.geometry.index?o.geometry.toNonIndexed():o.geometry).applyMatrix4(o.matrix).attributes;
  for(let i=0;i<a.position.count;i++){
   let x=a.position.getX(i),y=a.position.getY(i),z=a.position.getZ(i);
   b.p.push(x,y,z);b.uv.push((x+.52*y)*.172,(z+.65*y)*.172);
   b.normal.push(a.normal.getX(i),a.normal.getY(i),a.normal.getZ(i));
  }
  g.remove(o);o.geometry.dispose();
 }
 for(let [m,b] of byMaterial){
  const geo=new T.BufferGeometry();
  for(let [name,data,k] of [['position',b.p,3],['uv',b.uv,2],['normal',b.normal,3]])geo.setAttribute(name,new T.Float32BufferAttribute(data,k));
  let o=mesh(g,geo,m);o.castShadow=o.receiveShadow=true;
 }
 return g;
}
// Form an eight-sided shell from stations [z, x, y, half-width, half-height].
function shell(g,m,rows){
 let verts=[],last;
 for(let [z,x,y,w,h] of rows){
  let ring=[[-.62,1],[.62,1],[1,.36],[1,-.45],[.65,-1],[-.65,-1],[-1,-.45],[-1,.36]].map(([a,b])=>[x+w*a,y+h*b,z]);
  if(last)for(let i=0;i<8;i++){
   let j=(i+1)%8;verts.push(...last[i],...ring[i],...ring[j],...last[i],...ring[j],...last[j]);
  }
  if(!last||rows.at(-1)[0]===z)for(let i=1;i<7;i++)verts.push(...ring[0],...ring[last?i+1:i],...ring[last?i:i+1]);
  last=ring;
 }
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.computeVertexNormals();return mesh(g,geo,m);
}
function fin(g,m,points,y,h){
 const sh=new T.Shape(points.map(([x,z])=>new T.Vector2(x,-z)));
 const b=new T.ExtrudeGeometry(sh,{depth:h,bevelEnabled:true,bevelSize:.012,bevelThickness:.012,bevelSegments:1});
 b.rotateX(-PI/2);return mesh(g,b,m,0,y,0);
}
function exhaust(g,x,y,z,r,color){
 pipe(g,black,x,y,z,r*1.12,.48*r,r*1.25,20);
 for(let i=0;i<3;i++)pipe(g,i===1?iron:gray,x,y,z+r*(.26+.18*i),r*(1.12-i*.05),r*.14,r*(1.16-i*.05),20);
 pipe(g,black,x,y,z+.72*r,r,.19*r,r,20);
 pipe(g,solid(color),x,y,z+.83*r,r*.83,.04*r,r*.8,24);
 pipe(g,solid(0xedffff),x,y,z+.87*r,r*.56,.06*r);
 glow(g,color,r*8,r*8,x,y,z+r);
 glow(g,color,r*14,r*.82,x,y,z+1.1*r);
 for(let i=0;i<9;i++){
  const l=(i+1)*.75;
  const flame=glow(g,color,(3.2-.15*i)*r,(3.2-.15*i)*r,x,y,z+(l+.67)*r,.58*(1-i/9)**1.65);
  flame.name='plume';flame.userData={radius:r,base:z,offset:l};
 }
}
function interceptor(){
 const g=group();
 const polished=metal(0xbac5ce,.26,.78),joint=metal(0x202b36,.39,.73),ceramic=metal(0xf0eee8,.35,.38);
 const amberLamp=solid(0xffa444),cyanLamp=solid(0x45cfff);
 const rail=(mat,a,b,r,n=7)=>{
  const start=new V(...a),end=new V(...b),delta=end.clone().sub(start);
  const bar=mesh(g,new T.CylinderGeometry(r,r,delta.length(),n),mat);
  bar.position.lerpVectors(start,end,.5);
  bar.quaternion.setFromUnitVectors(new V(0,1,0),delta.normalize());
 };
 // The canopy has a continuous curved surface and a thin non-reflective seal.
 const glazing=glass.clone();
 glazing.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',[
   'vec3 refl = reflect(-normalize(vViewPosition),normal);',
   'float rim=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),3.);',
   'float band=pow(clamp(dot(refl,normalize(vec3(-.56,.75,-.27))),0.,1.),48.);',
   'outgoingLight+=vec3(.046,.17,.29)*smoothstep(.1,.95,refl.y)+band*vec3(2.1,1.56,1.)+rim*vec3(.055,.25,.49);',
   '#include <opaque_fragment>'
  ].join('\n'));
 };
 function canopy(){
  const sections=[[-3.35,.025,.39,.025],[-3.03,.221,.423,.18],[-2.7,.316,.445,.31],[-2.25,.396,.473,.438],[-1.8,.454,.518,.503],[-1.24,.462,.545,.509],[-.82,.45,.55,.472],[-.53,.392,.54,.353]];
  const p=[],index=[],N=20;
  for(let i=0;i<sections.length;i++){
   const [z,w,y,h]=sections[i];
   for(let j=0;j<=N;j++){
    const a=PI*(j/N-.5),k=i*(N+1)+j;
    p.push(w*Math.sin(a),y+h*Math.cos(a),z);
    if(i&&j)index.push(k-N-2,k-1,k,k-N-2,k,k-N-1);
   }
   if(i)for(const s of [-1,1]){
    const [z0,w0,y0]=sections[i-1];
    rail(black,[s*w0,y0,z0],[s*w,y,z],.044);
    rail(polished,[s*w0,y0+.044,z0],[s*w,y+.044,z],.013);
   }
   if(i===4||i===6){
    for(let j=0;j<12;j++){
     const pt=a=>[(w+.012)*Math.sin(a),y+(h+.012)*Math.cos(a),z];
     rail(i===4?iron:polished,pt(PI*(j/12-.5)),pt(PI*((j+1)/12-.5)),i===4?.031:.023);
    }
   }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setIndex(index);geo.computeVertexNormals();
  mesh(g,geo,glazing);
 }
 shell(g,iron,[[-5.7,0,.01,.045,.034],[-3.2,0,.02,.46,.25],[-.2,0,0,.86,.54],[2.6,0,0,.72,.44],[3.2,0,0,.54,.32]]);
 shell(g,white,[[-5.54,0,.07,.089,.045],[-3.42,0,.17,.46,.19],[-1.2,0,.23,.715,.32],[.8,0,.28,.76,.3],[2.62,0,.17,.56,.23]]);
 shell(g,orange,[[-5.6,0,.066,.08,.052],[-4.82,0,.155,.211,.11]]);
 shell(g,black,[[-3.37,0,.36,.1,.05],[-1.84,0,.382,.49,.149],[-.75,0,.36,.5,.216],[-.24,0,.5,.43,.16]]);
 canopy();
 shell(g,white,[[-.79,0,.60,.477,.395],[-.48,0,.61,.475,.31],[1.15,0,.6,.31,.15],[2.5,0,.36,.21,.075]]);
 shell(g,joint,[[-.29,0,.878,.253,.026],[.86,0,.807,.24,.056],[2.09,0,.539,.154,.047],[2.7,0,.384,.134,.023]]);
 for(let i=0;i<15;i++){
  let t=i/14;
  box(g,i%4?polished:orange,0,.879-.33*t*t,.04+i*.143,.355-.091*t,.059,.054,.149,0,0);
 }
 shell(g,iron,[[1.83,0,.474,.241,.086],[2.47,0,.456,.331,.105],[3.04,0,.215,.347,.106]]);
 for(let i=0;i<5;i++)box(g,i===2?blue:black,0,.559,2.05+i*.084,.36,.03,.042);
 // Longitudinal nose plates with recessed service channels.
 shell(g,ceramic,[[-4.81,0,.253,.108,.023],[-4.39,0,.284,.212,.028],[-3.52,0,.341,.297,.039],[-3.32,0,.363,.158,.033]]);
 shell(g,joint,[[-4.86,0,.268,.061,.009],[-4.07,0,.354,.073,.012],[-3.74,0,.381,.038,.008]]);
 for(let s of [-1,1]){
  let wing=(mat,pts,y,h)=>fin(g,mat,pts.map(([x,z])=>[x*s,z]),y,h);
  wing(iron,[[.5,-2.53],[5.24,2.05],[5.22,2.61],[2.14,2.12],[.6,2.84]],-.12,.19);
  wing(white,[[1.08,-1.86],[4.98,1.95],[4.96,2.28],[2.34,1.87],[1.04,2.19]],.08,.075);
  wing(orange,[[3.41,.428],[4.15,1.16],[4.12,2.18],[3.4,2.07]],.17,.021);
  wing(iron,[[3.22,.302],[3.33,.4],[3.31,2.06],[3.2,2.04]],.17,.026);
  wing(gray,[[1.52,-1.58],[3.06,.05],[3.02,.32],[1.42,-.83]],.18,.035);
  wing(iron,[[1.44,-.61],[2.7,.49],[2.47,1.09],[1.34,1.23]],.18,.046);
  for(let j=0;j<6;j++)box(g,gray,s*2.15,.24,.41+j*.094,.59,.041,.046);
  wing(white,[[1.42,1.27],[2.94,1.02],[3.01,1.92],[1.62,2.12]],.2,.072);
  wing(black,[[4.34,1.7],[4.87,2.03],[4.87,2.16],[4.34,2.06]],.17,.028);
  for(let i=0;i<5;i++)box(g,black,2.77*s,.17,.42+i*.098,.24,.035,.056,0,.26*s);
  for(let i=0;i<3;i++)box(g,orange,2.466*s,.299,1.42+i*.108,.147,.02,.05);
  // Recessed spar, leading edge scuff strip, separated control vanes and trim tabs.
  wing(joint,[[1.69,-1.49],[4.88,1.79],[4.81,1.88],[1.61,-1.23]],.12,.046);
  wing(polished,[[1.804,-1.32],[3.09,-.017],[3.075,.032],[1.79,-1.254]],.174,.032);
  wing(polished,[[3.16,.074],[4.88,1.827],[4.807,1.85],[3.129,.138]],.187,.023);
  wing(iron,[[2.02,-.557],[3.126,.506],[3.124,.742],[2.535,.43]],.199,.045);
  wing(ceramic,[[2.082,-.47],[3.055,.499],[3.054,.612],[2.542,.388]],.248,.028);
  wing(orange,[[2.05,-.487],[2.341,-.207],[2.304,-.114],[2.03,-.362]],.294,.019);
  wing(joint,[[4.22,1.385],[4.994,1.981],[4.861,2.11],[4.23,1.919]],.216,.016);
  wing(white,[[4.28,1.488],[4.81,1.944],[4.69,1.965],[4.284,1.796]],.243,.024);
  for(let j=0;j<3;j++){
   const start=2.12+j*.85;
   wing(joint,[[start,1.998+j*.14],[start+.798,2.114+j*.14],[start+.808,2.471+j*.155],[start+.071,2.375+j*.145]],-.115,.16);
   wing(j===1?gray:ceramic,[[start+.024,2.087+j*.14],[start+.773,2.18+j*.14],[start+.773,2.343+j*.15],[start+.108,2.29+j*.145]],.052,.078);
   box(g,iron,(start+.126)*s,.108,2.183+j*.142,.11,.085,.354);
   box(g,j===1?amberLamp:cyanLamp,(start+.487)*s,.068,2.394+j*.15,.335,.025,.038,0,-s*.146);
  }
  // An exposed turbine throat between the armored fairings.
  wing(iron,[[1.545,-.815],[1.972,-.439],[2.301,.12],[1.74,1.281]],.154,.114);
  wing(joint,[[1.63,-.576],[2.11,-.071],[2.237,.185],[1.772,1.129]],.269,.095);
  for(let j=0;j<7;j++){
   const z=-.092+j*.154,w=.423-.034*j;
   box(g,j===1?orange:gray,s*(1.852-.012*j),.39,z,w,.064,.067,.31,0,-s*.18);
  }
  let x=1.23*s;
  pipe(g,iron,x,0,.93,.596,4.24,.462);
  shell(g,white,[[-2.85,x,.02,.15,.152],[-1.45,x,.06,.455,.42],[.16,x,.06,.584,.553],[1.63,x,.06,.57,.55],[2.05,x,.06,.51,.47]]);
  shell(g,orange,[[-1.23,x,.08,.5,.45],[-.77,x,.08,.539,.489]]);
  shell(g,black,[[-2.91,x,.025,.13,.141],[-2.58,x,.03,.239,.22]]);
  shell(g,joint,[[-.646,x,.547,.183,.04],[-.283,x,.612,.293,.122],[.836,x,.62,.304,.072]]);
  for(let j=0;j<9;j++)box(g,j===0?orange:polished,x,.707-.007*j,-.268+j*.112,.481,.062,.055,-.283);
  for(let t of [-1,1]){
   rail(white,[x+t*.286,.65,-.362],[x+t*.283,.658,.94],.062);
   rail(cyanLamp,[x+t*.302,.683,-.367],[x+t*.298,.689,.217],.014);
   rail(joint,[s*.511,.357,-2.319],[s*.657,.508,.54],.046);
  }
  // Layered intake collars and split outer fairing.
  for(let j=0;j<4;j++)pipe(g,j===0?black:j===2?polished:iron,x,.035,-2.665-j*.125,.266-j*.032,.091,.237-j*.025,16);
  pipe(g,black,x,.035,-3.132,.153,.161,.107,16);
  pipe(g,amberLamp,x,.035,-3.216,.065,.02,.071);
  for(let a of [-1,1]){
   shell(g,ceramic,[[-2.44,x+a*.181,.105,.074,.09],[-1.531,x+a*.328,.067,.145,.227],[-1.28,x+a*.361,.067,.139,.234]]);
   shell(g,iron,[[-.646,x+a*.382,.175,.128,.206],[.747,x+a*.492,.235,.13,.238],[1.875,x+a*.46,.213,.119,.176]]);
   shell(g,white,[[-.524,x+a*.37,.238,.114,.17],[.596,x+a*.455,.295,.149,.22],[1.658,x+a*.445,.25,.115,.181]]);
   rail(cyanLamp,[x+a*.57,.352,.628],[x+a*.546,.301,1.294],.021);
  }
  for(let j=0;j<8;j++)pipe(g,j%3?iron:gray,x,0,2.06+j*.135,.604-j*.006,.111);
  for(let j=0;j<12;j++){
   let a=j/6*PI;box(g,j%2?gray:black,x+.574*Math.sin(a),.574*Math.cos(a),2.59,.13,.082,.72,0,0,-a);
  }
  for(let j=0;j<16;j++){
   const a=j*PI/8,sa=Math.sin(a),ca=Math.cos(a);
   box(g,j%4===1?orange:j%2?iron:polished,x+.608*sa,.608*ca,2.084,.166,.068,.369,0,0,-a);
   box(g,j%2?joint:iron,x+.558*sa,.558*ca,3.162,.161,.047,.45,0,0,-a);
   box(g,j%2?cyanLamp:polished,x+.592*sa,.592*ca,2.93,.076,.039,.182,0,0,-a);
   box(g,polished,x+.528*sa,.528*ca,3.438,.096,.038,.17,0,0,-a);
  }
  let tail=fin(g,white,[[.78,0],[2.04,1.22],[2.68,1.33],[2.16,0]],0,.085);
  tail.position.set(s*1.39,.46,0);
  // Vertical swept stabilizers
  tail.rotation.set(-PI/2,0,-PI/2,'XYZ');tail.rotateOnWorldAxis(new V(0,0,1),-s*.22);
  let tip=fin(g,orange,[[1.85,1.03],[2.057,1.24],[2.665,1.347],[2.53,1.064]],-.017,.119);
  tip.rotation.copy(tail.rotation);tip.position.copy(tail.position);
  for(let j of [-.031,.122]){
   const tab=(mat,pts)=>{
    const o=fin(g,mat,pts,j,.016);o.position.copy(tail.position);o.rotation.copy(tail.rotation);
   };
   tab(joint,[[1.15,.125],[1.32,.127],[2.19,.993],[2.003,.973]]);
   tab(iron,[[1.772,.308],[2.155,.324],[2.429,.937],[2.271,.927]]);
   tab(orange,[[1.69,.138],[2.025,.137],[2.123,.218],[1.778,.219]]);
  }
  for(let j=0;j<6;j++){
   box(g,j===1?orange:gray,x+s*.53,.19,.18+.127*j,.09,.31,.067);
   pipe(g,j%2===1?gold:iron,s*(.702+j*.042),.432,1.51,.023,1.15,.023,6);
  }
  for(let j=0;j<3;j++){
   pipe(g,gray,s*(1.78+j*.085),.187,1.08,.031,.9,.031,8);
   box(g,black,s*(2.59+j*.091),.284,1.55,.055,.023,.28);
  }
  for(let t of [-1,1]){
   box(g,iron,x+t*.265,.59,1.352,.05,.028,.54);
   box(g,blue,x+t*.265,.607,1.423,.03,.014,.17);
  }
  wing(black,[[3.66,1.17],[3.78,1.29],[3.78,2.01],[3.66,1.98]],.20,.012);
  wing(white,[[3.694,1.32],[3.74,1.39],[3.74,1.87],[3.694,1.85]],.225,.009);
  let pod=s*5.02;
  shell(g,white,[[.16,pod,0,.076,.07],[1.65,pod,0,.192,.174],[2.61,pod,0,.16,.125],[2.98,pod,0,.05,.05]]);
  pipe(g,black,pod,0,.1,.065,2.24);pipe(g,gray,pod,0,-1.08,.078,.43);
  pipe(g,orange,pod,0,1.42,.186,.32);
  for(let j=0;j<3;j++)pipe(g,j===1?cyanLamp:polished,pod,0,-.98+j*.19,.089,.072);
  shell(g,joint,[[.698,pod,.029,.138,.1],[1.24,pod,.091,.201,.191],[2.285,pod,.071,.136,.104]]);
  shell(g,ceramic,[[.825,pod,.112,.097,.071],[1.427,pod,.232,.114,.082],[2.081,pod,.172,.081,.051]]);
  wing(iron,[[4.97,1.995],[5.289,2.219],[5.341,2.914],[5.013,2.61]],.029,.077);
  wing(orange,[[5.151,2.257],[5.265,2.337],[5.298,2.687],[5.156,2.556]],.116,.034);
  rail(blue,[s*4.717,.231,1.823],[s*4.275,.227,1.471],.012);
  box(g,s<0?red:blue,pod,.148,2.39,.091,.06,.16);glow(g,s<0?0xff2900:0x4cffff,.7,.7,pod,.19,2.39);
  for(let j=0;j<3;j++)box(g,orange,s*.678,.402,-.46+j*.21,.066,.053,.125);
 }
 batch(g);
 const decal=texture((c,n)=>{
  c.fillStyle='#1b2532';c.font='900 139px Arial';c.textAlign='center';c.fillText('07',128,167);
  c.fillRect(55,182,146,7);c.font='bold 20px Arial';c.fillText('XF   /   FLEET',128,216);
 });
 for(let s of [-1,1]){
  let index=mesh(g,new T.PlaneGeometry(.68,.65),new T.MeshBasicMaterial({map:decal,transparent:true,depthWrite:false}),s*1.991,.307,1.642);
  index.rotation.x=-PI/2;
  glow(g,0x99ddff,.36,.21,s*.97,.635,1.52,.35);
 }
 for(let s of [-1,1])exhaust(g,s*1.23,0,3.18,.481,0x1daaff);
 exhaust(g,0,0,3.16,.264,0x72ddff);
 // View-facing exhaust ribbons maintain a soft silhouette in the hero flyby.
 const plasma=new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
  uniforms:{seconds:{value:0},boost:{value:1}},
  vertexShader:`varying vec2 p;
   uniform float boost;
   void main(){
    vec3 c=modelViewMatrix[3].xyz;
    vec3 axis=modelViewMatrix[2].xyz;
    vec3 broad=cross(axis,-c);
    broad=normalize(broad+vec3(.00001))*length(axis);
    p=vec2(uv.x,uv.y*2.-1.);
    vec3 outPos=c+axis*(p.x*8.8*boost)+broad*p.y*1.14;
    gl_Position=projectionMatrix*vec4(outPos,1.);
   }`,
  fragmentShader:`varying vec2 p;
   uniform float seconds;
   void main(){
    float x=p.x;
    float y=abs(p.y);
    float wave=sin(42.*x-16.*seconds)*.09+sin(87.*x-29.*seconds)*.039;
    float core=exp(-5.7*y*y/(.66+.8*x+wave));
    float opacity=core*pow(1.-x,1.82)*(.87+wave);
    vec3 tint=mix(vec3(.72,.98,1.),vec3(.05,.48,1.),smoothstep(.0,.44,x+y));
    gl_FragColor=vec4(tint,opacity);
   }`
 });
 plasma.forceSinglePass=true;
 const plane=new T.PlaneGeometry(1,1);
 for(let s of [-1,0,1]){
  const jet=mesh(g,plane,plasma,s*1.23,0,s?3.58:3.4);
  jet.scale.setScalar(s?.481:.264);jet.frustumCulled=false;
  jet.onBeforeRender=()=>{
   plasma.uniforms.seconds.value=typeof time==='number'?time:0;
   plasma.uniforms.boost.value=typeof ship!=='undefined'&&ship?.rolling&&mode==='play'?1.86:1;
  };
 }
 return g;
}
// Three distinct profiles with hot cores that stay readable at combat scale.
function enemyModel(i=0){
 const kind=((i%3)+3)%3,g=group();
 const coat=metal([0xe42824,0xef8d15,0x9650ef][kind],.38,.42);
 const pulseColor=[0xff2716,0xff970e,0xb753ff][kind];
 const strip=solid(pulseColor),core=solid([0xffc384,0xffed9c,0xffccff][kind]);
 const frame=metal(0x303742,.39,.54);
 const hot=[];
 const vent=(x,y,z,r)=>{
  pipe(g,black,x,y,z,r*1.18,r*.8,r*1.37);
  pipe(g,gray,x,y,z+.34*r,r*1.16,r*.14);
  pipe(g,black,x,y,z+.5*r,r*1.07,r*.192);
  pipe(g,strip,x,y,z+.64*r,r,.115*r);
  pipe(g,core,x,y,z+.733*r,r*.6,.12*r);
  hot.push([x,y,z+.81*r,r]);
 };
 if(kind===0){
  shell(g,frame,[[-2.6,0,.09,.09,.14],[-.72,0,0,.52,.39],[.69,0,.02,.66,.49],[1.52,0,0,.405,.357]]);
  shell(g,coat,[[-1.75,0,.21,.138,.098],[.11,0,.44,.345,.196],[.94,0,.383,.409,.126],[1.15,0,.275,.321,.065]]);
  vent(0,0,1.59,.32);
 }else if(kind===1){
  shell(g,frame,[[-2.3,0,0,.49,.26],[-1.5,0,.05,1.32,.57],[.41,0,.21,1.36,.65],[1.68,0,.07,1.13,.526]]);
  shell(g,coat,[[-1.7,0,.462,.534,.166],[-.29,0,.719,.856,.375],[.56,0,.827,.733,.286],[.89,0,.709,.621,.146]]);
  for(let j=0;j<5;j++)box(g,black,0,1.095,.512-j*.17,1.08,.105,.112);
  box(g,black,0,.107,1.71,1.64,.64,.26);
  for(let j=-3;j<4;j++)box(g,j%3===0?core:strip,j*.207,.109,1.855,.122,.382,.061);
 }else{
  shell(g,black,[[-3.23,0,.15,.071,.074],[-.52,0,.04,.481,.338],[1.85,0,0,.545,.364],[2.28,0,.014,.239,.23]]);
  shell(g,coat,[[-2.61,0,.162,.115,.124],[-.19,0,.295,.303,.196],[1.71,0,.276,.357,.153],[2.01,0,.19,.279,.116]]);
  vent(0,0,2.191,.251);
 }
 for(const s of [-1,1]){
  const wing=(m,points,y,h)=>fin(g,m,points.map(([x,z])=>[x*s,z]),y,h);
  const panel=(m,rows)=>shell(g,m,rows.map(([z,x,y,w,h])=>[z,x*s,y,w,h]));
  if(kind===0){
   wing(frame,[[.33,-1.27],[2.36,-.96],[3.45,.831],[2.35,.298],[.44,.862]],-.112,.238);
   wing(coat,[[.51,-1.02],[2.07,-.83],[2.85,.248],[1.76,-.112],[.59,.5]],.14,.124);
   panel(frame,[[-1.51,1.61,-.36,.091,.126],[-.85,1.96,-.137,.382,.297],[.319,2.44,.248,.325,.363],[1.713,3.22,1.04,.116,.195]]);
   panel(coat,[[-1.1,1.92,.11,.17,.18],[.423,2.42,.493,.26,.21],[1.83,3.29,1.17,.039,.113]]);
   panel(strip,[[-.12,2.505,.12,.048,.044],[.838,2.93,.56,.05,.061],[1.52,3.211,.925,.048,.044]]);
   for(let j=0;j<4;j++)box(g,black,(.972+j*.177)*s,.259,-.395,.089,.065,.431,0,-.36*s);
   vent(s*1.32,.097,.595,.213);
  }else if(kind===1){
   wing(frame,[[.87,-1.49],[2.973,-1.166],[3.42,-.093],[2.721,1.414],[.91,1.04]],-.263,.52);
   panel(black,[[-1.62,2.04,-.25,.44,.304],[-.941,2.108,-.153,.741,.599],[.89,2.123,.106,.744,.586],[1.725,2.01,.074,.561,.435]]);
   panel(coat,[[-1.32,2.18,.143,.37,.234],[-.535,2.14,.398,.68,.279],[.893,2.147,.401,.678,.422],[1.325,2.089,.335,.41,.182]]);
   panel(frame,[[-.69,2.897,.056,.357,.36],[.854,3.109,-.097,.32,.667],[1.423,3.194,-.53,.122,.401]]);
   for(let j=0;j<5;j++)box(g,j===1?core:black,s*2.12,.735,-.049+j*.179,.912,.129,.109);
   box(g,strip,s*3.149,.101,1.172,.285,.291,.118);
   vent(s*2.01,.077,1.769,.419);
  }else{
   panel(frame,[[-1.978,.51,.024,.126,.103],[-.56,.985,.241,.414,.178],[1.173,2.386,.657,.267,.177],[2.54,3.287,.931,.033,.084]]);
   panel(coat,[[-1.047,.686,.296,.121,.067],[.189,1.443,.538,.352,.151],[1.595,2.715,.934,.224,.116],[2.61,3.363,1.066,.029,.073]]);
   panel(strip,[[-.485,1.424,.234,.032,.026],[1.27,2.653,.767,.059,.064],[2.53,3.357,.954,.023,.059]]);
   panel(frame,[[-1.37,.31,-.057,.106,.074],[.12,.755,-.128,.343,.192],[1.23,1.609,-.621,.243,.147],[2.214,2.477,-1.021,.046,.074]]);
   panel(coat,[[.236,.945,-.037,.212,.117],[1.043,1.613,-.381,.26,.151],[2.302,2.565,-.97,.028,.066]]);
   panel(strip,[[.85,1.567,-.379,.056,.07],[2.19,2.527,-.972,.07,.052]]);
   vent(s*1.38,.47,.828,.169);
  }
 }
 batch(g);
 for(let o of g.children)o.castShadow=o.receiveShadow=false;
 for(let [x,y,z,r] of hot){
  glow(g,pulseColor,7.6*r,7.6*r,x,y,z,.97);
  glow(g,pulseColor,14.3*r,r*.91,x,y,z,.81);
 }
 return g;
}
function raider(boss=false){
 const g=group();
 shell(g,iron,[[-3,0,0,.14,.13],[-1,0,0,.73,.62],[1.4,0,0,.73,.62],[2.1,0,0,.39,.32]]);
 for(let s of [-1,1]){
  fin(g,gray,[[.32*s,-1.98],[3.47*s,-1.32],[2.3*s,.1],[.32*s,1.32]],-.13,.26);
  shell(g,iron,[[-2.1,2.85*s,.05,.11,.21],[-.26,2.32*s,0,.44,.38],[2.17,2.77*s,.66,.26,.88],[2.86,2.98*s,.87,.052,.19]]);
  box(g,red,s*2.75,.52,2.27,.35,.21,.27);
  box(g,orange,s*1.61,.05,-.31,.44,.22,1.51,0,-s*.33);
  if(boss){
   for(let i=0;i<24;i++){
    let a=i/12*PI;
    box(g,i%4?iron:gray,1.64*s+Math.cos(a)*.501,.1+Math.sin(a)*.501,2.451,.093,.096,.682,0,0,a);
    box(g,i%4?gray:black,Math.cos(a)*.58,Math.sin(a)*.58,1.93,.067,.136,.688,0,0,a);
   }
   for(let i=0;i<14;i++)box(g,i%3?gray:iron,s*(2.4+i*.031),.52,1.12+i*.088,.61,.179,.05);
   for(let i=0;i<6;i++)pipe(g,iron,s*(.71+i*.091),.437,1.51,.044,1.52,.043,6);
   for(let i=0;i<13;i++)box(g,i%4?red:orange,s*(.47+i*.065),.379,2.02,.051,.046,.041);
   shell(g,iron,[[-3.4,.76*s,.2,.19,.15],[-1.22,.8*s,.76,.48,.44],[.72,.85*s,.68,.39,.56],[1.18,.88*s,.54,.22,.22]]);
   for(let j=0;j<4;j++){
    box(g,gray,.82*s,1.18+j*.085,-.87,.72-j*.068,.074,.98-j*.13);
    box(g,red,.82*s,1.226+j*.085,-.375-j*.065,.611-j*.068,.035,.032);
   }
   for(let k=0;k<5;k++)box(g,gray,2.32*s,.46,k*.24-.7,.37,.43,.14);
   shell(g,gray,[[-3,1.3*s,.1,.25,.27],[-.4,1.53*s,.1,.6,.55],[2,1.64*s,.1,.52,.61],[2.5,1.67*s,.1,.41,.47]]);
   for(let i=0;i<11;i++)box(g,iron,1.54*s,.62,-.7+i*.22,1.04,.21,.145);
   for(let j=0;j<65;j++)box(g,rand()<.5?gray:iron,s*(.4+rand()*2),.27+rand()*.22,rand()*2-1.47,.16+rand()*.24,.06+rand()*.19,.19+rand()*.42);
   for(let j=0;j<16;j++)box(g,j%3?gold:red,s*(.83+j*.09),.21,1.31,.05,.06,.1);
  }
 }
 batch(g);
 for(let s of [-1,1])glow(g,0xff2000,2,2,s*2.8,.63,2.64);
 exhaust(g,0,0,2,.46,0xff3612);
 if(boss)for(let s of [-1,1])exhaust(g,s*1.64,.1,2.51,.42,0xff5911);
 return g;
}
function boulder(){
 let geo=new T.IcosahedronGeometry(1,3),p=geo.attributes.position;
 for(let i=0;i<p.count;i++){
  let x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  let k=.89+.13*Math.sin(x*7+y*2)*Math.cos(z*6)+.08*Math.sin(x*24+y*53+z*18);
  p.setXYZ(i,x*k,y*k*.77,z*k);
 }
 geo.computeVertexNormals();
 let m=metal(0x73665a,.94,.07);m.map=m.bumpMap=plate;m.flatShading=true;
 return new T.Mesh(geo,m);
}


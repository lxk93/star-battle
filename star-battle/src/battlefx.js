'use strict';
// Fixed pools keep the cost of a simultaneous squadron breakup bounded in endless play.
const battleFX=(()=>{
 const groupFX=new T.Group(),helper=new T.Object3D(),tint=new T.Color(),hot=new T.Color(),whiteHot=new T.Color(0xfff6cf);
 groupFX.name='Engine wakes and fracture debris';scene.add(groupFX);
 const shardCount=168,sparkCount=600;
 const debris=new T.InstancedMesh(
  new T.IcosahedronGeometry(1,0),
  new T.MeshPhongMaterial({flatShading:true,specular:0x9ebdce,shininess:41}),
  shardCount
 );
 debris.instanceMatrix.setUsage(T.DynamicDrawUsage);
 debris.frustumCulled=false;
 const shrapnel=Array.from({length:shardCount},()=>({age:1,life:0,c:new T.Color()}));
 const cinders=Array.from({length:sparkCount},()=>({age:1,life:0,c:new T.Color()}));
 let debrisCursor=0,fireCursor=0;
 // Shared ballistic paths for spark heads and streaks, with perspective divergence.
 function geometry(capacity){
  const g=new T.BufferGeometry();
  for(let id of ['position','color']){
   const attr=new T.BufferAttribute(new Float32Array(capacity*3),3);
   attr.setUsage(T.DynamicDrawUsage);g.setAttribute(id,attr);
  }
  g.setDrawRange(0,0);
  return g;
 }
 const beamGeo=geometry(sparkCount*2),glintGeo=geometry(sparkCount);
 // The sky is a CSS layer behind the transparent WebGL surface. Preserve its
 // alpha even on the zero-energy edges of additive strips and particle quads.
 const additive={
  vertexColors:true,transparent:true,depthWrite:false,blending:T.CustomBlending,
  blendSrc:T.SrcAlphaFactor,blendDst:T.OneFactor,
  blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor
 };
 const beams=new T.LineSegments(beamGeo,new T.LineBasicMaterial(additive));
 const glints=new T.Points(glintGeo,new T.PointsMaterial({...additive,map:halo,size:1.53,opacity:.94}));
 beams.frustumCulled=glints.frustumCulled=false;
 groupFX.add(debris,beams,glints);
 function burst(x,y,size=2.25,color='#ffaf59'){
  hot.set(color);
  const hull=size>1.58,scale=1+size*.31,plane=hull?-15:-.91,projection=1-plane/camZ;
  const count=Math.min(sparkCount,Math.ceil(size*25));
  groupFX.visible=true;
  for(let k=0;k<count;k++){
   const a=rand()*2*PI,r=(.4+rand()**2*2.4)*4*scale;
   const p=cinders[fireCursor++%sparkCount];
   p.x=x*projection;p.y=y*projection;p.z=plane;
   p.vx=Math.cos(a)*r;p.vy=Math.sin(a)*r;p.vz=(rand()-.43)*15;
   p.age=-rand()*.12;p.life=(.105+rand()*.63)*Math.min(1.75,scale*.77);
   p.c.copy(hot).lerp(whiteHot,rand()*.6);
  }
  if(!hull)return;
  for(let i=0;i<Math.min(shardCount,Math.ceil(8*size));i++){
   const a=(i*.618034+rand()*.078)*2*PI,r=(.25+rand()*.91)*6*scale;
   const p=shrapnel[debrisCursor++%shardCount];
   p.x=x*projection;p.y=y*projection;p.z=plane;
   p.vx=Math.cos(a)*r;p.vy=Math.sin(a)*r;p.vz=rand()*14-3;
   p.ax=(rand()-.5)*19;p.ay=(rand()-.5)*22;p.az=(rand()-.5)*23;
   p.radius=(.067+rand()**2*.17)*scale;
   p.life=.75+rand()*.87;p.age=-rand()*.071;
   p.c.copy(hot).lerp(whiteHot,rand()*.27);
  }
 }
 function updatePools(dt){
  let n=0;
  for(let p of shrapnel){
   if(p.age>p.life)continue;
   p.age+=dt;
   if(p.age<0||p.age>=p.life)continue;
   const progress=p.age/p.life,spread=p.age*(1-.25*progress);
   helper.position.set(p.x+p.vx*spread,p.y+p.vy*spread,p.z+p.vz*spread);
   helper.rotation.set(p.ax*p.age,p.ay*p.age,p.az*p.age);
   const radius=p.radius*Math.min(1,3*(1-progress));
   helper.scale.set(radius,.33*radius,1.52*radius);
   helper.updateMatrix();
   debris.setMatrixAt(n,helper.matrix);
   tint.copy(p.c).multiplyScalar(2.4*(1-progress)**6);
   tint.r+=.13;tint.g+=.14;tint.b+=.18;
   debris.setColorAt(n,tint);n++;
  }
  debris.count=n;debris.visible=n>0;
  if(n){debris.instanceMatrix.needsUpdate=true;debris.instanceColor.needsUpdate=true}
  n=0;
  for(let p of cinders){
   if(p.age>p.life)continue;
   p.age+=dt;
   if(p.age<0||p.age>=p.life)continue;
   const progress=p.age/p.life,spread=p.age*(1-.33*progress),tail=spread-.073*(1-progress);
   const glow=1-progress*progress,x=p.x+p.vx*spread,y=p.y+p.vy*spread,z=p.z+p.vz*spread;
   tint.copy(p.c).multiplyScalar(glow);
   const j=n*2;
   beamGeo.attributes.position.setXYZ(j,x,y,z);
   beamGeo.attributes.position.setXYZ(j+1,p.x+p.vx*tail,p.y+p.vy*tail,p.z+p.vz*tail);
   beamGeo.attributes.color.setXYZ(j,tint.r,tint.g,tint.b);
   beamGeo.attributes.color.setXYZ(j+1,0,0,0);
   glintGeo.attributes.position.setXYZ(n,x,y,z);
   glintGeo.attributes.color.setXYZ(n,tint.r,tint.g,tint.b);
   n++;
  }
  beamGeo.setDrawRange(0,n*2);glintGeo.setDrawRange(0,n);
  beams.visible=glints.visible=n>0;
  if(n)for(let geo of [glintGeo,beamGeo])geo.attributes.position.needsUpdate=geo.attributes.color.needsUpdate=true;
 }
 // Continuous twin ion ribbons use interpolated engine positions in world space.
 const samples=32,period=.012,span=(samples-1)*period;
 const ribbon=geometry(samples*6);
 const indices=[];
 for(let side=0;side<2;side++){
  for(let j=0;j<samples-1;j++){
   const k=(side*samples+j)*3;
   for(let i=k;i<=k+1;i++)indices.push(i,i+1,i+3,i+1,i+4,i+3);
  }
 }
 ribbon.setIndex(indices);ribbon.setDrawRange(0,indices.length);
 const trails=new T.Mesh(ribbon,new T.MeshBasicMaterial({...additive,side:T.DoubleSide}));
 trails.material.forceSinglePass=true;trails.frustumCulled=false;
 groupFX.add(trails);
 const anchors=[new V(-1.23,0,3.62),new V(1.23,0,3.62)];
 const histories=anchors.map(()=>Array.from({length:samples},()=>new V()));
 const origin=new V(),last=[new V(),new V()];
 let elapsed=0,first=true;
 function updateTrails(dt){
  trails.visible=player.visible&&!view;
  if(!trails.visible){first=true;return}
  player.updateMatrixWorld(true);
  elapsed+=dt;
  const ticks=Math.min(samples,Math.floor(elapsed/period));
  elapsed%=period;
  for(let side=0;side<2;side++){
   origin.copy(anchors[side]).applyMatrix4(player.matrixWorld);
   const prev=last[side],history=histories[side];
   if(first)for(let p of history)p.copy(origin);
   else if(ticks){
    for(let j=samples-1;j>=ticks;j--)history[j].copy(history[j-ticks]);
    for(let j=0;j<ticks;j++){
     history[j].lerpVectors(origin,prev,Math.min(1,(elapsed+j*period)/Math.max(dt,.00001)));
    }
   }
   prev.copy(origin);
   const burn=ship.rolling>0,energy=burn?1.37:.75;
   for(let j=0;j<samples;j++){
    const p=j?history[j-1]:origin,age=j?elapsed+(j-1)*period:0;
    const q=age/span,fade=(1-q)**2*energy;
    const k=(side*samples+j)*3,z=p.z+age*(burn?21:13),w=(1.16-q*.66)*(burn?.38:.25);
    ribbon.attributes.position.setXYZ(k,p.x-w,p.y,z);
    ribbon.attributes.position.setXYZ(k+1,p.x,p.y,z);
    ribbon.attributes.position.setXYZ(k+2,p.x+w,p.y,z);
    ribbon.attributes.color.setXYZ(k+1,.048*fade,.524*fade,1.21*fade);
   }
  }
  first=false;
  ribbon.attributes.position.needsUpdate=ribbon.attributes.color.needsUpdate=true;
 }
 function step(dt){
  groupFX.visible=true;
  updatePools(dt);updateTrails(dt);
 }
 function reset(){
  groupFX.visible=false;
  debris.visible=beams.visible=glints.visible=trails.visible=false;
  debris.count=0;elapsed=0;first=true;debrisCursor=fireCursor=0;
  for(let p of shrapnel)p.age=p.life+1;
  for(let p of cinders)p.age=p.life+1;
 }
 reset();
 return {step,burst,reset};
})();

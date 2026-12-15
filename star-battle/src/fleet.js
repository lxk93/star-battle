'use strict';
// A distant assembly of orbital carriers, visible at a much larger scale than the interceptors.
function carrier(){
 const g=group(),alloy=new T.MeshPhongMaterial({map:armor,color:0x626978,shininess:32,side:T.DoubleSide}),
 dark=new T.MeshPhongMaterial({map:armor,color:0x2c3442,side:T.DoubleSide}),port=solid(0xffb973),cold=solid(0x97d5ff);
 shell(g,dark,[[-14,0,0,.21,.18],[-11,0,0,1.02,.63],[-4,0,0,1.6,.88],[5,0,0,1.61,1.12],[10,0,0,1.41,.74]]);
 for(let s of [-1,1]){
  for(let k=0;k<8;k++){
   let x=(k===0?.64:k===1?1.04:1.43)*s,z=-10+k*2.58;
   box(g,alloy,x,.11,z,.79,.81,2.45);
   box(g,dark,x,.13,z,.86,.31,2.47);
   for(let i=0;i<7;i++){
    box(g,i%3?port:cold,x+s*.437,.14,z-1.04+i*.317,.043,.051,.125);
    box(g,i%3?dark:alloy,x,-.47,z-.97+i*.35,.99,.32,.24);
   }
  }
  for(let k of [-1,1]){
   shell(g,alloy,[[-10.67,0,k*.54,.63,.16],[-4.2,0,k*.82,1.25,.45],[5,0,k*.83,1.37,.64],[8.5,0,k*.74,1.21,.34]]);
  }
  shell(g,alloy,[[-2,1.81*s,0,.3,.47],[3,2.34*s,0,.63,.97],[7.5,2.34*s,.11,.91,.88],[10.2,2.34*s,.23,.75,.64]]);
  for(let i=0;i<16;i++)box(g,dark,3.09*s,.11,4+i*.317,.29,1.29,.19);
  for(let i=0;i<3;i++){
   box(g,alloy,2.36*s,.3,9+i*.46,1.68,1.43,.25);
  }
  pipe(g,dark,s*2.31,.11,10.44,.82,.72);
  pipe(g,cold,s*2.31,.11,10.85,.66,.154);
  glow(g,0x4aabff,6,5,s*2.31,.11,11.04,.85);
 }
 for(let i=0;i<4;i++){
  box(g,alloy,0,1.2+i*.476,4+i*.36,2.12-i*.36,.51,4.21-i*.77);
 }
 box(g,dark,0,3.09,5.05,1.68,.57,2.86);
 for(let j=0;j<5;j++)box(g,port,0,3.02,4.14+j*.48,1.71,.097,.33);
 for(let i=0;i<32;i++){
  let x=(rand()-.5)*1.85,z=rand()*9-6;
  box(g,i%3?alloy:dark,x,1.19,z,.26+rand()*.48,.26+rand()*.54,.51+rand());
 }
 for(let i=0;i<9;i++){
  box(g,alloy,rand()-.5,3.53,4+rand()*2,.058,rand()*2.14,.06);
 }
 for(let i of [-1,1]){
  pipe(g,dark,.69*i,0,10.49,.65,1.12);
  pipe(g,cold,.69*i,0,11.08,.54,.14);
  glow(g,0x339dff,4,4,.69*i,0,11.16);
 }
 batch(g);
 for(let o of g.children)o.castShadow=o.receiveShadow=false;
 return g;
}
const blasts=Array.from({length:3},(_,i)=>{const b=new Image();b.src=surfaces['blast'+i];return b});
function engineFX(){
 const carrierModel=carrier(),fleet=[carrierModel,carrierModel.clone(),carrierModel.clone()];
 const light=new T.PointLight(0xff8241,0,28,2),starLight=new T.PointLight(0x64caff,0,9,2);
 scene.add(...fleet,light,starLight);
 const env=new T.TextureLoader().load(surfaces.env);
 env.mapping=T.EquirectangularReflectionMapping;env.colorSpace=T.SRGBColorSpace;scene.environment=env;
 scene.fog=new T.FogExp2(0x455b7c,.0035);
 const vectors=new Float32Array(96*6),geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.BufferAttribute(vectors,3));
 const streaks=new T.LineSegments(geometry,new T.LineBasicMaterial({color:0xf7b88f,blending:T.AdditiveBlending,transparent:true,opacity:.57,depthWrite:false}));
 streaks.frustumCulled=false;scene.add(streaks);
 return ()=>{
  let menu=mode==='home'||mode==='guide'||mode==='select';
  let t=time,sector=menu?0:sim.stage;
  for(let [j,obj] of fleet.entries()){
   let dx=j===0?.716:j===1?-.69:.4;
   let x=dx*L+(menu?.37*Math.sin(t*.18+j):Math.sin(t*.177+j)*2.4-ship.x*.102);
   let y=(j===0?5.82:j===1?3.95:7.43)+Math.sin(t*.19+j)*.24;
   let size=j===0?.416:j===1?.265:.143;
   if(menu&&j===1){x=-L*.19;y=-5.85;size=.181}
   if(menu&&j===0){x=.643*L;y=6.02;size=.318}
   if(!menu&&sector===2&&j===0){x=L*.82;y=.78;size=.47}
   obj.visible=A>1.02&&mode!=='select';
   place(obj,x,y,-159-j*17,size);
   obj.rotation.set(j===1?.18:.095,(j===1?-1:1)*(1.02+.075*Math.sin(t*.145)),j===1?.15:-.134,'ZXY');
  }
  light.intensity=0;starLight.intensity=0;
  if(!menu&&effects.length){
   let f=effects.at(-1);light.position.set(f.x,f.y,2);
   light.intensity=f.size*135*Math.max(0,1-f.t*2.1);
  }
  if(!menu&&ship.shot>.06){
   starLight.position.set(ship.x,ship.y+1,-1.6);starLight.intensity=5.6;
  }
  streaks.visible=!menu;geometry.setDrawRange(0,62);
  if(!menu){
   for(let j=0;j<96;j++){
    let a=j%2===0?1:-1,progress=(t*(.23+.03*(j%4))+j*.318)%1;
    let x=a*(L*.92-progress*L*1.85),y=Math.sin(j*35.6)*7+1.9+progress*Math.cos(j*4.51)*6;
    let z=-98+j%30,k=depth(z),idx=j*6;
    vectors[idx]=x*k;vectors[idx+1]=y*k;vectors[idx+2]=z;
    vectors[idx+3]=(x+a*.42)*k;vectors[idx+4]=(y-Math.cos(j*4.51)*.094)*k;vectors[idx+5]=z;
   }
   geometry.attributes.position.needsUpdate=true;
  }
 };
}

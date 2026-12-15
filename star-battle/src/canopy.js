'use strict';
// Close-range cockpit rendered with its own lens. All instruments use the live flight state.
function cockpit(){
 const interior=new T.Scene(),cam=new T.PerspectiveCamera(48,1,.1,64),frame=group();
 const accent=solid(0xffb760),dim=solid(0x477789),cool=solid(0xa1faff);
 const gunmetal=metal(0x283642,.26,.68),chrome=metal(0x8a98a1,.27,.77);
 const sideLight=new T.DirectionalLight(0xffddbb,4.3);sideLight.position.set(-7,9,-3);
 const backLight=new T.DirectionalLight(0x688fff,1.76);backLight.position.set(4,1,4);
 interior.add(frame,new T.HemisphereLight(0xa4d5ff,0x63718a,1.18),sideLight,backLight);
 interior.environment=scene.environment;
 cam.position.z=camZ;
 function beam(s,mat,pts,z,r){
  let curve=new T.CatmullRomCurve3(pts.map(([x,y])=>new V(x*s,y,z)));
  mesh(frame,new T.TubeGeometry(curve,29,r,8,false),mat);
 }
 const consoles=[];
 for(let s of [-1,1]){
  const line=[ [10.5,11],[14.88,7.7],[17.38,2.4],[16.32,-4.4],[11.49,-8.8] ];
  for(let [z,r,m] of [[-1,.88,chrome],[-.5,.76,black],[0,.75,gunmetal],[.39,.54,black],[.63,.26,iron]])beam(s,m,line,z,r);
  beam(s,iron,[[18,-2],[15.1,-6.51],[8.8,-8.14],[2.7,-9.41]],0,.89);
  beam(s,chrome,[[18,-2],[15.1,-6.51],[8.8,-8.14],[2.7,-9.41]],.72,.117);
  beam(s,black,[[18,-2],[15.1,-6.51],[8.8,-8.14],[2.7,-9.41]],1,.53);
  for(let i=0;i<7;i++){
   box(frame,i===0?accent:dim,s*(14.44+i*.21),-6.02+i*.261,1.39,.13,.12,.08,0,0,-s*.636);
  }
  for(let i=-4;i<5;i++){
   const x=17.36-.055*(i-1)*(i-1);
   box(frame,gunmetal,s*x,i+.77,.53,.91,.73,.59,0,0,s*i*.085);
   pipe(frame,chrome,s*x,i+.77,.91,.123,.059,.14,8);
   pipe(frame,black,s*x,i+.77,.957,.072,.053,.072,6);
  }
  box(frame,iron,s*11.36,-9.69,-.16,14.1,3.76,2.1,0,0,s*.19);
  for(let i=0;i<4;i++){
   box(frame,i%2?black:gunmetal,s*(11.59+i*.4),-8.5,1.14,.41,2.59,.73,.1,0,s*.19);
  }
  for(let i=0;i<3;i++){
   let x=s*(6.7+i*1.56),y=-8.94+i*.32;
   pipe(frame,chrome,x,y,1.3,.762,.31);
   pipe(frame,black,x,y,1.51,.71,.27);
   for(let j=-10;j<11;j++){let a=.208*j;box(frame,j>8?accent:j%3?dim:cool,x+.549*Math.sin(a),y+.549*Math.cos(a),1.662,.046,.112,.017,0,0,-a)}
   const needle=box(interior,i===0?accent:cool,x,y,1.705,.59,.046,.06);
   consoles.push(needle);
  }
  box(frame,gunmetal,s*4.23,-9.023,.049,3.02,2.9,1.86,0,0,s*.093);
  for(let j=0;j<6;j++)box(frame,j===0?accent:dim,s*(3.4+j*.33),-7.92,.996,.26,.088,.082);
  glow(frame,0x2cd6ff,4.2,1.5,s*4.3,-7.96,1.25,.25);
 }
 box(frame,black,0,-9.26,0,6.26,3.44,2.1);
 box(frame,gunmetal,0,-7.71,1.19,6.26,.18,.213);
 for(let j=0;j<17;j++)box(frame,iron,-2.41+j*.3,-7.58,.21,.14,.13,1.3);
 batch(frame);
 const radar=texture(()=>{},512);const c=radar.image.getContext('2d');
 const display=mesh(interior,new T.PlaneGeometry(5.53,1.87),new T.MeshBasicMaterial({map:radar}),0,-8.779,1.21);
 function graph(){
  c.fillStyle='#04141b';c.fillRect(0,0,512,512);
  c.strokeStyle='#216373';c.lineWidth=3;
  for(let i=36;i<256;i+=36){
   c.beginPath();c.ellipse(256,260,i,i*1.21,0,0,2*PI);c.stroke();
  }
  c.fillStyle='#73f4ff';c.fillRect(0,260,512,2);c.fillRect(256,0,1,512);
  for(let e of targets){
   c.fillStyle=e.type==='stone'?'#ffb13d':'#ff4323';
   c.fillRect(251+e.x/L*210,258-e.y*27,12,24);
  }
  c.fillStyle='#c2fbff';c.fillRect(249+ship.x/L*210,259-ship.y*27,15,25);
  c.font='bold 29px Consolas';c.fillText('XF-07',16,53);c.fillText('0'+(sim.stage+1),448,53);radar.needsUpdate=true;
 }
 return ()=>{
  if(!view||!field.visible)return;
  if(cam.aspect!==A){cam.aspect=A;cam.updateProjectionMatrix();frame.scale.x=A/(16/9);display.scale.x=frame.scale.x}
  for(let [j,n] of consoles.entries()){
   n.rotation.z=(j%3===0?ship.hp*.021:j%3===1?ship.shield*.04:time*1.39);
   n.position.x=(j<3?-1:1)*(6.7+j%3*1.56)*frame.scale.x;
  }
  cam.rotation.z=ship.vx*.0032;cam.position.y=.044*Math.sin(time*2.25)+ship.vy*.009;
  graph();renderer.autoClear=false;renderer.clearDepth();renderer.render(interior,cam);renderer.autoClear=true;
 };
}

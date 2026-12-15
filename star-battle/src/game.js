'use strict';
const $=id=>document.getElementById(id),ctx=$('hud').getContext('2d');
const config={shield:60,hull:100,fireDelay:.118,pulseDelay:8,rollDelay:2.2};
let W,H,A,L,D,time=0,last=performance.now(),mode='home',mx=0,my=0;
const renderer=new T.WebGLRenderer({canvas:$('space'),alpha:true,antialias:true,powerPreference:'high-performance'});
const scene=new T.Scene(),camera=new T.PerspectiveCamera(48,1,.12,640);
const camZ=10/Math.tan(24*PI/180);
camera.position.z=camZ;
const key=new T.DirectionalLight(0xffdfb2,5.47),rim=new T.DirectionalLight(0x98cdff,1.88);
key.position.set(-12,7,-8);rim.position.set(6,4,6);
scene.add(new T.HemisphereLight(0xc4dbff,0x4a6380,1.12),key,rim);
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFShadowMap;
key.castShadow=true;key.shadow.mapSize.set(1024,1024);
Object.assign(key.shadow.camera,{left:-8,right:8,top:8,bottom:-8,near:.1,far:40});
key.shadow.bias=-.00045;key.shadow.normalBias=.015;
let player=interceptor(),foe=enemyModel(0),rock=boulder(),decor=group(),field=group();
scene.add(player,decor,field);
const advanceFX=engineFX(),showCanopy=cockpit();
let aim={x:0,y:0},stick=null,keys={},firing=false,view=false,touch=matchMedia('(pointer:coarse)').matches;

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),smooth=(x,y,d)=>x+(y-x)*(1-Math.exp(-d));
function resize(){
 W=innerWidth;H=innerHeight;A=W/H;L=10*A;D=Math.min(devicePixelRatio,1.65,Math.sqrt(3500000/(W*H)));
 camera.aspect=A;camera.updateProjectionMatrix();renderer.setPixelRatio(D);renderer.setSize(W,H,false);
 $('hud').width=W*D;$('hud').height=H*D;ctx.setTransform(D,0,0,D,0,0);
}
resize();addEventListener('resize',resize);
let depth=z=>1-z/camZ;
function place(o,x,y,z,size){o.position.set(x*depth(z),y*depth(z),z);o.scale.setScalar(size*depth(z))}
for(let i=0;i<90;i++){
 let obj=rock.clone();obj.rotation.set(rand()*6,rand()*6,rand()*6);
 let x=rand()*2-1,y=x*.37+(rand()-.5)*.4+.22;
 if(i<23){x=Math.sign(x)*(.74+.26*rand());y=rand()*2-1}
 obj.userData={x,y,r:.016+rand()**5*.21,z:-100-rand()*110};
 decor.add(obj);
}
for(let i=0;i<3;i++){
 let obj=foe.clone();obj.userData={x:[.35,.52,.68][i],y:[.58,.68,.53][i],r:[.065,.084,.04][i],z:-75};
 obj.rotation.set(.42,1.25,.12,'ZXY');decor.add(obj);
}
function hangar(){
 $('sky').style.filter='';
 const narrow=A<1,k=narrow?A*.089:Math.min(A*.052,.104);
 player.position.set(narrow?0:L*.26,(narrow?3.8:-.08)+.15*Math.sin(time*.72),7);
 player.scale.setScalar(k*10);
 player.rotation.set(.57+.045*Math.sin(time*.49)+my*.09,.88+.058*Math.cos(time*.31)+mx*.112,-.14+.052*Math.sin(time*.68),'ZXY');
 key.target.position.copy(player.position);key.target.updateMatrixWorld();key.position.copy(player.position).add(new V(-9,9,-8));
 for(let [i,o] of decor.children.entries()){
  let {x,y,r,z}=o.userData;
  place(o,x*L+.25*Math.sin(time*.09+i),y*10+.15*Math.sin(time*.13+i),z,r);
  if(i<90)o.rotation.x=time*.029+i;
 }
 $('sky').style.transform='scale(1.045) translate('+mx*.42+'%,'+my*.48+'%)';
}
function frame(now){
 const dt=Math.min(.055,Math.max(0,(now-last)*.001));last=now;
 if(mode==='home'||mode==='guide'){time+=dt;hangar()}
 else if(mode==='select'){time+=dt;showroom()}
 else if(mode==='play'){time+=dt;update(dt);if(mode==='play')draw()}
 if(mode==='home'||mode==='play'||mode==='guide')for(let f of player.children){
  if(f.name!=='plume')continue;
  let {base,radius,offset}=f.userData;
  let power=mode==='play'&&ship.rolling?1.88:1;
  f.position.z=base+radius*(.67+offset*power*(.98+.065*Math.sin(28*time-offset)));
 }
 renderSky(time,skyIndex);advanceFX();renderer.render(scene,camera);showCanopy();
 requestAnimationFrame(frame);
}
window.addEventListener('pointermove',e=>{mx=e.clientX*2/W-1;my=1-e.clientY*2/H});
addEventListener('load',()=>requestAnimationFrame(frame));

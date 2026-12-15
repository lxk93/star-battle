'use strict';
let sim,targets=[],bolts=[],effects=[],dust=[],ship,locked,mouseAim=false;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const stream=new T.InstancedMesh(rock.geometry,rock.material,116),model=new T.Object3D();
stream.frustumCulled=false;scene.add(stream);stream.visible=false;
const belt=Array.from({length:116},()=>({x:(rand()>.5?1:-1)*(.66+rand()*.94),y:rand()*2-1,size:.11+rand()**4*1.45,offset:rand(),spin:rand()*6}));
function flyby(){
 stream.visible=true;
 stream.count=[42,116,28,88,56][sim.stage];
 for(let i=0;i<stream.count;i++){
  const o=belt[i],k=(o.offset+sim.clock*.105)%1;
  let z=-126+141*k;
  model.position.set(o.x*L*1.88-ship.x*.21,o.y*23-ship.y*.24,z);
  model.rotation.set(o.spin+time*.21,o.offset+time*.065,1.6*o.spin);
  model.scale.setScalar(o.size*Math.min(k*5,1));
  model.updateMatrix();stream.setMatrixAt(i,model.matrix);
 }
 stream.instanceMatrix.needsUpdate=true;
}
function launch(kind='campaign',stage=0,tier=0){
 audio.init();audio.play('launch');clearInput();
 route=kind;selected=stage;difficulty=tier;
 field.clear();battleFX.reset();targets=[];bolts=[];effects=[];threats=[];view=false;locked=null;
 dust=Array.from({length:133},()=>({x:rand()*2-1,y:rand()*2-1,z:rand()}));
 sim={kind,stage,tier,wave:1,score:0,kills:0,bossKills:0,clock:0,cycle:0,
  flash:0,pulse:0,shake:0,hit:0,combo:0,streak:0,toast:0,alert:0,perks:[0,0,0],debris:[]};
 ship={x:0,y:-5,vx:0,vy:0,shield:config.shield,capacity:config.shield,hp:config.hull,inv:0,regen:0,
  shot:0,pulse:0,roll:0,rolling:0,dir:1};
 aim={x:0,y:1.6};mouseAim=false;mode='play';previewGroup.visible=false;
 $('selection').hidden=$('home').hidden=$('modal').hidden=true;$('pause').hidden=false;$('touch').hidden=!touch;
 document.body.classList.remove('choosing');document.body.classList.add('flying');decor.visible=false;player.visible=true;field.visible=true;
 key.position.set(-9,10,-8);key.target.position.set(0,0,0);key.target.updateMatrixWorld();last=performance.now();
 beginWave();update(0);draw();
}
function banner(msg,duration=1.6){sim.msg=msg;sim.toast=duration}
function beginWave(){
 const s=sim,t=tiers[s.tier],endless=s.kind==='endless';
 s.phase=(s.wave-1)%3;s.cycle=Math.floor((s.wave-1)/3);
 if(endless)s.stage=s.cycle%sectors.length;
 const data=sectors[s.stage];
 s.rate=Math.min(2.13,t.speed*(1+(endless?.079*s.cycle:.034*s.stage)));
 s.force=t.damage*(1+(endless?Math.min(1.53,s.cycle*.081):s.stage*.042));
 s.durability=t.hp*(1+.119*s.cycle);
 s.multi=t.bonus*(1+.09*s.cycle);
 s.elapsed=0;s.spawned=0;s.passed=0;s.break=0;s.next=.49;s.alert=0;
 s.count=s.phase===2?1:data.counts[s.phase]+Math.min(7,Math.floor(.71*s.cycle));
 s.rocks=s.phase===2?0:data.stones[s.phase];s.done=0;s.nextRock=2.4;s.extra=8;s.fall=0;
 targets=[];threats=[];bolts=[];field.clear();locked=null;
 if(s.wave>1){ship.shield=Math.min(ship.capacity,ship.shield+(endless?16:28));ship.inv=1.2}
 showSector(s.stage);
 banner('第 '+s.wave+' 波　/　'+(s.phase===2?'首领 · '+data.boss:data.name),2);s.jump=1.18;
 if(s.phase===2)audio.play('boss');
}
function spawn(type,index,override){
 const s=sim,stage=sectors[s.stage],boss=type==='boss',stone=type==='stone';
 const variant=override??stage.roster[(index+s.phase*2+s.cycle)%stage.roster.length];
 const obj=(boss?registry.getBoss(s.stage):stone?rock:registry.getFighter(variant)).clone();
 let lane=([-.41,.39,0,-.67,.67,-.19,.23][index%7])*(s.phase===1?-1:1);
 let e={obj,type,variant,age:0,phase:index*2.4,x:lane*L,y:6,base:lane,
  hp:Math.ceil((boss?stage.hp:stone?5:[6,10,5][variant]+s.stage*.8+s.phase*.92)*s.durability),
  cool:boss?1.45:(1.55+rand()*.71)/s.rate,baseY:[3,1.4,4.1,1.76,3.96,1.28,2.47][index%7],
  r:boss?3.05:stone?1:.98,z:-65,flash:0,dead:false,round:0,pattern:0,sweep:3.41,charge:0};
 if(stone){
  e.x=clamp(ship.x+ship.vx*.25,-L*.8,L*.8);e.y=ship.y;
  e.startX=e.x+L*(rand()-.5);e.startY=6;e.endX=e.x;e.endY=e.y;
  e.life=Math.max(1.66,2.94/s.rate);obj.rotation.set(rand(),rand(),rand());
 }
 e.max=e.hp;targets.push(e);field.add(obj);
}
function award(points){sim.score+=Math.round(points*sim.multi)}
function burst(x,y,size,color='#ffaf59'){
 battleFX.burst(x,y,size,color);
 effects.push({x,y,size,color,t:0,sparks:Array.from({length:Math.ceil(8*size)},()=>{
  let a=rand()*PI*2,k=(.5+rand()*1.5)*size;return [Math.sin(a)*k,Math.cos(a)*k,rand()];
 })});
}
function hit(e,amount){
 if(!e||e.dead)return;
 e.hp-=amount;e.flash=.085;sim.hit=.12;
 if(e.hp>0){audio.play('hit');return}
 e.dead=true;
 if(e.type==='boss'){
  sim.bossKills++;threats=[];bolts=bolts.filter(b=>!b.bad);ship.inv=2.35;
  for(let a of targets)if(a!==e&&!a.dead){a.dead=true;burst(a.x,a.y,1.51)}
  for(let i=0;i<8;i++)sim.debris.push({t:i*.119,x:e.x+Math.sin(i*4.56)*4.4,y:e.y+Math.cos(i*1.81)*1.58,z:i===7?6.3:1.74+rand()*1.82});
 }
 burst(e.x,e.y,e.type==='boss'?6:2.25);audio.play('boom');
 sim.shake=Math.max(sim.shake,e.type==='boss'?.43:.13);
 if(e.type!=='stone'){
  sim.kills++;sim.combo=sim.streak>0?Math.min(5,sim.combo+1):1;sim.streak=3.4;
  sim.done++;award((e.type==='boss'?2300+300*sim.stage:[150,220,185][e.variant])*sim.combo);
 }else award(90);
}
function hurt(n){
 if(ship.inv>0)return;
 ship.inv=.48;ship.regen=3.25;ship.hp=Math.max(0,ship.hp-Math.ceil(Math.max(0,n-ship.shield)));ship.shield=Math.max(0,ship.shield-n);
 sim.flash=.39;sim.shake=.25;sim.streak=0;audio.play('hurt');
 burst(ship.x,ship.y,1.32,ship.shield>0?'#60dfff':'#ff5726');
 if(!ship.hp)end(false);
}
function dodge(direction){
 if(ship.roll>0)return;
 ship.roll=config.rollDelay;ship.rolling=.58;ship.inv=.8;
 ship.dir=direction||((keys.KeyA||keys.ArrowLeft)?-1:(keys.KeyD||keys.ArrowRight)?1:ship.x>0?-1:1);
 audio.play('evade');
}
function pulse(){
 if(ship.pulse>0||sim.break>0)return;
 ship.pulse=config.pulseDelay;sim.pulse=.61;ship.inv=Math.max(.56,ship.inv);audio.play('pulse');
 bolts=bolts.filter(b=>!b.bad);targets.forEach(e=>hit(e,e.type==='boss'?12:4));
}
function schedule(dt){
 const s=sim;
 if(s.break>0){
  s.break-=dt;
  if(s.break<=0){
   if(s.phase===2){if(s.kind==='campaign')end(true);else chooseReward();return}
   s.wave++;beginWave();audio.play('launch');
  }
  return;
 }
 s.elapsed+=dt;s.next-=dt;
 if(s.fall>0){
  s.fall-=dt;
  if(s.fall<=0&&targets.some(e=>e.type==='boss'&&!e.dead)){
   spawn('stone',s.wave);s.alert=1.11;
  }
 }
 if(s.spawned<s.count&&s.next<=0&&targets.length<10){
  spawn(s.phase===2?'boss':'fighter',s.spawned++);
  s.next=(s.spawned%3===0?3.24-s.phase*.59:.659)/Math.sqrt(s.rate);
 }
 if(s.passed<s.rocks&&s.elapsed>s.nextRock){
  spawn('stone',s.passed++);audio.play('warning');s.alert=1.1;
  s.nextRock+=Math.max(1.51,(s.count/s.rocks)*1.36/Math.sqrt(s.rate));
 }
 if(s.phase===1&&s.elapsed>s.extra&&s.stage>=2&&s.spawned<s.count){
  s.extra+=6.58/s.rate;
  threats.push({kind:'beam',t:-1.74,lead:1.74,duration:.29,x:ship.y,a:0,b:1,w:1.06,damage:Math.round(22*s.force),hue:sectors[s.stage].hue});
  audio.play('warning');
 }
 if(s.spawned===s.count&&!targets.length&&s.passed===s.rocks){
  s.break=s.phase===2?2.32:1.98;bolts=[];threats=[];award(500);s.alert=0;
  banner(s.phase===2?sectors[s.stage].boss+' 已摧毁':'空域已清理　·　护盾补给',s.break-.15);
  if(s.kind==='endless')scores.save(s,0);
 }
}
function volley(e){
 const s=sim,b=e.type==='boss',stage=s.stage;
 const predict=b?[.27,.11,.39,.17,.31][stage]:[.12,.03,.31][e.variant];
 let x=clamp(ship.x+predict*ship.vx,-.8*L,.8*L),y=clamp(ship.y+predict*ship.vy,-7,2.5);
 let shots=b?[[[-3.46,0],[0,0],[3.46,0]],[[-2.8,-1],[2.8,-1],[0,1]],[[0,0],[0,-3],[0,3]],[[-3,1],[0,0],[3,-1]],[[-3.2,0],[0,0],[3.2,0],[0,3.2],[0,-3.2]]][stage]:e.variant===1?[[-1.46,0],[1.46,0]]:[[0,0]];
 for(let [a,j] of shots){
  let targetX=x+a,targetY=y+j*(e.pattern%2?-1:1);
  if(Math.abs(targetX)>L*.95||Math.abs(targetY)>8.5)continue;
  bolts.push({bad:true,x:e.x,y:e.y,endX:targetX,endY:targetY,t:0,
   damage:Math.round((b?25:[19,23,17][e.variant])*s.force),
   life:Math.max(.68,(b?1.27:[1.52,1.67,1.21][e.variant])/Math.sqrt(s.rate))});
 }
 e.pattern++;e.cool=(b?(e.furious?1.31:1.83):[3.23,3.88,2.84][e.variant]+rand()*.62)/s.rate;
}
function enemy(e,dt){
 e.age+=dt;e.flash=Math.max(0,e.flash-dt);
 const s=sim,t=e.age,p=e.phase,boss=e.type==='boss',m=Math.min(1,t/1.24);
 let size;
 if(e.type==='stone'){
  const k=Math.min(t/e.life,1);
  e.x=e.startX+(e.endX-e.startX)*k;e.y=e.startY+(e.endY-e.startY)*k;e.r=.46+k*k*1.24;
  e.z=-65*(1-k);size=e.r;e.obj.rotation.x+=dt;e.obj.rotation.z+=.41*dt;
  if(k>=1){e.dead=true;if(distance(e,ship)<e.r+.83)hurt(Math.round(30*s.force));else award(60)}
 }else{
  const amp=Math.min(1,A*1.02);
  if(boss){
   if(!e.furious&&e.hp<=e.max*.5){
    e.furious=true;e.sweep=Math.min(e.sweep,threats.length?2.35:1.4);e.cool=Math.min(e.cool,.4);
    banner('装甲破裂　·　进入第二阶段',1.3);audio.play('boss');
   }
   const id=s.stage,pace=t*[.76,.36,.69,.42,.48][id];
   e.x=L*[.53,.34,.496,.397,.379][id]*Math.sin(pace);
   e.y=3.49+Math.sin(t*.81)*.83+.22*Math.cos(pace);
   e.z=-48+Math.sin(t*.54)*10;
   size=Math.min([1.46,1.58,1.48,1.43,1.59][id],L*.183)*(.3+.7*(1-(1-m)**3));
   e.obj.rotation.set(.177+Math.sin(t*.43)*.083,.253*Math.cos(pace),Math.sin(pace)*.115);
   e.r=size*2.03;
   e.sweep-=dt;
   if(e.sweep<=0){
    bossAttack(e);
    e.sweep=([4.39,5.4,4.94,5.86,5.24][id]-(e.furious?.65:0))/Math.sqrt(s.rate);
   }
   e.charge=clamp(1-e.sweep/1.88,0,1);
   animateBoss(e.obj,id,t,e.hp/e.max,e.charge);
  }else{
   const fast=e.variant===2,heavy=e.variant===1;
   const w=t*(fast?1.49:heavy?.68:.93)*Math.sqrt(s.rate)+p;
   e.x=L*clamp(e.base+(fast?.278:.152)*Math.sin(w)+.039*Math.sin(2.3*t),-.817,.817);
   e.y=e.baseY+(fast?1.69:1.06)*Math.sin(w*1.32)+(1-m)**2*2.51;
   e.z=-32+12*Math.sin(t*.68+p);size=((heavy?.461:fast?.36:.418)+.052*Math.sin(t*.91+p))*(.38+.62*m)*amp;
   e.obj.rotation.set(.28+Math.sin(w)*.2,Math.cos(w)*-.49,Math.cos(w)*(fast?-.65:-.31));
   e.r=size*2.66;
  }
  e.cool-=dt;if(e.cool<=0)volley(e);
 }
 place(e.obj,e.x,e.y,e.z,size);
}
function update(dt){
 const s=sim;
 for(let k of ['jump','shake','flash','pulse','toast','streak','hit','alert'])s[k]=Math.max(0,s[k]-dt);
 for(let k of ['roll','rolling','inv','regen','pulse'])ship[k]=Math.max(0,ship[k]-dt);
 s.clock+=dt;audio.tick(dt);
 if(!ship.regen)ship.shield=Math.min(ship.capacity,ship.shield+dt*6.6);
 if(keys.ShiftLeft||keys.ShiftRight)dodge();
 if(keys.KeyE)pulse();
 let dx=+(keys.KeyD||keys.ArrowRight||0)-(keys.KeyA||keys.ArrowLeft||0),dy=+(keys.KeyW||keys.ArrowUp||0)-(keys.KeyS||keys.ArrowDown||0);
 if(stick){dx=clamp((stick.x-ship.x)*.45,-1,1);dy=clamp((stick.y-ship.y)*.45,-1,1)}
 const run=ship.rolling>0;
 ship.vx=smooth(ship.vx,run?ship.dir*14:dx*10,dt*10);ship.vy=smooth(ship.vy,dy*9,dt*10);
 ship.x=clamp(ship.x+ship.vx*dt,-L*.8,L*.8);ship.y=clamp(ship.y+ship.vy*dt,-7,2.5);
 for(let f of s.debris){
  f.t-=dt;
  if(f.t<=0){burst(f.x,f.y,f.z);if(f.z>4)audio.play('boom')}
 }
 s.debris=s.debris.filter(f=>f.t>0);
 schedule(dt);if(mode!=='play')return;
 for(let e of targets){if(!e.dead)enemy(e,dt);if(mode!=='play')return}
 updateThreats(dt);if(mode!=='play')return;
 locked=null;let bestD=Infinity;
 for(let e of targets){
  if(e.dead)continue;
  let d=mouseAim?distance(e,aim):Math.abs(ship.x-e.x)*.45+e.y*.06-(e.type==='stone'?2:0);
  if(d<bestD&&(!mouseAim||d<e.r+.82)){locked=e;bestD=d}
 }
 if(!mouseAim){aim.x=locked?.x??ship.x;aim.y=locked?.y??2}
 ship.shot=Math.max(-.05,ship.shot-dt);
 if(!s.break&&(firing||keys.Space)&&ship.shot<=0){
  ship.shot=(mouseAim?config.fireDelay:.158)+Math.min(0,ship.shot+dt);
  bolts.push({x:ship.x,y:ship.y,t:0,damage:(mouseAim&&locked&&distance(locked,aim)<locked.r*.72?2:1)*(1+s.perks[0]*.12),endX:locked?.x??aim.x,endY:locked?.y??aim.y,life:.14,target:locked});
  audio.play('shot');
 }
 for(let b of bolts){
  b.t+=dt;
  if(b.t<b.life)continue;
  if(b.bad){if(Math.hypot(ship.x-b.endX,ship.y-b.endY)<1.37)hurt(b.damage)}
  else hit(b.target,b.damage);
  if(mode!=='play')return;
 }
 bolts=bolts.filter(b=>b.t<b.life);
 for(let e of targets)if(e.dead)field.remove(e.obj);
 targets=targets.filter(e=>!e.dead);
 for(let f of effects)f.t+=dt;effects=effects.filter(f=>f.t<.88);
 const roll=run?-ship.dir*PI*2*(1-ship.rolling/.58):0;
 let px=ship.x,py=ship.y+.065*Math.sin(time*3);
 player.position.set(px,py,0);player.scale.setScalar(Math.min(.568,A*.398));
 player.rotation.set(.24+clamp((aim.y-py)*.013,-.12,.18)+ship.vy*.016,-clamp((aim.x-px)*.021,-.53,.53)-ship.vx*.017,roll-ship.vx*.036,'ZXY');
 key.position.set(px-9,py+10,-8);key.target.position.copy(player.position);key.target.updateMatrixWorld();
 player.visible=!view;
 document.body.classList.toggle('inside',view);
 camera.position.x=(rand()-.5)*s.shake;camera.position.y=(rand()-.5)*s.shake;
 flyby();battleFX.step(dt);
 const tilt=3.8*Math.sin(s.clock*.077)-ship.vx*.064;
 $('sky').style.transform='scale(1.175) translate('+(-px/L*2.1+2.6*Math.sin(s.clock*.12))+'%,'+(py*.21+2.8*Math.cos(s.clock*.081))+'%) rotate('+tilt+'deg)';
 $('sky').style.filter='brightness(.91)';
 for(let d of dust){d.z+=dt*(run?.94:.38);if(d.z>=1){d.z=.02;d.x=rand()*2-1;d.y=rand()*2-1}}
}

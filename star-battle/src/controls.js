'use strict';
const lines=entries=>entries.map(([a,b])=>'<div class="line"><span>'+a+'</span><b>'+b+'</b></div>').join('');
function clearInput(){keys={};firing=false;stick=null;mouseAim=false}
function modal(code,title,html,action,label,showBack=true){
 clearInput();
 $('code').textContent=code;$('title').textContent=title;$('explain').innerHTML=html;
 $('ok').textContent=label;$('ok').onclick=action;$('ok').hidden=!action;
 $('rewards').hidden=true;$('back').hidden=!showBack;$('back').textContent='返回主界面';$('back').onclick=home;
 $('modal').hidden=false;$('touch').hidden=true;
 if(action)$('ok').focus({preventScroll:true});
}
function home(){
 clearInput();mode='home';$('home').hidden=false;$('selection').hidden=$('modal').hidden=$('touch').hidden=$('pause').hidden=true;
 document.body.classList.remove('flying','choosing','inside');ctx.clearRect(0,0,W,H);camera.position.set(0,0,camZ);
 stream.visible=false;field.clear();field.visible=false;decor.visible=true;player.visible=true;previewGroup.visible=false;
 battleFX.reset();showSector(0);updateRecord();hangar();
}
function guide(){
 mode='guide';
 modal('FLIGHT MANUAL　/　XF–07','操作指南',lines([
 ['移动战机','W A S D　或　方向键'],['瞄准 ／ 连射','移动鼠标 ／ 按住左键'],['自动瞄准并连射','按住空格'],['翻滚闪避','Shift　＋　左右方向'],['电磁脉冲','E　清除来袭弹幕'],['座舱视角 ／ 暂停','C　／　Esc'],['全屏 ／ 声音','F　／　M']
 ])+'<div class="note">手动瞄准中心可造成双倍伤害。座舱中的蓝圈标记本机位置。避开红圈和光束，连续 3.25 秒未受击即可恢复护盾。触屏可拖动战机，按住开火自动瞄准。</div>',()=>choose('campaign',selected),'选择关卡');
}
function pause(){
 if(mode!=='play')return;
 if(sim.kind==='endless')scores.save(sim,0);
 mode='pause';modal('MISSION PAUSED','作战暂停',lines([['当前模式',(sim.kind==='campaign'?'关卡模式':'无限模式')+' · '+tiers[sim.tier].name],['战区',sectors[sim.stage].name+'　/　第 '+sim.wave+' 波'],['已击毁',sim.kills+' 艘'],['得分',sim.score]])+
 '<div class="note">方向键移动，空格自动射击，Shift 闪避，E 释放脉冲。按 Esc 继续。</div>',resume,'继续作战');
}
function resume(){
 if(mode!=='pause'&&mode!=='reward')return;
 mode='play';$('modal').hidden=true;$('touch').hidden=!touch;last=performance.now();clearInput();
}
function chooseReward(){
 mode='reward';audio.play('win');
 modal('FIELD UPGRADE   /   '+number2(sim.bossKills),'选择一项强化',
  lines([['已击破',sectors[sim.stage].boss],['下一战区',sectors[(sim.stage+1)%5].name],['机体耐久',ship.hp+' / '+config.hull]])+'<div class="note">强化在本次远征内有效。下一波敌舰的攻击和耐久会提高。</div>',null,'');
 $('rewards').replaceChildren();$('rewards').hidden=false;
 $('back').textContent='结束远征';$('back').onclick=()=>end(false,true);
 for(let [i,item] of upgrades.entries()){
  let b=document.createElement('button');
  b.innerHTML='<b>'+item.icon+'</b><span>'+item.name+'　× '+sim.perks[i]+'<small>'+item.info+'</small></span>';
  b.disabled=i===2&&ship.hp>=config.hull;
  b.onclick=()=>{
   if(mode!=='reward')return;
   sim.perks[i]++;
   if(i===1){ship.capacity+=15;ship.shield=ship.capacity}
   if(i===2)ship.hp=Math.min(config.hull,ship.hp+55);
   sim.wave++;audio.play('launch');beginWave();resume();
  };
  $('rewards').appendChild(b);
 }
 $('rewards').firstChild.focus({preventScroll:true});
}
function end(won,retired=false){
 mode=won?'won':'lost';audio.play(won||retired?'win':'lost');
 const s=sim,inf=s.kind==='endless',stars=won?1+(ship.hp>=50)+(ship.hp===100):0;
 const record=scores.save(s,stars),next=won&&s.stage<4;
 const desc=inf?'无限模式　/　第 '+s.wave+' 波':sectors[s.stage].name+'　/　第 '+s.wave+' 波';
 const go=()=>launch(s.kind,inf?0:next?s.stage+1:s.stage,s.tier);
 modal(won?'MISSION COMPLETE':retired?'RETURN TO BASE':'SIGNAL LOST',won?(next?'战区肃清':'深渊突破'):retired?'远征结束':'战机损毁',
 lines([['战区',desc],[inf?'首领击破':'任务评级',inf?s.bossKills:won?'★'.repeat(stars)+'☆'.repeat(3-stars):'未通关'],['击毁敌舰',s.kills],['飞行时间',Math.round(s.clock)+' 秒'],[record?'新纪录':'本次得分',s.score],['最高分',scores.read(s.kind,s.stage,s.tier).score]])+
 '<div class="note">'+(won?(next?'下一战区　'+sectors[s.stage+1].name+'　/　'+sectors[s.stage+1].boss:'蚀日已坠毁。可在选关页重玩，挑战满星通关。'):retired?'远征成绩已记录。':sectors[s.stage].hint)+'</div>',go,next?'下一关':'重新出击');
 if(!inf){$('back').textContent='选择关卡';$('back').onclick=()=>choose('campaign',s.stage)}
}
function fullscreen(){
 try{(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>{})}catch{}
}
function mute(){$('sound').classList.toggle('muted',audio.toggle())}
$('start').onclick=()=>choose('campaign',selected);
$('endless').onclick=()=>choose('endless');$('manual').onclick=guide;$('back').onclick=home;
$('full').onclick=fullscreen;$('sound').onclick=mute;$('pause').onclick=pause;
addEventListener('keydown',e=>{
 let k=e.code;
 if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(k))e.preventDefault();
 if(e.repeat)return;
 if(k==='KeyF')fullscreen();
 if(k==='KeyM')mute();
 if(k==='Escape'||k==='KeyP'){
  if(mode==='play')pause();else if(mode==='pause')resume();else if(mode!=='home'&&mode!=='reward')home();return;
 }
 if(k==='Enter'&&e.target.tagName!=='BUTTON'){if(mode==='home')choose('campaign',selected);else if(mode==='select')$('go').click();else if(mode!=='play'&&mode!=='reward')$('ok').click();return}
 if(mode==='select'){
  if(k==='ArrowLeft')chooseLevel(selected-1);
  if(k==='ArrowRight')chooseLevel(selected+1);
 }
 if(mode!=='play')return;
 keys[k]=true;
 if(k==='KeyC')view=!view;
 if(k==='Space')mouseAim=false;
 if(k==='KeyE')pulse();
 if(k.startsWith('Shift'))dodge();
});
addEventListener('keyup',e=>{keys[e.code]=false});
addEventListener('blur',()=>{clearInput();pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
function point(e){
 let x=(e.clientX*2/W-1)*L,y=10-e.clientY*20/H;
 if(e.pointerType==='touch'){stick={x,y,id:e.pointerId};mouseAim=false}
 else if(!keys.Space){aim={x,y};mouseAim=true}
}
addEventListener('pointerdown',e=>{
 if(e.pointerType==='touch'){touch=true;if(mode==='play')$('touch').hidden=false}
},true);
$('space').addEventListener('pointerdown',e=>{
 if(mode!=='play'||e.button!==0)return;
 $('space').setPointerCapture(e.pointerId);point(e);if(e.pointerType!=='touch')firing=true;
});
$('space').addEventListener('pointermove',e=>{
 if(mode==='play'&&(e.pointerType!=='touch'||stick?.id===e.pointerId))point(e);
});
for(let btn of $('touch').children){
 btn.onpointerdown=e=>{btn.setPointerCapture(e.pointerId);keys[btn.dataset.key]=true;mouseAim=false};
 btn.onlostpointercapture=()=>keys[btn.dataset.key]=false;
}
for(let evt of ['pointerup','pointercancel'])addEventListener(evt,e=>{
 if(e.pointerType!=='touch')firing=false;
 else if(stick?.id===e.pointerId)stick=null;
});
$('space').oncontextmenu=e=>e.preventDefault();
initSelection();home();
window.__omGame={
 getState:()=>({mode,kind:sim?.kind,wave:sim?.wave,level:sim?sim.stage+1:0,difficulty:sim?.tier,score:sim?.score,hp:ship?.hp,shield:ship?.shield,kills:sim?.kills,bosses:sim?.bossKills}),
 getStats:()=>({seconds:sim?.clock,targets:targets.length,shots:bolts.length,triangles:renderer.info.render.triangles}),
 sendAction:a=>({start:launch,pause,resume,home})[a]?.(),
 runSelfTests:()=>({projection:depth(0)===1,health:!ship||ship.hp>=0&&ship.hp<=config.hull,shield:!ship||ship.shield>=0&&ship.shield<=ship.capacity,stage:!sim||sim.stage>=0&&sim.stage<5,finite:targets.every(e=>Number.isFinite(e.x+e.y+e.hp))})
};

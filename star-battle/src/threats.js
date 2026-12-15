'use strict';
// Enemy patterns use the same geometry for the warning, collision and firing effect.
let threats=[];
function bossAttack(e){
 const s=sim,i=s.stage,cycle=e.round++,rage=e.furious,rate=s.rate;
 const lead=Math.max(.89,(rage?1.27:1.52)/Math.sqrt(rate));
 const hue=sectors[i].hue,damage=Math.round((28+i*2.3)*s.force);
 const add=(kind,params,delay=0,duration=.38)=>threats.push({kind,t:-lead-delay,lead,duration,damage,hue,spent:false,...params});
 const cross=(a,b,x,w,d=0)=>add('beam',{a,b,x,w},d);
 const lane=(angle,offset=0,delay=0,width=1.21)=>cross(1,-angle,ship.x-ship.y*angle+offset,width,delay);
 function ringWave(delay){
  const reach=Math.hypot(L*.84,11);
  add('nova',{x:e.x,y:e.y,reach,w:.62},delay,2.53/Math.sqrt(rate));
 }
 if(i===0){
  let slope=(cycle%2?-.48:.48);
  lane(slope,0,0,1.55);lane(slope,(ship.x<0?1:-1)*5.2,.23,1.25);
  if(rage)lane(-slope,0,.69,1.11);
 }else if(i===1){
  for(let j=0;j<(rage?6:4);j++){
   let a=cycle*1.93+j*2.39;
   add('mine',{x:clamp(ship.x+Math.sin(a)*(j?5.68:0),-L*.81,L*.81),
    y:clamp(ship.y+Math.cos(a)*(j?4.1:0),-7.1,2.7),w:j?1.49:2.13},.15*j,1.48);
  }
  if(targets.length<4)s.fall=lead+.47;
 }else if(i===2){
  lane(.67,0,0,1.15);lane(-.67,0,.12,1.15);
  if(rage)cross(0,1,ship.y,1.03,.63);
  if(targets.length<3)spawn('fighter',cycle+1,2);
 }else if(i===3){
  if(cycle%2===0){
   ringWave(0);if(rage)ringWave(1.18);
  }else{
   cross(0,1,ship.y,1.29);cross(0,1,ship.y+(ship.y<-3?3.89:-3.89),1.09,.2);
   if(rage)lane(.21,0,.5,1.35);
  }
 }else{
  if(cycle%3===0){
   const direction=ship.x>0?-1:1;
   const x=clamp(ship.x+direction*Math.min(6,L*.68),-L*.66,L*.66);
   add('gate',{x,w:Math.min(L*.38,rage?2.7:3.37)},.38,.88);
  }else if(cycle%3===1){
   lane(-.57);lane(.57,0,.19);cross(0,1,ship.y,1.17,.62);
  }else{
   ringWave(0);if(rage)lane(-.12,0,1.11);
  }
 }
 audio.play('warning');
}
function threatRadius(t){return t.reach*Math.max(0,t.t/t.duration)}
function updateThreats(dt){
 for(let h of threats){
  let before=h.t;h.t+=dt;
  if(before<0&&h.t>=0){audio.play('beam');sim.shake=Math.max(sim.shake,.11)}
  if(h.t>=0&&!h.spent&&h.t<h.duration){
   const x=ship.x,y=ship.y;
   let caught;
   if(h.kind==='mine')caught=distance(ship,h)<h.w;
   if(h.kind==='nova')caught=Math.abs(distance(ship,h)-threatRadius(h))<h.w;
   if(h.kind==='beam')caught=Math.abs(h.a*x+h.b*y-h.x)<h.w;
   if(h.kind==='gate')caught=Math.abs(x-h.x)>h.w;
   if(caught&&ship.inv<=0){h.spent=true;hurt(h.damage);if(mode!=='play')return}
  }
 }
 threats=threats.filter(h=>h.t<h.duration);
}
function renderThreats(){
 const c=ctx;
 for(let h of threats){
  if(h.t< -h.lead-.24)continue;
  const fire=h.t>=0,k=clamp(1+h.t/h.lead,0,1),col=h.hue;
  const alpha=fire?.96:.73+.15*Math.sin(k*PI*6)+k*.1;
  c.save();c.globalAlpha=alpha;
  c.fillStyle=col+(fire?'85':'33');c.strokeStyle=col;c.lineWidth=.046;
  if(h.kind==='beam'){
   c.translate(h.a*h.x,h.a?0:h.x);
   c.rotate(Math.atan2(h.b,h.a));
   let span=Math.hypot(L,10)*4;
   const w=h.w/Math.hypot(h.a,h.b);
   c.fillRect(-w,-span,w*2,span*2);
   for(let sign of [-1,1]){
    line(sign*w,-span,sign*w,span,col,.05);
    if(!fire)line(sign*w*(1-k),-span,sign*w*(1-k),span,'#ff674c',.049);
   }
   if(fire){
    c.globalCompositeOperation='lighter';
    line(0,-span,0,span,col,w*1.46);line(0,-span,0,span,'#fff9eb',.33);
   }
  }else if(h.kind==='mine'){
   c.beginPath();c.arc(h.x,h.y,h.w,0,PI*2);c.fill();
   ring(h.x,h.y,h.w,col,.06);ring(h.x,h.y,h.w+.093,amber,.032,0,k*2*PI);
   if(fire)flare(h.x,h.y,h.w*1.61,col);
   else ring(h.x,h.y,h.w*(1-k),danger,.052);
  }else if(h.kind==='nova'){
   const r=threatRadius(h);
   if(fire){
    ring(h.x,h.y,r,col+'68',h.w*2);
    ring(h.x,h.y,r,'#defdff',.105);
    ring(h.x,h.y,r+.26,col,.051);
   }else{ring(h.x,h.y,4.4-3.7*k,col,.14);flare(h.x,h.y,4*k,col)}
  }else if(h.kind==='gate'){
   c.fillRect(-L,-10,L+h.x-h.w,20);c.fillRect(h.x+h.w,-10,L-h.x-h.w,20);
   for(let j of [-1,1]){
    let x=h.x+j*h.w;
    line(x,-10,x,10,'#67ffe7',.092);
    for(let i=0;i<10;i++){
     let v=x+j*(i+.5)*2.63;line(v,-10,v,10,col,fire?.63:.042);
    }
   }
   textAt('安全航道',h.x,-2.26,.46,'#9dffec','center');
  }
  c.restore();
 }
 const alert=threats.find(h=>h.t<0&&h.t> -h.lead-.18);
 if(alert){
  let word={mine:'远离熔核',beam:'避开光束',nova:'翻滚穿环',gate:'进入安全航道'}[alert.kind];
  textAt(word+'   '+(-alert.t).toFixed(1)+'s',0,A<1.15?5.56:6.52,.5,'#ffe4bb','center');
 }
}

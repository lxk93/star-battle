'use strict';
const cyan='#72efff',amber='#ffb35b',danger='#ff6043';
function line(x,y,a,b,color,width=.04){
 ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=width;ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.stroke();
}
function ring(x,y,r,col,w=.04,a=0,b=PI*2){
 ctx.beginPath();ctx.arc(x,y,r,a,b);ctx.strokeStyle=col;ctx.lineWidth=w;ctx.stroke();
}
function textAt(str,x,y,size,col='#fff',align='left',mono=false){
 ctx.save();ctx.translate(x,y);ctx.scale(1,-1);ctx.shadowColor='#000';ctx.shadowBlur=5;
 ctx.font='bold '+size+'px '+(mono?'Consolas,monospace':'"Microsoft YaHei UI",sans-serif');
 ctx.fillStyle=col;ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(str,0,0);ctx.restore();
}
function flare(x,y,r,col){
 let grad=ctx.createRadialGradient(x,y,0,x,y,r);
 grad.addColorStop(0,'#ffffff');grad.addColorStop(.11,col);grad.addColorStop(.45,col+'4a');grad.addColorStop(1,col+'00');
 ctx.fillStyle=grad;ctx.fillRect(x-r,y-r,r*2,r*2);
}
function bracket(x,y,r,color){
 for(let i of [-1,1])for(let j of [-1,1]){
  line(x+i*r*.63,y+j*r*.69,x+i*r,y+j*r*.69,color,.048);
  line(x+i*r,y+j*r*.34,x+i*r,y+j*r*.69,color,.048);
 }
}
function meter(x,y,w,f,color,h=.11){
 ctx.fillStyle='#000a';ctx.fillRect(x,y,w,h);ctx.fillStyle='#cdeaff40';ctx.fillRect(x,y,w,h);
 ctx.fillStyle=color;ctx.fillRect(x,y,w*clamp(f,0,1),h);
}
function draw(){
 const s=sim,c=ctx,u=H/20;
 c.clearRect(0,0,W,H);c.save();c.translate(W/2,H/2);c.scale(u,-u);
 for(let d of dust){
  let x=d.x*L*1.2,y=d.y*12,a=.3+d.z*.86;
  line(x*a,y*a,x*(a+(ship.rolling?.14:.017)),y*(a+(ship.rolling?.14:.017)),'rgba(185,218,255,'+d.z*.52+')',.022);
 }
 if(s.jump>0){
  c.save();c.globalAlpha=Math.min(.8,s.jump*.76);
  for(let d of dust){
   const f=(d.z*1.44+1.18-s.jump)%1.42,x=d.x*L,y=d.y*11;
   line(x*f,y*f,x*(f+.243),y*(f+.243),sectors[s.stage].hue+'ad',.032);
  }
  c.restore();
 }
 if(view){
  c.fillStyle='#254d7710';c.fillRect(-L,-10,2*L,20);
  for(let i of [-1,1]){
   for(let j=0;j<15;j++)line(i*L*.63,3.5-j*.5,i*L*.63+i*(j%3?.14:.35),3.5-j*.5,'#affdff99');
  }
  ring(ship.x,ship.y,.51,cyan);line(ship.x-.75,ship.y,ship.x+.75,ship.y,cyan);
 }
 renderThreats();
 for(let e of targets){
  let b=e.type==='boss',r=b?e.r*1.52:e.r+.32;
  if(b&&e.charge>0){
   let h=sectors[s.stage].hue;
   flare(e.x,e.y,.41+e.charge*1.87,h);
   ring(e.x,e.y,1.1+.43*Math.sin(time*4),h,.072,0,PI*2*e.charge);
  }
  if(e.flash>0)flare(e.x,e.y,1.7,amber);
  if(e.type==='stone'){
   ring(e.endX,e.endY,2.24,danger,.045);
   ring(e.endX,e.endY,2.24*(Math.max(0,1-e.age/e.life)),amber,.052);
   textAt('撞击  '+Math.max(0,e.life-e.age).toFixed(1),e.endX,e.endY+2.58,.4,amber,'center');
  }
  if(!b){
   bracket(e.x,e.y,r,locked===e?cyan:'#ff875a');
   meter(e.x-.59,e.y+r*.7+.16,1.18,e.hp/e.max,locked===e?cyan:danger,.075);
  }
  if(e.cool<.61&&e.type!=='stone')flare(e.x,e.y,1.5*(1-e.cool),danger);
 }
 c.save();c.globalCompositeOperation='lighter';
 for(let b of bolts){
  let t=b.t/b.life;
  if(b.bad){
   let x=b.x+(b.endX-b.x)*t,y=b.y+(b.endY-b.y)*t;
   line(x,y,x+(b.x-b.endX)*.055,y+(b.y-b.endY)*.055,'#ff3516',.136);flare(x,y,.35+.61*t,'#ff3510');
  }else{
   for(let i of [-1,1]){
    let ex=b.target?.x??b.endX,ey=b.target?.y??b.endY;
    let sx=b.x+(view?1:player.scale.x*4.64)*i,sy=b.y+(view?-1.3:.07)-ship.vx*.073*i;
    let a=Math.max(t-.27,0),x=sx+(ex-sx)*t,y=sy+(ey-sy)*t;
    line(sx+(ex-sx)*a,sy+(ey-sy)*a,x,y,'#00cfff77',.17);
    line(sx+(ex-sx)*a,sy+(ey-sy)*a,x,y,'#99ffff',.063);
    flare(x,y,.39,cyan);
   }
  }
 }
 for(let f of effects){
  let t=f.t,z=f.size;c.globalAlpha=1-t/.88;
  if(f.color==='#ffaf59')for(let i=0;i<3;i++){
   let w=z*(1.36+1.45*t)*(1-.14*i);
   c.save();c.translate(f.x,f.y);c.rotate(i*2+t*(i-1));
   c.globalAlpha=Math.max(0,1-t*1.15)*.91;
   if(blasts[i].naturalWidth)c.drawImage(blasts[i],-w/2,-w/2,w,w);
   c.restore();
  }
  flare(f.x,f.y,z*(.9+t*2.1),f.color);
  c.save();c.translate(f.x,f.y);c.scale(1.7,.066);flare(0,0,z*2.8,f.color);c.restore();
  ring(f.x,f.y,z*(.3+t*1.7),f.color,.045);
  for(let [x,y,k] of f.sparks){
   let q=Math.sqrt(t)*1.46;
   line(f.x+x*q,f.y+y*q,f.x+x*(q-.14),f.y+y*(q-.14),k>.5?'#fffaf1':f.color,.04+.057*k);
  }
 }
 if(s.pulse>0){c.globalAlpha=s.pulse*1.57;ring(ship.x,ship.y,(.62-s.pulse)*58,cyan,.32);flare(ship.x,ship.y,8,cyan)}
 if(ship.inv>0){c.globalAlpha=.5;ring(ship.x,ship.y,2.56,cyan,.069);flare(ship.x,ship.y,2.46,cyan)}
 c.restore();
 for(let b of bolts)if(b.bad){
  let k=b.t/b.life;
  ring(b.endX,b.endY,1.37,'#ff4e3e99',.042);
  ring(b.endX,b.endY,1.37,danger,.098,PI/2,PI/2+k*PI*2);
  if(k>.58){c.fillStyle='#ff2d161b';c.fillRect(b.endX-.09,b.endY-.09,.18,.18)}
 }
 let color=locked?cyan:'#f9ffff',x=aim.x,y=aim.y;
 c.save();c.shadowBlur=4;c.shadowColor='#00121b';ring(x,y,.52,color,.039);
 for(let i of [-1,1]){
  line(x+i*.34,y,x+i*.81,y,color,.052);line(x,y+i*.34,x,y+i*.81,color,.052);
  if(s.hit)for(let j of [-1,1])line(x+i*.32,y+j*.32,x+i*.61,y+j*.61,amber,.072);
 }
 ring(x,y,.046,color,.046);c.restore();
 if(s.flash||ship.hp<=30){
  let vignette=c.createRadialGradient(0,0,5,0,0,L+5);
  vignette.addColorStop(0,'#ef260000');vignette.addColorStop(1,'#ff1800');
  c.globalAlpha=s.flash?Math.min(.76,s.flash*2):.23+.09*Math.sin(time*6);c.fillStyle=vignette;c.fillRect(-L,-10,2*L,20);c.globalAlpha=1;
 }
 let narrow=A<1.15;
 let left=.76-L,right=L-.76;
 const endless=s.kind==='endless',sector=sectors[s.stage],boss=targets.find(e=>e.type==='boss');
 const hint=endless?'∞  '+number2(s.wave):number2(s.stage+1)+' / 05';
 const col=sector.hue;
 textAt(hint,left,9.12,.44,col,'left',true);
 textAt(sector.name,left+2.08,9.12,.48);
 textAt('得分  '+points(s.score),left,8.42,.394,'#e8f6ff');
 if(s.streak&&s.combo>1)textAt('连击 ×'+s.combo,left+3.15,8.42,.405,amber);
 textAt(tiers[s.tier].name+'  ·  第 '+s.wave+' 波'+(s.phase===2?'  /  首领':'  /  '+s.done+' / '+s.count),left,7.78,.35,'#d4e4ed');
 if(boss){
  let y=narrow?6.78:9.13;
  c.fillStyle='#030d1a94';c.fillRect(-4.44,y-.8,8.88,1.27);
  textAt('BOSS    '+sector.boss+'    '+(boss.furious?'Ⅱ':'Ⅰ')+'   /   '+Math.ceil(boss.hp/boss.max*100)+'%',0,y,.438,'#fff','center');
  meter(-4,y-.51,8,boss.hp/boss.max,boss.furious?danger:col,.136);
  for(let k=-3;k<4;k++)line(k,y-.54,k,y-.35,'#091022',.042);
 }
 if(!threats.length){
  if(s.alert>0)textAt('陨石接近　请闪避',0,narrow?5.62:6.42,.5,amber,'center');
  else if(s.toast>0)textAt(s.msg,0,narrow?5.44:7.13,.56,'#fff','center');
  else if(s.clock<7&&!touch)textAt(narrow?'移动躲避　·　空格射击':'WASD 移动　·　左键射击　·　空格自动瞄准',0,narrow?6.37:7.31,.412,'#fff','center');
 }
 const width=Math.min(view?3.42:5.2,L*.45);
 for(let [i,name,value,max,col] of [[0,'机体',ship.hp,config.hull,ship.hp<31?danger:'#fff'],[1,'护盾',ship.shield,ship.capacity,cyan]]){
  let y=-9.11+i*.82;
  textAt(name,left,y,.41,col);meter(left+1.26,y-.075,width,value/max,col,.17);textAt(Math.ceil(value),left+1.56+width,y,.44,col,'left',true);
 }
 for(let [i,name,value,max] of [[0,'E　电磁脉冲',ship.pulse,config.pulseDelay],[1,'SHIFT　翻滚',ship.roll,config.rollDelay]]){
  let y=-9.06+i*.91;
  textAt(name,right-1.5,y,.397,'#f1f7ff','right');
  textAt(value?value.toFixed(1):'就绪',right,y,.4,value?'#ffc493':cyan,'right');meter(right-4.61,y-.4,4.6,1-value/max,value?amber:cyan,.048);
 }
 if(!narrow&&!touch&&!view)textAt('C  切换视角      ESC  暂停',0,-9.32,.354,'#c8d7ef','center');
 c.restore();
}

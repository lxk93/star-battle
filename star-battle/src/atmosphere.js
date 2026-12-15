'use strict';
// Match the 16:9 plate even on phones, so auroras, flares and orbiting dust stay on the horizon.
const renderSky=(()=>{
 const canvas=$('atmosphere'),g=canvas.getContext('2d');
 const W=1024,H=576;
 canvas.width=W;canvas.height=H;
 const seeds=Array.from({length:180},()=>[rand(),rand(),rand(),rand()]);
 let previous=-1,sector=-1;
 function gleam(x,y,r,shade,weight){
  const l=g.createRadialGradient(x,y,0,x,y,r);
  l.addColorStop(0,shade);l.addColorStop(.28,shade+'73');l.addColorStop(1,shade+'00');
  g.globalAlpha=weight;g.fillStyle=l;g.fillRect(x-r,y-r,2*r,2*r);
 }
 function spark(x,y,u,v,color,opacity,size){
  g.lineWidth=size;g.strokeStyle=color;g.globalAlpha=opacity;
  g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
 }
 function storm(t){
  const clock=t%5.35;
  if(clock>1.7)return;
  const a=.25*Math.pow(Math.sin(clock*PI/1.7),2);
  gleam(.736*W,.422*H,260,'#ad54ff',a);
  gleam(.31*W,.685*H,310,'#7155fa',a*.68);
  let x=.93*W,y=.06*H;
  const seed=Math.floor(t/5.35)%90;
  for(let i=0;i<34;i++){
   const n=seeds[i+seed][0];
   const u=x-5+(n-.5)*15,v=y+6+12*(n-.5);
   spark(x,y,u,v,'#ddbbff',a*2.31,1.3);
   spark(x,y,u,v,'#984cff',a,6);x=u;y=v;
  }
 }
 return function(t,id){
  if(id===sector&&t-previous<.041)return;
  previous=t;sector=id;
  g.clearRect(0,0,W,H);g.globalCompositeOperation='lighter';
  const color=sectors[id].hue;
  if(id===0){
   gleam(.535*W,.324*H,126,'#ffc975',.168+.099*Math.sin(t*1.53));
   g.save();g.translate(.535*W,.324*H);g.scale(1,.019);
   gleam(0,0,313,'#ffddaf',.39+.122*Math.sin(t*1.53));g.restore();
  }
  if(id===2)storm(t);
  if(id===3){
   for(let j=0;j<64;j++){
    let f=j/64,p=2*t+f*12;
    let x=W*(.66+f*.36),y=H*(.61+.166*Math.cos(f*3-.58)+.036*Math.sin(p*.52));
    const len=102+86*Math.sin(f*18+t*.37)**2;
    spark(x,y,x-.24*len,y-len,'#42ffdf',.012+.049*Math.sin(p*.49)**2,5.3);
   }
  }
  if(id===4){
   g.save();g.translate(1.083*H,.391*H);g.rotate(-.154);
   for(let [a,b,c,d] of seeds){
    let r=H*(.205+b*.514),v=a*2*PI+t*(.36+.5*c);
    const x=Math.cos(v)*r,y=Math.sin(v)*r*.094;
    if(Math.hypot(x,y)<106)continue;
    spark(x,y,x+Math.sin(v)*r*.036,y-Math.cos(v)*r*.0034,'#ffc77b',.15+.56*d,.69+c*.93);
   }
   g.restore();
  }
  for(let [a,b,c,d] of seeds){
   if(id===1&&b<.38){
    let v=(a+t*(.061+d*.095))%1;
    let x=W*(.35+1.03*v),y=H*(c*1.32-.4*v);
    spark(x,y,x-9*b,y+4*b,'#ffae58',.21+d*.47,.4+1.04*d);
    if(d>.65)gleam(x,y,3+d*6,color,.23);
   }else if(id!==4){
    let pulse=Math.max(0,Math.cos(t*(1+b)+a*153));
    if(pulse>.73)gleam(a*W,c*H,1.6+d*2.1,color,(pulse-.73)*.72);
   }
  }
 };
})();

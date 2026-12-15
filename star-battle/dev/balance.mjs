import assert from 'node:assert/strict'
export default async(p,shot,wait)=>{
 p.setDefaultTimeout(60000)
 await p.click('#sound');
 await p.click('#start');
 await p.evaluate(()=>{
 window.fly=(style)=>{
  let best=targets.find(x=>x.type==='boss')||targets.find(x=>x.type==='stone')||targets[0];
  if(style>1){mouseAim=true;firing=true;if(best){aim.x=best.x;aim.y=best.y}}
  if(style>0){
   keys.Space=style===1;
   keys.KeyA=Math.sin(sim.clock*1.71)>0;keys.KeyD=!keys.KeyA;
   keys.KeyW=Math.sin(sim.clock*4.67+.6)>0;keys.KeyS=!keys.KeyW;
   keys.KeyE=targets.length>=3||!!best&&best.type==='boss';
   if(style>2){
    let risk=threats.some(h=>h.kind==='nova'?Math.abs(threatRadius(h)-distance(ship,h))<1.65:h.t>-.21&&h.t<.025);
    if(risk||bolts.some(b=>b.bad&&b.t>b.life-.086&&Math.hypot(b.endX-ship.x,b.endY-ship.y)<2))dodge();
   }
  }
  update(1/30);
 };
 window.runTest=(i,tier,style,kind='campaign')=>{
  launch(kind,i,tier);
  while(sim.clock<220&&mode==='play')fly(style);
  return [mode,sim.wave,sim.kills,sim.bossKills,ship.hp,Math.round(sim.clock),sim.score]
 }
 });
 console.log('Control',await p.evaluate(()=>{launch('campaign',0,0);keys.Space=true;while(sim.clock<120&&mode==='play')update(1/30);return window.__omGame.getState()}))
 for(let [tier,style] of [[0,1],[0,2],[1,2],[2,3]]){
  console.log('Tier / style',tier,style,await p.evaluate(([t,u])=>[0,1,2,3,4].map(i=>runTest(i,t,u)),[tier,style]))
 }
 console.log('endless',await p.evaluate(()=>{
  launch('endless',0,0);let r=[];
  for(let j=0;j<6;j++){
   while(sim.clock<720&&mode==='play')fly(3);
   r.push([mode,sim.stage,sim.wave,sim.bossKills,sim.score,ship.hp,ship.capacity,sim.clock]);
   if(mode!=='reward')break;
   $('rewards').children[ship.hp<61?2:j%2].click()
  }
  return r;
 }))
}

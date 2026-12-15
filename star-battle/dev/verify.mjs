import assert from 'node:assert/strict'
export default async function(p,shot,wait) {
 const state=()=>p.evaluate(()=>__omGame.getState()), click=s=>p.click(s);
 await click('#sound'); await click('#start');await click('#go');
 await p.evaluate(()=>{
  window.advance=()=>{
   const best=targets.find(x=>x.type==='boss')||targets[0];
   mouseAim=true;firing=true;if(best){aim.x=best.x;aim.y=best.y}
   keys.KeyA=Math.sin(sim.clock*1.71)>0;keys.KeyD=!keys.KeyA;
   keys.KeyW=Math.sin(sim.clock*4.67+.6)>0;keys.KeyS=!keys.KeyW;
   keys.KeyE=targets.length>=3||!!best&&best.type==='boss';
   if(threats.some(h=>h.kind==='nova'?Math.abs(threatRadius(h)-distance(ship,h))<1.65:h.t>-.21&&h.t<.025)||bolts.some(b=>b.bad&&b.t>b.life-.086&&Math.hypot(b.endX-ship.x,b.endY-ship.y)<2))dodge();
   update(1/30);
  }
 });
 for(let i=0;i<5;i++){
  assert.equal((await state()).level,i+1);
  await p.evaluate(()=>{while(mode==='play'&&sim.clock<160)advance()});
  const result=await state();
  console.log('Campaign',result.level,result.mode,result.bosses,result.score);
  assert.equal(result.mode,'won');assert.equal(result.bosses,1);
  if(i<4)await click('#ok');
 }
 await shot('end');await click('#back');await click('#return');
 assert.equal(await p.$eval('#progress',b=>b.textContent),'5 / 5');
 await click('#endless');await click('#go');
 for(let j=0;j<6;j++){
  await p.evaluate(()=>{while(mode==='play'&&sim.clock<700)advance()});
  const result=await state();
  console.log('Endless',result.wave,result.level,result.mode,result.score);
  assert.equal(result.wave,3*(j+1));assert.equal(result.mode,'reward');
  if(j===5)await click('#back');
  else await click('#rewards button:nth-child('+(j%2+1)+')');
 }
 await click('#back');await p.reload();
 assert.equal(await p.$eval('#record',b=>b.textContent),'18');
 assert.equal(await p.$eval('#progress',b=>b.textContent),'5 / 5');
 console.log('Storage OK');
 const external=await p.evaluate(()=>performance.getEntriesByType('resource').filter(x=>!x.name.startsWith('data:')).length);
 assert.equal(external,0);console.log('External requests',external);
 await p.setViewport({width:844,height:390,hasTouch:true,isMobile:true});
 await p.tap('#start');await p.tap('#go');await wait(360);
 assert.equal(await p.$eval('#touch',b=>b.hidden),false);await shot('touchActive');
 await p.touchscreen.touchStart(141,274);await wait(390);await p.touchscreen.touchEnd();
 assert.ok(await p.evaluate(()=>ship.x<-.1));
 console.log('Touch OK');
}

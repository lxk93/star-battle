import assert from 'node:assert/strict'
export default async(p,shot,wait)=>{
 const click=sel=>p.click(sel);
 await click('#manual');await shot('guide');await click('#ok');
 await click('#tiers button:nth-child(2)');await shot('choose');
 await click('#tiers button:first-child');
 for(let i=0;i<5;i++){
  await click('#missions button:nth-child('+(i+1)+')');
  await shot('sector'+i)
 }
 await click('#go');await p.keyboard.press('KeyM');
 await p.keyboard.down('Space');await p.keyboard.down('KeyD');
 await p.evaluate(()=>{for(let i=0;i<65;i++)update(1/30)});
 await p.keyboard.up('KeyD');await shot('action');
 await p.keyboard.press('KeyC');await shot('canopy');await p.keyboard.up('Space');await p.keyboard.press('Escape');await shot('paused');
 assert.equal(await p.evaluate(()=>mode),'pause');
 await p.click('#ok');await p.keyboard.press('KeyC');
 await p.evaluate(()=>{while(mode==='play'&&sim.clock<115)update(1/30)});
 assert.equal(await p.evaluate(()=>mode),'lost');
 await shot('lost');await click('#back');await click('#return');
 await click('#endless');await shot('endless');await click('#go');
 assert.equal(await p.evaluate(()=>sim.kind),'endless');
 await p.evaluate(()=>{window.fight=()=>{
  let best=targets.find(x=>x.type==='boss')||targets[0];mouseAim=true;firing=true;if(best){aim.x=best.x;aim.y=best.y}
  keys.KeyA=Math.sin(sim.clock*1.71)>0;keys.KeyD=!keys.KeyA;
  keys.KeyW=Math.sin(sim.clock*4.67+.6)>0;keys.KeyS=!keys.KeyW;
  keys.KeyE=targets.length>=3||!!best&&best.type==='boss';
  update(1/30)
 };
 while(sim.clock<120&&mode==='play')fight()});
 assert.equal(await p.evaluate(()=>mode),'reward');
 await shot('upgrade');await click('#rewards button:nth-child(2)');assert.deepEqual(await p.evaluate(()=>[mode,sim.wave,ship.capacity]),['play',4,75]);
 for(let i=0;i<5;i++){
  console.log('boss',i,await p.evaluate(n=>{
   launch('campaign',n,0);
   while(mode==='play'&&sim.clock<130&&(sim.wave!==3||sim.elapsed<4.09))fight();
   return window.__omGame.getState()
  },i))
  await shot('boss'+i)
 }
 await p.evaluate(()=>{home()});await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
 await shot('phone');await click('#start');await shot('portrait');
 await p.setViewport({width:844,height:390,isMobile:true,hasTouch:true});
 await shot('landscape');await click('#go');await shot('touch');
}

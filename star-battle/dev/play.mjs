export default async(p,shot,wait)=>{
 await p.click('#manual');await shot('guide');await p.click('#ok');await p.click('#go');await p.keyboard.down('Space');
 await p.evaluate(()=>{for(let i=0;i<247;i++)update(1/60)});
 await shot('play');
 await p.keyboard.up('Space');await p.keyboard.press('Escape');await shot('paused');
 await p.keyboard.press('Escape');
 console.log(await p.evaluate(()=>[window.__omGame.getState(),renderer.info.render.calls]));
}

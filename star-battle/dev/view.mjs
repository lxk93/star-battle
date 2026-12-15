export default async(p,shot,wait)=>{
 await p.click('#start');await p.click('#missions button:nth-child(4)');await p.click('#go');
 await p.keyboard.press('KeyC');
 await p.evaluate(()=>{for(let i=0;i<128;i++)update(1/60)});
 await shot('canopy');
 await p.keyboard.press('KeyC');await p.keyboard.down('Space');
 await p.evaluate(()=>{for(let i=0;i<56;i++)update(1/60)});
 await shot('combat');
 console.log(await p.evaluate(()=>[mode,view,performance.getEntriesByType('resource').map(r=>r.name.slice(0,22))]));
}

const {default:puppeteer}=await import(process.env.PUPPETEER_MODULE || 'puppeteer')
import {pathToFileURL} from 'node:url'
import {fileURLToPath} from 'node:url'
import {dirname,resolve} from 'node:path'
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..')
process.chdir(root)
const browser=await puppeteer.launch({...(process.env.BROWSER_EXECUTABLE?{executablePath:process.env.BROWSER_EXECUTABLE}:{}),headless:true,args:['--enable-unsafe-swiftshader','--allow-pre-commit-input','--disable-background-timer-throttling']})
try {
 const p=await browser.newPage();
 const errors=[];
 p.on('pageerror',e=>{errors.push(e);console.error(e.stack)});p.on('console',m=>console.log(m.text().slice(0,400)));
 await p.setViewport({width:1366,height:768});
 await p.setOfflineMode(true);
 await p.goto(pathToFileURL(process.cwd()+'/星环突围.html').href);
 const wait=ms=>new Promise(r=>setTimeout(r,ms)),shot=async name=>{await wait(450);await p.screenshot({path:'dev/'+name+'.jpg',quality:92})};
 await shot('menu');
 console.log(await p.evaluate(()=>[renderer.info.render.calls,renderer.info.render.triangles,!!renderer.getContext()]));
 if(process.argv[2])await (await import('./'+process.argv[2]+'.mjs')).default(p,shot,wait);
 if(errors.length)throw errors[0];
}finally{await browser.close()}

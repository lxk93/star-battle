'use strict';
const sectors=[
 {name:'苍蓝前线',boss:'雷隼',hue:'#75dfff',id:'AQUILA',brief:'拦截先锋编队，击落折翼巡洋舰。',skill:'交替斜射',hint:'横向移动，躲开蓝色斜射光束。',roster:[0,0,2,0,1,0],counts:[7,9],hp:158,stones:[0,1],light:0x8ebeff},
 {name:'熔岩矿带',boss:'熔炉',hue:'#ff955e',id:'FORGE',brief:'穿过密集岩带，摧毁重装采矿舰。',skill:'熔核地雷',hint:'远离熔核落点，及时击碎迎面的陨石。',roster:[1,0,1,2,0,0],counts:[8,10],hp:195,stones:[5,6],light:0xff8a50},
 {name:'幽紫星云',boss:'织影',hue:'#cd98ff',id:'VEIL',brief:'追击极速艇，突破母舰的交叉火网。',skill:'蛛网封锁',hint:'观察交叉光束间的空隙，优先清除护航艇。',roster:[2,0,2,1,2,0],counts:[9,12],hp:213,stones:[1,2],light:0xc593ff},
 {name:'极光冰环',boss:'霜环',hue:'#66ffdf',id:'BOREAL',brief:'穿越极光风暴，击溃双环反应堆。',skill:'震荡冰环',hint:'在光环掠过机身的一刻翻滚，或提前飞出范围。',roster:[1,2,0,1,2,1],counts:[10,13],hp:246,stones:[3,5],light:0x5cffe4},
 {name:'蚀日深渊',boss:'蚀日',hue:'#ffd477',id:'TOTALITY',brief:'在日蚀中突围，迎战深渊舰队的核心。',skill:'天幕坍缩',hint:'在倒数结束前飞进青色通道，留意连续斜射。',roster:[2,1,2,1,0,1],counts:[12,15],hp:286,stones:[2,4],light:0xffb644}
];
const tiers=[
 {name:'标准',hp:1,speed:1,damage:1,bonus:1,label:'推荐首次出击'},
 {name:'精英',hp:1.18,speed:1.17,damage:1.22,bonus:1.5,label:'更密集的交火'},
 {name:'炼狱',hp:1.38,speed:1.33,damage:1.48,bonus:2,label:'高压弹幕，容错极低'}
];
const upgrades=[
 {name:'火力超频',info:'本轮起，射击伤害提高 12%',icon:'ϟ'},
 {name:'护盾扩容',info:'护盾上限增加 15 点，立即充满',icon:'◈'},
 {name:'战地抢修',info:'立即修复 55 点机体耐久',icon:'+'}
];
const number2=n=>String(n).padStart(2,'0'),points=n=>String(n).padStart(6,'0');
let selected=0,difficulty=0,route='campaign';
const scores=(()=>{
 let data={};
 try{data=JSON.parse(localStorage.getItem('xf07.v2')||'{}')||{}}catch{}
 function key(kind,i,t){return kind==='endless'?'infinite-'+t:'mission-'+i+'-'+t}
 function read(kind,i,t){return data[key(kind,i,t)]||{score:0,wave:0,stars:0}}
 function save(s,stars){
  const prev=read(s.kind,s.stage,s.tier);
  data[key(s.kind,s.stage,s.tier)]={score:Math.max(prev.score,s.score),wave:Math.max(prev.wave,s.wave),stars:Math.max(prev.stars,stars)};
  try{localStorage.setItem('xf07.v2',JSON.stringify(data))}catch{}
  return s.score>prev.score;
 }
 return {read,save};
})();
const registry={
 bosses:[],fighters:[],
 getBoss(i){return this.bosses[i]??=bossModel(i)},
 getFighter(i){return this.fighters[i]??=enemyModel(i)}
};
const previewGroup=group();
scene.add(previewGroup);
let previewObject=null,skyIndex=-1;
function showSector(i){
 if(i===skyIndex)return;
 skyIndex=i;
 $('sky').style.backgroundImage='url("'+sectorImages[i]+'")';
 rim.color.setHex(sectors[i].light);
}
function presentModel(i){
 previewGroup.clear();previewObject=registry.getBoss(i).clone();previewGroup.add(previewObject);
}
function showroom(){
 const portrait=A<1.02;
 player.visible=decor.visible=field.visible=stream.visible=false;
 previewGroup.visible=true;
 const x=portrait?0:L*.436,y=portrait?3.53:.93;
 place(previewObject,x,y,-1,portrait?Math.min(L*.185,1.26):Math.min(L*.087,1.94));
 previewObject.rotation.set(.245+.058*Math.sin(time*.55),.38*Math.sin(time*.57)-.14,.07*Math.sin(time*.78),'ZXY');
 animateBoss(previewObject,selected,time,.86,.43+.38*Math.sin(time*1.85));
 key.target.position.copy(previewObject.position);key.target.updateMatrixWorld();key.position.copy(previewObject.position).add(new V(-6,9,9));
 $('sky').style.transform='scale(1.08) translate('+mx*.52+'%,'+my*.4+'%)';
}
function updateRecord(){
 const done=sectors.filter((_,i)=>tiers.some((_,t)=>scores.read('campaign',i,t).stars>0)).length;
 const record=Math.max(...tiers.map((_,t)=>scores.read('endless',0,t).wave));
 $('progress').textContent=done+' / 5';
 $('record').textContent=number2(record);
}
function renderSelection(){
 const endless=route==='endless',s=sectors[selected],t=tiers[difficulty],rec=scores.read(route,selected,difficulty);
 document.body.classList.toggle('endless',endless);
 $('selection').style.setProperty('--sector',s.hue);
 $('routeName').textContent=endless?'无限模式':'关卡模式';
 $('routeCode').textContent=endless?'ENDLESS   /   SURVIVAL':'CAMPAIGN   /   '+number2(selected+1);
 $('zone').textContent=endless?'无限远征':s.name;
 $('description').textContent=endless?'每三波迎战一名首领，击破后选择一项强化。舰队会不断增援，直到机体损毁。':s.brief;
 $('intel').textContent=(endless?'首轮首领　':'首领　')+s.boss+'　/　'+s.skill;
 $('tactic').textContent=s.hint;
 $('bossTag').textContent=s.id+'　//　'+s.boss;
 $('bestRun').textContent=endless?'最远第 '+number2(rec.wave)+' 波　·　最高分 '+points(rec.score):'最高分 '+points(rec.score)+'　·　'+(rec.stars?'★'.repeat(rec.stars):'未通关');
 $('go').textContent=endless?'开始远征':'进入战场';
 $('difficultyHint').textContent=t.label+'　/　积分 ×'+t.bonus;
 $('missions').hidden=endless;
 for(let [i,b] of [...$('missions').children].entries()){
  b.classList.toggle('current',i===selected);b.setAttribute('aria-pressed',String(i===selected));
  const sr=scores.read('campaign',i,difficulty);
  b.querySelector('small').textContent=sr.stars?'★'.repeat(sr.stars):sectors[i].boss;
 }
 for(let [i,b] of [...$('tiers').children].entries()){
  b.classList.toggle('current',i===difficulty);b.setAttribute('aria-pressed',String(i===difficulty));
 }
 if(skyIndex!==selected||previewObject===null||previewObject.userData.sectorId!==selected){
  showSector(selected);presentModel(selected);previewObject.userData.sectorId=selected;
 }
}
function choose(kind,index=0){
 clearInput();route=kind;selected=kind==='endless'?0:clamp(index,0,4);
 mode='select';document.body.classList.remove('flying','inside');document.body.classList.add('choosing');
 $('home').hidden=$('modal').hidden=$('pause').hidden=$('touch').hidden=true;$('selection').hidden=false;
 ctx.clearRect(0,0,W,H);camera.position.set(0,0,camZ);field.clear();battleFX.reset();
 $('sky').style.filter='';renderSelection();showroom();
}
function chooseLevel(i){
 if(mode!=='select'||route!=='campaign')return;
 selected=(i+sectors.length)%sectors.length;renderSelection();
}
function initSelection(){
 sectors.forEach((s,i)=>{
  let b=document.createElement('button');b.type='button';b.style.backgroundImage='linear-gradient(105deg,#050d1e60,transparent),linear-gradient(0deg,#020811fa 3%,#03081591 52%,transparent),url("'+sectorImages[i]+'")';
  b.innerHTML='<em>'+number2(i+1)+'</em><b>'+s.name+'</b><small></small>';
  b.onclick=()=>chooseLevel(i);$('missions').appendChild(b);
 });
 tiers.forEach((t,i)=>{
  let b=document.createElement('button');b.type='button';b.textContent=t.name;
  b.onclick=()=>{difficulty=i;renderSelection()};$('tiers').appendChild(b);
 });
 $('go').onclick=()=>launch(route,selected,difficulty);
 $('return').onclick=home;updateRecord();
}

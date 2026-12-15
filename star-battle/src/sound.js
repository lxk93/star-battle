'use strict';
const audio=(()=>{
 let ac,bus,noise,beat=0,clock=0,mute=false;
 function init(){
  if(!window.AudioContext)return;
  if(!ac){
   ac=new AudioContext();bus=ac.createGain();bus.gain.value=mute?0:.45;
   const comp=ac.createDynamicsCompressor();bus.connect(comp);comp.connect(ac.destination);
   noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);
   let f=noise.getChannelData(0);for(let i=0;i<f.length;i++)f[i]=rand()*2-1;
  }
  if(ac.state==='suspended')ac.resume().catch(()=>{});
 }
 function tone(hz,to,len,vol,type='sine',delay=0,attack=.008){
  if(!ac||mute)return;
  let at=ac.currentTime+delay,env=ac.createGain(),src;
  if(type==='noise'){
   src=ac.createBufferSource();src.buffer=noise;
   let filter=ac.createBiquadFilter();filter.type='lowpass';filter.frequency.setValueAtTime(hz,at);filter.frequency.exponentialRampToValueAtTime(to,at+len);src.connect(filter);filter.connect(env);
  }else{
   src=ac.createOscillator();src.type=type;src.frequency.setValueAtTime(hz,at);src.frequency.exponentialRampToValueAtTime(to,at+len);src.connect(env);
  }
  env.gain.setValueAtTime(.0001,at);env.gain.exponentialRampToValueAtTime(vol,at+attack);
  env.gain.exponentialRampToValueAtTime(.0001,at+len);env.connect(bus);src.start(at);src.stop(at+len+.03);
 }
 return {
  init,
  toggle(){init();mute=!mute;if(bus)bus.gain.setTargetAtTime(mute?0:.45,ac.currentTime,.04);return mute},
  play(evt){
   if(evt==='shot'){tone(835,60,.19,.118,'triangle');tone(265,50,.15,.15)}
   if(evt==='boom'||evt==='hurt'){tone(3200,90,.96,.75,'noise');tone(128,26,.81,.51)}
   if(evt==='hit')tone(1650,240,.09,.09,'noise');
   if(evt==='evade')tone(420,4200,.6,.45,'noise',0,.19);
   if(evt==='pulse'){tone(105,1700,.77,.24);tone(3500,130,1.5,.64,'noise')}
   if(evt==='boss'){tone(113,36,2.4,.47,'triangle');tone(81,41,1.85,.26,'sawtooth');tone(1900,70,1.9,.58,'noise')}
   if(evt==='beam'){tone(250,52,.67,.33,'sawtooth');tone(4100,94,.74,.28,'noise')}
   if(evt==='warning'){tone(540,500,.2,.15);tone(540,500,.23,.16,'sine',.25)}
   if(evt==='launch'||evt==='win'||evt==='lost'){
    (evt==='lost'?[220,164,130,98]:[220,330,440,660]).forEach((f,i)=>tone(f,f,.9,.21,'triangle',i*.105));
   }
  },
  tick(dt){
   clock-=dt;if(clock>0)return;clock+=sim?.phase===2?.138:.177;
   let root=[55,43.654,65.406,48.999][(beat>>4)%4];
   if(beat%16===0)for(let k of [1,2,3,4.01])tone(root*k,root*k,3.9,.078,'sine',0,.59);
   if(sim?.phase===2&&beat%4===1)tone(root*3,root*2,.34,.084,'triangle');
   if(beat%4===0)tone(132,33,.37,.25);
   if(beat%2===0)tone(root,root,.34,.146,'triangle');
   if(beat%4===2)tone(4100,2000,.16,.042,'noise');
   let f=root*[4,6,8,12,9,8,6,8][beat%8];tone(f,f,.32,.039,'sine');beat++;
  }
 };
})();

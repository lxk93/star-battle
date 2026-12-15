'use strict';

// Each hull section is baked into two vertex-colour draws, one for armour,
// one for illuminated surfaces. Hinges and rotors stay independently movable.
const bossHangar=(()=>{
 const prototypes=[], tau=PI*2, sin=Math.sin,cos=Math.cos;
 const onyx=0x121926,gun=0x354359,rim=0x728396,pearl=0xe7eef7;
 const titanium=metal(0xffffff,.36,.46);
 titanium.vertexColors=true;
 const lit=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
 const colors=new Map();
 class Hull {
  constructor(root,role='',x=0,y=0,z=0,side=1,step=0){
   const part=group();
   part.userData={role,x,y,z,side,step};
   part.position.set(x,y,z);part.scale.x=side;root.add(part);
   this.part=part;
   this.metal={p:[],c:[],n:[],uv:[]};
   this.light={p:[],c:[]};
  }
  // Negative colour codes indicate full-bright geometry.
  put(g,hue,x,y,z,angle=0){
   if(angle)g.rotateZ(angle);
   const out=hue<0?this.light:this.metal;
   if(!colors.has(hue))colors.set(hue,new T.Color(Math.abs(hue)));
   const c=colors.get(hue),{position:p,normal:n}=g.attributes;
   for(let i=0,end=g.index?g.index.count:p.count;i<end;i++){
    const j=g.index?g.index.getX(i):i;
    const a=x+p.getX(j),b=y+p.getY(j),d=z+p.getZ(j);
    out.p.push(a,b,d);out.c.push(c.r,c.g,c.b);
    if(out.n){
     out.n.push(n.getX(j),n.getY(j),n.getZ(j));
     out.uv.push(a*.45+d*.21,b*.43+d*.36);
    }
   }
   g.dispose();
  }
  block(col,x,y,z,w,h,d,angle){this.put(new T.BoxGeometry(w,h,d),col,x,y,z,angle)}
  disc(col,x,y,z,r,depth,r2=r,count=24){
   this.put(new T.CylinderGeometry(r,r2,depth,count).rotateX(PI/2),col,x,y,z);
  }
  orb(col,x,y,z,w,h,d){
   this.put(new T.SphereGeometry(1,18,12).scale(w,h,d),col,x,y,z);
  }
  // Chamfered face plates, traced around the ship silhouette in model space.
  plate(col,path,z,depth=.1,edge=.018){
   const shape=new T.Shape();
   shape.moveTo(path[0],path[1]);
   for(let i=2;i<path.length;i+=2)shape.lineTo(path[i],path[i+1]);
   shape.closePath();
   const g=new T.ExtrudeGeometry(shape,{depth,bevelThickness:edge,bevelSize:edge,bevelSegments:1});
   this.put(g,col,0,0,z-depth);
  }
  arc(col,x,y,z,r,thick,a=0,sweep=tau){
   this.put(new T.TorusGeometry(r,thick,6,Math.max(5,Math.ceil(53*sweep/tau)),sweep),col,x,y,z,a);
  }
  // Position a rectangular part tangential to a circular housing.
  tooth(col,x,y,z,r,a,len,width,d){
   this.block(col,x+cos(a)*r,y+sin(a)*r,z,len,width,d,a);
  }
  rail(col,x,y,u,v,z,w,d){
   this.block(col,(x+u)*.5,(y+v)*.5,z,Math.hypot(u-x,v-y),w,d,Math.atan2(v-y,u-x));
  }
  finish(){
   for(const data of [this.metal,this.light]){
    if(!data.p.length)continue;
    const g=new T.BufferGeometry();
    for(const [k,name] of [['p','position'],['c','color'],['n','normal'],['uv','uv']]){
     if(data[k])g.setAttribute(name,new T.Float32BufferAttribute(data[k],k==='uv'?2:3));
    }
    mesh(this.part,g,data.n?titanium:lit);
   }
  }
 }
 function flare(root,color,x,y,z,r,step=0){
  const h=glow(root,color,r,r,x,y,z,.9);
  h.userData={role:'glow',r,step};
  const f=glow(root,color,r*1.84,r*.076,x,y,z+.021,.8);
  f.userData={role:'flare',r,step};
 }
 function turbine(b,x,y,z,r,col,count=14){
  b.disc(gun,x,y,z-.17,r,.41,r*1.19);
  b.disc(onyx,x,y,z+.084,r*.94,.155);
  b.arc(rim,x,y,z+.155,r*.89,.047*r);
  b.arc(-col,x,y,z+.165,r*.737,.048*r);
  for(let j=0;j<count;j++){
   let a=j*tau/count;
   b.tooth(j%2?gun:rim,x,y,z+.18,r*.93,a,.237*r,.19*r,.097);
   b.tooth(-col,x,y,z+.17,r*.496,a,.195*r,.057*r,.038);
  }
  b.disc(-col,x,y,z+.173,.388*r,.063);
  b.disc(-0xfffdf6,x,y,z+.211,.271*r,.037);
 }
 function falcon(root){
  const azure=0x2275c6,spark=0x27afff;
  const body=new Hull(root);
  body.plate(onyx,[0,-.93,-.81,-.15,-.86,.41,-.33,.72,.33,.72,.86,.41,.81,-.15],.5,2.44,.107);
  body.plate(azure,[0,-1.16,-.47,-.29,-.4,.58,0,1.16,.4,.58,.47,-.29],.77,.63,.067);
  body.plate(gun,[0,-.87,-.32,-.16,-.25,.36,0,.84,.25,.36,.32,-.16],.898,.34);
  body.plate(onyx,[0,-.59,-.23,.11,0,.57,.23,.11],.922);
  body.plate(-spark,[0,-.49,-.067,.04,0,.4,.067,.04],.965,.054,.009);
  for(let s of [-1,1]){
   body.plate(pearl,[s*.22,.47,s*.52,.25,s*.41,-.15,s*.057,-.71],.939,.16);
   body.plate(azure,[s*.71,.05,s*1.22,.79,s*1.38,1.43,s*.69,.91],-.71,.24);
   turbine(body,s*.766,.015,.66,.424,spark);
   flare(root,spark,s*.766,.015,.901,1.46,s);
   const wing=new Hull(root,'wing',s*.93,.11,-.16,s);
   wing.plate(gun,[0,-.66,.83,-.39,2.08,.61,2.41,1.34,1.52,.98,.58,.69,0,.38],-.06,.82,.054);
   wing.plate(pearl,[.031,.41,.72,.795,1.42,.983,2.43,1.37,2.11,.84,.62,.17],.259,.45,.05);
   wing.plate(azure,[.63,.648,1.57,.918,2.22,1.22,2.07,.944,.85,.434],.338);
   for(let j=0;j<4;j++){
    const x=.085+j*.436,y=-.63+j*.303;
    wing.plate(j%2?0xadc8db:azure,[x,y+.66,x+.37,y+.807,x+.61,y-.116,x+.56,y-.496,x+.19,y-.141],.15-j*.03,.387);
    wing.rail(-spark,x+.19,y+.21,x+.465,y-.123,.193-j*.03,.043,.022);
    wing.block(onyx,x+.214,y+.38,.201-j*.03,.25,.048,.065,.47);
   }
   for(let j=0;j<8;j++){
    wing.block(gun,.21+j*.099,.45+j*.041,.36,.032,.184,.059,-.45);
   }
   wing.rail(-spark,.79,.356,2.05,.862,.389,.06,.046);
   wing.plate(onyx,[1.7,.44,2.35,.714,2.57,.917,1.86,.82],.46,.42);
   wing.block(-spark,2.267,.763,.499,.453,.054,.023,.32);
   wing.finish();
  }
  body.finish();
  flare(root,spark,0,.017,1.004,1.24);
 }
 function foundry(root){
  const orange=0xfb6925,heat=0xff3809,bone=0xe5c796;
  const b=new Hull(root);
  b.plate(gun,[-2.78,.56,-1.25,1.1,1.25,1.1,2.78,.56,2.78,-.58,.74,-1.18,-.74,-1.18,-2.78,-.58],.006,1.876,.108);
  b.plate(orange,[-.87,.87,-.37,1.49,.37,1.49,.87,.87,.63,-1.14,-.63,-1.14],.399,.82,.081);
  b.block(onyx,0,.027,.462,1.22,2.526,.284);
  for(let j=-5;j<6;j++){
   b.block(j%2? -heat:-0xffba35,0,j*.183,.62,.99,.128,.038);
   b.block(gun,0,j*.183+.078,.652,1.095,.046,.105);
  }
  for(const s of [-1,1]){
   b.block(orange,.84*s,.05,.112,.26,2.421,.782);
   for(let k=0;k<4;k++){
    b.block(bone,.85*s,.754-k*.182,.544,.189,.066,.075,-.36*s);
    b.block(gun,1.72*s,.98+k*.126,-.45,1.53,.083,1.54);
   }
   for(let j=0;j<3;j++){
    let x=s*(1.46+.308*j);
    b.block(onyx,x,1.325,-.723,.254,.576,.496);
    b.block(-heat,x,1.604,-.685,.184,.089,.345);
   }
   b.disc(onyx,s*2.06,.031,-.05,1.113,1.849,1.31,12);
   b.block(orange,s*3.03,.12,-.444,.437,1.76,1.559);
   b.arc(orange,s*2.06,.031,.685,1.096,.173,.137,PI-.274);
   for(let j=0;j<10;j++){
    b.tooth(j%2?bone:onyx,s*2.06,.031,.84,1.133,PI*.18+j*.223,.222,.082,.084);
   }
   const wheel=new Hull(root,'spin',s*2.06,.031,.724,s,1.32);
   const n=16;
   for(let j=0;j<n;j++){
    const a=j*tau/n;
    wheel.tooth(j%2?gun:rim,0,0,.297,.982,a,.373,.243,.413);
    wheel.tooth(orange,0,0,.498,.93,a,.306,.142,.054);
    wheel.tooth(-heat,0,0,.471,.793,a,.173,.044,.059);
   }
   turbine(wheel,0,0,.22,.72,heat,16);
   wheel.finish();
   flare(root,heat,s*2.06,.031,1.268,2.05,s);
   const jaw=new Hull(root,'jaw',0,0,.65,s);
   jaw.plate(gun,[.113,-1.22,.113,1.09,.58,.88,.72,.29,.656,-.904],.143,.251,.029);
   for(let k=0;k<9;k++)jaw.block(k%2?orange:bone,.352,.659-k*.191,.214,.361,.1,.063,-.387);
   jaw.finish();
  }
  b.finish();flare(root,0xff531a,0,0,.83,1.76);
 }
 function weaver(root){
  const silk=0xe695ff,amethyst=0x824ac8,light=0xe247ff;
  const b=new Hull(root);
  b.orb(0x261539,0,.145,-.18,1.121,.961,1.694);
  for(let s of [-1,1]){
   b.plate(amethyst,[.066*s,1.201,.781*s,.722,.947*s,.062,.491*s,-.638,.117*s,-.997],1.156,.897,.082);
   b.plate(gun,[.237*s,.765,.644*s,.545,.999*s,.194,.712*s,-.318,.218*s,-.462],1.291,.341,.058);
   b.rail(-light,s*.237,.254,s*.796,.421,1.428,.098,.126);
   b.plate(silk,[s*.34,-.336,s*.668,-.208,s*.41,-.847,s*.098,-1.191],1.347,.237);
   for(let k=0;k<3;k++)b.orb(-light,s*(.41+.156*k),-.102+k*.064,1.421,.058,.057,.049);
   for(let j=0;j<4;j++){
    const limb=new Hull(root,'limb',s*.724,.069,-.619+j*.297,s,j);
    const dir=j<2?1:-1,outer=j===1||j===2;
    const x=outer?1.852:1.093,y=(outer?.49:1.424)*dir;
    const X=outer?2.673:2.044,Y=(outer?.174:.772)*dir;
    const tipX=outer?2.19:1.941,tipY=(outer?.117:.258)*dir;
    limb.rail(onyx,0,0,x,y,0,.334,.454);
    limb.rail(amethyst,.19,y*.13,x,y,.211,.189,.169);
    limb.rail(-light,.326,y*.21,x,y,.297,.048,.039);
    limb.rail(gun,x,y,X,Y,.063,.217,.23);
    limb.plate(amethyst,[x-.041,y+.208*dir,X+.044,Y,x+.021,y-.128*dir],.212,.22);
    limb.rail(-light,x,y,X,Y,.231,.036,.022);
    limb.plate(silk,[X-.207,Y+.127*dir,X+.062,Y,tipX,tipY,X-.185,Y-.077*dir],.247,.197);
    limb.disc(onyx,X-.081,Y,.306,.086,.166,.102,8);
    limb.disc(-light,X-.081,Y,.41,.046,.029,.041,8);
    for(let band=1;band<4;band++){
     const m=band*.125+.284;
     limb.block(rim,x*m,y*m,.217,.047,.336,.114,Math.atan2(y,x));
    }
    limb.disc(onyx,x,y,.081,.246,.551,.206,8);
    limb.disc(rim,x,y,.354,.194,.089,.18,8);
    limb.disc(-light,x,y,.411,.104,.041,.133,8);
    limb.finish();
   }
  }
  b.plate(onyx,[0,1.35,.301,.382,0,-.82,-.301,.382],1.517,.353);
  b.orb(-light,0,.185,1.601,.139,.419,.087);
  b.orb(-0xfff0ff,0,.186,1.683,.046,.265,.032);
  b.finish();
  flare(root,light,0,.204,1.767,2.719);
 }
 function cryostat(root){
  const chill=0x37fcff,ice=0xb7e2ed;
  const b=new Hull(root);
  b.block(gun,0,0,-.196,5.913,.288,.817);
  for(let s of [-1,1]){
   b.plate(ice,[s*.27,.43,s*1.13,1.147,s*2.075,1.19,s*2.807,.613,s*2.314,.606,s*1.561,.945,s*.89,.533],-.357,.931);
   b.plate(gun,[s*.304,-.326,s*1.546,-1.113,s*2.265,-1.053,s*2.734,-.607,s*2.281,-.67,s*1.72,-.817],-.313,.808);
   b.plate(ice,[3.032*s,.348,3.342*s,.71,3.207*s,.037,3.412*s,-.78,2.915*s,-.544],.237,.871);
   const ring=new Hull(root,'orbit',s*1.762,.051,.126,s,.72);
   ring.arc(onyx,0,0,0,1.153,.176);
   ring.arc(-chill,0,0,.068,1.008,.044);
   ring.arc(rim,0,0,0,.881,.057);
   for(let k=0;k<12;k++){
    const a=k*tau/12;
    ring.arc(k%3?ice:gun,0,0,.053,1.181,.188,a,.426);
    ring.arc(-chill,0,0,.244,1.181,.029,a+.044,.332);
    ring.tooth(gun,0,0,.052,1.267,a-.058,.428,.072,.311);
    if(!(k%3)){
     ring.tooth(ice,0,0,.017,.795,a,.582,.166,.326);
     ring.tooth(-chill,0,0,.192,.774,a,.429,.057,.059);
    }
   }
   ring.finish();
   const iris=new Hull(root,'spin',s*1.762,.051,.129,s,-1.31);
   turbine(iris,0,0,.146,.461,chill,12);
   for(let k=0;k<3;k++)iris.arc(-chill,0,0,.161,.642,.038,k*tau/3,1.38);
   iris.finish();
   flare(root,chill,1.762*s,.051,.621,1.619,s);
  }
  b.plate(gun,[0,1.882,.651,.483,.453,-.52,0,-1.623,-.453,-.52,-.651,.483],.512,1.692,.054);
  b.plate(ice,[0,1.331,.461,.165,0,-1.245,-.461,.165],.674,.287);
  b.plate(onyx,[0,1.046,.336,.165,0,-.974,-.336,.165],.754);
  b.plate(-chill,[0,.796,.146,.165,0,-.727,-.146,.165],.83);
  b.finish();
  flare(root,chill,0,.141,.957,1.481);
 }
 function eclipse(root){
  const brass=0xfbc36a,bronze=0xa46227,ember=0xff8409;
  const b=new Hull(root);
  b.disc(onyx,0,0,-.41,1.496,1.081,1.349,36);
  b.arc(bronze,0,0,.182,1.365,.089);
  for(let s of [-1,1]){
   b.plate(0x231e26,[s*.781,.886,s*1.851,.38,s*2.999,.535,s*3.136,-.116,s*2.761,-.602,s*1.544,-.735,s*.635,-.807],-.161,1.518,.067);
   b.plate(brass,[s*1.377,.459,s*1.728,1.397,s*1.956,.697,s*2.689,.137,s*1.974,.315],.081,.322);
   for(let k=0;k<9;k++){
    b.block(bronze,s*(1.64+k*.16),-.018,.09,.124,.501,.34,.171*s);
    b.block(-ember,s*(1.64+k*.16),.017,.261,.049,.32,.058,.171*s);
   }
   for(let j of [1,-1]){
    const sail=new Hull(root,'sail',s*1.106,j*.511,-.193,s,j);
    sail.part.scale.y=j;
    sail.plate(onyx,[0,-.223,1.867,-.281,2.174,1.097,1.323,.593,.441,.576],-.018,.719,.053);
    for(let k=0;k<3;k++){
     let x=.25+k*.5;
     sail.plate(k===2?brass:bronze,[x,-.118,x+.405,-.1,x+.79,.828+k*.157,x+.208,.413+k*.166],.263,.367);
     sail.plate(onyx,[x+.131,-.116,x+.368,-.073,x+.648,.619+k*.145,x+.233,.317+k*.166],.319,.152);
     sail.rail(-ember,x+.232,.01,x+.518,.409+k*.124,.366,.042,.047);
    }
    sail.finish();
   }
   turbine(b,s*2.807,0,.253,.316,ember);
   flare(root,ember,s*2.807,.012,.591,1.246,s);
  }
  const corona=new Hull(root,'spin',0,0,.295,1,.288);
  const rotor=new Hull(root,'spin',0,0,.535,1,-.62);
  for(let i=0;i<24;i++){
   let a=i*tau/24;
   corona.tooth(i%2?gun:brass,0,0,.039,1.28,a,i%3?.31:.728,.153,.343);
   corona.tooth(-ember,0,0,.219,1.291,a,i%3?.104:.512,.044,.037);
   rotor.tooth(onyx,0,0,.201,1.047,a,.421,.176,.533);
   rotor.tooth(i%3?brass:-ember,0,0,.468,1.064,a,.298,.069,.113);
  }
  corona.arc(brass,0,0,.26,1.257,.056);
  rotor.arc(-ember,0,0,.341,.906,.097);
  rotor.arc(-0xffe8b7,0,0,.361,.861,.043);
  corona.finish();rotor.finish();
  b.orb(0x060615,0,0,.52,.825,.825,.578);
  b.arc(-ember,0,0,.785,.768,.036);
  b.plate(-ember,[0,.473,.087,.017,0,-.471,-.087,.017],1.101,.066);
  b.finish();
  flare(root,ember,0,0,1.218,1.621);
  for(let s of [-1,1])flare(root,ember,s*.881,0,1.013,1.429,s);
 }
 const build=[falcon,foundry,weaver,cryostat,eclipse];
 function make(id){
  if(!prototypes[id]){
   const root=group();
   build[id](root);
   prototypes[id]=root;
  }
  return prototypes[id].clone();
 }
 function animate(obj,index,age,hp,charge){
  const damaged=1-hp;
  const fold=charge*charge*(3-2*charge);
  for(let i=0;i<obj.children.length;i++){
   const part=obj.children[i],data=part.userData;
   const s=data.side,k=data.step;
   switch(data.role){
    case 'wing':
     part.rotation.z=s*(.123*sin(age*2.17)+fold*.268-.089);
     part.rotation.y=s*(.123*cos(age*1.57)-fold*.32);
     break;
    case 'limb':
     part.rotation.z=s*(.112*sin(age*2.733+k*1.48)+(k<2?1:-1)*(.11*fold+.021));
     part.rotation.y=s*(.162*cos(age*1.701+k*2.342)-.277*fold);
     break;
    case 'orbit':
     part.rotation.y=s*(.331*sin(age*1.517)+fold*.39);
     part.rotation.x=.184*cos(age*1.425);
     part.rotation.z=age*k+.155*damaged+fold*1.405;
     break;
    case 'spin':
     part.rotation.z=age*k+Math.sign(k)*(damaged*2.12+fold*1.21);
     break;
    case 'sail':
     part.rotation.z=s*k*(.086*sin(age*1.723)+.126*fold-.052);
     part.rotation.y=s*(.236*cos(age*1.451)-.387*fold);
     break;
    case 'jaw':
     part.position.x=s*(.152+.106*sin(age*2.893)+fold*.439);
     break;
    case 'glow': {
     const r=data.r*(.92+.111*sin(age*9.841+k)+fold*.96+.172*damaged);
     part.scale.set(r,r,1);break;
    }
    case 'flare':
     part.scale.x=data.r*(1.54+.16*cos(age*6.334+k)+fold*1.72);
     part.scale.y=data.r*(.067+.086*fold);
     break;
   }
  }
 }
 return {make,animate};
})();

function bossModel(index){return bossHangar.make(index)}
function animateBoss(obj,index,age,hpFraction=1,charge=0){
 bossHangar.animate(obj,index,age,hpFraction,charge);
}

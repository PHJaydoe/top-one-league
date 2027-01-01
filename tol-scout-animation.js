/* TOL original procedural 3D team entrances. Canvas perspective renderer; no external dependencies. */
const TOLScoutAnimation=(()=>{
'use strict';
const PI=Math.PI, TAU=2*PI, sin=Math.sin,cos=Math.cos;
const themes={
'dc-thunder':['#70c6ff','THUNDER STRIKE','lightning'],
'reno-venom':['#8aff50','VENOM UNLEASHED','snake'],
'miami-waves':['#16e6e1','TIDAL SURGE','wave'],
'carolina-crashers':['#ff6d37','IMPACT ZONE','crash'],
'philadelphia-phantoms':['#b5a0ff','PHANTOM RISING','phantom'],
'orlando-galaxy':['#c594ff','COSMIC ASCENT','galaxy'],
'maryland-reapers':['#e5a54a','REAPER DESCENDS','reaper'],
'ny-skylines':['#6fc7ff','ABOVE THE SKYLINE','city'],
'atlanta-outkast':['#ff5b8a','THE OUTKAST','crown'],
'nola-voodoo':['#d8a7ff','VOODOO RITUAL','voodoo'],
'tennessee-smoke':['#bfc8d7','SMOKE SCREEN','smoke'],
'hawaii-storm':['#5adbc8','EYE OF THE STORM','storm'],
'nevada-aces':['#ff4b67','ACE IN THE DECK','ace'],
'texas-horns':['#e69d60','HORNS UP','horns'],
'cali-thieves':['#ffd45e','THE HEIST','heist'],
'alaska-frost':['#a4edff','FROSTBITE','ice']
};
const add=(a,b)=>a.map((v,i)=>v+b[i]), sub=(a,b)=>a.map((v,i)=>v-b[i]), mul=(a,s)=>a.map(v=>v*s);
const dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0), cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], norm=a=>mul(a,1/(Math.hypot(...a)||1));
const ry=(p,a)=>[p[0]*cos(a)+p[2]*sin(a),p[1],-p[0]*sin(a)+p[2]*cos(a)], rx=(p,a)=>[p[0],p[1]*cos(a)-p[2]*sin(a),p[1]*sin(a)+p[2]*cos(a)];
function color(hex,k=1,a=1){const n=parseInt(hex.slice(1),16);return 'rgba('+[n>>16,(n>>8)&255,n&255].map(x=>Math.round(Math.min(255,x*k))).join(',')+','+a+')';}
function rng(i){return ((Math.sin(i*127.1+19.7)*43758.5453)%1+1)%1;}
function path(fn,n=40){return Array.from({length:n+1},(_,i)=>fn(i/n));}
function renderer(ctx,w,h,t,accent){
 const faces=[], scale=Math.min(w*.40,h*.80), yaw=.12*sin(t*.8), pitch=.11;
 const cam=p=>rx(ry(p,yaw),pitch), project=p=>{const q=cam(p),d=5.5-q[2];return [w*.5+q[0]*scale/d*3,h*.51-q[1]*scale/d*3,q[2]];};
 function face(points,c,opacity=1){
 const q=points.map(project);const n=norm(cross(sub(cam(points[1]),cam(points[0])),sub(cam(points[2]),cam(points[0]))));
 const lit=Math.abs(dot(n,norm([-.65,.9,1]))), rim=Math.abs(dot(n,norm([.9,.15,-.5])));const k=.27+.72*lit+.17*rim;
 faces.push({z:q.reduce((s,p)=>s+p[2],0)/q.length,draw(){ctx.beginPath();q.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.fillStyle=color(c,k,opacity);ctx.fill();ctx.strokeStyle=color(c,k,opacity*.65);ctx.lineWidth=.5;ctx.stroke();}});}
 function mist(p,c=accent,size=25,a=.15){const q=project(p),rad=size*5.5/(5.5-q[2]);faces.push({z:q[2],draw(){const g=ctx.createRadialGradient(q[0],q[1],0,q[0],q[1],rad);g.addColorStop(0,color(c,.95,a));g.addColorStop(.48,color(c,.65,a*.54));g.addColorStop(1,color(c,.4,0));ctx.fillStyle=g;ctx.fillRect(q[0]-rad,q[1]-rad,2*rad,2*rad);}});}
 function orb(p,r,c,metal=false){const q=project(p),rr=r*scale*3/(5.5-q[2]);faces.push({z:q[2]+r*.26,draw(){const g=ctx.createRadialGradient(q[0]-rr*.38,q[1]-rr*.46,rr*.02,q[0],q[1],rr);g.addColorStop(0,metal?'#f5f5f0':color(c,1.8));g.addColorStop(.16,color(c,1.45));g.addColorStop(.45,color(c,.84));g.addColorStop(.83,color(c,.34));g.addColorStop(.98,color(c,.16));g.addColorStop(1,color(c,.36));ctx.fillStyle=g;ctx.beginPath();ctx.arc(q[0],q[1],rr,0,TAU);ctx.fill();if(metal){const gl=ctx.createRadialGradient(q[0]+rr*.35,q[1]+rr*.35,rr*.05,q[0]+rr*.35,q[1]+rr*.35,rr*.80);gl.addColorStop(0,color(accent,.9,.19));gl.addColorStop(1,color(accent,.3,0));ctx.fillStyle=gl;ctx.fill();}}});}
 function rock(p,sz,c,rot=0,seed=0,stretch=[1,1,1]){
   const rings=[];for(let i=0;i<=7;i++){const a=PI*i/7;rings.push(Array.from({length:12},(_,j)=>{let b=TAU*j/12,k=.82+.31*rng(seed+i*17+j*23);return add(p,ry([sz*k*stretch[0]*sin(a)*cos(b),sz*k*stretch[1]*cos(a),sz*k*stretch[2]*sin(a)*sin(b)],rot));}));}
   for(let i=0;i<7;i++)for(let j=0;j<12;j++){let a=rings[i][j],b=rings[i][(j+1)%12],d=rings[i+1][j],e=rings[i+1][(j+1)%12];face([a,b,d],c);face([b,e,d],c);}
 }
 function link(p,rxv,ryv,rot,c){const pts=path(u=>add(p,ry([rxv*cos(TAU*u),ryv*sin(TAU*u),0],rot)),20);tube(pts,.025,c,5);}
 function plate(points,c,thickness=.06){const front=points.map(p=>add(p,[0,0,thickness/2])),back=points.map(p=>add(p,[0,0,-thickness/2]));face(front,c);face(back,c);for(let i=0;i<points.length;i++)face([front[i],front[(i+1)%points.length],back[(i+1)%points.length],back[i]],c);}

 function line(points,c=accent,width=1.5,opacity=1,glow=8){for(let i=1;i<points.length;i++){const a=project(points[i-1]),b=project(points[i]);faces.push({z:(a[2]+b[2])/2,draw(){ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.strokeStyle=color(c,1.15,opacity);ctx.lineWidth=width;ctx.shadowColor=c;ctx.shadowBlur=glow;ctx.stroke();ctx.shadowBlur=0;}});}}
 function spark(p,c=accent,size=2,a=.8){const q=project(p);faces.push({z:q[2],draw(){ctx.globalAlpha=a;ctx.fillStyle=c;ctx.shadowColor=c;ctx.shadowBlur=size*3;ctx.beginPath();ctx.arc(q[0],q[1],Math.max(.4,size*(5.5/(5.5-q[2]))),0,TAU);ctx.fill();ctx.shadowBlur=0;ctx.globalAlpha=1;}});}
 function tube(points,r,c,sides=9){let rings=points.map((p,i)=>{const tangent=norm(sub(points[Math.min(i+1,points.length-1)],points[Math.max(0,i-1)]));let a=norm(cross(tangent,Math.abs(tangent[1])>.9?[1,0,0]:[0,1,0])),b=cross(tangent,a);const rad=typeof r==='function'?r(i/(points.length-1)):r;return Array.from({length:sides},(_,j)=>add(p,add(mul(a,rad*cos(j*TAU/sides)),mul(b,rad*sin(j*TAU/sides)))));});for(let i=0;i<rings.length-1;i++)for(let j=0;j<sides;j++)face([rings[i][j],rings[i][(j+1)%sides],rings[i+1][(j+1)%sides],rings[i+1][j]],c);}
 function sphere(p,r,c,stretch=[1,1,1],rot=0){let rings=[];for(let i=0;i<=8;i++){let a=PI*i/8;rings.push(Array.from({length:12},(_,j)=>add(p,ry([r*stretch[0]*sin(a)*cos(TAU*j/12),r*stretch[1]*cos(a),r*stretch[2]*sin(a)*sin(TAU*j/12)],rot))));}for(let i=0;i<8;i++)for(let j=0;j<12;j++)face([rings[i][j],rings[i][(j+1)%12],rings[i+1][(j+1)%12],rings[i+1][j]],c);}
 function box(p,s,c,rot=0){const vs=[];for(let i=0;i<8;i++)vs.push(add(p,ry([s[0]*(i&1?.5:-.5),s[1]*(i&2?.5:-.5),s[2]*(i&4?.5:-.5)],rot)));for(const f of [[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]])face(f.map(i=>vs[i]),c);}
 function gem(p,r,c,rot=0,elong=1){let v=Array.from({length:6},(_,i)=>add(p,ry([r*cos(i*TAU/6),0,r*sin(i*TAU/6)],rot)));for(let i=0;i<6;i++){face([add(p,[0,r*elong,0]),v[i],v[(i+1)%6]],c);face([add(p,[0,-r*elong,0]),v[(i+1)%6],v[i]],c);}}
 function ring(r,y,c=accent,rot=0,width=1.5){line(path(u=>ry([r*cos(TAU*u),y,r*sin(TAU*u)],rot),48),c,width,.65,6);}
 function planeText(p,label,c,sz=24){const q=project(p);faces.push({z:q[2]+.01,draw(){ctx.fillStyle=c;ctx.font='900 '+Math.max(10,sz*(5.5/(5.5-q[2])))+'px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,q[0],q[1]);}});}
 return {face,line,spark,tube,sphere,box,gem,ring,planeText,mist,orb,rock,link,plate,draw(){faces.sort((a,b)=>a.z-b.z);faces.forEach(f=>f.draw());}};
}
function scene(r,key,t,c){
 const {face,line,spark,tube,sphere,box,gem,ring,planeText,mist,orb,rock,link,plate}=r;
 const drift=.22*sin(t*.9);
 switch(key){
 case 'snake': {
  const strike=Math.max(0,sin(t*TAU/4-.8))**7,phase=t*.42;
  const coil=path(u=>{let a=u*TAU*1.48+phase,rad=1.00-.58*u;return [rad*sin(a),-.91+u*1.40,rad*cos(a)];},64);
  const start=coil.at(-1),neck=path(u=>[start[0]*(1-u)+.1*sin(u*PI),start[1]+u*.53,start[2]*(1-u)+(.40+.33*strike)*u],22);coil.push(...neck.slice(1));tube(coil,u=>u<.83?.035+.165*Math.pow(u,.35):.18+.02*sin(u*22),'#426c35',14);
  // Embedded dorsal scale markings, and a menacing wedge-shaped head.
  for(let i=6;i<coil.length-5;i+=2){let p=coil[i];let tangent=norm(sub(coil[i+1],coil[i-1])),side=norm(cross(tangent,[0,1,0]));let q=add(p,[0,.11,0]);line([add(q,mul(side,-.10)),add(q,mul(tangent,.075)),add(q,mul(side,.10))],'#aff044',.9,.70,1);}
  const h=add(neck.at(-1),[0,.02,.10]);const tr=p=>add(h,p);
  const jaw=[[-.25,-.055,.04],[-.18,-.13,.33],[.18,-.13,.33],[.25,-.055,.04],[.18,.08,-.17],[-.18,.08,-.17]];
  const skull=[[-.29,.06,-.12],[-.19,.12,.28],[.19,.12,.28],[.29,.06,-.12]];
  plate(skull.map(tr),'#335b25',.19);plate(jaw.map(tr),'#203b18',.11);
  for(let side of [-1,1]){let e=tr([side*.20,.09,.21]);sphere(e,.057,'#d9ff4a',[1,.65,.75]);tube([tr([side*.12,-.07,.29]),tr([side*.11,-.22,.34])],u=>.030*(1-u)+.005,'#f0ead2',7);spark(e,'#c7ff4c',2.3,.8);}
  const flick=.12+.22*Math.abs(sin(t*8));line([tr([0,-.13,.32]),tr([0,-.14,.32+flick]),tr([.08,-.14,.43+flick])],'#cc4e43',2,.95,4);line([tr([0,-.14,.32+flick]),tr([-.08,-.14,.43+flick])],'#cc4e43',2,.95,4);
  for(let i=0;i<25;i++){let p=[1.5*cos(i*TAU/25+t),-.91+.12*sin(i+t),1.1*sin(i*TAU/25+t)];mist(p,'#517d28',19,.17);}
  break;}
 case 'lightning':{
  for(let i=0;i<20;i++){let a=rng(i)*TAU,p=[1.2*cos(a)*rng(i+34),.76+.32*rng(i+18)+.065*sin(t*2+i),.78*sin(a)];mist(p,'#626c7b',32+20*rng(i+8),.36);}
  let step=Math.floor(t*3.4),pulse=Math.pow(Math.max(0,sin(t*TAU/1.12)),3);
  for(let j=0;j<4;j++){let pts=path(u=>[(j-1.5)*.48+.14*(rng(step*11+j*17+u*10)-.5)*3,1.01-u*2.06,.17*cos(u*18+j)],12);line(pts,'#2d80ff',9,.36+.30*pulse,20);line(pts,'#e6f7ff',2.3,.86,9);for(let b=3;b<9;b+=3){let p=pts[b];line([p,add(p,[.25*(b%2?-1:1),-.17,.12]),add(p,[.47*(b%2?-1:1),-.39,.23])],'#91c8ff',1.4,.82,8);}}
  for(let i=0;i<54;i++){let a=i*2.4+t,rr=.25+1.05*((rng(i)+t*.5)%1);spark([rr*cos(a),-1.06+.13*rng(i+2),rr*sin(a)],'#7cc8ff',1.5,.6);}
  for(let i=0;i<6;i++){let rr=.15+i*.24+.25*pulse;ring(rr,-1.09,'#73c5ff',0,1+pulse*1.3);}break;}
 case 'wave':{
   const wave=t*TAU/4;const xshift=.16*sin(wave);
   // A curled continuous water sheet, crest and foam, rather than separate ropes.
   for(let i=0;i<43;i++){let a=i/43,b=(i+1)/43;for(let j=0;j<15;j++){let z=(j-7)*.13,z2=z+.13;const point=(u,v)=>{const angle=-.6+u*4.52+wave*.12;let rad=.94-.33*u;return [(xshift+rad*cos(angle)+.38*u),-.34+rad*sin(angle)+.17*u+.06*sin(v*7+wave),v+.13*sin(angle)];};const col=i>33?'#8fe9e6':i%4===0?'#209aaf':'#125d78';face([point(a,z),point(b,z),point(b,z2),point(a,z2)],col,.96);}}
   for(let j=0;j<19;j++){let v=(j-9)*.11;line(path(u=>{const angle=2.70+u*1.25+wave*.12;return [xshift+.56*cos(angle)+.31,-.23+.58*sin(angle)+.06*sin(v*7+wave),v+.12*sin(angle)];},16),'#d1ffff',2,.75,3);}
   for(let i=0;i<80;i++){let u=(rng(i)+t*.35)%1;let a=rng(i+7)*TAU;const p=[-.43+u*1.25,.42+.83*sin(PI*u)+.2*rng(i+2),.92*cos(a)];spark(p,i%3?'#baffff':'#ffffff',.7+1.8*rng(i+13),.7*(1-u));}
   for(let i=0;i<16;i++)mist([(rng(i)-.5)*2.8,-.95+.18*sin(t+i),.5*cos(i)],'#54b9c3',20,.13);break;}
 case 'crash':{
   const cycle=t%4.2,hit=1.55,age=cycle-hit,imp=age>=0;const f=Math.max(0,Math.min(1,cycle/hit));
   const angle=imp?.14-.90*(1-Math.exp(-age*1.8))+.10*sin(age*4)*Math.exp(-age*.7):-.99+1.13*(f*f);
   const anchor=[-.65,1.58,0],length=1.82;
   const ball=add(anchor,[sin(angle)*length,-cos(angle)*length,.14]);
   // Welded iron links carry a forged metal wrecking ball through the rock.
   for(let j=1;j<=13;j++){const u=j/14;const q=add(anchor,mul(sub(ball,anchor),u));link(q,.066,.105,j%2?PI*.48:0,'#81868b');}
   orb(ball,.48,'#4a5059',true);
   const boulder=[.55,-.66,-.02];
   if(!imp){rock(boulder,.65,'#756b62',.2,17,[1.06,1.17,.92]);line([add(boulder,[-.18,.38,.51]),add(boulder,[.06,.13,.58]),add(boulder,[-.08,-.09,.62]),add(boulder,[.15,-.36,.41])],'#d9b38e',1.3,.57,1);}
   else{
    // Heavy fracture pieces fly apart after impact and settle under gravity.
    for(let i=0;i<13;i++){let a=i*2.399,rr=.22+.20*rng(i),base=add(boulder,[rr*cos(a),.37*(rng(i+3)-.42),rr*sin(a)]),dt=Math.min(age,1.55),vel=[(.3+1.25*rng(i+52))*(i%3===0?-1:1),.8+1.15*rng(i+8),(.6-rng(i+39))*1.6];const p=add(base,[vel[0]*dt,Math.max(-.51-base[1],vel[1]*dt-2.2*dt*dt),vel[2]*dt]);rock(p,.14+.22*rng(i),'#76685b',i+dt*3,21+i,[1.1,.85,.92]);}
    for(let i=0;i<56;i++){let a=i*2.399,dt=Math.min(age,1.4),rr=.18+dt*(.25+1.5*rng(i));spark([boulder[0]+rr*cos(a),Math.max(-1.15,boulder[1]+(1+1.6*rng(i+9))*dt-1.9*dt*dt),rr*sin(a)],i%4?'#ffb553':'#ff6c23',.7+1.8*rng(i+7),Math.max(0,.9-dt*.6));}
    for(let i=0;i<23;i++){let a=i*2.4,rr=.10+Math.min(age,1.4)*1.15;mist([boulder[0]+rr*cos(a),-.68+Math.min(age,1.2)*.28+.2*sin(i),rr*sin(a)],'#ae8d64',18+Math.min(age,1.5)*19,.30*Math.exp(-age*.8));}
    if(age<.32){ring(.28+age*4,-1.08,'#ffb159',0,4*(1-age/.32));}
   }
   // Floor chips frame the strike without a distracting halo.
   for(let i=0;i<9;i++)rock([(i-4)*.31,-1.12,-.3-.12*rng(i)],.09+.07*rng(i+11),'#47433e',i,i);
   break;}
 case 'phantom': {
  const float=.10*sin(t*1.8);
  // Cloak flares downwards; a shadowed hood reveals only two luminous eyes.
  for(let j=0;j<22;j++){let a=j*TAU/22,b=(j+1)*TAU/22;for(let i=0;i<16;i++){let u=i/16,v=(i+1)/16;const P=(q,d)=>[(.35+.56*q)*cos(d)+.12*sin(q*9+t+d),.54-q*1.58+float,.36*sin(d)+q*.27*sin(q*7+t+d)];face([P(u,a),P(v,a),P(v,b),P(u,b)],j%4?'#333048':'#3e385b',.90);}}
  sphere([0,.48+float,-.07],.49,'#3a3557',[.84,1.12,.87]);sphere([0,.42+float,.31],.34,'#090c15',[.89,1.04,.42]);for(let s of [-1,1]){line([[s*.21,.51+float,.45],[s*.065,.47+float,.48]],'#c6a7ff',3,.95,10);}
  for(let i=0;i<32;i++){const a=i*2.399+t*.6;mist([.85*cos(a),-.93+.16*sin(t+i),.67*sin(a)],'#8f78ce',21,.12);}break;}
 case 'galaxy':{
  const off=t*.40;
  for(let i=0;i<135;i++){let a=i*2.399+off,rad=.68+1.18*rng(i);let p=[rad*cos(a),.23*sin(a)*cos(i)+.15*sin(i),rad*sin(a)];if(i%3===0)mist(p,'#7766b9',16,.095);spark(p,i%5===0?'#fff4eb':'#ad91f5',.65+rng(i+9)*1.2,.65);}
  orb([0,0,0],.56,'#6251ad');for(let j=0;j<3;j++){let a=.55+j*.12;line(path(u=>ry(rx([(1.10+j*.15)*cos(TAU*u),0,(1.10+j*.15)*sin(TAU*u)],a),off),90),j%2?'#a6d9ef':'#dcccfc',1.7,.55,3);}
  const moon=[1.19*sin(t*.9),.23*cos(t*.9),1.19*cos(t*.9)];orb(moon,.12,'#b9d4df');break;}
 case 'reaper':{
  const rot=-.33+.40*sin(t*.95),tr=p=>ry(p,rot);
  // Long weathered scythe handle and an actual thin, wide curved steel blade.
  tube([tr([-.57,-1.12,.0]),tr([.40,.91,.0])],.055,'#55514b',9);
  for(let i=0;i<9;i++){let u=.32+i*.024;const q=tr([-.57+.97*u,-1.12+2.03*u,0]);link(q,.064,.035,PI/2,'#aaa18a');}
  const outer=path(u=>tr([.37+1.17*sin(u*PI*.94),.96-.71*u-.16*sin(u*PI),0]),30);
  const inner=path(u=>tr([.37+.94*sin(u*PI*.94),.77-.50*u-.10*sin(u*PI),.03]),30);
  for(let i=0;i<30;i++){face([outer[i],outer[i+1],inner[i+1],inner[i]],'#babfc8');line([outer[i],outer[i+1]],'#fff0cb',1.8,.92,4);}
  for(let i=0;i<21;i++){let a=i*2.39+t*.6;mist([1.05*cos(a),-.94+.1*sin(i+t),.55*sin(a)],'#766b4e',18,.16);}break;}
 case 'city':{
  const turn=.15*sin(t*.8);
  for(let x=-3;x<=3;x++)for(let z=-1;z<=1;z++){const height=.48+rng(x*21+z+104)*1.72,p=ry([x*.44,-1.10+height/2,z*.48],turn);box(p,[.36,height,.38],z<0?'#2c3b4f':'#3e5368',turn);
   for(let y=0;y<Math.floor(height/.155);y++)for(let k=0;k<3;k++){if(rng(x*511+z*43+y*5+k)<.25)continue;let v=ry([x*.44+(k-1)*.092,-1.025+y*.155,z*.48+.195],turn);box(v,[.035,.052,.01],(y+k)%4?'#c0d9ef':'#dec681',turn);}
   if(height>1.6){tube([ry([x*.44,-1.1+height,z*.48],turn),ry([x*.44,-.8+height,z*.48],turn)],.016,'#b1c8db',5);spark(ry([x*.44,-.8+height,z*.48],turn),'#fe6a6a',1.6,.6);}
  }
  for(let i=0;i<16;i++)mist([(rng(i)-.5)*3,-1.05,(rng(i+30)-.5)*1.4],'#58718c',25,.15);break;}
 case 'crown': {
  const turn=t*.21,burst=.15*sin(t*TAU/4);const baseY=-.28+.12*sin(t*1.2);
  // Broken blackened crown rising out of flying ruby fragments.
  for(let i=0;i<9;i++){let a=i*TAU/9+turn,b=(i+1)*TAU/9+turn,r=.70+burst*Math.sin(i);let p=[r*cos(a),baseY,r*sin(a)],q=[r*cos(b),baseY,r*sin(b)];let tip=[(r+.15)*cos((a+b)/2),baseY+.69+(i%2)*.16,(r+.15)*sin((a+b)/2)];face([add(p,[0,-.17,0]),add(q,[0,-.17,0]),q,p],'#77536b');face([p,q,tip],'#9a385b');gem(add(tip,[0,-.06,0]),.07,'#ff577a',turn+i,1.3);}
  for(let i=0;i<26;i++){let a=i*2.4+t*.65,rr=.94+.38*rng(i);gem([rr*cos(a),.48*sin(a+i),rr*sin(a)],.045+.08*rng(i+8),'#bd4c68',t+i,1.6);}break;}
 case 'voodoo': {
  const sway=.06*sin(t*1.6);
  // A skull with deep sockets, nasal cavity and separate jaw, suspended in a ritual circle.
  sphere([0,.28+sway,0],.55,'#b5a48e',[.89,1,.73]);sphere([0,-.14+sway,.26],.34,'#8b7664',[.86,.74,.58]);
  for(let s of [-1,1]){sphere([s*.19,.29+sway,.38],.17,'#17131b',[1,.82,.43]);orb([s*.19,.29+sway,.45],.042,'#d485fc');sphere([s*.28,.04+sway,.38],.105,'#c5b49b',[.89,.67,.60]);}
  plate([[-.09,.15+sway,.46],[.09,.15+sway,.46],[0,.01+sway,.48]],'#211923',.025);
  for(let i=-3;i<=3;i++){box([i*.075,-.26+sway,.43],[.060,.14,.08],'#c5b59d');}
  for(let i=0;i<3;i++)ring(.93+i*.14,-.82+i*.04,'#b77cf1',0,1.7);
  for(let i=0;i<26;i++){let a=i*2.399+t*.6;mist([.95*cos(a),-.8+.2*sin(i+t),.83*sin(a)],'#8d59b8',18,.19);spark([1.08*cos(a),-.65+.83*rng(i+32),1.08*sin(a)],'#dfb8ff',1,.5);}break;}
 case 'smoke':{
  // Turbulent smoke plumes roll up around a coal-black basketball.
  for(let i=0;i<80;i++){let u=(rng(i)+t*.16)%1,a=i*2.399+t*1.55,rad=.20+u*.95;mist([rad*cos(a)+.24*sin(u*7+t),-1.10+u*2.25,rad*sin(a)],i%6?'#aab1b7':'#e3d8cf',15+u*36,.14*(1-u*.48));}
  const ball=[0,-.14+.11*sin(t),.25];orb(ball,.37,'#534944');for(let k=0;k<3;k++)line(path(u=>add(ball,ry(rx([.374*cos(TAU*u),.374*sin(TAU*u),0],k*.65),k*.7+t*.25)),45),'#c39a74',1,.7,1);
  for(let i=0;i<25;i++){let a=i*2.399;let u=(rng(i)+t*.25)%1;spark([.9*cos(a),-1+u*1.7,.71*sin(a)],'#f4c79b',.7,.55*(1-u));}break;}
 case 'storm':{
  // Layered broad spiral of rotating clouds, rains and electric discharge.
  for(let i=0;i<90;i++){let u=(i%30)/30,a=u*TAU*2.4+t*2+Math.floor(i/30)*TAU/3,rad=.17+1.07*u;const p=[rad*cos(a),-.75+u*1.58,rad*sin(a)];mist(p,i%5?'#678b88':'#bce7de',11+u*24,.22);}
  for(let j=0;j<4;j++){line(path(u=>{let a=u*TAU*2.2+t*2+j*TAU/4,rr=.12+u*1.20;return [rr*cos(a),-.78+u*1.68,rr*sin(a)];},50),'#b7e9de',2.6,.34,8);}
  for(let i=0;i<40;i++){let a=i*2.39+t*2.1,rad=.25+rng(i)*1.05;line([[rad*cos(a),.98-rng(i)*1.8,rad*sin(a)],[rad*cos(a+.04),.80-rng(i)*1.8,rad*sin(a+.04)]],'#a9e1df',.8,.60,2);}
  if(sin(t*TAU/1.4)>.0){let p=path(u=>[.8+.18*sin(u*28+t*8),.9-u*1.89,-.2],12);line(p,'#cffeff',2,.85,15);}break;}
 case 'ace':{
  const a=.30*sin(t*1.4),tr=p=>ry(p,a); 
  for(let i=-1;i<=1;i++){const center=ry([i*.52,0,-Math.abs(i)*.46+(i===0?.12:0)],a);box(center,[.86,1.40,.050],i===0?'#eee9de':'#303842',a+i*.22);}
  // Embossed ace of spades on the front card, dark red corner ranks.
  const p=tr([0,.04,.19]),P=(x,y)=>add(p,ry([x,y,.008],a));
  const shape=path(u=>{let ang=TAU*u;return P(.22*Math.pow(sin(ang),3),-.18*(.80*cos(ang)-.32*cos(2*ang)-.12*cos(3*ang)-.05*cos(4*ang)));},40);
  face(shape,'#21282f');plate([P(-.12,-.23),P(.12,-.23),P(0,-.03)],'#21282f',.012);
  planeText(tr([-.28,.51,.20]),'A','#a82640',22);planeText(tr([.28,-.51,.20]),'A','#a82640',22);
  for(let i=0;i<7;i++){let theta=i*TAU/7+t*.6;gem([1.02*cos(theta),-.74+.22*sin(t+i),1.02*sin(theta)],.09,i%2?'#d5c8ad':'#bd3f55',theta,.4);}break;}
 case 'horns':{
  const float=.08*sin(t),head=[0,-.12+float,.05];
  // Longhorn skull, bone ridges, sockets, horn curls.
  sphere(head,.40,'#d3b38f',[.84,1.15,.75]);sphere([0,-.44+float,.25],.28,'#ad8b66',[.63,1.02,.74]);
  for(let s of [-1,1]){sphere([s*.16,.03+float,.34],.11,'#392b23',[.9,.90,.54]);tube(path(u=>[s*(.28+1.17*u),.18+float+.70*u*u-.14*sin(PI*u),-.03-.14*u],38),u=>.16*Math.pow(1-u,.75)+.008,'#d7bc96',12);}
  line([[0,.16+float,.35],[0,-.28+float,.43],[0,-.55+float,.43]],'#795c42',2,.55,1);
  for(let i=0;i<25;i++)mist([(rng(i)-.5)*2.8,-.98+.11*sin(t+i),.75*sin(i)],'#b48f6e',20,.15);break;}
 case 'heist':{
  // A heavy circular security vault door parts and reveals a jewel.
  const angle=.25+.45*(.5+.5*sin(t*TAU/4)),x=-.55-angle*.65;
  orb([x,0,-.16],.70,'#5b6268',true);for(let i=0;i<12;i++){let a=i*TAU/12;orb([x+.56*cos(a),.56*sin(a),.37],.047,'#dad8c6',true);}
  for(let k=0;k<3;k++){let a=k*TAU/3+t*.2;line([[x,0,.54],[x+.34*cos(a),.34*sin(a),.57]],'#b9c1c5',4,.92,2);}
  gem([.63,.07+.11*sin(t*1.5),.15],.53,'#f7c551',t*.58,.65);
  for(let i=0;i<20;i++){let a=i*2.399+t;let p=[.63+.70*cos(a),.22+.60*sin(a),.25+.4*sin(i)];spark(p,'#ffdb83',1+.7*rng(i),.75);}
  break;}
 case 'ice':{
  // Jagged ice crystals thrust out of frozen bedrock as spindrift crosses them.
  for(let i=0;i<9;i++){let a=i*2.399,rr=i===0?0:.32+.45*rng(i);rock([rr*cos(a),-.90,rr*sin(a)],.22,'#456980',i,13+i,[1.4,.6,1.4]);let grow=.8+.2*sin(t*1.5+i);gem([rr*cos(a),-.14+.20*rng(i),rr*sin(a)],(.21+.14*rng(i+6))*grow,'#88cee0',t*.10+i,(2.2+2.1*rng(i+3))*grow);}
  for(let i=0;i<80;i++){let a=i*2.4,y=1.25-2.5*((rng(i+7)+t*.18)%1);spark([1.5*cos(a)+.16*sin(t+i),y,1.18*sin(a)],'#dff9ff',.7+1.1*rng(i),.7);}for(let i=0;i<14;i++)mist([(rng(i)-.5)*2.7,-1.02,.8*sin(i)],'#8ed4e8',22,.16);break;}
 default: gem([0,0,0],.8,c,t*.5,1.2);
 }
}
function renderFrame(ctx,w,h,slug,t){
 const [c,,key]=themes[slug]||['#ff2945','TOP ONE LEAGUE','default'];ctx.clearRect(0,0,w,h);ctx.fillStyle='#10131a';ctx.fillRect(0,0,w,h);
 const bg=ctx.createRadialGradient(w*.5,h*.43,0,w*.5,h*.47,Math.max(w*.59,h*.77));bg.addColorStop(0,color(c,.35,.72));bg.addColorStop(.49,color(c,.19,.32));bg.addColorStop(1,'#090c11');ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
 const base=ctx.createRadialGradient(w*.5,h*.87,1,w*.5,h*.87,w*.40);base.addColorStop(0,color(c,.5,.20));base.addColorStop(1,'rgba(8,11,16,0)');ctx.fillStyle=base;ctx.fillRect(0,0,w,h);
 const shadow=ctx.createRadialGradient(w*.50,h*.86,0,w*.50,h*.86,h*.32);shadow.addColorStop(0,'rgba(0,0,0,.70)');shadow.addColorStop(1,'rgba(0,0,0,0)');ctx.save();ctx.translate(0,h*.68);ctx.scale(1,.24);ctx.fillStyle=shadow;ctx.fillRect(0,0,w,h);ctx.restore();
 ctx.save();if(key==='crash'){const d=t%4.2-1.55;if(d>=0&&d<.20){ctx.translate(sin(d*140)*w*.009*(1-d/.20),cos(d*106)*h*.009*(1-d/.20));}}
 const r=renderer(ctx,w,h,t,c);
 for(let i=0;i<21;i++){let a=i*2.399+t*.18,rr=1.3+rng(i)*.6;r.mist([rr*cos(a),-.95+.18*sin(i+t),rr*sin(a)],c,13,.04);if(i%3===0)r.spark([rr*cos(a),-.80+rng(i+25)*1.65,rr*sin(a)],c,.9,.35);}
 scene(r,key,t,c);r.draw();ctx.restore();
 const vig=ctx.createRadialGradient(w*.5,h*.48,h*.20,w*.5,h*.48,w*.62);vig.addColorStop(.1,'rgba(3,4,8,0)');vig.addColorStop(1,'rgba(3,4,8,.66)');ctx.fillStyle=vig;ctx.fillRect(0,0,w,h);
}
function start(canvas,slug){const ctx=canvas.getContext('2d');if(!ctx)return ()=>{};let raf=0,stopped=false,last=0,started=0;const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 function draw(ts){if(stopped)return;if(!started)started=ts||1;const t=reduced?1.45:(ts-started)/1000;const rect=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,1.5),w=rect.width,h=rect.height;if(!w||!h){if(!reduced)raf=requestAnimationFrame(draw);return;}if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);}if(reduced||ts-last>=32||last===0){last=ts;ctx.setTransform(dpr,0,0,dpr,0,0);renderFrame(ctx,w,h,slug,t);}if(!reduced)raf=requestAnimationFrame(draw);}
 raf=requestAnimationFrame(draw);return ()=>{stopped=true;cancelAnimationFrame(raf);};}
return {themes,start,renderFrame};
})();

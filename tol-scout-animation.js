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
 const faces=[], scale=Math.min(w*.35,h*.68), yaw=.20*sin(t*.75), pitch=.13;
 const cam=p=>rx(ry(p,yaw),pitch), project=p=>{const q=cam(p),d=5.5-q[2];return [w*.5+q[0]*scale/d*3,h*.51-q[1]*scale/d*3,q[2]];};
 function face(points,c,opacity=1){const q=points.map(project);const n=norm(cross(sub(cam(points[1]),cam(points[0])),sub(cam(points[2]),cam(points[0]))));faces.push({z:q.reduce((s,p)=>s+p[2],0)/q.length,draw(){ctx.beginPath();q.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.fillStyle=color(c,.40+.70*Math.abs(dot(n,norm([-.4,.75,1]))),opacity);ctx.fill();ctx.strokeStyle=color(c,1.1,opacity*.20);ctx.lineWidth=.65;ctx.stroke();}});}
 function line(points,c=accent,width=1.5,opacity=1,glow=8){for(let i=1;i<points.length;i++){const a=project(points[i-1]),b=project(points[i]);faces.push({z:(a[2]+b[2])/2,draw(){ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.strokeStyle=color(c,1.15,opacity);ctx.lineWidth=width;ctx.shadowColor=c;ctx.shadowBlur=glow;ctx.stroke();ctx.shadowBlur=0;}});}}
 function spark(p,c=accent,size=2,a=.8){const q=project(p);faces.push({z:q[2],draw(){ctx.globalAlpha=a;ctx.fillStyle=c;ctx.shadowColor=c;ctx.shadowBlur=size*3;ctx.beginPath();ctx.arc(q[0],q[1],Math.max(.4,size*(5.5/(5.5-q[2]))),0,TAU);ctx.fill();ctx.shadowBlur=0;ctx.globalAlpha=1;}});}
 function tube(points,r,c,sides=9){let rings=points.map((p,i)=>{const tangent=norm(sub(points[Math.min(i+1,points.length-1)],points[Math.max(0,i-1)]));let a=norm(cross(tangent,Math.abs(tangent[1])>.9?[1,0,0]:[0,1,0])),b=cross(tangent,a);const rad=typeof r==='function'?r(i/(points.length-1)):r;return Array.from({length:sides},(_,j)=>add(p,add(mul(a,rad*cos(j*TAU/sides)),mul(b,rad*sin(j*TAU/sides)))));});for(let i=0;i<rings.length-1;i++)for(let j=0;j<sides;j++)face([rings[i][j],rings[i][(j+1)%sides],rings[i+1][(j+1)%sides],rings[i+1][j]],c);}
 function sphere(p,r,c,stretch=[1,1,1],rot=0){let rings=[];for(let i=0;i<=8;i++){let a=PI*i/8;rings.push(Array.from({length:12},(_,j)=>add(p,ry([r*stretch[0]*sin(a)*cos(TAU*j/12),r*stretch[1]*cos(a),r*stretch[2]*sin(a)*sin(TAU*j/12)],rot))));}for(let i=0;i<8;i++)for(let j=0;j<12;j++)face([rings[i][j],rings[i][(j+1)%12],rings[i+1][(j+1)%12],rings[i+1][j]],c);}
 function box(p,s,c,rot=0){const vs=[];for(let i=0;i<8;i++)vs.push(add(p,ry([s[0]*(i&1?.5:-.5),s[1]*(i&2?.5:-.5),s[2]*(i&4?.5:-.5)],rot)));for(const f of [[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]])face(f.map(i=>vs[i]),c);}
 function gem(p,r,c,rot=0,elong=1){let v=Array.from({length:6},(_,i)=>add(p,ry([r*cos(i*TAU/6),0,r*sin(i*TAU/6)],rot)));for(let i=0;i<6;i++){face([add(p,[0,r*elong,0]),v[i],v[(i+1)%6]],c);face([add(p,[0,-r*elong,0]),v[(i+1)%6],v[i]],c);}}
 function ring(r,y,c=accent,rot=0,width=1.5){line(path(u=>ry([r*cos(TAU*u),y,r*sin(TAU*u)],rot),48),c,width,.65,6);}
 function planeText(p,label,c,sz=24){const q=project(p);faces.push({z:q[2]+.01,draw(){ctx.fillStyle=c;ctx.font='900 '+Math.max(10,sz*(5.5/(5.5-q[2])))+'px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,q[0],q[1]);}});}
 return {face,line,spark,tube,sphere,box,gem,ring,planeText,draw(){faces.sort((a,b)=>a.z-b.z);faces.forEach(f=>f.draw());}};
}
function scene(r,key,t,c){
 const {face,line,spark,tube,sphere,box,gem,ring,planeText}=r;
 const drift=.22*sin(t*.9);
 switch(key){
 case 'snake': {
  // Tapered three-dimensional serpent body, raised head, eyes and fangs.
  const coil=path(u=>{const a=u*TAU*1.38+t*.9;return [(1.05-u*.40)*sin(a),-.75+u*1.8,(1.05-u*.40)*cos(a)];},54);
  tube(coil,u=>.035+.17*Math.pow(u,.45),'#4acc48',10);
  const h=coil.at(-1),head=add(h,[0,.15,.16]);sphere(head,.30,'#7ce04b',[1.1,.72,1.25]);
  for(const s of [-1,1]){sphere(add(head,[s*.19,.06,.20]),.065,'#ffed64');sphere(add(head,[s*.20,.06,.253]),.032,'#111811');tube([add(head,[s*.12,-.06,.28]),add(head,[s*.10,-.24,.30])],u=>.034*(1-u),'#f4fff0',6);}
  line([add(head,[0,-.12,.29]),add(head,[0,-.16,.51]),add(head,[.08,-.16,.61])],'#ff4a65',2,.9);
  line([add(head,[0,-.16,.51]),add(head,[-.08,-.16,.61])],'#ff4a65',2,.9);
  for(let i=0;i<22;i++){const p=coil[10+i*2];spark(add(p,[0,.14,0]),c,1.5,.5);}
  break;}
 case 'lightning': {
  for(let i=0;i<7;i++){const a=i*TAU/7;const p=[1.05*cos(a),.85+.13*sin(t+i),.55*sin(a)];sphere(p,.40,'#303d56',[1.5,.55,1.05]);}
  for(let j=0;j<5;j++){let pts=path(u=>[.48*(j-2)+.22*sin(u*29+j+t*7),1.12-u*2.26,.27*cos(u*19+j+t*3)],10);line(pts,c,5,.42+.24*sin(t*14+j),19);line(pts,'#efffff',1.6,.95,8);const p=pts[4];line([p,add(p,[.35,-.25,.15]),add(p,[.58,-.49,.3])],c,1.2,.9);}
  ring(1.25,-1.1,c,0,3);break;}
 case 'wave': {
  for(let j=0;j<15;j++){const z=(j-7)*.105;const pts=path(u=>{const a=u*TAU*.75;return [1.35*(u-.5)*2,.05+.80*sin(a+t*2+z)*sin(PI*u),z+.30*cos(a+t*2)];},28);tube(pts,.035,j%3===0?'#b0fff3':'#10bcca',6);if(j%3===0)line(pts,'#e7ffff',1,.7);}
  for(let i=0;i<26;i++){let a=rng(i)*TAU; spark([1.3*cos(a),.55+rng(i+2)*.65+.12*sin(t*3+i),.55*sin(a)],'#a0fff3',1.5,.65);}break;}
 case 'crash': {
  const impact=.5+.5*sin(t*2.8);for(let j=0;j<2;j++){const s=j?1:-1;box([s*(.97-.58*impact),.05,s*.16],[.65,1.25,.60],j?'#e25c28':'#9444ad',s*(.38+drift));}
  for(let j=0;j<6;j++)ring(.22+j*.24*impact,-.48+j*.14,c,0,2);
  for(let i=0;i<25;i++){const a=rng(i)*TAU,rad=.28+impact*rng(i+91)*1.35;gem([rad*cos(a),rad*sin(a),.5*sin(i+t)],.06+rng(i+9)*.09,c,t+i,1.5);}break;}
 case 'phantom': {
  for(let i=0;i<10;i++){const a=i*TAU/10;const p=path(u=>[.68*cos(a)*(1-u)+.14*sin(8*u+t+a),.65-u*1.85,.5*sin(a)*(1-u)+.15*cos(8*u+t)],24);tube(p,u=>.16*(1-u)+.012,'#7162b4',7);}
  sphere([0,.46,0],.63,'#a294d7',[1,1.18,.67]);sphere([0,.38,.38],.42,'#1c2137',[.82,1.03,.46]);for(let s of [-1,1]){sphere([s*.17,.46,.57],.075,'#e8dfff');}ring(1.05,-.95,c);break;}
 case 'galaxy':{
  sphere([0,0,0],.50,'#8667d9');for(let k=0;k<3;k++){line(path(u=>ry(rx([1.35*cos(TAU*u),0,.66*sin(TAU*u)],.5+k*.21),t*.35+k*.8),72),'#c4b3ff',1.8,.7);}
  for(let i=0;i<100;i++){let a=rng(i)*TAU+t*.32,rad=.6+rng(i+304)*1.2;spark([rad*cos(a),.45*sin(a)*sin(i),rad*sin(a)],i%5===0?'#ffffff':c,i%6===0?2:1,.65);}break;}
 case 'reaper':{
  const rot=t*.40;const tr=p=>ry(p,rot);tube([tr([-.48,-1.2,0]),tr([.40,.87,0])],.07,'#6f778a');const arc=path(u=>tr([.38+1.15*sin(u*PI*.91),.83-.80*u,.06]),32);tube(arc,u=>.21*Math.pow(1-u,.75)+.012,'#d7e2ef',8);line(arc,c,2,.9);for(let i=0;i<18;i++)spark(tr([-.40+rng(i),-.8+rng(i+10)*1.7,-.15]),c,1.4,.7);break;}
 case 'city':{
  for(let x=-2;x<=2;x++)for(let z=-1;z<=1;z++){const height=.58+rng(x*17+z+100)*1.65, p=ry([x*.47,-1.07+height/2,z*.51],t*.22);box(p,[.35,height,.40],'#536e9d',t*.22);for(let y=0;y<Math.floor(height/.18);y++)for(let k=0;k<2;k++){let v=ry([x*.47+(k-.5)*.125,-.96+y*.18,z*.51+.205],t*.22);spark(v,(y+k)%4?'#bde4ff':'#ffdc8f',1.35,.85);}}
  break;}
 case 'crown': {
  const rot=t*.65;for(let i=0;i<9;i++){const a=i*TAU/9;const p=ry([.73*cos(a),-.10,.73*sin(a)],rot);gem(p,.29,'#d63166',rot+a,1.35);const q=add(p,[0,.55+(i%2)*.22,0]);gem(q,.14,'#f4b2d0',rot,1.7);tube([p,q],.10,'#b93268',6);}ring(.75,-.36,c,0,3);for(let i=0;i<12;i++){const a=i*TAU/12+t*.5;gem([1.4*cos(a),.38*sin(i+t),1.4*sin(a)],.09,'#f16b95',t+i,1.1);}break;}
 case 'voodoo': {
  const turn=.35*sin(t);sphere([0,.23,0],.62,'#d7c2a5',[.87,1,.70],turn);box([0,-.34,.13],[.60,.32,.43],'#b5a38c');for(let s of [-1,1]){sphere([s*.20,.30,.39],.16,'#312244',[1,.8,.45]);spark([s*.20,.31,.48],c,3,.95);}for(let i=-2;i<=2;i++)box([i*.1,-.36,.38],[.072,.16,.06],'#eee0c3');for(let j=0;j<3;j++)ring(.88+j*.18,-.72+j*.35,c,0,2);line(path(u=>[1.23*cos(TAU*u),.90*sin(TAU*u),-.35],64),c,2,.7);break;}
 case 'smoke':{
  for(let i=0;i<120;i++){const u=(i/120+t*.09)%1,a=i*2.399+t*.9,rad=.23+u*.93;const p=[rad*cos(a)+.30*sin(u*5+t),-1.2+u*2.5,rad*sin(a)];spark(p,i%7===0?'#fff5d9':c,2+u*7,.07+.19*(1-u));}for(let i=0;i<5;i++)line(path(u=>[.58*sin(u*TAU*1.8+t+i),-1.15+2.3*u,.45*cos(u*TAU*1.8+t+i)],32),'#8f9aa9',2,.18,10);break;}
 case 'storm':{
  for(let j=0;j<8;j++){line(path(u=>{let a=u*TAU*2.5+t*2+j*.4,rad=.14+u*1.22;return [rad*cos(a),.7-u*1.5,rad*sin(a)];},68),j%2?c:'#d6fffc',1.7,.65,6);}
  for(let i=0;i<76;i++){let a=i*2.4+t*3,rad=.35+rng(i)*1.0;spark([rad*cos(a),1-rng(i+2)*2,rad*sin(a)],c,1.3,.5);}break;}
 case 'ace':{
  for(let i=0;i<3;i++){const a=.60*sin(t*1.35)+(i-1)*.24,center=ry([(i-1)*.58,0,(i-1)*.25],a);box(center,[.98,1.45,.065],i===1?'#e7e8ef':'#697587',a);if(i===1){let p=add(center,ry([0,.08,.045],a));const sp=[[-.37,-.05],[0,.50],[.37,-.05],[.22,-.22],[0,-.12],[-.22,-.22]].map(v=>add(p,ry([v[0],v[1],.01],a)));face(sp,'#151721');tube([add(p,[0,-.07,.02]),add(p,[0,-.33,.02])],.045,'#12141a',6);planeText(add(center,ry([-.30,.52,.06],a)),'A','#9e1834',21);}}for(let i=0;i<18;i++){let a=i*TAU/18+t*.9;spark([1.42*cos(a),.8*sin(a*.7),1.42*sin(a)],c,2,.7);}break;}
 case 'horns':{
  sphere([0,.02,0],.56,'#935029',[.9,1.15,.70]);sphere([0,-.39,.33],.32,'#ce9863',[.9,.67,1]);for(let s of [-1,1]){tube(path(u=>[s*(.37+u*1.12),.32+.66*u*u-.14*sin(PI*u),.04-.20*u],36),u=>.20*Math.pow(1-u,.75)+.012,'#efd3a2',10);sphere([s*.22,.13,.36],.07,'#ffba5b');}break;}
 case 'heist':{
  const rot=t*.32;gem([0,.08,0],.67,'#ffcf64',rot,.68);for(let i=0;i<6;i++){let a=i*TAU/6+rot;gem([1.10*cos(a),.25*sin(t+i),1.10*sin(a)],.17,'#b8d6e9',-rot,1.2);}for(let s of [-1,1]){const p=path(u=>[s*(.10+.70*u),-.65+.20*sin(PI*u),.58],18);tube(p,.12,'#343a46',8);}ring(1.26,-.75,'#ffd45e',0,2.5);break;}
 case 'ice':{
  for(let i=0;i<9;i++){let a=i*TAU/9+t*.16,radius=i===0?0:.58+.23*rng(i);gem([radius*cos(a),-.22+.30*rng(i+12),radius*sin(a)],.22+.21*rng(i+6),'#85dff9',t*.25+i,1.7+1.6*rng(i+3));}
  for(let i=0;i<65;i++){let a=i*2.4;let y=1.25-2.5*((rng(i+7)+t*.13)%1);spark([1.50*cos(a),y,1.18*sin(a)],'#efffff',1.2,.75);}break;}
 default: gem([0,0,0],.8,c,t*.5,1.2);
 }
}
function start(canvas,slug){
 const theme=themes[slug]||['#ff2945','TOP ONE LEAGUE','default'];const [c,,key]=theme;
 const ctx=canvas.getContext('2d');if(!ctx)return ()=>{};
 let raf=0,stopped=false,last=0,started=0;let reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 function draw(ts){if(stopped)return;if(!started)started=ts||1;const t=reduced?1.6:(ts-started)/1000;
  const rect=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,1.7),w=rect.width,h=rect.height;if(!w||!h){if(!reduced)raf=requestAnimationFrame(draw);return;}
  if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);}
  if(reduced||ts-last>=32||last===0){last=ts;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);const bg=ctx.createRadialGradient(w*.5,h*.48,0,w*.5,h*.48,Math.max(w*.45,h*.6));bg.addColorStop(0,color(c,.8,.28));bg.addColorStop(.6,color(c,.45,.08));bg.addColorStop(1,'rgba(7,9,14,0)');ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
   const r=renderer(ctx,w,h,t,c);r.ring(1.65,-1.13,c,0,1.2);r.ring(1.40,-1.16,c,0,.7);for(let i=0;i<20;i++){let a=i*TAU/20+t*.12;let rr=1.55+rng(i)*.42;r.spark([rr*cos(a),-.95+rng(i+25)*1.85,rr*sin(a)],c,1,.35);}scene(r,key,t,c);r.draw();
  }if(!reduced)raf=requestAnimationFrame(draw);
 }
 const resize=()=>{if(reduced)draw(1);};window.addEventListener('resize',resize);raf=requestAnimationFrame(draw);return ()=>{stopped=true;cancelAnimationFrame(raf);window.removeEventListener('resize',resize);};
}
return {themes,start};
})();

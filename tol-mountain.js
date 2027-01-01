/* Original real-time TOL mountain. The tier glyphs deform the actual rock mesh
   and are shaded as recessed cuts in mineral strata, not HTML labels. */
const TOLMountain=(()=>{
 'use strict';
 const PI=Math.PI, TAU=PI*2, H=4.6;
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{let t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
 const norm=a=>{let l=Math.hypot(...a)||1;return a.map(x=>x/l);},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
 const strata=[{name:'C TIER',h:.155,w:.105},{name:'B TIER',h:.375,w:.135},{name:'A TIER',h:.595,w:.175},{name:'S TIER',h:.785,w:.24}];
 const terrain=(u,v)=>{const a=(u-.5)*TAU;
   let base=3.27*Math.pow(1-v,.87)+.025;
   const ridge=(.17*Math.sin(a*7+v*3)+.10*Math.cos(a*13-v*7)+.047*Math.sin(a*29+v*20)+.025*Math.sin(a*57-v*36))*(1-.35*v);
   let layer=.035*Math.sin(v*27+a*3)+.023*Math.cos(v*61+a*8)+.025*Math.sin(a*48+v*75);
   let broad=.10*Math.sin(a*3+v*5)+.095*Math.cos(a*2-v*5);
   let r=base*(1+ridge+layer+broad);
   // The front receives solid, gently uneven rock ledges where glyphs are engraved.
   let ledge=0;for(const s of strata)ledge+=Math.exp(-Math.pow((v-s.h)/.064,4));
   const front=(1-smooth(.72,1.15,Math.abs(a)))*clamp(ledge,0,1)*.95;
   r=mix(r,base*(1+.012*Math.sin(a*5+v*4))/Math.max(.70,Math.cos(a)),front);
   // Skew and tilt produce an irregular, asymmetrical summit.
   let x=Math.sin(a)*r+.23*Math.sin(v*5)+.10*v;
   let y=H*v+(.055*Math.sin(a*5+v*9)+.028*Math.cos(a*17-v*12))*Math.sin(PI*v)*(1-front);
   let z=Math.cos(a)*r-.12*Math.sin(v*4);
   return [x,y,z];
 };
 function labelTexture(createCanvas=()=>document.createElement('canvas')){
  const c=createCanvas();c.width=2048;c.height=1024;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.fillStyle='black';ctx.fillRect(0,0,c.width,c.height);
  ctx.fillStyle='white';ctx.textBaseline='middle';ctx.textAlign='center';ctx.font='bold 90px Arial, DejaVu Sans, sans-serif';
  for(const s of strata){ctx.save();const w=ctx.measureText(s.name).width;ctx.translate(c.width/2,c.height*(1-s.h));ctx.scale(c.width*s.w/w,1);ctx.fillText(s.name,0,0);ctx.restore();}
  return {canvas:c,mask:ctx.getImageData(0,0,c.width,c.height).data};
 }
 function mesh(mask,w,h,nx=320,ny=194){
   const points=new Float32Array(nx*ny*3),vertices=new Float32Array(nx*ny*8),indices=new Uint16Array((nx-1)*(ny-1)*6);
   const maskAt=(u,v)=>mask[(Math.round((1-v)*(h-1))*w+Math.round(u*(w-1)))*4]/255;
   for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const u=i/(nx-1),v=j/(ny-1),p=terrain(u,v),a=(u-.5)*TAU;const recess=maskAt(u,v)*.032;
     p[0]-=Math.sin(a)*recess;p[2]-=Math.cos(a)*recess;points.set(p,(j*nx+i)*3);}
   const read=(i,j)=>{let k=(clamp(j,0,ny-1)*nx+((i+nx)%nx))*3;return [points[k],points[k+1],points[k+2]];};
   for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const p=read(i,j),d1=sub(read(i===nx-1?1:i+1,j),read(i===0?nx-2:i-1,j)),d2=sub(read(i,j+1),read(i,j-1));const normal=norm(cross(d1,d2));vertices.set([...p,...normal,i/(nx-1),j/(ny-1)],(j*nx+i)*8);}
   let k=0;for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){const a=j*nx+i,b=a+1,c=a+nx,d=c+1;indices.set([a,b,c,b,d,c],k);k+=6;}
   return {vertices,indices};
 }
 const VS='attribute vec3 aPosition;attribute vec3 aNormal;attribute vec2 aUV;uniform mat4 uMVP;varying vec3 vPosition;varying vec3 vNormal;varying vec2 vUV;void main(){vPosition=aPosition;vNormal=aNormal;vUV=aUV;gl_Position=uMVP*vec4(aPosition,1.0);}';
 const FS=`
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

 varying vec3 vPosition;varying vec3 vNormal;varying vec2 vUV;
 uniform sampler2D uLabels;uniform float uTime;
 float hash(vec3 p){vec3 q=fract(p*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
 float fbm(vec3 p){return .58*noise(p)+.28*noise(p*2.09)+.14*noise(p*4.32);}
 float band(float h,float center,float width){return 1.-smoothstep(width*.34,width,abs(h-center));}
 void main(){
 float h=vUV.y;vec3 p=vPosition;float n=fbm(p*6.2);float grain=fbm(p*25.0);float fissure=pow(abs(sin(p.y*17.+p.x*7.+n*12.)),17.);
 vec3 stone=mix(vec3(.14,.15,.19),vec3(.37,.38,.40),n*.88+grain*.20);
 float shifted=h+(noise(p*3.)-.5)*.028;
 float c=band(shifted,.155,.115),b=band(shifted,.375,.108),a=band(shifted,.595,.104),s=band(shifted,.785,.090);
 vec3 mineral=c*vec3(.48,.54,.62)+b*vec3(.44,.18,.70)+a*vec3(.78,.48,.13)+s*vec3(.73,.075,.10);
 float amount=clamp(c+b+a+s,0.,1.);
 vec3 N=normalize(vNormal);float light=.47+.58*max(0.,dot(N,normalize(vec3(-.65,.89,1.0))))+.12*max(0.,dot(N,normalize(vec3(1.0,.35,-.2))));
 vec3 col=mix(stone,stone*.57+mineral*.65,amount*.87)*light;
 col+=mineral*(.09+.08*grain)*(1.-fissure*.34);col*=.83+grain*.36-fissure*.075;
 // Dark engraved faces and opposite beveled highlights. The vertex mask also displaces the surface radially.
 float m=texture2D(uLabels,vUV).r;
 float h1=texture2D(uLabels,vUV+vec2(.0012,-.0025)).r;
 float h2=texture2D(uLabels,vUV+vec2(-.0012,.0025)).r;
 float edge=max(0.,h2-m),inside=max(0.,m-h1);
 vec3 cut=mix(vec3(.032,.039,.052),mineral*.42,.45);
 col=mix(col,cut,m*.88);col+=edge*(.16+mineral*.40)+inside*mineral*.14;
 float pulse=.92+.08*sin(uTime*1.35);col*=pulse;
 float atmospheric=(1.-smoothstep(0.,.18,h))*.34;col=mix(col,vec3(.12,.14,.19),atmospheric);
 gl_FragColor=vec4(col,1.);
 }`;
 const FOGVS='attribute vec2 aPos;varying vec2 v;void main(){v=aPos*.5+.5;gl_Position=vec4(aPos,0.,1.);}';
 const FOGFS=`
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 v;uniform float uTime;uniform float uAspect;
 float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
 void main(){vec2 p=vec2(v.x*uAspect,v.y)*6.+vec2(uTime*.095,-uTime*.04);float f=.56*n(p)+.29*n(p*2.1)+.15*n(p*4.5);float base=1.-smoothstep(.02,.34,v.y);float mid=exp(-pow((v.y-.40+.045*sin(v.x*9.+uTime*.4))/.10,2.));float top=exp(-pow((v.y-.83)/.13,2.));float alpha=smoothstep(.40,.75,f)*(base*.58+mid*.16+top*.16);gl_FragColor=vec4(mix(vec3(.22,.26,.32),vec3(.55,.59,.66),f),alpha);}`;
 function matrixMult(a,b){const m=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)m[c*4+r]+=a[k*4+r]*b[c*4+k];return m;}
 function view(eye,target){let z=norm(sub(eye,target)),x=norm(cross([0,1,0],z)),y=cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1]);}
 function projection(aspect){const field=1/Math.tan(PI*39/360),n=.1,f=80;return new Float32Array([field/aspect,0,0,0,0,field,0,0,0,0,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0]);}
 function project(m,p){const q=[0,0,0,0];for(let r=0;r<4;r++)q[r]=m[r]*p[0]+m[4+r]*p[1]+m[8+r]*p[2]+m[12+r];return [q[0]/q[3],q[1]/q[3]];}
 function camera(aspect,time){const p=smooth(0,6.8,time),a=mix(-.12,.10,p),distance=(aspect<.9?11.5:11.0)-p*.32,ty=2.02+.08*p;return matrixMult(projection(aspect),view([Math.sin(a)*distance,ty+1.05-p*.32,Math.cos(a)*distance],[0,ty,0]));}
 function mount(canvas,emblem,onError=()=>{}){
   let gl;try{gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:false,preserveDrawingBuffer:false,depth:true,powerPreference:'low-power'});}catch(e){return null;}if(!gl)return null;
   const clean=[],track=(obj,del)=>{clean.push(()=>gl[del](obj));return obj;};
   function shader(type,src){const s=track(gl.createShader(type),'deleteShader');gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
   function program(v,f){const p=track(gl.createProgram(),'deleteProgram');gl.attachShader(p,shader(gl.VERTEX_SHADER,v));gl.attachShader(p,shader(gl.FRAGMENT_SHADER,f));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p;}
   let stopped=false,raf=0,first=0,last=0;
   const dispose=()=>{if(stopped)return;stopped=true;cancelAnimationFrame(raf);canvas.removeEventListener('webglcontextlost',lost);clean.reverse().forEach(f=>f());};
   const lost=e=>{e.preventDefault();dispose();onError();};
   try{
    const labels=labelTexture(),m=mesh(labels.mask,labels.canvas.width,labels.canvas.height),p=program(VS,FS),fog=program(FOGVS,FOGFS);
    const vb=track(gl.createBuffer(),'deleteBuffer'),ib=track(gl.createBuffer(),'deleteBuffer'),quad=track(gl.createBuffer(),'deleteBuffer');
    gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,m.vertices,gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,m.indices,gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
    const tex=track(gl.createTexture(),'deleteTexture');gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,labels.canvas);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    const attrs=['aPosition','aNormal','aUV'].map(n=>gl.getAttribLocation(p,n)),mvpLoc=gl.getUniformLocation(p,'uMVP'),timeLoc=gl.getUniformLocation(p,'uTime'),texLoc=gl.getUniformLocation(p,'uLabels'),fogPos=gl.getAttribLocation(fog,'aPos'),fogTime=gl.getUniformLocation(fog,'uTime'),fogAspect=gl.getUniformLocation(fog,'uAspect');
    function render(ts){if(stopped)return;if(!first)first=ts;const time=(ts-first)/1000;if(ts-last<30){raf=requestAnimationFrame(render);return;}last=ts;
      const w=canvas.clientWidth,h=canvas.clientHeight;if(w&&h){
      const dpr=Math.min(devicePixelRatio||1,1.25,Math.sqrt(850000/(w*h)));
      const rw=Math.max(1,Math.round(w*dpr)),rh=Math.max(1,Math.round(h*dpr));if(canvas.width!==rw||canvas.height!==rh){canvas.width=rw;canvas.height=rh;}
      const aspect=w/h,mat=camera(aspect,time);
      gl.viewport(0,0,rw,rh);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.useProgram(p);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);
      for(let i=0;i<3;i++){gl.enableVertexAttribArray(attrs[i]);gl.vertexAttribPointer(attrs[i],i===2?2:3,gl.FLOAT,false,32,[0,12,24][i]);}
      gl.uniformMatrix4fv(mvpLoc,false,mat);gl.uniform1f(timeLoc,time);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);gl.uniform1i(texLoc,0);gl.drawElements(gl.TRIANGLES,m.indices.length,gl.UNSIGNED_SHORT,0);attrs.forEach(a=>gl.disableVertexAttribArray(a));
      gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.useProgram(fog);gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.enableVertexAttribArray(fogPos);gl.vertexAttribPointer(fogPos,2,gl.FLOAT,false,0,0);gl.uniform1f(fogTime,time);gl.uniform1f(fogAspect,aspect);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.disableVertexAttribArray(fogPos);
      if(emblem){const xy=project(mat,[terrain(.5,1)[0],4.98,-.02]);emblem.style.left=(50+50*xy[0])+'%';emblem.style.top=(50-50*xy[1])+'%';emblem.style.fontSize=clamp(h*.093,47,116)+'px';emblem.style.opacity='1';}
      }raf=requestAnimationFrame(render);
    }
    canvas.addEventListener('webglcontextlost',lost);raf=requestAnimationFrame(render);return dispose;
   }catch(e){console.warn('TOL mountain render:',e.message);dispose();return null;}
 }
 return {mount,mesh,labelTexture,camera,terrain,VS,FS,FOGVS,FOGFS,strata};
})();

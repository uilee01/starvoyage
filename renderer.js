'use strict';
(function(){
const TAU=Math.PI*2, clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const SOLAR_SPIN={sun:.12,mercury:.24,venus:-.12,earth:1,mars:.97,jupiter:2.2,saturn:2,uranus:-1.25,neptune:1.35};
// 科普压缩比例：太阳与巨行星按观赏性压缩，类地行星相对大小与地月直径比（0.274）保持真实
const SOLAR_SIZE={sun:2.5,mercury:.21,venus:.48,earth:.52,mars:.3,jupiter:1.18,saturn:.76,uranus:.66,neptune:.62};
const SOLAR_ORBIT={mercury:4,venus:5.45,earth:6.9,mars:8.9,jupiter:10.7,saturn:12.95,uranus:14.9,neptune:16.45};
const SOLAR_BASE=(a)=>Math.max(45,40/a); // 默认相机距离：最外圈轨道完整落在舞台内，同时减小透视对行星大小排序的干扰
const MOON_ORBIT=1,MOON_RADIUS=.142,MOON_TILT=.32;
const MOON_SYS_ORBIT=4.4,MOON_SYS_FLAT=.39;
const add=(a,b)=>a.map((v,i)=>v+b[i]), sub=(a,b)=>a.map((v,i)=>v-b[i]), mul=(a,s)=>a.map(v=>v*s), dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], norm=a=>mul(a,1/(Math.hypot(...a)||1));
function rand(seed){return()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};}
function noise(x,y,s){return(Math.sin(x*12.9898+y*78.233+s*19.13)*43758.5453)%1;}
const vertex='attribute vec2 p; varying vec2 uv; void main(){uv=p;gl_Position=vec4(p,0.,1.);}';
const fragment=`precision highp float;
varying vec2 uv;uniform vec3 eye,forward,right,up;uniform float aspect,overview;uniform int count;uniform vec4 bodies[10];uniform float texid[10],spin[10],tilt[10];uniform sampler2D atlas,detailTexture,cloudMap,nightMap,ringMap;uniform float detailId,cloudReady,nightReady,ringReady,preview,shadowR,useLightDir,castShadow;uniform vec3 lightDir;
float sphere(vec3 ro,vec3 rd,vec3 c,float r){vec3 o=ro-c;float b=dot(o,rd);float h=b*b-dot(o,o)+r*r;if(h<0.)return 10000.;float t=-b-sqrt(h);return t>0.?t:10000.;}
void main(){vec3 rd=normalize(forward+right*uv.x*aspect*.55+up*uv.y*.55);float closest=10000.;int hit=-1;vec3 glow=vec3(0.);float glowA=0.;
for(int i=0;i<10;i++){if(i>=count)break;vec4 b=bodies[i];float t=sphere(eye,rd,b.xyz,b.w);if(t<closest){closest=t;hit=i;}float along=dot(b.xyz-eye,rd);float d=length(eye+rd*along-b.xyz)/b.w;if(along>0.&&d>1.){float halo=exp(-(d-1.)*(texid[i]<.5?5.:23.));vec3 hc=texid[i]<.5?vec3(1.,.53,.18):vec3(.17,.42,.8);if(texid[i]<.5||abs(texid[i]-3.)<.1){glow+=hc*halo*.44;glowA=max(glowA,halo*.52);}}}
vec3 color=vec3(0.);float alpha=glowA;
for(int i=0;i<10;i++){if(i!=hit)continue;vec3 pos=eye+rd*closest;vec3 n=normalize(pos-bodies[i].xyz);vec3 ln=n;float c=cos(tilt[i]),s=sin(tilt[i]);ln.xy=mat2(c,s,-s,c)*ln.xy;vec2 st=vec2(fract(.5+atan(ln.z,ln.x)/6.283185+spin[i]),.5+asin(clamp(ln.y,-1.,1.))/3.141593);vec2 cell=vec2(mod(texid[i],5.),1.-floor(texid[i]/5.));vec3 albedo=texture2D(atlas,(cell+vec2(.005+st.x*.99,.005+st.y*.99))/vec2(5.,2.)).rgb;if(abs(texid[i]-detailId)<.1)albedo=texture2D(detailTexture,st).rgb;if(abs(texid[i]-3.)<.1&&cloudReady>.5){float clouds=texture2D(cloudMap,st).r;albedo=mix(albedo,vec3(.95),clouds*.8);}vec3 light=useLightDir>.5?normalize(lightDir):(overview>.5?normalize(-pos):normalize(vec3(-3.,2.,4.)));float cover=0.;if(castShadow>.5&&(abs(texid[i]-3.)<.1||abs(texid[i]-9.)<.1)){for(int j=1;j<10;j++){if(j>=count||j==i)continue;if(!((abs(texid[i]-3.)<.1&&abs(texid[j]-9.)<.1)||(abs(texid[i]-9.)<.1&&abs(texid[j]-3.)<.1)))continue;vec3 pv=bodies[j].xyz-pos;float dc=length(pv);vec3 sv=-pos;float ds=length(sv);if(dc<.001||ds<${SOLAR_SIZE.sun})continue;float la=asin(clamp(${SOLAR_SIZE.sun}/ds,0.,.999)),lb=asin(clamp(bodies[j].w/dc,0.,.999));float sep=acos(clamp(dot(sv/ds,pv/dc),-1.,1.));if(sep>=la+lb)continue;float cov;if(sep<=abs(la-lb)){cov=lb>=la?1.:(lb*lb)/(la*la);}else{float a1=acos(clamp((sep*sep+la*la-lb*lb)/(2.*sep*la),-1.,1.)),a2=acos(clamp((sep*sep+lb*lb-la*la)/(2.*sep*lb),-1.,1.));float k=(-sep+la+lb)*(sep+la-lb)*(sep-la+lb)*(sep+la+lb);cov=(la*la*a1+lb*lb*a2-.5*sqrt(max(k,0.)))/(3.141593*la*la);}cover=max(cover,cov);}}float ndl=max(0.,dot(n,light));color=pow(pow(albedo,vec3(2.2))*(.015+ndl*.95),vec3(1./2.2));if(abs(texid[i]-3.)<.1&&nightReady>.5){color+=texture2D(nightMap,st).rgb*(1.-smoothstep(-.15,.12,dot(n,light)))*.7;}if(texid[i]<.5){color=albedo*1.25;}if(abs(texid[i]-3.)<.1){float rim=pow(1.-max(0.,dot(n,-rd)),3.5);color+=vec3(.15,.42,.72)*rim*max(.15,ndl)*.65;}if(abs(texid[i]-9.)<.1&&shadowR>0.){float md=length(pos.yz);float shade=1.-smoothstep(shadowR-.03,shadowR+.09,md);color=mix(color,color*vec3(.18,.13,.16),shade);}if(cover>0.){if(abs(texid[i]-9.)<.1)color=mix(color,color*vec3(.55,.18,.10)+vec3(.03,.006,.003),cover);else color*=1.-cover*.9;}alpha=1.;}
for(int i=0;i<10;i++){if(i>=count)break;if(abs(texid[i]-6.)>.1)continue;vec3 rn=vec3(sin(.466),cos(.466),0.);float den=dot(rd,rn);if(abs(den)<.0001)continue;float t=dot(bodies[i].xyz-eye,rn)/den;vec3 point=eye+rd*t;float r=length(point-bodies[i].xyz)/bodies[i].w;if(t>0.&&t<closest&&r>1.3&&r<2.35){vec4 ring=texture2D(ringMap,vec2((r-1.3)/1.05,.5));if(ringReady<.5)ring=vec4(0.);float opacity=ring.a*.86;color=mix(color,ring.rgb*.85,opacity);alpha=max(alpha,opacity);}}
if(alpha<.99)color+=glow;gl_FragColor=vec4(color,alpha);
}`;
function makeAtlas(){if(window.COSMOS_BUILD?.preview&&window.makePreviewAtlas)return window.makePreviewAtlas();const c=document.createElement('canvas');c.width=2560;c.height=512;return c;}
class SpaceRenderer{
 constructor(canvas,stage){this.canvas=canvas;this.stage=stage;this.mode='solar';this.selected='earth';this.day=0;this.spin=0;this.rate=30;this.paused=false;this.yaw=.4;this.pitch=.78;this.zoom=1;this.fly=null;this.focusPos=[0,0,0];this.eclipse=false;this.eclipseKind='solar';this.eclipseView='overview';this.eclipsePhase=.5;this.eclipseAuto=false;this.shadowR=0;this.bodies=[];this.onSelect=null;this.realTextures=new Set();this.orbitCanvas=document.createElement('canvas');this.orbitCanvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';stage.insertBefore(this.orbitCanvas,canvas);this.orbitCtx=this.orbitCanvas.getContext('2d');this.gl=canvas.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:false,preserveDrawingBuffer:false});
 if(this.gl){try{this.setup();}catch(e){console.error(e);this.gl=null;}}if(!this.gl)document.getElementById('render-fallback').hidden=false;
 this.bind();this.last=0;this.running=true;requestAnimationFrame(t=>this.frame(t));
 }
 setup(){const g=this.gl;const compile=(type,src)=>{let s=g.createShader(type);g.shaderSource(s,src);g.compileShader(s);if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s));return s;};this.program=g.createProgram();g.attachShader(this.program,compile(g.VERTEX_SHADER,vertex));g.attachShader(this.program,compile(g.FRAGMENT_SHADER,fragment));g.linkProgram(this.program);if(!g.getProgramParameter(this.program,g.LINK_STATUS))throw Error(g.getProgramInfoLog(this.program));g.useProgram(this.program);const b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),g.STATIC_DRAW);let a=g.getAttribLocation(this.program,'p');g.enableVertexAttribArray(a);g.vertexAttribPointer(a,2,g.FLOAT,false,0,0);this.u={};for(const n of ['eye','forward','right','up','aspect','overview','count','bodies','texid','spin','tilt','atlas','detailTexture','cloudMap','nightMap','ringMap','detailId','cloudReady','nightReady','ringReady','preview','shadowR','useLightDir','castShadow','lightDir'])this.u[n]=g.getUniformLocation(this.program,n);this.atlas=makeAtlas();if(this.atlas.width>g.getParameter(g.MAX_TEXTURE_SIZE)){const small=document.createElement('canvas');small.width=1280;small.height=256;small.getContext('2d').drawImage(this.atlas,0,0,1280,256);this.atlas=small;}this.tileW=this.atlas.width/5;this.tileH=this.atlas.height/2;this.texture=g.createTexture();g.bindTexture(g.TEXTURE_2D,this.texture);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);this.uploadAtlas();this.images=new Map();this.extraReady={};this.detailId=-1;
 this.detailTexture=this.newTexture(1);this.extraTextures={cloudMap:this.newTexture(2),nightMap:this.newTexture(3),ringMap:this.newTexture(4)};
 g.uniform1i(this.u.atlas,0);g.uniform1i(this.u.detailTexture,1);g.uniform1i(this.u.cloudMap,2);g.uniform1i(this.u.nightMap,3);g.uniform1i(this.u.ringMap,4);g.uniform1f(this.u.preview,window.COSMOS_BUILD?.preview?1:0);this.loadTextures();}
 newTexture(unit){const g=this.gl,t=g.createTexture();g.activeTexture(g.TEXTURE0+unit);g.bindTexture(g.TEXTURE_2D,t);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,1,1,0,g.RGBA,g.UNSIGNED_BYTE,new Uint8Array([0,0,0,0]));return t;}
 uploadImage(unit,texture,im){const g=this.gl;g.activeTexture(g.TEXTURE0+unit);g.bindTexture(g.TEXTURE_2D,texture);g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,true);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,im);}
 bindTextures(){const g=this.gl;const id=COSMOS.planets.findIndex(p=>p.id===this.selected),im=this.images.get(this.selected);if(im&&this.detailId!==id){this.uploadImage(1,this.detailTexture,im);this.detailId=id;}g.uniform1f(this.u.detailId,(this.mode==='planet'||this.mode==='daynight'||(this.mode==='eclipse'&&this.selected==='earth'))&&im?this.detailId:-100);g.uniform1f(this.u.cloudReady,this.extraReady.cloudMap?1:0);g.uniform1f(this.u.nightReady,this.extraReady.nightMap?1:0);g.uniform1f(this.u.ringReady,this.extraReady.ringMap?1:0);[this.texture,this.detailTexture,this.extraTextures.cloudMap,this.extraTextures.nightMap,this.extraTextures.ringMap].forEach((t,i)=>{g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,t);});}

 uploadAtlas(){const g=this.gl;g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,this.texture);g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,true);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,this.atlas);}
 loadTextures(){
 const assets=window.COSMOS_ASSETS||{};
 COSMOS.planets.forEach((p,i)=>{if(!assets[p.texture])return;const im=new Image();im.onload=()=>{try{const c=this.atlas.getContext('2d');c.drawImage(im,i%5*this.tileW,Math.floor(i/5)*this.tileH,this.tileW,this.tileH);this.uploadAtlas();this.images.set(p.id,im);this.realTextures.add(p.id);}catch(e){console.error('Texture upload failed',p.id,e);}};im.src=assets[p.texture];});
 [['cloudMap','2k_earth_clouds.jpg',2],['nightMap','2k_earth_nightmap.jpg',3],['ringMap','2k_saturn_ring_alpha.png',4]].forEach(([key,name,unit])=>{if(!assets[name])return;const im=new Image();im.onload=()=>{try{this.uploadImage(unit,this.extraTextures[key],im);this.extraReady[key]=true;}catch(e){console.error('Texture upload failed',key,e);}};im.src=assets[name];});
 }
 bind(){let points=new Map(),last=null,start=null,moved=false,pinch=0;this.stage.addEventListener('pointerdown',e=>{if(this.mode==='hidden'||e.target.closest('button'))return;this.stage.setPointerCapture(e.pointerId);points.set(e.pointerId,[e.clientX,e.clientY]);last=[e.clientX,e.clientY];start=last;moved=false;if(points.size===2){moved=true;const p=[...points.values()];pinch=Math.max(1,Math.hypot(p[0][0]-p[1][0],p[0][1]-p[1][1]));}});this.stage.addEventListener('pointermove',e=>{if(!points.has(e.pointerId))return;points.set(e.pointerId,[e.clientX,e.clientY]);if(points.size===2){const p=[...points.values()],d=Math.max(1,Math.hypot(p[0][0]-p[1][0],p[0][1]-p[1][1]));this.zoomAt((p[0][0]+p[1][0])/2,(p[0][1]+p[1][1])/2,pinch/d);pinch=d;moved=true;}else if(last){const dx=e.clientX-last[0],dy=e.clientY-last[1];this.yaw-=dx*.008;this.pitch=clamp(this.pitch+dy*.006,-1.2,1.35);if(Math.hypot(e.clientX-start[0],e.clientY-start[1])>6)moved=true;last=[e.clientX,e.clientY];}});const end=e=>{if(points.has(e.pointerId)&&!moved&&this.onSelect){const r=this.stage.getBoundingClientRect();this.pick(e.clientX-r.left,e.clientY-r.top);}points.delete(e.pointerId);last=null;};this.stage.addEventListener('pointerup',end);this.stage.addEventListener('pointercancel',()=>{points.clear();last=null;});this.stage.addEventListener('wheel',e=>{e.preventDefault();this.zoomAt(e.clientX,e.clientY,Math.exp(e.deltaY*.001));},{passive:false});this.canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();this.running=false;document.getElementById('render-fallback').hidden=false;});this.canvas.addEventListener('webglcontextrestored',()=>location.reload());}
 minZoom(){return this.mode==='solar'?.065:this.mode==='moonSystem'?.08:this.mode==='eclipse'?.35:.48;}
 pointOnView(x,y){
  if(!this.eye||!this.forward)return null;
  const a=this.w/this.h,nx=x/this.w*2-1,ny=-(y/this.h*2-1);
  const dir=norm(add(this.forward,add(mul(this.right,nx*a*.55),mul(this.up,ny*.55))));
  let t=0;
  if(dir[1]<-1e-4)t=-this.eye[1]/dir[1];
  if(!(t>0)){
    const den=dot(dir,this.forward),dist=Math.hypot(...sub(this.eye,this.focusPos))||1;
    t=den>1e-4?dist/den:0;
  }
  return t>0&&isFinite(t)?add(this.eye,mul(dir,t)):null;
 }
 zoomAt(clientX,clientY,factor){
  const old=this.zoom,next=clamp(old*factor,this.minZoom(),2.3);
  if(next===old)return;
  if(this.mode==='solar'){
   const rect=this.stage.getBoundingClientRect(),p=this.pointOnView(clientX-rect.left,clientY-rect.top);
   if(p){const k=1-next/old,f=this.focusPos;this.focusPos=[clamp(f[0]+(p[0]-f[0])*k,-22,22),0,clamp(f[2]+(p[2]-f[2])*k,-22,22)];}
  }
  this.zoom=next;
 }
 setMode(mode,id){this.fly=null;this.focusPos=[0,0,0];this.eclipse=mode==='eclipse';this.stage.classList.remove('flying');if(this.canvas)this.canvas.style.filter='';if(this.orbitCanvas)this.orbitCanvas.style.filter='';this.mode=mode;this.selected=id||'earth';this.yaw=mode==='solar'?.4:mode==='eclipse'?.32:.3;this.pitch=mode==='solar'?.78:mode==='eclipse'?.62:.16;this.zoom=mode==='eclipse'?.92:1;if(mode==='daynight')this.spin=0;this.paused=false;this.orbitCanvas.style.display=mode==='hidden'?'none':'block';}
 setModeKeepCamera(mode,id){this.fly=null;this.mode=mode;this.selected=id||this.selected;this.focusPos=[0,0,0];if(mode==='planet')this.zoom=1;this.paused=false;this.eclipse=mode==='eclipse';this.stage.classList.remove('flying');if(this.canvas)this.canvas.style.filter='';if(this.orbitCanvas)this.orbitCanvas.style.filter='';this.orbitCanvas.style.display='block';}
 flyTo(mode,id){
  const reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(reduce||this.mode==='hidden'){this.setMode(mode,id);return;}
  const body=this.bodies.find(p=>p.id===id);
  const target=body?body.pos.slice():[0,0,0];
  const a=this.w/this.h,dia=Math.max(48,Math.min(.74*Math.min(this.w,this.h),this.h-50,this.w-36)),rad=id==='saturn'?2.35:1;
  const planetDist=rad*Math.hypot(1,this.h/(.55*dia)),solarDist=SOLAR_BASE(a);
  const endZoom=mode==='planet'?clamp(planetDist/solarDist,.03,.45):.065;
  const fly={mode,id,target,zoom:endZoom,from:{zoom:this.zoom,yaw:this.yaw,pitch:this.pitch,focus:this.focusPos.slice()},t0:performance.now(),dur:820};
  this.fly=fly;
  setTimeout(()=>{if(this.fly===fly){this.fly=null;this.setModeKeepCamera(mode,id);}else this.stage.classList.remove('flying');},fly.dur+150);
  this.stage.classList.add('flying');
  this.paused=false;
 }
 advanceFly(t){
  if(!this.fly)return;
  const f=this.fly,p=clamp((performance.now()-f.t0)/f.dur,0,1),e=p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2;
  this.zoom=f.from.zoom+(f.zoom-f.from.zoom)*e;
  this.yaw=f.from.yaw+((f.target[0]>=0?.62:-.62)-f.from.yaw)*e;
  this.pitch=f.from.pitch+(.28-f.from.pitch)*e;
  this.focusPos=f.target.map((v,i)=>f.from.focus[i]+(v-f.from.focus[i])*e);
  if(p>=1){const {mode,id}=f;this.setModeKeepCamera(mode,id);}
 }
 buildBodies(){if(this.mode==='solar'){const sp=TAU/90,bodies=COSMOS.planets.slice(0,9).map((p,i)=>{const a=i*.92+this.day/Math.max(1,p.period)*TAU,R=SOLAR_ORBIT[p.id]||p.orbit;return{id:p.id,pos:[Math.cos(a)*R,Math.sin(a)*R*Math.sin(i===1?.12:.025),Math.sin(a)*R],r:SOLAR_SIZE[p.id]||p.radius,tex:i,spin:((this.day*sp*(SOLAR_SPIN[p.id]||0))%TAU),tilt:i===7?1.707:i===6?.466:i===3?.409:0};});const earth=bodies[3],ma=this.day/27.3*TAU;bodies.push({id:'moon',pos:[earth.pos[0]+Math.cos(ma)*MOON_ORBIT,earth.pos[1]+Math.sin(ma)*MOON_ORBIT*MOON_TILT,earth.pos[2]+Math.sin(ma)*MOON_ORBIT],r:MOON_RADIUS,tex:9,spin:-(ma%TAU)/TAU-.5,tilt:0});this.bodies=bodies;}else if(this.mode==='moonSystem'){const a=this.day/27.3*TAU;this.bodies=[{id:'earth',pos:[0,0,0],r:1,tex:3,spin:this.day,tilt:.409},{id:'moon',pos:[Math.cos(a)*MOON_SYS_ORBIT,Math.sin(a)*MOON_SYS_FLAT,Math.sin(a)*MOON_SYS_ORBIT],r:.273,tex:9,spin:-((a%TAU)/TAU)-.5,tilt:0}];}else if(this.mode==='eclipse'){
  const ph=clamp(this.eclipsePhase,0,1),solar=this.eclipseKind==='solar',lateral=(.5-ph)*(solar?1.45:2.15),lift=1.2+.38*clamp(this.zoom,.35,1.4);
  const solarY=this.eclipseView==='earthTop'?lift*(1-1.8/6.4):.12;
  this.bodies=[
   {id:'sun',pos:[-6.4,0,0],r:1.25,tex:0,spin:0,tilt:0},
   {id:'earth',pos:[0,0,0],r:1,tex:3,spin:this.spin*.02,tilt:.409},
   {id:'moon',pos:solar?[-1.8,solarY,lateral*.75]:[2.35,.08,lateral],r:solar?.34:.32,tex:9,spin:solar?0:-.5,tilt:0}
  ];
  this.shadowR=solar?0:.62;
 }else{const i=COSMOS.planets.findIndex(p=>p.id===this.selected);this.bodies=[{id:this.selected,pos:[0,0,0],r:1,tex:Math.max(i,0),spin:this.selected==='moon'?-.2:this.spin*.02,tilt:i===7?1.707:i===6?.466:i===3?.409:0}];}}
 camera(){
 const a=this.w/this.h;
 if(this.mode==='eclipse'){
  if(this.eclipseView==='earthTop'){
   const lift=1.2+.38*clamp(this.zoom,.35,1.4);
   this.eye=[this.yaw*.12,lift,(this.pitch-.62)*.35];
   const tx=this.eclipseKind==='solar'?-1.8:2.35;
   const ty=(this.eclipseKind==='solar'?lift*(1-1.8/6.4)-.5:.08)-(this.h<500?.48:0);
   const mb=this.bodies.find(b=>b.id==='moon'),tz=mb?mb.pos[2]*.58:0;
   this.forward=norm(sub([tx,ty,tz],this.eye));
  }else{
   const focus=[-1.6,0,0],base=Math.max(8.4,6.8/a),r=base*this.zoom;
   const off=[r*Math.sin(this.yaw)*Math.cos(this.pitch),r*Math.sin(this.pitch),r*Math.cos(this.yaw)*Math.cos(this.pitch)];
   this.eye=add(focus,off);this.forward=norm(mul(off,-1));
  }
  this.right=norm(cross(this.forward,[0,1,0]));this.up=norm(cross(this.right,this.forward));return;
 }
 // Fit the full disc, including Saturn's outer ring, without clipping on tall screens.
 const diameter=Math.max(48,Math.min(.74*Math.min(this.w,this.h),this.h-50,this.w-36));
 const radius=this.selected==='saturn'?2.35:1;
 const distance=radius*Math.hypot(1,this.h/(.55*diameter));
 const base=this.mode==='solar'?SOLAR_BASE(a):this.mode==='moonSystem'?Math.max(11,10/a):distance;
 let focus=this.focusPos;
 if(!this.fly&&this.zoom<1&&this.mode==='moonSystem'){const b=this.bodies.find(p=>p.id===this.selected);if(b)focus=mul(b.pos,clamp((1-this.zoom)/.98,0,1));}
 const sel=this.bodies.find(p=>p.id===this.selected),minR=sel?sel.r*1.55:.2;
 const r=Math.max(minR,base*this.zoom);
 const off=[r*Math.sin(this.yaw)*Math.cos(this.pitch),r*Math.sin(this.pitch),r*Math.cos(this.yaw)*Math.cos(this.pitch)];
 this.eye=add(focus,off);this.forward=norm(mul(off,-1));this.right=norm(cross(this.forward,[0,1,0]));this.up=norm(cross(this.right,this.forward));}
 project(pos){const p=sub(pos,this.eye),z=dot(p,this.forward);return{x:this.w/2+dot(p,this.right)/z/.55*this.h/2,y:this.h/2-dot(p,this.up)/z/.55*this.h/2,z};}
 pick(x,y){if(this.mode==='hidden'||this.mode==='eclipse')return;let nearest=null,best=1;for(const b of this.bodies){const p=this.project(b.pos);if(p.z<=0)continue;const d=Math.hypot(x-p.x,y-p.y),size=b.r/p.z/.55*this.h/2,hit=Math.max(size+10,b.id==='moon'?14:24);if(d<hit&&d/hit<best){nearest=b;best=d/hit;}}if(nearest)this.onSelect(nearest.id);}
 drawOrbits(){
  const c=this.orbitCtx;c.clearRect(0,0,this.w,this.h);
  if(this.mode==='eclipse'){
   if(this.eclipseView==='earthTop')return;
   const a=this.project([-6.4,0,0]),b=this.project(this.eclipseKind==='solar'?[0,0,0]:[2.35,0,0]);
   c.save();c.setLineDash([6,6]);c.strokeStyle='rgba(255,206,126,.46)';c.lineWidth=1;c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke();c.restore();return;
  }
  if(this.mode!=='solar'&&this.mode!=='moonSystem')return;
  const occ=this.bodies.map(b=>{const p=this.project(b.pos);return{x:p.x,y:p.y,z:p.z,r:b.r/p.z/.55*this.h/2};});
  const ring=(pt,selected)=>{c.beginPath();let pen=false;for(let i=0;i<=128;i++){const a=i/128*TAU,q=this.project(pt(a));if(occ.some(o=>q.z>o.z+.02&&Math.hypot(q.x-o.x,q.y-o.y)<o.r+1)){pen=true;continue;}if(!i||pen){c.moveTo(q.x,q.y);pen=false;}else c.lineTo(q.x,q.y);}c.strokeStyle=selected?'rgba(147,199,246,.5)':'rgba(130,163,202,.2)';c.lineWidth=selected?1:.7;c.stroke();};
  if(this.mode==='solar'){
   for(const p of COSMOS.planets.slice(1,9)){const R=SOLAR_ORBIT[p.id]||p.orbit;ring(a=>[Math.cos(a)*R,0,Math.sin(a)*R],p.id===this.selected);}
   const earth=this.bodies.find(b=>b.id==='earth');
   if(earth){const e=earth.pos;ring(a=>[e[0]+Math.cos(a)*MOON_ORBIT,e[1]+Math.sin(a)*MOON_ORBIT*MOON_TILT,e[2]+Math.sin(a)*MOON_ORBIT],this.selected==='moon');}
  }else{
   ring(a=>[Math.cos(a)*MOON_SYS_ORBIT,Math.sin(a)*MOON_SYS_FLAT,Math.sin(a)*MOON_SYS_ORBIT],this.selected==='moon');
  }
 }
 frame(t){requestAnimationFrame(v=>this.frame(v));const dt=Math.min(.05,(t-this.last)/1000||0);if(t-this.last<31)return;this.last=t;if(!this.running||document.hidden||this.mode==='hidden')return;if(!this.paused){this.day+=dt*(this.mode==='moonSystem'?2:this.rate);this.spin+=dt;}
 this.advanceFly(t);
 const rect=this.stage.getBoundingClientRect();this.w=Math.max(1,rect.width);this.h=Math.max(1,rect.height);const dpr=Math.min(window.devicePixelRatio||1,1.75);if(this.canvas.width!==Math.round(this.w*dpr)||this.canvas.height!==Math.round(this.h*dpr)){this.canvas.width=Math.round(this.w*dpr);this.canvas.height=Math.round(this.h*dpr);this.orbitCanvas.width=Math.round(this.w*dpr);this.orbitCanvas.height=Math.round(this.h*dpr);this.orbitCtx.setTransform(dpr,0,0,dpr,0,0);}
 this.buildBodies();this.camera();this.drawOrbits();if(this.gl){const g=this.gl;g.viewport(0,0,this.canvas.width,this.canvas.height);g.useProgram(this.program);this.bindTextures();g.uniform3fv(this.u.eye,this.eye);g.uniform3fv(this.u.forward,this.forward);g.uniform3fv(this.u.right,this.right);g.uniform3fv(this.u.up,this.up);g.uniform1f(this.u.aspect,this.w/this.h);g.uniform1f(this.u.overview,this.mode==='solar'?1:0);g.uniform1i(this.u.count,this.bodies.length);let b=new Float32Array(40),idx=new Float32Array(10),sp=new Float32Array(10),ti=new Float32Array(10);this.bodies.forEach((p,i)=>{b.set([...p.pos,p.r],i*4);idx[i]=p.tex;sp[i]=p.spin;ti[i]=p.tilt;});g.uniform4fv(this.u.bodies,b);g.uniform1fv(this.u.texid,idx);g.uniform1fv(this.u.spin,sp);g.uniform1fv(this.u.tilt,ti);g.uniform1f(this.u.shadowR,this.mode==='eclipse'?this.shadowR:0);g.uniform1f(this.u.useLightDir,this.mode==='eclipse'?1:0);g.uniform3fv(this.u.lightDir,[-1,0,0]);g.uniform1f(this.u.castShadow,this.mode==='solar'?1:0);g.drawArrays(g.TRIANGLES,0,6);}if(this.onFrame)this.onFrame(this);}
}
window.SpaceRenderer=SpaceRenderer;window.CosmosMath={add,sub,mul,dot,cross,norm,rand,clamp};
})();

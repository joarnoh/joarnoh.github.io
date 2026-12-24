/* spel.js: open zee, surfen, kitesurfen, camera, jury, beeldnabewerking en menu. */
{
const $=i=>document.getElementById(i),G=Golf,U=Zee.U,Wz=Zee.W,V3=THREE.Vector3,cl=(x,a,b)=>Math.min(b,Math.max(a,x)),mix=G.mix,ss=G.ss,rnd=(a,b)=>a+(b-a)*Math.random(),PI=Math.PI;
const TEST=window.TESTMODUS,reduce=matchMedia('(prefers-reduced-motion:reduce)').matches,phone=matchMedia('(pointer:coarse)').matches;
/* ---------- keuzes ---------- */
const lees=k=>{try{return JSON.parse(localStorage.getItem(k)||'{}')}catch(e){return{}}};
/* surfspots: elk een eigen golf, rif, water en kust. vr = hoe ver de lip gooit, hol = hoe hol het vlak is */
const SPOTS=[
 {naam:'Palmbaai',kort:'2 m, zacht',tekst:'Ronde golven voor je eerste ritten',H:2.2,rif:.76,mak:1,vr:.46,hol:.45,ster:1,kust:0,rots:.4,boot:3,diep:[1,1.05,1],scat:[1,1.08,1]},
 {naam:'Koraalpunt',kort:'3 m, snel',tekst:'Snelle golf met een echte tube',H:3.2,rif:.88,mak:.9,vr:.84,hol:1,ster:2,kust:1500,rots:.6,boot:4,diep:[1,1.1,1],scat:[.8,1.12,1.02]},
 {naam:'De Kaap',kort:'4 m, lang',tekst:'Lange muur voor je beste bochten',H:4,rif:.84,mak:.78,vr:.78,hol:.92,ster:3,kust:2900,rots:1,boot:2,diep:[1,.95,1.05],scat:[1,.94,1]},
 {naam:'Glasrif',kort:'4,5 m, hol',tekst:'De holste tube van allemaal',H:4.6,rif:.95,mak:.66,vr:1.04,hol:1.08,ster:4,kust:4100,rots:.5,boot:5,diep:[.9,1.2,1.05],scat:[.7,1.2,1.12]},
 {naam:'Titaan',kort:'8 m, big wave',tekst:'Een berg van water. Alleen voor durvers',H:8,rif:.90,mak:.45,vr:.80,hol:.95,ster:5,kust:5200,rots:1,boot:2,diep:[1.1,.82,.95],scat:[1,.80,.88]}];
const OPDR=[
 {s:0,t:'Rij twee golven uit zonder te vallen',f:(r,c)=>r.uit&&++c.n>=2},{s:0,t:'Haal een golf met een 4,0 of hoger',f:r=>r.sc>=4},
 {s:1,t:'Blijf 1,5 seconde in de tube',f:r=>r.tube>=1.5},{s:1,t:'Doe een snap en een cutback op één golf',f:r=>r.tr.Snap&&r.tr.Cutback},
 {s:2,t:'Maak een combo van vier manoeuvres',f:r=>r.combo>=4},{s:3,t:'Blijf 3 seconden in de tube en kom eruit',f:r=>r.tube>=3&&r.uit},
 {s:3,t:'Land een aerial met een halve draai of meer',f:r=>r.draai>=180},{s:4,t:'Haal een 7,0 op Titaan',f:r=>r.sc>=7}];
const OEF=[['Bottom turn','Duik naar beneden en stuur onderin hard de golf op'],['Top turn','Ga hoog op het vlak en stuur rustig terug naar beneden'],['Snap','Stuur bovenaan hard en scherp om'],['Cutback','Stuur bovenaan door tot je terug naar het schuim kijkt'],['Re-entry','Raak vlak voor het schuim de lip en duik weer omlaag'],['Floater','Hou links vast en glij over het dak van de brekende lip'],['Aerial','Maak vaart, ga omhoog en spring bovenaan'],['Tube','Rem af en laat de lip over je heen vallen']];
const K=Object.assign({sport:'surf',modus:'vrij',spot:1,tijd:'middag',wie:0,plank:0,vol:80,beeld:'auto',cam:0,sturen:'knoppen'},lees('surf.keuze'));if(!SPOTS[K.spot])K.spot=1;if(!['auto','laag','middel','hoog'].includes(K.beeld))K.beeld='auto';if(K.cam>3)K.cam=0;
const MODI={surf:[['vrij','Vrij surfen'],['carriere','Carrière'],['heat','Wedstrijd'],['big','Big wave'],['oefen','Oefenen'],['eind','3 levens']],kite:[['vrij','Vrij kiten'],['heat','Wedstrijd'],['eind','3 levens']]};if(!MODI[K.sport].some(m=>m[0]===K.modus))K.modus='vrij';
const best=lees('surf.best'),car=Object.assign({n:0},lees('surf.carriere')),geleerd=lees('surf.geleerd');const zetop=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};const bewaar=()=>{zetop('surf.keuze',K);zetop('surf.best',best);zetop('surf.carriere',car);zetop('surf.geleerd',geleerd)};
/* ---------- renderer ---------- */
let r;try{r=new THREE.WebGLRenderer({canvas:$('cv'),antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:!!TEST})}catch(e){$('laad').hidden=true;$('fout').hidden=false;throw e}
r.debug.onShaderError=(gl,p,v,f)=>console.error('SHADER',gl.getShaderInfoLog(v),gl.getShaderInfoLog(f));
/* kwaliteit: 0 laag, 1 middel, 2 hoog. Automatisch kiezen op basis van toestel en videokaart */
const kw=(()=>{if(K.beeld!=='auto')return{laag:0,middel:1,hoog:2}[K.beeld];let gpu='';try{const gl=r.getContext(),x=gl.getExtension('WEBGL_debug_renderer_info');gpu=x?String(gl.getParameter(x.UNMASKED_RENDERER_WEBGL)):''}catch(e){}const mem=navigator.deviceMemory||(phone?4:8),cpu=navigator.hardwareConcurrency||4;
  if(/swiftshader|llvmpipe|software/i.test(gpu))return TEST?2:0;if(phone){if(/Mali-(G[3-5]\d|T)|Adreno \(TM\) [3-5]\d\d|PowerVR/i.test(gpu)||mem<=3||cpu<=4&&!/Apple/i.test(gpu))return 0;return 1}return /Intel.*(HD|UHD)|Mali|Adreno/i.test(gpu)||mem<=4?1:2})();const lo=kw===0;Surfer.lo=lo;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(64,1,.08,12000);let schaal=1,W=2,HH=2,rt,b1,b2;
Lucht.textures(r,kw<2);const zee=Zee.make(kw);scene.add(zee);Zee.initTrail(r);Surfer.shadowInit();
const skyM=Lucht.mat(`precision highp float;precision highp sampler2D;in vec2 u;out vec4 o;uniform mat4 iv;uniform vec3 sun,sunC;uniform sampler2D foamT;${Lucht.GLSL}void main(){vec4 p=iv*vec4(u*2.-1.,1.,1.);vec3 d=normalize(p.xyz);
 // fijne structuur in de wolkranden, zodat ze scherp blijven
 vec2 q=vec2(atan(d.z,d.x)*3.2,d.y*7.);float n=texture(foamT,q*.55).g-.45,n2=texture(foamT,q*1.7+.3).g-.45,n3=texture(foamT,q*4.6).g-.45;float am=smoothstep(.03,.2,d.y);
 vec3 dd=normalize(d+vec3(n*.010+n2*.006,n2*.008+n3*.004,n*.007-n3*.004)*am);vec3 c=sky(dd,0.);float m=dot(d,sun);c+=sunC*(9.*smoothstep(.99985,.99997,m)*smoothstep(1.2,3.,c.g)+.05*pow(max(m,0.),350.))*smoothstep(-.01,.02,d.y);o=vec4(c,1.);}`,{skyT:U.skyT,sun:U.sun,sunC:U.sunC,foamT:U.foamT,iv:{value:new THREE.Matrix4()}});
const skyQ=new THREE.Mesh(new THREE.PlaneGeometry(2,2),skyM);skyQ.frustumCulled=false;skyQ.renderOrder=-10;scene.add(skyQ);
Decor.aniso=Math.min([2,6,12][kw],r.capabilities.getMaxAnisotropy());const land=Decor.initLand(kw);scene.add(land);scene.add(Decor.initExtra(lo));scene.add(Decor.initGulls());scene.add(Decor.initSpray([1500,3000,5200][kw]));
/* boei bij de plek waar je op golven wacht */
const boei=new THREE.Group();{const vs='out vec3 vW,vN;out vec3 vL;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vL=position;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}',fs='in vec3 vW,vN,vL;void main(){vec3 vd=normalize(vW-cameraPosition);vec3 a=mix(vec3(.80,.16,.02),vec3(.75),ssm(.30,.31,abs(vL.y-.55)<.12?1.:0.));o=vec4(lit(a,normalize(vN),vd,vW,.32,.045,1.,.2),1.);}';
  const pts=[[0,-.5],[.42,-.45],[.58,-.2],[.60,.05],[.50,.32],[.24,.55],[.14,.95],[.14,1.25],[0,1.32]].map(p=>new THREE.Vector2(...p));const m=new THREE.Mesh(new THREE.LatheGeometry(pts,28),Surfer.shade(vs,fs,{},{side:THREE.DoubleSide}));m.frustumCulled=false;boei.add(m)}scene.add(boei);
/* nabewerking: gloed, onder water, druppels, kleur en verscherping */
const ACES=`vec3 ac(vec3 v){v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v;vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.4329510)+.238081;return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.);}`;
const v2=()=>({value:new THREE.Vector2()});
const brM=Lucht.mat(`precision highp float;precision highp sampler2D;in vec2 u;out vec4 o;uniform sampler2D T;uniform vec2 px;void main(){vec3 c=vec3(0);for(int i=0;i<4;i++){vec3 s=min(texture(T,u+px*(vec2(i&1,i>>1)*2.-1.)).rgb,vec3(12.));float l=max(s.r,max(s.g,s.b));c+=s*max(0.,l-1.5)/max(l,.001);}o=vec4(c*.25,1.);}`,{T:{value:null},px:v2()});
const blM=Lucht.mat(`precision highp float;precision highp sampler2D;in vec2 u;out vec4 o;uniform sampler2D T;uniform vec2 px;void main(){vec3 c=texture(T,u).rgb*.18;float w[6]=float[6](.155,.115,.075,.040,.018,.008);for(int i=0;i<6;i++){vec2 d=px*(float(i)*1.8+1.);c+=(texture(T,u+d).rgb+texture(T,u-d).rgb)*w[i];}o=vec4(c,1.);}`,{T:{value:null},px:v2()});
const poM=Lucht.mat(`precision highp float;precision highp sampler2D;in vec2 u;out vec4 o;uniform sampler2D T,B,foamT;uniform vec2 px;uniform float ex,lens,onder,t,asp,wit,sch;uniform vec3 deep,scat,amb;${ACES}
float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec3 drops(vec2 p,float n,float am){vec2 g=p*n;g.y+=t*.05*n*.1;vec2 i=floor(g),f=fract(g)-.5;float r=h1(i);vec2 c=(vec2(h1(i+3.1),h1(i+7.7))-.5)*.6;float s=(.10+.26*h1(i+1.7))*step(1.-am,r);vec2 d=f-c;d.y*=.86;float l=length(d);float k=smoothstep(s,s*.55,l)*step(.001,s);return vec3(d/max(s,.001)*k,k);}
vec3 tm(vec2 q){return pow(ac(texture(T,q).rgb*ex),vec3(1./2.2));}
void main(){vec2 p=vec2(u.x*asp,u.y);vec2 uv=u;float k=0.;if(lens>.01){vec3 a=drops(p,9.,lens*.26),b=drops(p+3.,19.,lens*.40),c=drops(p+9.,38.,lens*.45);uv-=a.xy*.05+b.xy*.024+c.xy*.010;k=max(a.z,max(b.z,c.z));}
 if(onder>.01)uv+=vec2(sin(u.y*13.+t*4.),cos(u.x*11.+t*3.4))*.012*onder;uv=clamp(uv,.001,.999);
 vec3 h=texture(T,uv).rgb+texture(B,uv).rgb*.34;h*=1.+k*.10;
 if(onder>.01){float n=texture(foamT,p*.35+vec2(t*.10,-t*.22)).g,n2=texture(foamT,p*.9+vec2(-t*.21,-t*.45)+n*.3).g,bb=texture(foamT,p*1.4+vec2(n*.2,-t*.6)).b;float ry=pow(max(0.,texture(foamT,vec2((u.x-.5)*.45/(1.6-u.y)+t*.02,.3)).g),2.);
  vec3 w=mix(deep*amb*1.6,scat*(amb*.55)+deep,smoothstep(-.1,1.1,u.y+n*.4))+scat*ry*u.y*.9;w=mix(w,amb*.9,smoothstep(.45,.95,n*.6+n2*.6-abs(u.y-.55)*.5)*.75);w+=amb*bb*.10*n2;h=mix(h,w,onder);}
 vec3 c=pow(ac(h*ex),vec3(1./2.2));
 // contrastafhankelijke verscherping
 if(onder<.5&&k<.5){vec3 a=tm(uv+vec2(0.,px.y)),b=tm(uv-vec2(0.,px.y)),d=tm(uv+vec2(px.x,0.)),e=tm(uv-vec2(px.x,0.));vec3 mn=min(c,min(min(a,b),min(d,e))),mx=max(c,max(max(a,b),max(d,e)));vec3 w=sqrt(clamp(min(mn,1.-mx)/max(mx,.001),0.,1.))*-sch;c=clamp((c+(a+b+d+e)*w)/(1.+4.*w),0.,1.);}
 c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.07);c=mix(c,c*c*(3.-2.*c),.16);
 vec2 q=u-.5;c*=1.-dot(q,q)*.30;c=mix(c,vec3(.93,.97,1.),wit);c+=(h1(gl_FragCoord.xy+fract(t)*91.)-.5)*.008;o=vec4(c,1.);}`,{T:{value:null},B:{value:null},foamT:U.foamT,px:v2(),ex:{value:1},lens:{value:0},onder:{value:0},t:U.t,asp:{value:1},wit:{value:0},sch:{value:.09},deep:U.deep,scat:U.scat,amb:U.amb});
function maat(){const w=innerWidth,h=innerHeight,dpr=Math.min(devicePixelRatio||1,phone?2.25:2);let s=dpr*schaal;const mx=[1.1e6,2.2e6,5.4e6][kw];if(w*h*s*s>mx)s=Math.sqrt(mx/(w*h));if(TEST&&TEST.s)s=TEST.s;W=Math.max(2,Math.round(w*s));HH=Math.max(2,Math.round(h*s));r.setPixelRatio(1);r.setSize(W,HH,false);
  for(const x of[rt,b1,b2])x&&x.dispose();const o={type:THREE.HalfFloatType,format:THREE.RGBAFormat};rt=new THREE.WebGLRenderTarget(W,HH,Object.assign({samples:kw?4:2},o));const q=d=>new THREE.WebGLRenderTarget(Math.max(2,W/d|0),Math.max(2,HH/d|0),Object.assign({depthBuffer:false},o));b1=q(4);b2=q(4);cam.aspect=w/h;poM.uniforms.asp.value=w/h;poM.uniforms.px.value.set(1/W,1/HH)}
addEventListener('resize',maat);maat();
/* ---------- surfer, plank en kite ---------- */
const rider=new THREE.Group();scene.add(rider);const bord=Surfer.board(),twin=Surfer.twintip(),kite=Surfer.kiteMaak();rider.add(bord,twin);scene.add(kite.groep,kite.lines,kite.bar);let rig=null;const rigs={};
const LOOK=[{vrouw:0,skin:[.60,.37,.25],hair:[.16,.09,.04],c2:[.018,.15,.20]},{vrouw:1,skin:[.62,.40,.28],hair:[.34,.20,.08],c2:[.34,.045,.05]}];
const kiesWie=()=>{if(rig)rider.remove(rig.root);rig=rigs[K.wie]||(rigs[K.wie]=Surfer.make(LOOK[K.wie]));rider.add(rig.root)};
const PLANK=[['Zonnestraal',0,[.70,.10,.05],[.85,.38,.04],[.03,.22,.30]],['Retro',1,[.80,.42,.06],[.62,.10,.05],[.04,.24,.30]],['Golfcirkel',2,[.62,.09,.07],[.85,.45,.05],[.03,.25,.33]],['Koraal',3,[.85,.42,.06],[.75,.07,.06],[.80,.78,.72]]];
const kiesPlank=()=>{const p=PLANK[K.plank];bord.userData.un.des.value=p[1];for(const u of[bord.userData.un,twin.userData.un,kite.un]){u.b1.value.set(...p[2]);u.b2.value.set(...p[3]);u.b3.value.set(...p[4])}};
kiesWie();kiesPlank();
/* ---------- toestand ---------- */
let trD=0;const S={fase:'menu',ai:true,t:20,H:4,S:6,pauze:false},p={},C={vrij:{a:2.4,e:.22,d:6.5},pos:new V3(),kijk:new V3(),fov:64,b:0,init:false,ox:0,oy:0};
const o1={},o2={},o3={},o4={},q0={},q1={};
const isKite=()=>S.sport==='kite';
const Uf=y=>p.sS*Math.sqrt(Math.max(.14,G.C*G.C-2*Math.max(0,y)));
const LU=()=>Zee.xbz(0)+1.5*S.H+4; // x van de boei
const wind=new V3(.985,0,.17).normalize();
function kleuren(){const T=Lucht.TIJD[S.tijd||K.tijd],g=S.g||SPOTS[K.spot];U.deep.value.set(T.deep[0]*g.diep[0],T.deep[1]*g.diep[1],T.deep[2]*g.diep[2]);U.scat.value.set(T.scat[0]*g.scat[0],T.scat[1]*g.scat[1],T.scat[2]*g.scat[2])}
function zetZee(g){const nw=S.g!==g;S.H=g.H;S.S=Math.sqrt(9.81*g.H);S.g=g;if(S.vr!==g.vr||S.hol!==g.hol){Zee.vorm(g.vr,g.hol);S.vr=g.vr;S.hol=g.hol}Zee.zet(g.H,g.rif);land.position.set(-600,0,Wz.Zs-246);Decor.kust(g.kust);
  // begin met een golf die nog even onderweg is
  if(nw||S.t>4000){const c=Wz.c,L=Wz.L;S.t=20;const f=((c*S.t+L*.42)%L)/c;S.t+=L*7/c-f;U.t.value=S.t}kleuren();Decor.zetSpot({rots:g.rots,boten:g.boot},LU())}
async function zetTijd(n,stap){const T=Lucht.TIJD[n];await Lucht.bake(r,n,stap);U.sun.value.copy(T.sun);U.sunC.value.set(...T.sunCol);U.amb.value.set(...T.amb);U.haze.value=T.haze*.8;U.skyT.value=Lucht.sky;U.rip.value=Lucht.rip;U.foamT.value=Lucht.foam;Surfer.U.tubeC.value.set(T.scat[0]*.8+T.deep[0],T.scat[1]*.75,T.scat[2]*.75).multiply(new V3(...T.amb)).multiplyScalar(1.25);poM.uniforms.ex.value=T.expo;S.tijd=n;Decor.licht(n);kleuren()}
const basis=()=>Object.assign(p,{air:null,psi:-.75,psiR:0,tube:0,tubeT:0,tubeP:0,punten:0,trucs:0,tel:{},draai:0,draaiDir:0,draaiTop:0,draaiV:0,crouch:.6,lean:0,tw:.2,steer:0,pomp:0,stal:0,grab:0,ruw:0,spring:0,val:0,pop:0,vmax:0,lens:0,schud:0,duik:0,spoel:0,ph:0,act:0,rust:0,vx:0,vy:0,vz:0,y:0,laad:0,rt:0,uit:0,missT:0,kr:0,bal:1,fl:null,combo:0,comboT:0,comboMax:0,rit:null,auto:0,anB:0,anS:0,anC:0,anR:0,anF:0,wissel:0});
/* starten: peddelend in de zee, op een golf (voor het menu) of kitend */
const spotNu=()=>K.modus==='big'&&K.sport==='surf'?4:K.modus==='carriere'&&K.sport==='surf'?OPDR[Math.min(S.opdr===undefined?car.n:S.opdr,OPDR.length-1)].s:K.spot;
function spawn(ai){trD=60;S.ai=!!ai;S.sport=ai&&S.fase==='menu'?K.sport:ai?S.sport||K.sport:K.sport;zetZee(SPOTS[spotNu()]);basis();S.buf=[];C.init=false;S.sn=spotNu();const kt=isKite();bord.visible=!kt;twin.visible=kt;kite.groep.visible=kite.lines.visible=kite.bar.visible=kt;boei.visible=!kt&&!ai;rig.un.har.value=kt?1:0;
  if(kt){const kz=Wz.Zs*.55;Object.assign(p,{st:'kite',x:Zee.xbz(kz)+rnd(18,34),z:kz,a:-PI/2+.05,V:8,el:.75,az:1.05,kd:null,lus:0});p.y=Zee.hy(p.x,p.z)}
  else if(ai){aiGolf()}
  else{Object.assign(p,{st:'peddel',x:LU()+9*S.H*.6+14,z:40,a:-PI*.70,V:1.2})}}
function aiGolf(){let i=Zee.nr(-30);if(Zee.hg(i)<S.H*.75)i+=Zee.hg(i-1)>Zee.hg(i+1)?-1:1;p.i=i;p.H=Zee.hg(i);p.sS=Math.sqrt(9.81*p.H);p.x=Zee.xbz(Zee.top(i))+2.2*p.H;p.f=.7;p.V=1.45*p.sS;p.psi=-.7;p.st='rijd';p.t=2;C.init=false}
/* ---------- invoer ---------- */
const inp={x:0,y:0},key={},tch={id:null,x0:0,y0:0,x:0,y:0};
const KM={ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r',ArrowUp:'u',KeyW:'u',ArrowDown:'d',KeyS:'d',Space:'j',KeyE:'e',KeyQ:'q',ShiftLeft:'u'};
const druk=k=>{key[k]=true;if(k==='j')p.spring=.55};
addEventListener('keydown',e=>{if(e.target.type==='range'&&/Arrow/.test(e.code))return;const k=KM[e.code];if(k&&S.fase==='spel'&&!S.pauze){if(!e.repeat)druk(k);e.preventDefault()}if(S.fase!=='spel')return;if(e.code==='KeyC')wisselCam();if(!S.rep&&(e.code==='KeyP'||e.code==='Escape'))pauze(!S.pauze);if(e.code==='KeyF')volscherm();if(e.code==='KeyJ'&&!$('lift').hidden)lift();if(e.code==='KeyR'&&!S.rep)herhaal();else if(S.rep&&/Escape|KeyR|Space/.test(e.code))repStop()});
addEventListener('keyup',e=>{const k=KM[e.code];if(k)key[k]=false});const stopAl=()=>{for(const k in key)key[k]=false;if(S.fase==='spel'&&!S.pauze&&!TEST)pauze(true)};addEventListener('blur',stopAl);document.addEventListener('visibilitychange',()=>{if(document.hidden)stopAl()});
const cv=$('cv'),stk=$('stick'),sleep=new Map();
cv.addEventListener('pointermove',e=>{const q=sleep.get(e.pointerId);if(!q)return;const v=C.vrij;if(sleep.size===2){const o=[...sleep].find(([k])=>k!==e.pointerId)[1],a=Math.hypot(q[0]-o[0],q[1]-o[1]),b=Math.hypot(e.clientX-o[0],e.clientY-o[1]);v.d=cl(v.d*a/Math.max(b,20),2.2,30)}else{v.a+=(e.clientX-q[0])*.0065;v.e=cl(v.e+(e.clientY-q[1])*.0045,-.05,1.35)}q[0]=e.clientX;q[1]=e.clientY});
for(const n of['pointerup','pointercancel'])cv.addEventListener(n,e=>sleep.delete(e.pointerId));cv.addEventListener('wheel',e=>{if(K.cam===3||S.rep){C.vrij.d=cl(C.vrij.d*Math.exp(e.deltaY*.001),2.2,30);e.preventDefault()}},{passive:false});
document.addEventListener('touchmove',e=>{if(S.fase==='spel'&&!S.pauze)e.preventDefault()},{passive:false});document.addEventListener('gesturestart',e=>e.preventDefault());document.addEventListener('dblclick',e=>e.preventDefault());cv.addEventListener('pointerdown',e=>{if(S.fase!=='spel'||S.pauze)return;if(K.cam===3&&(e.pointerType==='mouse'||K.sturen==='knoppen')||S.rep){sleep.set(e.pointerId,[e.clientX,e.clientY]);try{cv.setPointerCapture(e.pointerId)}catch(x){}return}if(tch.id!==null||e.pointerType==='mouse'||K.sturen==='knoppen')return;tch.id=e.pointerId;tch.x0=tch.x=e.clientX;tch.y0=tch.y=e.clientY;try{cv.setPointerCapture(e.pointerId)}catch(x){}stk.hidden=false;stk.style.transform=`translate(${e.clientX}px,${e.clientY}px)`;stk.firstElementChild.style.transform=''});
cv.addEventListener('pointermove',e=>{if(e.pointerId!==tch.id)return;tch.x=e.clientX;tch.y=e.clientY;const dx=tch.x-tch.x0,dy=tch.y-tch.y0,l=Math.hypot(dx,dy);if(l>62){tch.x0+=dx*(1-62/l);tch.y0+=dy*(1-62/l);stk.style.transform=`translate(${tch.x0}px,${tch.y0}px)`}stk.firstElementChild.style.transform=`translate(${tch.x-tch.x0}px,${tch.y-tch.y0}px)`});
const los=e=>{if(e.pointerId===tch.id){tch.id=null;stk.hidden=true}};cv.addEventListener('pointerup',los);cv.addEventListener('pointercancel',los);cv.addEventListener('contextmenu',e=>e.preventDefault());
/* knoppen: elke vinger telt, en je mag van knop naar knop glijden */
{const vast=new Map(),kn=[...document.querySelectorAll('[data-t]')];const zoek=(x,y)=>{let b=null,m=26;for(const k of kn){if(k.hidden)continue;const r=k.getBoundingClientRect();if(!r.width)continue;const d=Math.hypot(x-r.left-r.width/2,y-r.top-r.height/2)-r.width/2;if(d<m){m=d;b=k}}return b};
 const zet=(id,b)=>{const o=vast.get(id);if(o===b)return;vast.set(id,b);if(o&&![...vast.values()].includes(o)){key[o.dataset.t]=false;o.classList.remove('dn')}if(b){if(!key[b.dataset.t])druk(b.dataset.t);b.classList.add('dn')}};
 const pad=$('knoppen');pad.addEventListener('pointerdown',e=>{const b=zoek(e.clientX,e.clientY);if(!b)return;e.preventDefault();try{pad.setPointerCapture(e.pointerId)}catch(x){}zet(e.pointerId,b);if(navigator.vibrate)try{navigator.vibrate(8)}catch(x){}});
 pad.addEventListener('pointermove',e=>{if(vast.has(e.pointerId))zet(e.pointerId,zoek(e.clientX,e.clientY))});for(const n of['pointerup','pointercancel'])pad.addEventListener(n,e=>{zet(e.pointerId,null);vast.delete(e.pointerId)});pad.addEventListener('contextmenu',e=>e.preventDefault())}
let gj=false;function leesInvoer(){let x=(key.r?1:0)-(key.l?1:0),y=(key.u?1:0)-(key.d?1:0);if(tch.id!==null){const dz=v=>Math.sign(v)*Math.max(0,Math.abs(v)-.16)/.70;x+=cl(dz((tch.x-tch.x0)/52),-1,1);y-=cl(dz((tch.y-tch.y0)/52),-1,1)}
  try{const gp=navigator.getGamepads&&[...navigator.getGamepads()].find(q=>q);if(gp){const a=gp.axes;if(Math.abs(a[0])>.15)x+=a[0];if(Math.abs(a[1])>.25)y-=a[1];const j=gp.buttons[0]&&gp.buttons[0].pressed;if(j!==gj){key.j=j;if(j)p.spring=.55;gj=j}key.e=key.e||(gp.buttons[2]&&gp.buttons[2].pressed)}}catch(e){}
  inp.x=cl(x,-1,1);inp.y=cl(y,-1,1)}
/* ---------- surfen op de golf ---------- */
const strook=()=>{p.zc=Zee.top(p.i);p.H=Zee.hg(p.i);p.sS=Math.sqrt(9.81*p.H);p.xb=Zee.xbz(p.zc);p.af=Zee.af(p.zc);p.d=p.x-p.xb};
const trim=()=>{const a=G.at(p.d/p.H,p.f,o4);return -Math.asin(cl(Uf(a.y)/Math.max(p.V,.1),0,.96))};
const TR={'Bottom turn':.32,'Top turn':.42,Snap:.62,Cutback:.70,Floater:.72,'Re-entry':.84,Aerial:1,Tube:.9};
const nieuweRit=()=>{p.rit={tr:{},n:0,mo:0,sn:0,co:0,ui:0,cb:0,tube:0,draai:0,combo:0,tubeN:0};p.combo=0;p.comboMax=0;p.bal=1};
function manoeuvre(soort,uitv,extra,naam){if(S.ai||p.st==='val'||!p.rit)return;const r=p.rit,mo=TR[soort]*(extra&&extra.mo||1),sn=cl(p.V/p.sS/1.75,.55,1.3),co=.45+.55*p.bal,ui=cl(uitv,.35,1.3);const h=r.tr[soort]=(r.tr[soort]||0)+1;
  p.combo=p.comboT>0&&p.laatst!==soort?p.combo+1:1;p.comboT=4.5;p.laatst=soort;p.comboMax=r.combo=Math.max(r.combo,p.combo);const cb=1+.14*Math.min(6,p.combo-1);
  const q=Math.max(10,Math.round(620*mo*sn*co*ui*cb*(.72+p.H/14)/(1+.75*(h-1))/10)*10);r.n++;r.mo+=Math.min(1,mo);r.sn+=Math.min(1,sn/1.15);r.co+=co;r.ui+=Math.min(1,ui);p.punten+=q;const nm=naam||soort;roep(nm+(h>2?' (weer)':''),'+'+q+(p.combo>1?'  combo x'+p.combo:''),mo>.8||p.combo>3);if(q>S.maxPunt){S.maxPunt=q;S.puntNaam=nm}geleerdCheck(soort)}
function geleerdCheck(k){if(K.modus!=='oefen')return;if(!geleerd[k]){geleerd[k]=1;bewaar();Geluid.fluit()}if(OEF[S.oef][0]===k)S.oefOk=(S.oefOk||0)+1}
function golfAi(){strook();const n=p.d/p.H,T=S.t,wt=Math.sin(T*.21)>.35;const ft=wt?.40:.46+.34*Math.sin(T*1.25),p0=trim(),want=p0+(ft-p.f)*(wt?1.7:3.4);inp.x=-cl((want-p.psi)*2.2,-1,1);const e=n-(wt?-.95:1.9);inp.y=cl(-e*1.4-.25*(p.V/p.sS-1.75),-1,1);if(p.zc>Wz.Zs-150)snij(aiGolf)}
function rijd(dt){
  strook();const g=S.g,H=p.H,sS=p.sS;p.t+=dt;p.spring=Math.max(0,p.spring-dt);p.comboT-=dt;
  const zv=p.zc;const vp=(Zee.xbz(zv+1)-Zee.xbz(zv-1))/2*Wz.c;S.vp=vp;const snel=(Zee.xbz(zv+34)-Zee.xbz(zv+20))/14>Wz.R*1.09;if(snel&&!p.snel&&!S.ai&&p.d<4*H&&p.t>4)hint('Snelle sectie! Maak vaart.',1.6);p.snel=snel;
  if(p.air){lucht(dt);return}
  if(p.fl){floater(dt);return}
  let n=p.d/H;G.at(n,p.f,o1);const e=.02;G.at(n,p.f+e,o2);G.at(n,p.f-e,o3);let ty=o2.y-o3.y,tz=o2.z-o3.z;const tl=Math.hypot(ty,tz)||1;ty/=tl;G.at(n+.15,p.f,o2);const yd=(o2.y-o1.y)/.15;
  const L=(p.f>=0?o1.L:G.LREF)*H,U0=Uf(o1.y);
  const p0=trim(),st=-inp.x;p.bal=cl(p.bal+dt*.42-Math.abs(st-p.steer)*dt*.55-Math.max(0,Math.abs(p.psiR)-2.4)*dt*.35-Math.abs(p.psiR)*ss(1.05,.6,p.V/sS)*dt*.5,0,1);p.steer=mix(p.steer,st,1-Math.exp(-dt*11));const wend=(3.1+.5*g.mak)*Math.sqrt(4/Math.max(H,2.3))*cl(p.V/sS,.6,1.5)/1.2;let rate=p.steer*wend;const inT=p.tube>.4,fw=inT?.42:cl(p.f,.24,.72);
  if(Math.abs(st)<.12){let dd=p0+(fw-p.f)*(inT?2.2:1.3)-p.psi;while(dd>PI)dd-=2*PI;while(dd<-PI)dd+=2*PI;rate+=cl(dd*3.6,-wend*1.05,wend*1.05)}
  if(inT)rate=mix(rate,cl((p0+(fw-p.f)*2.4-p.psi)*3.4,-2,2),.45);
  if(p.f>.90&&!(p.spring>0)&&p.psi>-1.15)rate=Math.min(rate,-3.2*cl((p.f-.90)*12,0,1.4));
  if(st<.3&&p.psi<-1.75&&p.f>.55&&st>-.5)rate=Math.max(rate,1.5);
  if(p.f<-.9)rate=Math.max(rate,1.2);
  p.psiR=mix(p.psiR,rate,1-Math.exp(-dt*13));p.psi+=p.psiR*dt;if(p.psi>PI*1.5)p.psi-=2*PI;if(p.psi<-PI*1.5)p.psi+=2*PI;
  p.pomp=mix(p.pomp,Math.max(0,inp.y),1-Math.exp(-dt*6));p.stal=mix(p.stal,Math.max(0,-inp.y),1-Math.exp(-dt*6));
  const k=.158/H*(1-.36*p.pomp)*(1+1.9*p.stal)*(p.f<0?1.2:1);let a=-9.81*p.af*(ty*Math.sin(p.psi)+yd*Math.cos(p.psi))-k*p.V*p.V-Math.abs(p.psiR)*p.V*(.028-.018*g.mak);a+=p.pomp*1.7*(H/4);
  if(n<G.LAND+.5&&n<0)a+=(1.7+1.5*g.mak)*Math.max(.25,1-p.tubeT/7)*(H/4);
  if(n<1.6&&p.stal<.1&&(!inT||p.pomp>.3))a+=(.8+g.mak*2.4)*ss(1.7,.1,n)*(H/4);
  if(n<3.2&&n>-1.2)a+=Math.max(0,vp/(G.VP*sS)-.80)*sS*2.1*(1-p.stal); // kleinere golven in dezelfde set lopen naar verhouding sneller
  if(p.V<1.18*sS&&n<6&&p.stal<.2)a+=(1.18*sS-p.V)*(1.2+2.2*g.mak); // nooit stilvallen op een goede golf
  // achterop geraakt: het schuim duwt je terug naar de open muur, hoe makkelijker de spot hoe harder
  const terug=S.ai||inT?0:ss(.35,-1.5,n)*(1-p.stal*.8);if(terug>0){a+=terug*(1.5+6.5*g.mak)*(H/4);const lm=mix(3,1.05,terug*g.mak);if(p.psi<-lm-.2)p.psi+=dt*7*terug;else if(p.psi>lm)p.psi-=dt*5*terug}
  p.V=Math.max(1.2,p.V+a*dt);p.vmax=Math.max(p.vmax,kmu());p.x+=p.V*Math.cos(p.psi)*dt;p.f=Math.max(-2.4,p.f+(p.V*Math.sin(p.psi)+U0)/L*dt);p.d=p.x-p.xb;n=p.d/H;
  const op=p.V*Math.sin(p.psi)+U0*.5;
  if(p.spring>0&&p.f>.76&&n>-.25&&n<8){spring(op);return}
  if(p.f>.985&&!S.ai&&inp.x<-.25&&n<.22&&n>-1.25&&p.V>1.02*sS&&p.t>1.5){p.fl={t:0,q:.05};p.tube=0;Geluid.plons(.4);return}
  if(p.f>1){if(n<-1.05-.7*g.mak&&!S.ai){wip('Over de val gegaan');return}if(n>2.6&&inp.x<-.3&&!S.ai){vanGolf('Over de golf heen');return}p.f=n<-.2?.96:1;p.psi=Math.min(p.psi,.15)}
  if(!S.ai&&p.t>2)p.punten+=dt*7*cl(p.V/sS,.5,2); // gewoon mooi blijven rijden telt ook
  // tube
  const lip=G.lip(n,1),dekt=n<-.12&&n>G.LAND-1.9&&o1.z<lip.z-.05&&p.f<.93&&p.af>.6;p.tube=mix(p.tube,dekt?1:0,1-Math.exp(-dt*6));
  if(dekt){p.tubeT+=dt;if(!S.ai){const w=(120+150*Math.min(2.5,p.tubeT))*(.7+.35*Math.min(2,-n))*dt*(.72+H/14)/(1+.45*(p.rit?p.rit.tubeN:0));p.punten+=w;p.tubeP+=w;if(p.tubeT>.35)tubeHud(p.tubeT)}}
  else if(p.tubeT>0&&p.tube<.35)uitTube();
  if(!(p.t<2.6||S.ai)){
    if(n<G.LAND-1.75-1.1*g.mak*(p.tubeT>1?0:1)){wip(p.tubeT>1?'Te diep in de tube':'Ingehaald door het schuim');return}
    if(n<-.35&&p.af>.5){let m=9;const yb=o1.y+.45/H,zb=o1.z;for(let q=.35;q<=1;q+=.05){const l=G.lip(n,q,o2);m=Math.min(m,Math.hypot(l.y-yb,l.z-zb))}if(m<.085&&!dekt){wip('De lip viel op je');return}
      if(!dekt&&n<G.LAND+.15&&o1.z>lip.z-.05){p.ruw+=dt;p.schud=.5;if(p.ruw>.55+.4*g.mak){wip('Geraakt door het witte water');return}}else p.ruw=Math.max(0,p.ruw-dt)}else p.ruw=0}
  if(S.ai&&n<-1.7)p.x=p.xb-1.7*H;
  // bochten: welke manoeuvre was dit?
  const dir=Math.abs(p.psiR)>.5?Math.sign(p.psiR):0;p.psiMin=Math.min(p.psiMin||0,p.psi);p.rMax=Math.max(p.rMax||0,Math.abs(p.psiR));
  if(dir!==p.draaiDir){const am=Math.min(200,Math.abs(p.draai)*57.3),crit=.55+.6*ss(3.2,.2,p.draaiN||n);if(p.draaiDir&&p.t>1.8&&!S.ai){
      if(p.draaiDir>0){if(am>62&&p.draaiLaag<.52)manoeuvre('Bottom turn',am/105*crit)}
      else if(am>46){if(p.psiMin<-1.7&&am>105&&p.draaiN>.3)manoeuvre('Cutback',am/140*crit*1.1);else if(p.draaiTop>.93&&p.draaiN<1.15&&am>60)manoeuvre('Re-entry',am/110*crit*1.1);else if(p.draaiTop>.66&&p.rMax>2.0&&am>72)manoeuvre('Snap',am/100*crit*1.05);else if(p.draaiTop>.52)manoeuvre('Top turn',am/80*crit)}}
    p.draaiDir=dir;p.draai=0;p.draaiTop=0;p.draaiLaag=1;p.psiMin=p.psi;p.rMax=0;p.draaiN=9}
  if(dir){p.draai+=p.psiR*dt;p.draaiTop=Math.max(p.draaiTop,p.f);p.draaiLaag=Math.min(p.draaiLaag===undefined?1:p.draaiLaag,p.f);p.draaiN=Math.min(p.draaiN===undefined?9:p.draaiN,Math.max(0,n))}
  if(p.bal<=0&&g.mak<.8&&!S.ai&&p.t>3&&K.modus!=='oefen'){wip('Uit balans');return}
  // de golf loopt uit op het strand, of je bent te ver vooruit
  if(!S.ai&&(p.zc>Wz.Zs-78||n>9.5||(p.V<.55*sS&&p.t>4&&n>4)))vanGolf('Golf uitgereden')}
function uitTube(){if(!S.ai){if(p.tubeT>.5){const r=p.rit||{},x=Math.round(p.tubeP/10)*10;p.combo=p.comboT>0?p.combo+1:1;p.comboT=4.5;p.laatst='Tube';r.combo=Math.max(r.combo||0,p.combo);r.tubeN++;r.tr.Tube=(r.tr.Tube||0)+1;r.tube=Math.max(r.tube,p.tubeT);r.n++;r.mo+=.9;r.sn+=cl(p.V/p.sS/2,.4,1);r.co+=.5+.5*p.bal;r.ui+=cl(p.tubeT/3,.35,1);roep(p.tubeT>3.5?'Monstertube!':p.tubeT>2?'Diepe tube!':'Tube!',kom(p.tubeT,1)+' s  +'+x,1);Geluid.fluit();S.tubes++;S.besteTube=Math.max(S.besteTube,p.tubeT);if(p.tubeP>S.maxPunt){S.maxPunt=x;S.puntNaam='Tube'}geleerdCheck('Tube')}tubeHud(0)}p.tubeT=0;p.tubeP=0}
/* floater: glijden over het dak van de brekende lip en met het water mee omlaag vallen */
function floater(dt){const f=p.fl,H=p.H;f.t+=dt;p.V*=Math.exp(-dt*.22);p.x+=p.V*.93*dt;p.d=p.x-p.xb;const n=p.d/H;f.q+=dt*(.10+.55*Math.max(0,inp.x)+.10*f.t);p.psi=mix(p.psi,-.05,1-Math.exp(-dt*6));p.psiR=mix(p.psiR,0,1-Math.exp(-dt*6));p.bal=cl(p.bal-dt*.16,0,1);p.schud=Math.max(p.schud,.12);
  if(n>.45||f.q>.55||f.t>1.7||inp.x>.4&&f.t>.25){const l=G.lip(n,cl(f.q,0,.9),o1);p.air={y:l.y*H+.1,z:l.z*H,vy:.5,vx:p.V*.95,vz:0,rot:0,rv:0,t:0,y0:l.y*H,top:l.y*H,grab:0,fl:f.t};p.air.vz=(.92*H-p.air.z)/Math.max(.45,Math.sqrt(2*l.y*H/9.81));p.fl=null;plons(.6,1);return}
  if(n<G.LAND+.25){p.fl=null;wip('Te lang op de lip')}}
const kmu=()=>(p.st==='rijd'?Math.hypot(p.V*Math.cos(p.psi),G.C*(p.sS||6)*.75):p.st==='kite'?Math.hypot(p.vx,p.vz):p.V)*3.6*.92;
function spring(op){strook();G.at(p.d/p.H,p.f,o1);const vy=cl(op*.62+1.6+p.pomp*.9,3.3,3.8+p.H*1.05);p.air={y:o1.y*p.H,z:o1.z*p.H,vy,vx:p.V*Math.cos(p.psi)*.95,vz:0,rot:0,rv:0,t:0,y0:o1.y*p.H,top:0,grab:0};p.air.vz=(.72*p.H-p.air.z)/Math.max(2*vy/9.81*1.12,.5);p.spring=0;p.tube=0;plons(vy*.12,1)}
function draaiLucht(a,dt,kr){a.rv=mix(a.rv,-inp.x*kr,1-Math.exp(-dt*(Math.abs(inp.x)>.1?7:9)));if(Math.abs(inp.x)<.1&&a.t>.15){const m=Math.round(a.rot/PI)*PI;a.rv+=cl((m-a.rot)*5,-5,5)*dt*4}a.rot+=a.rv*dt;if(key.e)a.grab+=dt;p.grab=mix(p.grab,key.e?1:0,1-Math.exp(-dt*12));const rest=((a.rot%(2*PI))+3*PI)%(2*PI)-PI,half=Math.abs(Math.abs(rest)-PI);return Math.abs(rest)<1.2||half<.85}
function lucht(dt){const a=p.air;a.t+=dt;a.vy-=9.81*dt;a.y+=a.vy*dt;a.z+=a.vz*dt;p.x+=a.vx*dt;p.d=p.x-p.xb;const ok=draaiLucht(a,dt,a.fl?1.2:7.4)||a.fl;a.top=Math.max(a.top,a.y);p.psi=mix(p.psi,-.45,1-Math.exp(-dt*2.2));
  let bf=0,bd=9;const n=p.d/p.H;for(let f=-.6;f<.98;f+=.04){G.at(n,f,o2);const q=Math.abs(o2.z-a.z/p.H);if(q<bd){bd=q;bf=f}}G.at(n,bf,o2);
  if(a.vy<0&&a.y<=o2.y*p.H+.05){const dr=Math.round(Math.abs(a.rot)/PI)*180;p.f=cl(bf,-.5,.93);p.air=null;p.grab=0;p.psi=-.5;p.psiR=0;p.pop=.6;plons(1,1);p.schud=.3;Geluid.plons(.8);
    p.bal=cl(p.bal-(ok?.12:.6),0,1);if(!ok&&!S.ai&&S.g.mak<.7&&K.modus!=='oefen'){wip('Scheef geland');return}if(n<(a.fl?-1.5:-.5)&&!S.ai&&p.f<0){wip('In de lip geland');return}
    p.V=Math.max(p.V*.96,p.sS*1.35);if(a.fl){if(a.fl>.22)manoeuvre('Floater',.55+a.fl*.55)}else{const hg=a.top-a.y0;if(p.rit)p.rit.draai=Math.max(p.rit.draai,dr);const nm=(a.grab>.18?'Grab ':'')+(dr>=180?dr+' ':'')+'aerial';manoeuvre('Aerial',.45+hg*.22/Math.max(1,p.H/4),{mo:1+dr/900+Math.min(a.grab,1)*.25},nm.charAt(0).toUpperCase()+nm.slice(1))}}}
/* van de golf af: score vastleggen en weer peddelen */
function telGolf(uit){if(S.ai)return 0;if(p.tubeT>0)uitTube();const sc=jury(p.punten),r=p.rit||{n:0};r.sc=sc;r.uit=uit;if(p.punten>0||uit){S.scores.push(sc);S.totaal+=p.punten;S.golven++;S.snelst=Math.max(S.snelst,p.vmax);S.comboMax=Math.max(S.comboMax||0,r.combo||0);ritKaart(r,uit)}S.laatsteRit=r;return sc}
function vanGolf(w){strook();const y=G.at(p.d/p.H,p.f,o1);p.z=p.zc+Zee.uit(y.z,p.H);const sc=telGolf(true);roep(w,'',0);rig.bewaar(.7);const v=p.V;Object.assign(p,{st:'peddel',a:Math.atan2(.6,.8),V:Math.min(5,v*.5),punten:0,tel:{},tube:0,air:null,fl:null,rust:0,wacht:1.4,auto:0});naRit(true)}
/* na een rit of val: opdracht nakijken, poging tellen of weer een golf klaarzetten */
function naRit(uit){const r=S.laatsteRit;if(!r||S.fase!=='spel')return;if(K.modus==='carriere'&&!isKite()){const o=OPDR[S.opdr];if(o.f(r,S.telop)){S.gehaald=true;eind();return}}
  if(K.modus==='oefen'){if(S.oefOk){S.oefOk=0;const k=OEF.findIndex(q=>!geleerd[q[0]]);S.oef=k<0?(S.oef+1)%OEF.length:k;roep('Goed zo!','Volgende: '+OEF[S.oef][0],1)}S.sleep=1.6}
  if(K.modus==='big'){S.pog++;if(S.pog>=3){eind();return}S.sleep=2}S.op=4.5;eindeCheck()}
/* de jetski sleept je meteen op een goede golf */
function sleepIn(){S.sleep=0;/* de jetski zet je op de grootste golf van de set, precies als die bij de piek is */const Z0=-12,L=Wz.L,c=Wz.c;let bi=0,bh=0;const i0=Math.floor((c*S.t-Z0)/L);for(let i=i0;i<i0+4;i++)if(Zee.hg(i)>bh+.01){bh=Zee.hg(i);bi=i}const w=(Z0+bi*L)/c-S.t;if(Math.abs(w)>.01){S.t+=w;U.t.value=S.t}S.flits=1;p.i=bi;strook();p.x=p.xb+3.0*p.H;strook();pak(bi,.78);p.V=1.62*p.sS;C.init=false}
/* ---------- peddelen ---------- */
function peddel(dt){
  p.t=(p.t||0)+dt;p.spring=Math.max(0,p.spring-dt);p.wacht=Math.max(0,(p.wacht||0)-dt);Zee.op(p.x,p.z,q0);const H=q0.H,n=q0.d,zn=q0.zn;
  if(p.spoel>0){p.spoel-=dt;p.z+=Wz.c*.55*dt;p.schud=.4;p.onderT=p.spoel>.25?1:0;p.y=q0.y-.4;return}p.onderT=0;
  // hulp: vlak bij de boei draai je vanzelf naar het strand als er een golf aankomt
  const nx=Zee.nr(p.z)+(zn>.2?0:1),zcN=Zee.top(nx),eta=(p.z-zcN)/Wz.c-1.2*S.H/Wz.c;const dN=(p.x-Zee.xbz(p.z))/Zee.hg(nx);p.eta=eta;p.dN=dN;p.bij=Math.hypot(LU()-p.x,p.z)<30;p.goed=dN>.2&&dN<6.2&&Zee.hg(nx)>S.H*.58;
  if(p.spring>0&&p.goed&&eta<5.5&&eta>-.6&&p.duik<=0){p.auto=6;p.spring=0;Geluid.toon([523],.05,.05)}if(p.auto){p.auto=Math.max(0,p.auto-dt);if(eta<-1.6||eta>7)p.auto=0}
  p.steer=mix(p.steer,inp.x,1-Math.exp(-dt*8));let tr=p.steer*2.1;if(Math.abs(inp.x)<.15&&p.goed&&eta<5&&eta>-1&&(inp.y>.1||p.auto)&&(p.bij||Math.sin(p.a)>.1)){let dd=.98-p.a;while(dd>PI)dd-=2*PI;while(dd<-PI)dd+=2*PI;tr+=cl(dd*2.6,-2.4,2.4)}
  p.a+=tr*dt;if(p.a>PI)p.a-=2*PI;if(p.a<-PI)p.a+=2*PI;
  const wil=p.auto&&eta<3.6?1:Math.max(0,inp.y);p.act=mix(p.act,wil>.1||Math.abs(inp.x)>.3?1:0,1-Math.exp(-dt*5));p.ph+=dt*(3.2+3.6*wil)*(.2+.8*p.act);
  const vT=inp.y<-.1?0:wil*4.6+(Math.abs(inp.x)>.3?.8:0);p.V=mix(p.V,vT,1-Math.exp(-dt*(vT>p.V?1.5:.8)));
  const cx=Math.cos(p.a),sz=Math.sin(p.a);p.x+=cx*p.V*dt;p.z+=sz*p.V*dt;
  // het water zelf tilt en duwt je
  const duw=cl(-q0.dz,-.6,1.2)*2.2;p.z+=duw*dt*q0.af;
  if(Math.abs(inp.x)<.1&&Math.abs(inp.y)<.1&&p.V<1.2){const dx=LU()+2-p.x,dz=2-p.z,q=Math.hypot(dx,dz);if(q<38&&q>1){p.x+=dx/q*.95*dt;p.z+=dz/q*.95*dt}} // de stroming houdt je bij de boei
  if(p.duik>0)p.duik-=dt;if(p.spring>0&&p.duik<=0){p.duik=1.25;p.spring=0;Geluid.plons(.35)}
  if(p.act<.08&&p.V<.5)p.rust+=dt;else{if(p.rust>1.2)rig.bewaar(.5);p.rust=0}if(p.rust>1.2&&!p.zat){rig.bewaar(.8);p.zat=true}if(p.rust===0)p.zat=false;
  // brekend water
  if(q0.wit&&zn>.2-0&&zn<2.1&&n>-9){if(p.duik<=0){p.spoel=1.1;p.V=0;p.lens=.8;Geluid.plons(1);plons(1.5,1.4);if(!p.waar){p.waar=1;hint('Duik onder schuim door met '+(phone?'Duik':'spatie'),2.6)}}}
  // de golf pakken
  if(!p.wacht&&n>-.05&&n<7&&zn>0&&q0.af>.7&&(sz>-.25||p.auto)&&(wil>.1||p.V>1.4)&&H>S.H*.5){let bf=0,bd=9;for(let f=.05;f<.99;f+=.03){G.at(n,f,o2);const q=Math.abs(o2.z-zn);if(q<bd){bd=q;bf=f}}G.at(n,bf,o2);const st=1-o2.ny;if(bd<.12&&bf>.30&&bf<.95&&st>.055){pak(q0.i,bf);return}}
  p.y=q0.y;
  // grenzen van het speelveld
  const xm=LU();if(p.z>Wz.Zs-22)p.z=Wz.Zs-22;if(p.z<-190||p.x>xm+Wz.Zs*1.15+60||p.x<xm-90){p.verT=(p.verT||0)+dt;hint('Je dwaalt af. Peddel terug naar de boei.',.5);if(p.verT>7)lift()}else p.verT=0}
function pak(i,f){$('rit').hidden=true;ritT=0;rig.bewaar(.55);p.i=i;strook();nieuweRit();Object.assign(p,{st:'rijd',f:cl(f,.35,.90),V:1.42*p.sS,psi:-.80,psiR:0,t:0,punten:0,tel:{},trucs:0,tube:0,tubeT:0,tubeP:0,crouch:1.2,draaiDir:0,draai:0,vmax:0,spring:0,ruw:0,air:null,fl:null,auto:0,spoel:0,duik:0,onderT:0,zat:false,rust:0});C.fr=.8;if(!S.ai){roep('Je hebt hem!','',0);Geluid.toon([523,784],.09,.07);if(S.golven===0&&!S.uitl2){S.uitl2=true;hint(phone?(K.sturen==='slepen'?'Links slepen: golf op. Rechts: naar beneden. Omhoog: vaart. Omlaag: afremmen voor de tube.':'Links: golf op. Rechts: naar beneden. Voor: vaart. Achter: afremmen voor de tube.'):'← golf op, → naar beneden, ↑ vaart, ↓ afremmen voor de tube',6)}}}
function lift(){if(S.fase!=='spel')return;S.flits=1;Object.assign(p,{st:'peddel',x:LU()+2,z:3,a:-PI*.62,V:.5,spoel:0,duik:0,wacht:.6,rust:0,verT:0});p.y=Zee.hy(p.x,p.z);C.init=false;Geluid.toon([392,523],.08,.05)}
/* ---------- kitesurfen ---------- */
const polair=c=>ss(-.80,-.30,c)*(1+.14*ss(-.2,.5,c))*(1-.42*ss(.55,1,c)); // c = koers t.o.v. de wind (1 = voor de wind)
function kiteStap(dt){p.t=(p.t||0)+dt;p.spring=Math.max(0,p.spring-dt);const g=S.g;Zee.op(p.x,p.z,q0);const vkr=11.4;
  if(p.start>0){p.start-=dt;p.V=mix(p.V,p.start<.9?6:0,1-Math.exp(-dt*3));p.y=q0.y-Math.max(0,p.start-.7)*.5;if(p.start<=0)p.start=0}
  if(p.air){kiteLucht(dt);return}
  p.steer=mix(p.steer,inp.x,1-Math.exp(-dt*9));const tr=p.steer*(2.0+.5*(1-cl(p.V/12,0,1)));p.kr=mix(p.kr,tr,1-Math.exp(-dt*9));p.a+=p.kr*dt;if(p.a>PI)p.a-=2*PI;if(p.a<-PI)p.a+=2*PI;
  const hx=Math.cos(p.a),hz=Math.sin(p.a),c=hx*wind.x+hz*wind.z,dr=polair(c);p.pomp=mix(p.pomp,Math.max(0,inp.y),1-Math.exp(-dt*4));p.stal=mix(p.stal,Math.max(0,-inp.y),1-Math.exp(-dt*6));p.hoogw=dr<.35;
  // laden voor de sprong
  if(key.j){p.laad=Math.min(1,p.laad+dt/.75)}
  const vT=Math.max(1.4,vkr*dr*(1+.42*p.pomp)*(1-.72*p.stal)*(1-.10*p.laad));const sl=q0.dx*hx+q0.dz*hz;p.V+=(vT-p.V)*(1-Math.exp(-dt*(vT>p.V?.95:.7)))-5.2*sl*dt-Math.abs(p.kr)*p.V*.05*dt;p.V=Math.max(.6,p.V);if(q0.wit&&q0.zn>-1&&q0.zn<2.2){p.V*=Math.exp(-dt*1.6);p.schud=Math.max(p.schud,.25);if(hz<-.3&&q0.zn>.9&&q0.H>3.4&&g.mak<.6&&p.V<5&&!S.ai){wip('Omvergeblazen door het schuim');return}}
  p.x+=hx*p.V*dt;p.z+=hz*p.V*dt;const y0=p.y;Zee.op(p.x,p.z,q1);const ty=q1.y;let vy=(ty-p.ys0)/dt;if(!isFinite(vy))vy=0;p.ys0=ty;p.vs=mix(p.vs||0,cl(vy,-6,9),1-Math.exp(-dt*14));p.y=mix(p.y,ty,1-Math.exp(-dt*26));p.vmax=Math.max(p.vmax,kmu());
  // kite volgt de koers
  const zij=(hx*wind.z-hz*wind.x)>0?-1:1;p.zij=zij;const azT=zij*(1.02-.35*p.pomp),elT=mix(.78,1.36,p.laad)-.22*p.pomp;p.az=mix(p.az,azT,1-Math.exp(-dt*2.2));p.el=mix(p.el,elT,1-Math.exp(-dt*(p.laad>0?5:2.6)));
  // springen: loslaten geeft de klap; de golf is je schans
  const losl=p.laad>0&&!key.j;if(losl||(p.laad>=1&&p.t>1&&p.laadT>1.1)){const gf=Math.max(0,p.vs)*.75+Math.max(0,sl)*p.V*.5;const k=.35+.65*p.laad;const vy0=cl((3.6+6.6*k)*cl(p.V/9.5,.35,1.25)+gf,3,17);kiteOp(vy0,.35+.65*p.laad);return}
  p.laadT=p.laad>=1?(p.laadT||0)+dt:0;
  if(p.vs<-1.2&&(p.vsMax||0)>2.6&&p.V>7){kiteOp(p.vsMax*.62,.2);return}p.vsMax=Math.max((p.vsMax||0)-dt*9,p.vs);
  const xm=LU();if(p.z>Wz.Zs-26){p.z=Wz.Zs-26;p.V*=.95;p.strand=1}if(p.z>Wz.Zs-60&&hz>.3)hint('Je bent bij het strand. Draai om, de zee op.',.4);if(p.z<-240&&hz<0)hint('Ver genoeg. Draai terug naar de kust.',.4);if(p.z<-330){p.a=mix(p.a,PI/2*Math.sign(p.a||1),.02)}
  if(p.x>xm+900)p.x-=1100;if(p.x<xm-200)p.x+=1100}
function kiteOp(vy,kr){p.air={vy,vy0:vy,kr,t:0,rot:0,rv:0,y0:p.y,top:p.y,grab:0,lus:0,lusT:0,x0:p.x,z0:p.z};p.laad=0;p.spring=0;p.vsMax=0;p.vs=0;plons(vy*.14,1);if(vy>6)Geluid.plons(.4)}
function kiteLucht(dt){const a=p.air;a.t+=dt;p.V=mix(p.V,Math.max(5.5,p.V*.97),dt);
  // de kite draagt je: zweven, en een kiteloop trekt je zijwaarts en omlaag
  const lift=(5.7*a.kr+1.2)*(a.vy>0?.75:1)*ss(0,.25,a.t)*(1-.75*cl(a.lusT*1.4,0,1));if(key.q&&a.lus===0&&a.t>.25&&p.y-a.y0>1.5){a.lus=1;a.lusT=1.25;a.lusA=0}
  if(a.lusT>0){a.lusT-=dt;a.lusA+=dt/1.25*2*PI;p.V=Math.min(17,p.V+9*dt)}
  a.vy-=(9.81-lift)*dt;p.y+=a.vy*dt;const hx=Math.cos(p.a),hz=Math.sin(p.a);p.x+=(hx*p.V+wind.x*2.2*(1-Math.exp(-a.t)))*dt;p.z+=(hz*p.V+wind.z*2.2)*dt;const ok=draaiLucht(a,dt,6.0);a.top=Math.max(a.top,p.y);
  p.el=mix(p.el,a.lusT>0?.75:1.42-.35*ss(.6,1,-a.vy/8),1-Math.exp(-dt*3.4));p.az=mix(p.az,(p.zij||1)*.35,1-Math.exp(-dt*1.6));
  const ho=a.top-a.y0;if(!S.ai&&ho>1.6)hoogHud(ho);
  const y=Zee.hy(p.x,p.z);if(a.vy<0&&p.y<=y+.02){p.ys0=y;p.vs=0;p.vsMax=0;p.y=y;const dr=Math.round(Math.abs(a.rot)/PI)*180;p.air=null;p.grab=0;p.kr=0;p.pop=.7;plons(1+ho*.10,1.1);Geluid.plons(Math.min(1.2,.5+ho*.06));p.schud=.25+ho*.02;hoogHud(0);if(dr%360===180)p.a+=0;
    if(!S.ai&&((!ok&&S.g.mak<.9)||(a.lusT>.35))){wip(a.lusT>.35?'Kiteloop te laat ingezet':'Scheef geland');return}
    if(ho>1.6||dr>=180){const nm=[a.lus?'Kiteloop':'',a.grab>.2?'grab':'',dr>=180?String(dr):''].filter(Boolean).join(' ')||(ho>9?'Megasprong':ho>5?'Hoge sprong':'Sprong');const n=(60+Math.pow(ho,1.35)*46+dr*1.3+Math.min(a.grab,1.4)*190+(a.lus?420:0));S.hoogst=Math.max(S.hoogst||0,ho);if(!S.ai){p.tel={};p.val=0;const q=Math.round(n/10)*10;p.punten=q;S.totaal+=q;S.scores.push(juryK(q));S.golven++;S.snelst=Math.max(S.snelst,p.vmax);if(q>S.maxPunt){S.maxPunt=q;S.puntNaam=nm+' '+kom(ho,1)+' m'}roep(nm.charAt(0).toUpperCase()+nm.slice(1),kom(ho,1)+' m  +'+nf(q),ho>5||a.lus);if(ho>6)Geluid.fluit();p.punten=0;eindeCheck()}}}}
/* zelfrijdende kiter voor het menu */
let kaT=0;function kiteAi(dt){const hz=Math.sin(p.a),doel=(p.koers||-1)*PI/2+.05;if(p.z<-120)p.koers=1;if(p.z>Wz.Zs*.55)p.koers=-1;let dd=doel-p.a;while(dd>PI)dd-=2*PI;while(dd<-PI)dd+=2*PI;inp.x=p.air?(p.air.kr>.8&&p.air.t>.4&&p.air.t<1.5?.9:0):cl(dd*1.4,-1,1);inp.y=.5;kaT-=dt;if(kaT<0&&!p.air&&Math.abs(dd)<.4){key.j=true;if(p.laad>=.95&&((p.vs>1)||kaT<-2.2)){key.j=false;kaT=rnd(3,6)}}if(p.air){key.j=false;key.e=p.air.t>.5&&p.air.t<1.8}else key.e=false}
/* ---------- vallen ---------- */
function wip(w){if(p.st==='val'||S.ai)return;const was=p.st;p.val=.0001;p.reden=w;p.valP=rider.position.clone();p.valV=new V3(p.vx*.55,3.2,p.vz*.5);p.valR=new V3(rnd(-.5,.5),rnd(-.5,.5),rnd(-.5,.5)).normalize();p.valQ=rider.quaternion.clone();if(was==='rijd'){strook();G.at(p.d/p.H,cl(p.f,-2,1),o1);p.z=p.zc+Zee.uit(o1.z,p.H);telGolf(false);roep('Wipe-out',w,1)}else roep('Crash',w,1);p.was=was;p.st='val';hT=.01;p.air=null;p.fl=null;p.tube=0;p.punten=0;tubeHud(0);hoogHud(0);Geluid.plons(1);plons(3,2);if(navigator.vibrate)try{navigator.vibrate(120)}catch(e){}if(K.modus==='eind')S.levens--}
function val(dt){p.val+=dt;p.valV.y-=8*dt;p.valV.multiplyScalar(Math.exp(-dt*.7));p.valP.addScaledVector(p.valV,dt);const y=Zee.hy(p.valP.x,p.valP.z);if(p.valP.y<y-1.1)p.valV.y+=16*dt;p.x=p.valP.x;p.z=cl(p.valP.z,-300,Wz.Zs-26);p.y=p.valP.y;p.schud=Math.max(0,.9-p.val);p.onderT=p.val>.45&&p.val<1.75?1:0;
  if(p.val>2.1){p.val=0;p.onderT=0;p.lens=.9;if(K.modus==='eind'&&S.levens<=0){eind();return}C.init=false;p.y=Zee.hy(p.x,p.z);if(p.was==='kite'){Object.assign(p,{st:'kite',start:1.5,V:0,laad:0,a:Math.abs(p.a)<PI/2?p.a:p.a,ys0:p.y,vs:0});let k=Math.sin(p.a)<0?-1:1;if(p.z>Wz.Zs-90)k=-1;p.a=k*PI/2}else Object.assign(p,{st:'peddel',a:1.2,V:0,wacht:1.2,rust:0,spoel:0,duik:.6});rig.bewaar(.6);if(p.was==='rijd')naRit(false);else eindeCheck()}}
/* ---------- spray ---------- */
function plons(k,s){const x=p.x,y=rider.position.y,z=rider.position.z;const n=Math.round([20,40,60][kw]*Math.min(3,k+.4));for(let i=0;i<n;i++){const a=rnd(0,6.28),v=rnd(.6,3.2)*Math.sqrt(k+.3);Decor.emit(x+rnd(-.4,.4),y+rnd(0,.3),z+rnd(-.3,.3),Math.cos(a)*v+p.vx*.45,rnd(1,4.6)*Math.sqrt(k+.2),Math.sin(a)*v+p.vz*.45,rnd(.5,1.4),i%5?rnd(.004,.011):rnd(.10,.22),i%5?.02:rnd(.45,1.0)*s,i%5?1:0)}}
const acc={},hoev=(k,n)=>{acc[k]=(acc[k]||0)+n;const q=Math.floor(acc[k]);acc[k]-=q;return Math.min(q,70)};
function golfSpray(i,wg,dt){const zc=Zee.top(i),H=Zee.hg(i),af=Zee.af(zc);if(af<.25)return;const xb=Zee.xbz(zc),c=Wz.c,q=[.34,.66,1][kw]*wg*af,h2=Math.sqrt(H/4),M=G.LAND,X=d=>xb+d*H,Z2=z=>zc+Zee.uit(z,H);if(Math.abs(xb-p.x)>240)return;
  for(let k=hoev('A'+(i&3),dt*430*q);k>0;k--){const d=M+.15-Math.pow(Math.random(),1.6)*2.6,l=G.lip(d,.97,o2),dr=Math.random()<.45,y=.05*H+Math.random()*.12*H,z=Z2(l.z+rnd(-.05,.22));if(dr)Decor.emit(X(d),y,z,rnd(-2,2.5)*h2,rnd(2,8.5)*h2,c*.72+rnd(-1,4)*h2,rnd(.6,1.5),rnd(.004,.013)*h2,.02,1);else Decor.emit(X(d),y,z,rnd(-1.5,1.5)*h2,rnd(1.5,6.2)*h2,c*.80+rnd(-1,3)*h2,rnd(.8,1.9),rnd(.20,.45)*H*.25,rnd(.9,1.9)*H*.25,0)}
  for(let k=hoev('B'+(i&3),dt*300*q);k>0;k--){const d=M-.6-Math.pow(Math.random(),2)*22,l=G.lip(d,rnd(.3,.95),o2),dr=Math.random()<.4;Decor.emit(X(d),l.y*H,Z2(l.z),rnd(-1,1.5),rnd(.8,4)*h2,c*.93+rnd(-1,2),rnd(.7,1.6),dr?rnd(.004,.012):rnd(.2,.5)*H*.22,dr?.02:rnd(1.1,2.3)*H*.25,dr?1:0)}
  for(let k=hoev('C'+(i&3),dt*300*q);k>0;k--){const d=2.4-Math.pow(Math.random(),.9)*5.2,l=G.lip(d,d<0?rnd(0,.35):0,o2),dr=Math.random()<.35;if(Math.random()>ss(2.8,-.2,d)+.05)continue;Decor.emit(X(d),l.y*H+.03,Z2(l.z),rnd(-.5,.8),rnd(.8,2.9)*h2,c*.55+rnd(-3,0),rnd(.8,2.1),dr?rnd(.003,.007):rnd(.08,.2)*H*.25,dr?.012:rnd(.6,1.5)*H*.25,dr?1:0)}
  for(let k=hoev('D'+(i&3),dt*240*q);k>0;k--){const d=rnd(M,-.2),l=G.lip(d,1,o2);Decor.emit(X(d),l.y*H,Z2(l.z),rnd(-.6,.6),rnd(-1.5,1.6),c+rnd(1.5,4.4)*h2,rnd(.3,.8),rnd(.003,.010)*h2,.015,1)}}
const X=new V3(),Y=new V3(),Zz=new V3(),A=new V3(),B=new V3(),E=new V3();
function sproei(dt){const i0=p.st==='rijd'?p.i:Zee.nr(p.z);golfSpray(i0,.9,dt);golfSpray(i0+1,.45,dt);golfSpray(i0-1,.45,dt);
  const kt=p.st==='kite';if((p.st==='rijd'||kt)&&!p.air&&p.t>.1&&!(p.start>0)){const w=kt?Math.abs(p.kr)*p.V/11+p.stal*.9+(p.V>6?.55+.35*p.laad:0):Math.abs(p.psiR)*p.V/p.sS,hard=ss(.7,3.2,w),q=lo?.45:1;X.set(1,0,0).applyQuaternion(rider.quaternion);Y.set(0,1,0).applyQuaternion(rider.quaternion);Zz.set(0,0,1).applyQuaternion(rider.quaternion);
    const sg=kt?(p.voor||1):p.psiR>0?1:-1,P=rider.position,bvx=kt?p.vx*.35:p.vx*.25,bvz=kt?p.vz*.35:p.vz,L=kt?.55:.8;
    for(let k=hoev('P',dt*q*(kt?120+hard*700:26+hard*620));k>0;k--){const u=rnd(-L,kt?.1:.15),dr=Math.random()<(hard<.12||p.tube>.25?1:.90),sp=(1.2+hard*rnd(1.5,6.4)),ox=.20*sg;Decor.emit(P.x+X.x*u+Zz.x*ox,P.y+X.y*u+Zz.y*ox+.02,P.z+X.z*u+Zz.z*ox,Zz.x*sg*sp+Y.x*sp*.7+X.x*rnd(0,3)+bvx+rnd(-.5,.5),Zz.y*sg*sp+Math.abs(sp)*rnd(.35,.95)+.4,bvz+Zz.z*sg*sp+Y.z*sp*.6+rnd(-.5,.5),rnd(.45,1.15),dr?rnd(.003,.008):rnd(.05,.12),dr?.014:rnd(.25,.75)*(.4+.8*hard),dr?1:0)}
    const h=ss(.4,2.6,w);const my=kt?P.z:p.zc-(p.Mm||0)*p.H;for(const s of[-1,1])Zee.stamp(P.x-X.x*.5+Zz.x*s*.14,my-X.z*.45+(kt?Zz.z:1)*s*.15,.26+.30*h,dt*(5.5+16*h),dt*(3+10*h));if(h>.2)Zee.stamp(P.x-X.x*.4+Zz.x*sg*.4,my-X.z*.3+sg*(kt?Zz.z:1)*.4,.55*h+.2,dt*15*h,dt*6)}
  else if(p.st==='peddel'&&!p.spoel){const v=p.V;if(v>.4)Zee.stamp(p.x-Math.cos(p.a)*.6,p.z-Math.sin(p.a)*.6,.30,dt*v*.9,dt*1.2);if(p.act>.4)for(const s of[0,PI]){const f=p.ph+s;if(Math.sin(f)<-.2&&Math.sin(f-dt*6)>=-.2){const sd=s?1:-1;const hx=p.x+Math.cos(p.a)*.45-Math.sin(p.a)*sd*.36,hz=p.z+Math.sin(p.a)*.45+Math.cos(p.a)*sd*.36;for(let i=0;i<(lo?5:12);i++)Decor.emit(hx,p.y+.05,hz,rnd(-.7,.7),rnd(.6,1.9),rnd(-.7,.7),rnd(.3,.6),rnd(.003,.008),.01,1);Zee.stamp(hx,hz,.24,.55,.4)}}}}
/* ---------- surfer neerzetten ---------- */
const MM=new THREE.Matrix4(),QT=new THREE.Quaternion(),QQ=new THREE.Quaternion(),VO=new V3(0,1,0);const pose={armF:new V3(),armB:new V3(),look:new V3(1,-.1,-.1),footF:new V3(.34,Surfer.deck(.34),0),footB:new V3(-.56,Surfer.deck(-.56),0)};
const wp=(d,f,o)=>{const a=G.at(d/p.H,f,o2);const z=p.zc+Zee.uit(a.z,p.H),x=p.xb+d;return o.set(x,a.y*p.H*p.af+Zee.chop(x,z,U.t.value)*.10*cl(p.H*.3,.6,1.2),z)};
const vlakNorm=o=>Y.set(-o.dx,1,-o.dz).normalize();
function zet(dt){const t=S.t;rig.tijd(dt);rig.root.rotation.y=0;
  if(p.st==='val'){const q=p.val;rider.position.copy(p.valP);rider.quaternion.copy(p.valQ).premultiply(QT.setFromAxisAngle(p.valR,q*4.4*Math.exp(-q*.4)));Object.assign(pose,{crouch:.9+.3*Math.sin(q*7),lean:0,twist:0,bend:.2,liftF:.25+.2*Math.sin(q*8),liftB:.3,fwd:0});pose.armF.set(.5+.4*Math.sin(q*9),.5,.3*Math.cos(q*7));pose.armB.set(-.4,.6*Math.cos(q*8),.4);rig.pose(pose);if(p.was==='kite')kitePlaats(dt,1);klaarZet(dt);return}
  if(p.st==='peddel'){Zee.op(p.x,p.z,q1);vlakNorm(q1);const dk=p.duik>0?Math.sin(PI*cl(p.duik/1.25,0,1)):0;X.set(Math.cos(p.a),0,Math.sin(p.a));X.addScaledVector(Y,-X.dot(Y)).normalize();Zz.crossVectors(X,Y);MM.makeBasis(X,Y,Zz);QQ.setFromRotationMatrix(MM);const zit=p.zat&&p.rust>1.2;QQ.multiply(QT.setFromAxisAngle(A.set(0,0,1),(zit?.16:.035)+.02*Math.sin(t*2)-dk*.35));QQ.multiply(QT.setFromAxisAngle(A.set(1,0,0),.05*Math.sin(p.ph)*p.act+.10*p.steer));rider.quaternion.slerp(QQ,C.init?1-Math.exp(-dt*9):1);rider.position.set(p.x,q1.y+(zit?.05:.035)+.012*Math.sin(t*2.6)-dk*1.0,p.z);
    if(zit)rig.zit({t,look:A.set(.25,0,-1).applyAxisAngle(VO,p.a*0)});else rig.prone({ph:p.ph,act:p.act*(1-dk),arch:1-dk*.9,look:X.set(1,.10-dk*.4,.25*p.steer)});klaarZet(dt);return}
  if(p.st==='kite'){kiteZet(dt);klaarZet(dt);return}
  strook();const H=p.H;
  if(p.air){const a=p.air;rider.position.set(p.x,a.y+.10,p.zc+Zee.uit(a.z/H,H));X.set(.86,a.vy*.075,.42).normalize();Y.set(-a.vy*.05,1,-.05);Zz.crossVectors(X,Y).normalize();Y.crossVectors(Zz,X);MM.makeBasis(X,Y,Zz);QQ.setFromRotationMatrix(MM).premultiply(QT.setFromAxisAngle(VO,a.rot));rider.quaternion.slerp(QQ,1-Math.exp(-dt*24))}
  else if(p.fl){const n=p.d/H,l=G.lip(n,cl(p.fl.q,0,.95),o1),l2=G.lip(n+.12,cl(p.fl.q,0,.95),o2);rider.position.set(p.x,l.y*H+.10,p.zc+Zee.uit(l.z,H));X.set(.12*H,(l2.y-l.y)*H+.02,.05).normalize();Y.set(-.05,1,.25+.5*p.fl.q).normalize();Y.addScaledVector(X,-Y.dot(X)).normalize();Zz.crossVectors(X,Y);MM.makeBasis(X,Y,Zz);QQ.setFromRotationMatrix(MM).multiply(QT.setFromAxisAngle(B.set(1,0,0),.12*Math.sin(t*9)*(1.2-p.bal)));rider.quaternion.slerp(QQ,1-Math.exp(-dt*12))}
  else{const L=(p.f>=0?G.at(p.d/H,p.f,o1).L:1)*H,p0=trim(),pv=(p.anS*-.62+p.anR*-.35)+p.psi-mix(.42,.78,p.tube)*p0*Math.max(p.tube,Math.cos(p.psi));const c=Math.cos(pv)*.62,s=Math.sin(pv)*.62/L;wp(p.d+c,p.f+s,A);wp(p.d-c,p.f-s,B);X.subVectors(A,B).normalize();const m=cl(X.y,-.58,.72+.14*p.anR);if(m!==X.y){if(Math.hypot(X.x,X.z)<.35)X.x+=.35*(Math.cos(pv)>=-.3?1:-1);const h2=Math.hypot(X.x,X.z);X.x*=Math.sqrt(1-m*m)/h2;X.z*=Math.sqrt(1-m*m)/h2;X.y=m;X.normalize()}
    G.at(p.d/H,p.f,o1);p.Mm=o1.M;wp(p.d,p.f,A);Y.set(o1.nx,o1.ny,o1.nz).multiplyScalar(.62).addScaledVector(VO,.52);Y.addScaledVector(X,-Y.dot(X)).normalize();Zz.crossVectors(X,Y).normalize();MM.makeBasis(X,Y,Zz);QQ.setFromRotationMatrix(MM);QQ.multiply(QT.setFromAxisAngle(B.set(1,0,0),-cl(p.psiR*.19*cl(p.V/p.sS,.6,1.6)*(1+.35*p.anB+.25*p.anC)+(1-p.bal)*.16*Math.sin(t*8.3),-.80,.80)));QQ.multiply(QT.setFromAxisAngle(B.set(0,0,1),.045+p.stal*.10+.03*Math.sin(t*6.1)*(.3+p.V/p.sS*.2)));
    if(C.init)rider.quaternion.slerp(QQ,1-Math.exp(-dt*16));else rider.quaternion.copy(QQ);rider.position.copy(A).addScaledVector(Y,.045+.012*Math.sin(t*9.3))}
  // elke manoeuvre heeft zijn eigen beweging, vloeiend in elkaar overlopend
  {const up=ss(.5,2.0,p.psiR),dn=ss(.5,2.0,-p.psiR),vr=!p.air&&!p.fl,m=(k,v,s)=>p[k]=mix(p[k],vr?v:0,1-Math.exp(-dt*s));m('anB',up*(1-ss(.42,.66,p.f)),8);m('anC',ss(-1.15,-1.8,p.psi)*ss(.05,.3,p.f)*(p.tube>.3?0:1),6);m('anR',dn*ss(.88,.97,p.f)*ss(1.6,.6,p.d/H),11);m('anS',dn*ss(.58,.80,p.f)*(1-p.anR)*(1-p.anC),10);p.anF=mix(p.anF,p.fl?1:0,1-Math.exp(-dt*9))}
  p.pop=Math.max(0,p.pop-dt);const op=S.ai?1:ss(0,.75,p.t),turn=cl(p.psiR/3,-1,1),tb=p.tube;let cr=.52+.22*Math.abs(turn)+.20*p.pomp*(.6+.4*Math.sin(t*8))+.42*tb+.12*p.stal+.06*Math.sin(t*2.3)+p.pop*.5;if(p.air)cr=.62+.5*p.grab+.15*Math.cos(p.air.t*4);cr=cr*op+1.32*(1-op);
  cr+=.38*p.anB+.22*p.anC+.12*p.anS-.18*p.anR-.10*p.anF;p.crouch=mix(p.crouch,cl(cr,.25,1.34),1-Math.exp(-dt*9));p.lean=mix(p.lean,turn*.85,1-Math.exp(-dt*8));p.tw=mix(p.tw,.35-turn*.75-.75*p.anS-1.0*p.anC-.5*p.anR+.35*p.anB-(p.air?p.air.rv*.06:0),1-Math.exp(-dt*7));Object.assign(pose,{crouch:p.crouch,lean:p.lean,twist:p.tw,fwd:p.pomp*.45-p.stal*.45,bend:.12*tb+.1*Math.abs(turn)+.22*p.anB+.14*p.anC-.10*p.anR,liftF:0,liftB:0,hx:.10*p.anS-.08*p.anR});
  const w=Math.sin(t*3.1)*.05,w2=Math.cos(t*2.7)*.05;A.set(.70,-.02+w+.30*Math.max(0,-turn)-.35*Math.max(0,turn),.06-.34*Math.max(0,turn));B.set(-.62,.18+w2+.42*Math.max(0,turn)-.10*Math.max(0,-turn),-.34-.2*turn);
  if(p.stal>.3)B.lerp(X.set(-.50,-.42,-.68),p.stal*.8);if(tb>.3){A.lerp(X.set(.74,-.22,.05),tb);B.lerp(Y.set(-.42,-.05,-.72),tb*.9)}if(p.air){A.lerp(X.set(.45,.35,.35),.7);B.lerp(Y.set(-.55,.5,-.25),.7);if(p.grab>.02)A.lerp(X.set(.30,-.80,.18),p.grab)}if(!p.air){const w1=(x,y,z)=>X.set(x,y,z),wh=(1-p.bal)*.42; // bottom turn: hand in het water; snap: armen hoog; cutback: achterom; floater: armen wijd
    A.lerp(w1(.62,.18,-.20),p.anB);B.lerp(w1(-.18,-.72,-.62),p.anB);A.lerp(w1(.30,.62,.42),p.anS);B.lerp(w1(-.72,-.18,.10),p.anS);A.lerp(w1(-.05,-.55,.55),p.anC);B.lerp(w1(-.50,.42,-.45),p.anC);A.lerp(w1(.42,.78,.10),p.anR);B.lerp(w1(-.42,.62,-.45),p.anR);A.lerp(w1(.62,.38+.12*Math.sin(t*6),.25),p.anF);B.lerp(w1(-.68,.42-.12*Math.sin(t*6),-.30),p.anF);
    A.y+=wh*Math.sin(t*9.1);B.y+=wh*Math.sin(t*8.3+1.4);A.z+=wh*.6*Math.sin(t*7.3)}
  if(op<1){A.lerp(X.set(.35,-.80,-.32),1-op);B.lerp(Y.set(.10,-.82,-.40),1-op)}
  const k1=1-Math.exp(-dt*8);pose.armF.lerp(A,k1);pose.armB.lerp(B,k1);pose.look.lerp(X.set(1,-.16+(p.air?-.3:0),-.10-.55*Math.max(0,turn)+.35*Math.max(0,-turn)).lerp(B.set(-.45,-.12,.75),p.anC*.9),1-Math.exp(-dt*5));rig.pose(pose);klaarZet(dt)}
const vor3=new V3();function klaarZet(dt){const R=rider.position;if(!C.init){vor3.copy(R)}if(dt>0){const k=1-Math.exp(-dt*12);p.vx=mix(p.vx,cl((R.x-vor3.x)/dt,-40,40),k);p.vy=mix(p.vy,cl((R.y-vor3.y)/dt,-30,30),k);p.vz=mix(p.vz,cl((R.z-vor3.z)/dt,-40,40),k)}vor3.copy(R);rig.un.sway.value=mix(rig.un.sway.value,cl(Math.hypot(p.vx,p.vz)/16,0,1.1),.1);rider.updateMatrixWorld()}
/* ---------- kite neerzetten ---------- */
const kD=new V3(),kS=new V3(),kF=new V3(),kP=new V3(),KQ=new THREE.Quaternion(),barP=new V3(),barA=new V3(),hook=new V3(),LIJN=19;
function kitePlaats(dt,val){let az=p.az||.8,el=p.el||.8;if(p.air&&p.air.lusT>0){const q=p.air.lusA;az+=(p.zij||1)*-.0+Math.sin(q)*.95*(p.zij||1);el=.72+.62*Math.cos(q)}if(val){el=mix(el,.35,.5)}
  kS.set(-wind.z,0,wind.x).multiplyScalar(1);const ce=Math.cos(el);kD.set(0,Math.sin(el),0).addScaledVector(wind,ce*Math.cos(az)).addScaledVector(kS,ce*Math.sin(az)).normalize();kP.copy(rider.position).addScaledVector(kD,LIJN);kP.y=Math.max(kP.y,3.4);
  const m=kite.groep;if(!C.init||!isFinite(m.position.x))m.position.copy(kP);else{A.set(p.vx,p.vy,p.vz).multiplyScalar(dt);m.position.add(A).lerp(kP,1-Math.exp(-dt*7))}
  Y.copy(m.position).sub(rider.position).normalize();kF.copy(wind).multiplyScalar(-1);if(p.air&&p.air.lusT>0){const q=p.air.lusA;kF.set(0,-Math.sin(q),0).addScaledVector(kS,Math.cos(q)*(p.zij||1))}kF.y+=.10;kF.addScaledVector(Y,-kF.dot(Y)).normalize();X.crossVectors(Y,kF).normalize();MM.makeBasis(X,Y,kF);KQ.setFromRotationMatrix(MM);if(C.init)m.quaternion.slerp(KQ,1-Math.exp(-dt*8));else m.quaternion.copy(KQ);m.rotateZ(Math.sin(S.t*2.1)*.02);m.updateMatrixWorld(true)}
function kiteZet(dt){const hx=Math.cos(p.a),hz=Math.sin(p.a);let voor; // aan welke kant hangt de rijder? altijd met de rug naar de wind
  const cr=hx*wind.z-hz*wind.x;voor=cr>=0?1:-1; // +1: wind in de rug vanaf -z kant, kite aan +z
  if(p.voor===undefined)p.voor=voor;if(voor!==p.voor&&Math.abs(cr)>.12){p.voor=voor;rig.bewaar(.35)}voor=p.voor;kitePlaats(dt);
  Zee.op(p.x,p.z,q1);vlakNorm(q1);const water=!p.air;if(!water)Y.set(0,1,0);X.set(hx,0,hz);X.addScaledVector(Y,-X.dot(Y)).normalize();Zz.crossVectors(X,Y);MM.makeBasis(X,Y,Zz);QQ.setFromRotationMatrix(MM);
  if(p.air){QQ.premultiply(QT.setFromAxisAngle(VO,p.air.rot));QQ.multiply(QT.setFromAxisAngle(A.set(0,0,1),cl(p.air.vy*.028,-.22,.35)))}
  const power=cl(p.V/11,0,1.2);const leun=voor*(water?.30*power+.22*p.stal+.16*p.laad:.10)+(water?cl(-p.kr*.13,-.3,.3)*-1:0);QQ.multiply(QT.setFromAxisAngle(A.set(1,0,0),-leun));if(water)QQ.multiply(QT.setFromAxisAngle(A.set(0,0,1),.10+.05*p.stal+.02*Math.sin(S.t*9)*power));
  if(C.init)rider.quaternion.slerp(QQ,1-Math.exp(-dt*(p.air?20:12)));else rider.quaternion.copy(QQ);const zink=p.start>0?Math.max(0,p.start-.6)*.75:0;rider.position.set(p.x,p.y+.045+(water?.015*Math.sin(S.t*11)*power:0)-zink,p.z);rider.updateMatrixWorld();
  // in de houding kijkt het model naar -z; hangt de kite aan +z, dan draait de rijder om
  const om=voor>0;rig.root.rotation.y=om?PI:0;rig.root.updateMatrixWorld();MM.copy(rig.root.matrixWorld).invert();
  const inv=v=>v.applyMatrix4(MM);A.copy(kite.groep.position);inv(A);A.normalize();const c=p.crouch=mix(p.crouch,cl(p.start>0?1.1:.30+.25*p.laad+.18*Math.abs(p.kr)*.4+p.pop*.6+(p.air?.25+.35*p.grab:0)+.05*Math.sin(S.t*3),.15,1.25),1-Math.exp(-dt*9));
  hook.set(0,(.96-.36*c)*rig.legH/.92,-.16);barP.copy(hook).addScaledVector(A,.50-.10*p.pomp+.06*p.laad);barP.y=Math.min(barP.y,1.62*rig.legH/.92);barP.x=cl(barP.x,-.30,.30);const st=cl((p.kr||0)*.16+(p.air&&p.air.lusT>0?.8:0),-.8,.8);barA.set(1,0,0).addScaledVector(A,-A.x).normalize();barA.applyAxisAngle(A,st);
  const sg=om?-1:1;B.set(sg*(p.air?p.air.rot%(2*PI)*0+1:1),-.08,-.35);pose.lookK=pose.lookK||new V3(1,0,0);pose.lookK.lerp(B,1-Math.exp(-dt*6));
  rig.kite({crouch:c,s:sg,bar:barP,barAx:barA,twist:cl((p.kr||0)*.25*sg,-.6,.6),look:pose.lookK,grab:p.grab,tuck:p.air?cl(.25+.6*p.grab,0,.9)*ss(0,.4,p.air.t)*ss(.0,2.0,p.y-Zee.hy(p.x,p.z)):0});
  const M=rig.root.matrixWorld;E.copy(barP).applyMatrix4(M);A.copy(barA).transformDirection(M);kite.bar.position.copy(E);kite.bar.quaternion.setFromUnitVectors(X.set(1,0,0),A);B.copy(hook).applyMatrix4(M);kite.zetLijnen(E,A.clone(),B.clone())}
/* ---------- camera ---------- */
const cp=new V3(),ck=new V3();
function tubeMid(n,o){const j=G.at(n,.5,o1),l=G.lip(n,.55,o2);o.z=mix(j.z,l.z,.52);o.y=mix(j.y,l.y,.50);return o}
function camera(dt){const R=rider.position,klein=innerWidth<innerHeight,H=p.H||S.H;const rit=p.st==='rijd';const tb=rit?ss(.25,.85,p.tube):0;C.b=mix(C.b,tb,1-Math.exp(-dt*5));let fov=62,vF=E.set(p.vx,0,p.vz),kr=7.5,kk=9;const md=S.ai?9:K.cam;
  if(p.st==='val'){const q=p.val;cp.set(R.x-3.2,Math.max(.4,2.4-q*2),R.z+3.4);ck.set(R.x,Math.max(.2,R.y),R.z);kr=5}
  else if(md===3){const o=C.vrij,cy=Math.cos(o.e),h=p.st==='kite'||p.air?1.2:.7;cp.set(R.x+Math.cos(o.a)*cy*o.d,R.y+h+Math.sin(o.e)*o.d,R.z+Math.sin(o.a)*cy*o.d);ck.set(R.x,R.y+h,R.z);fov=klein?70:56;kr=kk=16;if(p.st==='rijd')vF.set(S.vp||0,0,Wz.c);const y=Zee.hy(cp.x,cp.z)+.5;if(cp.y<y)cp.y=y}
  else if(p.st==='peddel'){const hx=Math.cos(p.a),hz=Math.sin(p.a),b=md===1?2.9:md===2?6.5:4.1;cp.set(R.x-hx*b-hz*.35,R.y+(md===1?1.0:md===2?3.2:1.55),R.z-hz*b+hx*.35);ck.set(R.x+hx*3.2,R.y+.55,R.z+hz*3.2);fov=klein?74:62;kr=4.5;kk=6;const y=Zee.hy(cp.x,cp.z)+.75;if(cp.y<y)cp.y=y}
  else if(p.st==='kite'){const a=p.a,hx=Math.cos(a),hz=Math.sin(a),h=p.air?Math.max(0,p.y-p.air.y0):0;
    if(md===9){const q=S.t*.10,rr=9+h*.3;cp.set(R.x+Math.cos(q)*rr+(klein?0:2),R.y+1.2+.8*Math.sin(S.t*.13),R.z+Math.sin(q)*rr);ck.copy(kite.groep.position).lerp(R,.80);ck.y+=.5;fov=klein?70:58}
    else{const b=(md===1?4.0:md===2?11:6.4)+h*.34,vr=p.voor||1;cp.set(R.x-hx*b+hz*vr*(1.5+h*.05),R.y+1.55+(md===2?1.4:0)-h*.10,R.z-hz*b-hx*vr*(1.5+h*.05));ck.copy(kite.groep.position).lerp(R,klein?.80:.86);ck.x+=hx*2.4;ck.z+=hz*2.4;ck.y+=.35;fov=klein?80:66+cl(p.V-8,0,8)*.7;kr=p.air?5:6;kk=7}
    const y=Zee.hy(cp.x,cp.z)+.6;if(cp.y<y)cp.y=y}
  else{strook();const n=p.d/H,xb=p.xb,zc=p.zc,Rz=(R.z-zc),v=cl(p.V/p.sS,1,2.2);vF.set(S.vp||0,0,Wz.c);
    const zt=(zn)=>zn; // meters binnen de golf
    if(md===1){const h=B.copy(rig.p[Surfer.id.head]).applyMatrix4(rider.matrixWorld);X.set(1,0,0).applyQuaternion(rider.quaternion);const kx=mix(.75,1,ss(-.2,.6,X.x));cp.set(h.x-2.0*kx,h.y+.32,h.z+.80*(1-.7*C.b));const y=G.top((cp.x-xb)/H,Zee.in(cp.z-zc,H))*H*p.af+.3;if(C.b<.4&&cp.y<y)cp.y=y;ck.set(h.x+2.2,h.y-.60,h.z+.02);fov=74;kr=kk=20}
    else if(md===2){const cd=mix(p.d+6.2,Math.max(p.d+5,.5*H),C.b),cz=mix(1.75*H+1.5,.80*H,C.b);cp.set(xb+cd,Math.max(G.top(cd/H,Zee.in(cz,H))*H*p.af+.75,.16*H+.45),zc+cz);ck.set(R.x-.3,R.y+.75,R.z);fov=cl(2*Math.atan(3.0/cp.distanceTo(ck))*57.3,18,54)}
    else if(md===9){const k=.5+.5*Math.sin(S.t*.09),cd=p.d+mix(-6,8,k),cz=1.6*H+5+1.6*Math.sin(S.t*.17);cp.set(xb+cd,Math.max(G.top(cd/H,Zee.in(cz,H))*H*p.af+.9,1.2+.8*Math.sin(S.t*.13+1)),zc+cz);ck.set(R.x+(klein?0:-1.2),R.y+.55,R.z);fov=klein?60:48}
    else{const back=(3.2+.50*v+H*.17)*(klein?1.05:1),cd=p.d-back,nd=cd/H,lz=G.lip(Math.max(nd,G.LAND-3),1,o3).z;const zO=Math.max(Rz+2.0+.20*H,nd<.1?(lz+.42)*H:0),yO=Math.max(mix(R.y,.32*H,.55)+.85+.03*H,G.top(nd,Zee.in(zO,H))*H*p.af+.62);A.set(cd,yO,zO);const ct=Math.max(p.d-3.3,(G.LAND-1)*H),m=tubeMid(ct/H,{});B.set(Math.min(ct,p.d-1.3),m.y*H,m.z*H);cp.lerpVectors(A,B,C.b);cp.x+=xb;cp.z+=zc;ck.set(R.x+mix(1.7,1.5,C.b),R.y+mix(.80,.55,C.b),R.z+mix(.03*H,.10,C.b));if(p.air||p.fl){ck.y+=.3;cp.x-=.8;cp.y+=.35}fov=mix(60+6*(v-1),82,C.b);if(klein)fov+=8}}
  if(!C.init){C.pos.copy(cp);C.kijk.copy(ck);C.fov=fov;C.init=true}else{C.fr=Math.max(0,(C.fr||0)-dt);if(C.fr>0){kr*=.55;kk*=.6}C.pos.addScaledVector(vF,dt);C.kijk.addScaledVector(vF,dt);C.pos.lerp(cp,1-Math.exp(-dt*kr));C.kijk.lerp(ck,1-Math.exp(-dt*kk));C.fov=mix(C.fov,fov,1-Math.exp(-dt*4))}
  if(p.st!=='val'&&C.b<.4){const y=Zee.hy(C.pos.x,C.pos.z)+.34;if(C.pos.y<y)C.pos.y=y}
  cam.position.copy(C.pos);p.schud=Math.max(0,p.schud-dt*1.4);const sh=reduce?0:(p.schud*.08+.010*C.b+.004);cam.position.x+=Math.sin(S.t*31)*sh;cam.position.y+=Math.sin(S.t*37+1)*sh;cam.position.z+=Math.sin(S.t*29+2)*sh;cam.up.set(0,1,0);cam.lookAt(C.kijk);cam.fov=C.fov;
  let ox=0,oy=0;if(S.fase==='menu'){const k=$('kaart').getBoundingClientRect();if(k.width>innerWidth*.72)oy=innerHeight*.27;else ox=Math.min(innerWidth*.2,k.width*.42)}C.ox=dt?mix(C.ox,ox,1-Math.exp(-dt*5)):ox;C.oy=dt?mix(C.oy,oy,1-Math.exp(-dt*5)):oy;if(C.ox>1||C.oy>1)cam.setViewOffset(innerWidth,innerHeight,-C.ox,C.oy,innerWidth,innerHeight);else if(cam.view&&cam.view.enabled)cam.clearViewOffset();
  cam.updateProjectionMatrix();cam.updateMatrixWorld();U.cam.value.copy(cam.position);U.pa.value=2*Math.tan(cam.fov*PI/360)/HH}
/* ---------- tekenen ---------- */
function teken(dt){scene.updateMatrixWorld();skyM.uniforms.iv.value.copy(MM.extractRotation(cam.matrixWorld)).multiply(cam.projectionMatrixInverse);const R=rider.position;Zee.stap(R.z,cam);Decor.extraStap(S.t,LU());
  // schaduw van de golf op de surfer
  Zee.op(R.x,R.z,q1);const sn=U.sun.value,H=q1.H,zn=(R.z-q1.zc)/H,zz=Math.max(zn,0)/Math.max(.05,-sn.z),y=(R.y+.9)/H+zz*sn.y,hh=G.h(cl(q1.d+zz*sn.x,-60,200))*q1.af;Surfer.U.sh.value=mix(1,mix(.12,1,ss(hh-.10,hh+.18,y))*(1-.55*p.tube),zn>-.2&&zn<8?1:0);Surfer.U.tube.value=(p.tube||0)*.85;
  U.surf.value.set(R.x,R.y+.5,R.z,p.onderT||p.duik>0&&p.duik<1?0:p.air?.4:1);const su=Decor.sprayU;su.camV.value.set(p.vx,p.vy,p.vz);const ia=p.st==='rijd'?p.i:Zee.nr(cam.position.z),za=Zee.top(ia);su.act.value.set(Zee.xbz(za),za,Zee.hg(ia));
  if(boei.visible){const x=LU(),z=0,y=Zee.hy(x,z);boei.position.set(x,y+.12,z);boei.rotation.set(.10*Math.sin(S.t*1.3),0,.12*Math.sin(S.t*1.7+1))}
  Decor.flush();trD+=dt;Zee.trailStep(r,trD);trD=0;Surfer.shadow(r,scene,A.copy(R).setY(R.y+(p.st==='peddel'?.2:.75)),null);
  r.autoClear=true;r.setRenderTarget(rt);r.render(scene,cam);brM.uniforms.T.value=rt.texture;brM.uniforms.px.value.set(1/W,1/HH);Lucht.quad(r,brM,b1);for(let i=0;i<2;i++){const s=i?3:1;blM.uniforms.T.value=b1.texture;blM.uniforms.px.value.set(4*s/W,0);Lucht.quad(r,blM,b2);blM.uniforms.T.value=b2.texture;blM.uniforms.px.value.set(0,4*s/HH);Lucht.quad(r,blM,b1)}
  const u=poM.uniforms;u.T.value=rt.texture;u.B.value=b1.texture;u.lens.value=p.lens;u.onder.value=p.onderN||0;u.wit.value=S.flits||0;Lucht.quad(r,poM,null)}
/* ---------- HUD ---------- */
const nf=n=>Math.round(n).toLocaleString('nl-NL'),kom=(n,d)=>n.toFixed(d).replace('.',','),jury=x=>Math.min(10,10*(1-Math.exp(-x/2800))),juryK=x=>Math.min(10,10*(1-Math.exp(-x/1150)));
function roep(a,b,g){const e=$('roep');e.replaceChildren();const t=document.createElement('b');t.textContent=a;e.append(t);if(b){const s=document.createElement('span');s.textContent=b;e.append(s)}e.className='';void e.offsetWidth;e.className='on'+(g?' groot':'');if(!g&&/\+/.test(b||''))Geluid.toon([660,880],.07,.06)}
let hT=0;function hint(t,s){if($('hint').textContent!==t)$('hint').textContent=t;$('hint').className='on';hT=s||3}
const groot=(lab,v)=>{const e=$('tube');if(v===null){e.hidden=true;return}e.hidden=false;e.firstElementChild.textContent=lab;e.lastElementChild.textContent=v};function tubeHud(t){groot('In de tube',t?kom(t,1)+' s':null)}function hoogHud(h){groot('Hoogte',h?kom(h,1)+' m':null)}
let doelT='';function doel(){let d='';if(K.modus==='oefen'&&p.st!=='val'&&!isKite())d=OEF[S.oef][0]+': '+OEF[S.oef][1].toLowerCase();else if(p.st==='peddel'){const dx=LU()-p.x,dz=-p.z,a=Math.hypot(dx,dz);if(a>30&&!(p.goed&&p.eta<4&&Math.sin(p.a)>.1))d='Peddel naar de oranje boei: '+Math.round(a)+' m';else if(p.goed&&p.eta<3.4&&p.eta>-.8)d=p.auto?'Daar komt hij!':phone?'Nu! Tik op Pak golf':'Nu! Druk op spatie of peddel naar het strand';else if(p.goed)d='Golf over '+Math.max(1,Math.round(p.eta))+' s, blijf hier';else d='Wacht op een grotere golf'}
  else if(p.st==='kite'&&!p.air&&p.t<14&&S.golven<1)d=p.hoogw?'Te hoog aan de wind, stuur wat af':phone?'Houd Spring vast en laat los':'Houd spatie vast en laat los';else if(p.st==='kite'&&p.hoogw&&!p.air)d='Te hoog aan de wind, stuur wat af';if(!d&&K.modus==='carriere'&&!isKite()&&p.st==='rijd')d=OPDR[S.opdr].t;if(d!==doelT){doelT=d;$('doelt').textContent=d;$('doel').hidden=!d}const w=p.st==='peddel'&&!p.bij&&K.modus!=='oefen';$('pijl').toggleAttribute('hidden',!w);if(w){const h=Math.atan2(-p.z,LU()-p.x)-p.a;$('pijl').style.transform=`rotate(${h}rad)`}}
const kc=$('kaartje'),k2=kc.getContext('2d');let kT=0;function kaartje(){const D=2*(kc.clientWidth||120);if(kc.width!==D){kc.width=kc.height=D}const c=k2,R=D/2,sc=R/(isKite()?150:105),a=p.st==='rijd'?0:p.st==='val'?0:p.a;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,D,D);c.save();c.beginPath();c.arc(R,R,R-2,0,7);c.clip();c.fillStyle='#0a4a59';c.fillRect(0,0,D,D);c.translate(R,R);c.rotate(-PI/2-a);c.scale(sc,sc);c.translate(-p.x,-p.z);
  c.fillStyle='#d9c08c';c.fillRect(p.x-400,Wz.Zs,800,400);const n0=Zee.nr(p.z);for(let i=n0-4;i<=n0+4;i++){const z=Zee.top(i),af=Zee.af(z);if(af<.05)continue;const xb=Zee.xbz(z),h=Zee.hg(i)/S.H;c.globalAlpha=af*(.35+.5*h);c.lineWidth=2.2+2.2*h;c.strokeStyle='#8fd0d6';c.beginPath();c.moveTo(xb,z);c.lineTo(p.x+300,z);c.stroke();c.globalAlpha=af;c.lineWidth=8;c.strokeStyle='#fff';c.beginPath();c.moveTo(p.x-300,z);c.lineTo(Math.max(p.x-300,xb),z);c.stroke()}
  c.globalAlpha=1;if(!isKite()){c.fillStyle='#ff6a2b';c.beginPath();c.arc(LU(),0,6/sc*1.5,0,7);c.fill()}c.restore();
  c.save();c.translate(R,R);if(p.st==='rijd')c.rotate(PI/2+cl(-p.psi*.0,0,0));c.rotate(p.st==='rijd'?-PI/2:0);c.fillStyle='#fff';c.strokeStyle='#03222b';c.lineWidth=3;c.beginPath();c.moveTo(0,-13);c.lineTo(9,10);c.lineTo(0,5);c.lineTo(-9,10);c.closePath();c.stroke();c.fill();c.restore();
  if(isKite()){c.save();c.translate(R,R);c.rotate(Math.atan2(wind.z,wind.x)-PI/2-a);c.strokeStyle='#ff6a2b';c.lineWidth=5;c.beginPath();c.moveTo(-R*.86,0);c.lineTo(-R*.52,0);c.moveTo(-R*.64,-9);c.lineTo(-R*.50,0);c.lineTo(-R*.64,9);c.stroke();c.restore()}}
const zt=(i,t)=>{const e=$(i);if(e.textContent!==t)e.textContent=t},vis=(i,v)=>{const e=$(i);if(e.hidden===v)e.hidden=!v};
function hud(dt){if(hT>0){hT-=dt;if(hT<=0)$('hint').className=''}if(ritT>0){ritT-=dt;if(ritT<=0)$('rit').hidden=true}zt('kmh',String(Math.round(kmu())));const kt=isKite(),pd=p.st==='peddel';zt('pt',nf(S.totaal+(p.st==='rijd'?p.punten:0)));zt('js',S.scores.length?kom(beste(),1):'0,0');zt('jl',kt?'beste 3':'beste 2');
  if(S.duur<1e8){const q=Math.max(0,S.duur-S.tijdS);zt('tijd',Math.floor(q/60)+':'+String(Math.floor(q%60)).padStart(2,'0'))}else zt('tijd',K.modus==='eind'?'Levens '+S.levens:K.modus==='big'?'Poging '+Math.min(3,S.pog+1)+' van 3':K.modus==='carriere'?'Opdracht '+(S.opdr+1):K.modus==='oefen'?'Oefenen':S.g.naam);
  zt('gnr',K.modus==='oefen'?OEF.filter(q=>geleerd[q[0]]).length+' van 8 geleerd':kt?S.golven+(S.golven===1?' sprong':' sprongen'):S.golven+(S.golven===1?' golf':' golven'));doel();vis('lift',pd&&p.spoel<=0&&!S.sleep&&Math.hypot(LU()-p.x,p.z)>60);
  const gk=pd&&p.goed&&p.eta<4.6&&p.eta>-.6&&!p.auto;zt('bspring',pd?(gk?'Pak golf':'Duik'):'Spring');$('bspring').classList.toggle('nu',!!gk);zt('bvoort',pd?'Peddel':'Voor');vis('bachter',!pd);vis('btruc',!pd);vis('bloop',kt);const l=kt?Math.round(p.laad*100):0;if(l!==hud.l){hud.l=l;$('bspring').style.setProperty('--laad',l+'%')}kT-=dt;if(kT<0){kT=.06;kaartje()}}
/* kaartje na elke golf, met de vijf onderdelen van de jury */
let ritT=0;function ritKaart(r,uit){if(K.modus==='oefen')return;const n=Math.max(1,r.n);zt('rs',kom(r.sc,1));zt('rt',uit?(r.n?'Golf uitgereden':'Rustig uitgereden'):p.reden||'Wipe-out');const v=[['Moeilijkheid',r.mo/n],['Snelheid',r.sn/n],['Controle',r.co/n],['Uitvoering',r.ui/n],['Combinaties',Math.min(1,(r.combo||0)/6)]];$('rb').replaceChildren(...v.map(([t,x])=>{const d=document.createElement('div'),a=document.createElement('span'),b=document.createElement('i');a.textContent=t;b.style.setProperty('--w',Math.round((r.n?x:0)*100)+'%');d.append(a,b);return d}));$('rit').hidden=false;ritT=7;S.ritBuf=null;S.ritB=1.1}
/* ---------- herhaling: de laatste 14 seconden opnieuw, met filmcamera's ---------- */
function neemOp(){const b=S.buf||(S.buf=[]);if(b.length&&S.t-b[b.length-1].t<.03)return;const e={t:S.t,rp:rider.position.toArray(),rq:rider.quaternion.toArray(),ry:rig.root.rotation.y,hp:rig.b[0].position.toArray(),q:new Float32Array(80),p:{x:p.x,z:p.z,y:p.y,st:p.st,i:p.i,V:p.V,sS:p.sS,H:p.H,psiR:p.psiR,kr:p.kr,tube:p.tube,f:p.f,d:p.d,zc:p.zc,xb:p.xb,af:p.af,Mm:p.Mm,vx:p.vx,vy:p.vy,vz:p.vz,stal:p.stal,laad:p.laad,voor:p.voor,onderT:p.onderT,duik:p.duik,act:p.act,ph:p.ph,a:p.a,t:p.t,lucht:!!p.air}};rig.b.forEach((o,i)=>o.quaternion.toArray(e.q,i*4));
  if(isKite())e.k={p:kite.groep.position.toArray(),q:kite.groep.quaternion.toArray(),bp:kite.bar.position.toArray(),bq:kite.bar.quaternion.toArray(),l:kite.lines.geometry.attributes.position.array.slice()};b.push(e);while(b.length&&S.t-b[0].t>14)b.shift()}
const Q1=new THREE.Quaternion(),Q2=new THREE.Quaternion(),V1=new V3(),V2=new V3();
function herhaal(){const b=ritT>0&&S.ritBuf||S.buf;if(!b||b.length<40)return;$('rit').hidden=true;S.pauze=false;S.rep={b,t:b[0].t,e:b[b.length-1].t,oud:Object.assign({},p),ot:S.t,i:0,shot:-1};C.vrij.d=7;scherm('');$('hud').hidden=true;$('reph').hidden=false}
function repStop(){const q=S.rep;if(!q)return;S.rep=null;S.t=q.ot;U.t.value=S.t;for(const k in p)delete p[k];Object.assign(p,q.oud);$('reph').hidden=true;C.init=false;if(q.na)q.na();else{$('hud').hidden=false}}
function repTik(dt){const q=S.rep,b=q.b;while(q.i<b.length-2&&b[q.i+1].t<=q.t)q.i++;if(b[q.i+1].t-b[q.i].t>.25&&q.i<b.length-2){q.i++;q.t=b[q.i].t;C.init=false}const e=b[q.i],f=b[q.i+1],u=cl((q.t-e.t)/Math.max(.001,f.t-e.t),0,1);const langz=e.p.lucht||Math.abs(e.p.psiR||0)>2.4||e.p.tube>.5;q.v=mix(q.v||1,langz?.45:1,1-Math.exp(-dt*5));q.t+=dt*q.v;S.t=q.t;U.t.value=S.t;Object.assign(p,e.p);p.air=e.p.lucht?{y0:0,t:1}:null;p.lens=0;p.onderN=p.onderT||0;
  rider.position.lerpVectors(V1.fromArray(e.rp),V2.fromArray(f.rp),u);rider.quaternion.slerpQuaternions(Q1.fromArray(e.rq),Q2.fromArray(f.rq),u);rig.root.rotation.y=e.ry;rig.b.forEach((o,i)=>o.quaternion.slerpQuaternions(Q1.fromArray(e.q,i*4),Q2.fromArray(f.q,i*4),u));rig.b[0].position.lerpVectors(V1.fromArray(e.hp),V2.fromArray(f.hp),u);
  if(e.k){kite.groep.position.lerpVectors(V1.fromArray(e.k.p),V2.fromArray(f.k.p),u);kite.groep.quaternion.slerpQuaternions(Q1.fromArray(e.k.q),Q2.fromArray(f.k.q),u);kite.bar.position.lerpVectors(V1.fromArray(e.k.bp),V2.fromArray(f.k.bp),u);kite.bar.quaternion.fromArray(e.k.bq);const a=kite.lines.geometry.attributes.position;for(let i=0;i<a.array.length;i++)a.array[i]=mix(e.k.l[i],f.k.l[i],u);a.needsUpdate=true}
  // elke paar seconden een ander standpunt, daarna rustig meebewegen
  const n=Math.floor((q.t-b[0].t)/3.6)%4;const R=rider.position,sr=e.p.st==='rijd';if(n!==q.shot){q.shot=n;q.a0=sr?[.35,1.35,-.15,2.2][n]:[.6,2.4,4,5.4][n];q.d=[7,5.5,10,4.2][n];q.h=[.9,1.6,3.2,.7][n];C.init=false}
  if(!sleep.size)q.a0+=dt*.10;const a=q.a0+(C.vrij.a-2.4),d=q.d*C.vrij.d/7;cp.set(R.x+Math.cos(a)*d,R.y+q.h+Math.sin(C.vrij.e-.22)*d,R.z+Math.sin(a)*d);if(sr&&e.p.tube>.4)cp.set(R.x+4.6,R.y+.7,R.z+1.0);const y=Zee.hy(cp.x,cp.z)+.45;if(cp.y<y)cp.y=y;ck.set(R.x,R.y+.75,R.z);if(!C.init){C.pos.copy(cp);C.kijk.copy(ck);C.init=true}else{E.set(p.vx*q.v,0,p.vz*q.v).multiplyScalar(dt);C.pos.add(E).lerp(cp,1-Math.exp(-dt*6));C.kijk.add(E).lerp(ck,1-Math.exp(-dt*10))}
  cam.position.copy(C.pos);cam.up.copy(VO);cam.lookAt(C.kijk);cam.fov=innerWidth<innerHeight?62:46;if(cam.view&&cam.view.enabled)cam.clearViewOffset();cam.updateProjectionMatrix();cam.updateMatrixWorld();U.cam.value.copy(cam.position);U.pa.value=2*Math.tan(cam.fov*PI/360)/HH;rider.updateMatrixWorld();sproei(dt*q.v);$('repb').style.transform=`scaleX(${(q.t-b[0].t)/(q.e-b[0].t)})`;if(q.t>=q.e-.05)repStop()}
/* ---------- spelverloop ---------- */
const beste=()=>{const b=[...S.scores].sort((a,b)=>b-a);return b.slice(0,isKite()?3:2).reduce((a,b)=>a+b,0)};
const scherm=n=>{for(const e of document.querySelectorAll('.pan,#menu'))e.hidden=e.id!==n;$('hud').hidden=S.fase!=='spel';document.body.dataset.fase=S.fase};
const VIJAND=[['Milan','Noor','Sem'],['Jurre','Yara','Finn'],['Kai','Lotte','Dex']];
/* overgang zonder sprong in beeld */
function snij(f){if(S.snij)return;S.snij=1;$('sluier').classList.add('dicht');setTimeout(()=>{f();S.snij=0;requestAnimationFrame(()=>$('sluier').classList.remove('dicht'))},TEST?0:380)}
async function begin(){Geluid.start();Geluid.vol=K.vol/100;Object.assign(S,{totaal:0,golven:0,scores:[],levens:3,maxPunt:0,puntNaam:'',tubes:0,besteTube:0,snelst:0,hoogst:0,comboMax:0,tijdS:0,uitl2:false,pog:0,sleep:0,oefOk:0,gehaald:false,telop:{n:0},laatsteRit:null,opdr:Math.min(car.n,OPDR.length-1),rep:null,duur:K.modus==='heat'?(K.sport==='kite'?150:240):1e9});S.oef=Math.max(0,OEF.findIndex(q=>!geleerd[q[0]]));bewaar();
  if(S.tijd!==K.tijd){$('laad').hidden=false;await zetTijd(K.tijd,laden);$('laad').hidden=true}const kt=K.sport==='kite',st=S.g?SPOTS[spotNu()].ster:2,lv=(kt?[14,16,19,21,23]:[7.5,9.5,11,12.5,13.5])[st-1];S.vijand=VIJAND[Math.min(2,st>>1)].map((n,i)=>({n,s:cl(lv+(i-1)*(kt?3:2.1)+(Math.random()-.5)*2.6,3,kt?28:18.9)}));
  S.fase='spel';S.pauze=false;$('rit').hidden=true;spawn(false);scherm('');$('roep').className='';tubeHud(0);doelT='';document.body.classList.toggle('slepen',K.sturen==='slepen');if(K.modus==='big'||K.modus==='oefen'){if(!kt)sleepIn()}
  const sl=phone&&K.sturen==='slepen';hint(kt?(sl?'Sleep opzij om te sturen. Houd Spring vast, laat los en vlieg.':phone?'Stuur met links en rechts. Houd Spring vast, laat los en vlieg.':'← → sturen, ↑ meer kracht, spatie vasthouden en loslaten om te springen, Q kiteloop'):K.modus==='carriere'?OPDR[S.opdr].t:K.modus==='big'?'De jetski trekt je op de golf. Blijf voor het schuim.':K.modus==='oefen'?'Vallen telt niet. Probeer de truc zo vaak als je wilt.':phone?'Peddel naar de boei. Komt er een golf, tik dan op Pak golf.':'↑ peddelen, ← → sturen. Komt er een golf, druk dan op spatie.',6)}
function eindeCheck(){if(S.fase==='spel'&&S.duur<1e8&&S.tijdS>=S.duur)eind()}
const recKey=()=>(K.sport==='kite'?'kite.':'')+K.modus+'.'+spotNu();
function eind(){if(S.fase!=='spel')return;$('rit').hidden=true;S.sleep=0;S.fase='eind';const heat=K.modus==='heat'||K.modus==='big',kt=isKite(),tot=beste(),mx=kt?30:20;const key_=recKey(),val=heat?+tot.toFixed(1):Math.round(S.totaal),rec=val>0&&(!best[key_]||val>best[key_]);if(rec)best[key_]=val;bewaar();
  $('weer').textContent='Nog een keer';if(K.modus==='carriere'&&!kt&&S.gehaald){const l=S.opdr+1>=OPDR.length;if(car.n===S.opdr)car.n++;bewaar();$('e1').textContent=l?'Carrière voltooid!':'Opdracht gehaald!';$('e2').textContent=kom(S.laatsteRit.sc,1);$('e2b').textContent=l?'Je hebt alle surfspots veroverd.':'Volgende op '+SPOTS[OPDR[S.opdr+1].s].naam+': '+OPDR[S.opdr+1].t.toLowerCase();$('lijst').replaceChildren();$('weer').textContent=l?'Nog een keer surfen':'Volgende opdracht';Geluid.toon([523,659,784,1047],.13,.10);S.opdr=undefined}
  else if(K.modus==='big'){$('e1').textContent=rec?'Nieuw record!':'Big wave';$('e2').textContent=kom(tot,1);$('e2b').textContent='van 20 punten, je 2 beste golven';$('lijst').replaceChildren()}
  else if(heat){const l=[...S.vijand,{n:'Jij',s:tot,ik:1}].sort((a,b)=>b.s-a.s),pl=l.findIndex(q=>q.ik)+1;$('e1').textContent=pl===1?'Gewonnen!':pl+'e plaats';$('e2').textContent=kom(tot,1);$('e2b').textContent='van '+mx+' punten, je '+(kt?'3 beste sprongen':'2 beste golven');$('lijst').replaceChildren(...l.map((q,i)=>{const e=document.createElement('li');if(q.ik)e.className='ik';for(const x of[i+1,q.n,kom(q.s,1)]){const s=document.createElement('span');s.textContent=x;e.append(s)}return e}));if(pl===1)Geluid.toon([523,659,784,1047],.13,.10)}
  else{$('e1').textContent=rec?'Nieuw record!':'Uitgesurft';$('e2').textContent=nf(S.totaal);$('e2b').textContent='punten';$('lijst').replaceChildren()}
  const rij=[['Beste onderdeel',S.maxPunt?S.puntNaam+' '+nf(S.maxPunt):'geen'],kt?['Hoogste sprong',kom(S.hoogst,1)+' m']:['Tubes',S.tubes+(S.besteTube?' (langste '+kom(S.besteTube,1)+' s)':'')],...(kt?[]:[['Langste combo',S.comboMax?S.comboMax+' manoeuvres':'geen']]),['Topsnelheid',Math.round(S.snelst)+' km/u'],['Jouw record',best[key_]?(heat?kom(best[key_],1):nf(best[key_])):'nog geen']];$('cijfers').replaceChildren(...rij.flatMap(([a,b])=>{const x=document.createElement('dt'),y=document.createElement('dd');x.textContent=a;y.textContent=b;return[x,y]}));scherm('eind');spawn(true);$('weer').focus({preventScroll:true})}
function menu(){S.fase='menu';S.pauze=false;S.opdr=undefined;S.sleep=0;$('rit').hidden=true;spawn(true);scherm('menu');toonKeuze();for(const g of['modi','spots']){const b=$(g).querySelector('[aria-pressed=true]');if(b)$(g).scrollLeft=b.offsetLeft-$(g).clientWidth/2+b.offsetWidth/2}}
function pauze(a){if(a&&S.rep)repStop();S.pauze=a;scherm(a?'pauze':'');$('hud').hidden=a;if(a)$('verder').focus({preventScroll:true});for(const k in key)key[k]=false;tch.id=null;stk.hidden=true}
const CN=['volgen','dichtbij','fotograaf','vrij, sleep om te draaien'];function wisselCam(){K.cam=(K.cam+1)%4;C.init=false;bewaar();hint('Camera: '+CN[K.cam],1.6)}
const inVol=()=>document.fullscreenElement||document.webkitFullscreenElement;function volscherm(){const e=document.documentElement;try{if(inVol())(document.exitFullscreen||document.webkitExitFullscreen).call(document);else{const q=e.requestFullscreen||e.webkitRequestFullscreen;if(q){const x=q.call(e);x&&x.catch&&x.catch(()=>{})}}}catch(x){}}
if(!(document.documentElement.requestFullscreen||document.documentElement.webkitRequestFullscreen)||document.fullscreenEnabled===false)for(const b of document.querySelectorAll('[data-vol]'))b.hidden=true;
const mk=(t,k,x)=>{const e=document.createElement(t);if(k)e.className=k;if(x!==undefined)e.textContent=x;return e};
function toonKeuze(){const kt=K.sport==='kite',ml=MODI[K.sport];if(!ml.some(m=>m[0]===K.modus))K.modus='vrij';
  $('modi').replaceChildren(...ml.map(([v,n])=>{const b=mk('button','',n);b.dataset.v=v;return b}));
  if(!$('spots').children.length)$('spots').replaceChildren(...SPOTS.map((q,i)=>{const b=mk('button','spot');b.dataset.v=i;const im=mk('i');im.style.backgroundPosition=i*25+'% 0';const st=mk('em');st.setAttribute('aria-label','Moeilijkheid '+q.ster+' van 5');for(let k=0;k<5;k++)st.append(mk('u',k<q.ster?'vol':''));const t=mk('span');t.append(mk('b','',q.naam),mk('small','',q.kort),st);b.append(im,t);return b}));
  for(const g of document.querySelectorAll('[data-k]'))for(const b of g.children)b.setAttribute('aria-pressed',String(K[g.dataset.k])===b.dataset.v);
  const cr=K.modus==='carriere'&&!kt,bg=K.modus==='big'&&!kt;$('spots').hidden=cr||bg;$('opdr').hidden=!(cr||bg);if(cr){const n=Math.min(car.n,OPDR.length-1),o=OPDR[n];zt('ok1',car.n>=OPDR.length?'Alles gehaald':'Opdracht '+(n+1)+' van '+OPDR.length+', '+SPOTS[o.s].naam);zt('ok2',o.t);$('ob').replaceChildren(...OPDR.map((_,i)=>mk('u',i<car.n?'vol':i===n?'nu':'')))}if(bg){zt('ok1','Titaan, 8 meter');zt('ok2','De jetski trekt je op de golf. Drie pogingen, je twee beste tellen.');$('ob').replaceChildren()}
  zt('start',kt?'Lanceer de kite':cr?'Naar '+SPOTS[spotNu()].naam:bg?'Pak de reus':K.modus==='oefen'?'Ga oefenen':'De zee op');zt('plankn',PLANK[K.plank][0]);const c=q=>`rgb(${q.map(x=>Math.round(255*Math.pow(x,1/2.2))).join()})`;$('plank').querySelector('i').style.background=`linear-gradient(90deg,${PLANK[K.plank].slice(2).map((q,i)=>`${c(q)} ${i*33.3}% ${(i+1)*33.3}%`).join()})`;
  const b=best[recKey()],cj=K.modus==='heat'||bg;zt('rec',K.modus==='vrij'?(kt?'Vaar en vlieg zo lang je wilt':SPOTS[K.spot].tekst):K.modus==='oefen'?OEF.filter(q=>geleerd[q[0]]).length+' van de 8 trucs geleerd':cr?'Haal opdrachten en speel nieuwe spots vrij':b?'Jouw record hier: '+(cj?kom(b,1)+' van '+(kt?30:20):nf(b)+' punten'):K.modus==='heat'?(kt?'2,5 minuut, je 3 beste sprongen tellen':'4 minuten, je 2 beste golven tellen'):bg?'Nog geen record':'3 levens, verzamel zoveel mogelijk punten');
  for(const v of document.querySelectorAll('.volr')){v.value=K.vol;v.style.setProperty('--p',K.vol+'%')}for(const e of document.querySelectorAll('[data-s]'))e.hidden=e.dataset.s!==K.sport}
document.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;const g=b.closest('[data-k]');if(g){const k=g.dataset.k,v=isNaN(+b.dataset.v)?b.dataset.v:+b.dataset.v;if(K[k]===v)return;K[k]=v;bewaar();toonKeuze();if(k==='wie')kiesWie();if(S.fase==='menu'){if(k==='spot'||k==='modus')b.scrollIntoView({behavior:reduce?'auto':'smooth',block:'nearest',inline:'center'});if(k==='sport'||k==='spot'||k==='modus'&&spotNu()!==S.sn)snij(()=>spawn(true));if(k==='tijd'){$('sluier').classList.add('dicht');await new Promise(q=>setTimeout(q,TEST?0:380));S.bezig=true;await zetTijd(K.tijd,()=>new Promise(q=>setTimeout(q,0)));S.bezig=false;$('sluier').classList.remove('dicht')}}if(k==='beeld')$('beeldn').hidden=false;if(k==='sturen')document.body.classList.toggle('slepen',K.sturen==='slepen');return}
  switch(b.id){case'start':case'weer':begin();break;case'plank':K.plank=(K.plank+1)%PLANK.length;kiesPlank();bewaar();toonKeuze();break;case'naarmenu':case'stop':menu();break;case'klaar':S.pauze=false;eind();break;case'verder':pauze(false);Geluid.start();break;case'bpauze':pauze(true);break;case'bcam':wisselCam();break;case'lift':lift();break;case'herh':case'herh2':herhaal();break;case'repx':repStop();break;case'uitleg':$('hulp').hidden=false;$('hulp').scrollTop=0;$('hulpok').focus({preventScroll:true});break;case'hulpok':$('hulp').hidden=true;break}if(b.dataset.vol!==undefined)volscherm()});
for(const v of document.querySelectorAll('.volr'))v.addEventListener('input',()=>{K.vol=+v.value;Geluid.vol=K.vol/100;v.style.setProperty('--p',K.vol+'%');bewaar()});
/* ---------- lus ---------- */
const laden=q=>{const b=$('lb');if(b)b.style.transform=`scaleX(${q})`;return new Promise(x=>setTimeout(x,0))};let gem=16,tel=0,mw=6;
function stap(dt){S.t+=dt;if(S.ritB>0){S.ritB-=dt;if(S.ritB<=0)S.ritBuf=S.buf.slice()}
  // na een rit ver van de piek haalt de jetski je vanzelf op
  if(S.op>0&&!S.ai){S.op-=dt;if(p.st!=='peddel'||p.act>.5&&inp.y>.3&&Math.sin(p.a)<-.3&&p.z<130)S.op=0;else if(S.op<=0&&S.sleep<=0&&Math.hypot(p.x-LU(),p.z)>90)snij(lift)}
  if(S.sleep>0&&!S.ai&&p.st==='peddel'){S.sleep-=dt;if(S.sleep<=0)sleepIn()}U.t.value=S.t;if(S.ai){if(p.st==='kite')kiteAi(dt);else golfAi()}if(p.st==='rijd')rijd(dt);else if(p.st==='peddel')peddel(dt);else if(p.st==='kite')kiteStap(dt);else if(p.st==='val')val(dt)}
function tik(dt){if(!S.ai)leesInvoer();S.flits=Math.max(0,(S.flits||0)-dt*2.4);p.lens=Math.max(0,p.lens-dt*.45);const f=S.fase,n=Math.max(1,Math.ceil(dt/.0085));for(let i=0;i<n;i++){stap(dt/n);if(S.fase!==f)break}
  if(S.fase==='spel'){S.tijdS+=dt;if(S.duur<1e8&&S.tijdS>=S.duur&&(p.st==='peddel'||(p.st==='kite'&&!p.air))){eind();return}}
  p.onderN=mix(p.onderN||0,p.onderT||(p.duik>.25&&p.duik<1.0?.85:0),1-Math.exp(-dt*(p.onderT||p.duik>.2?14:6)));zet(dt);camera(dt);sproei(dt);if(S.fase==='spel'){hud(dt);neemOp()}
  Zee.op(p.x,p.st==='rijd'?p.zc:p.z,q1);const near=ss(5,-.5,Math.max(q1.d,-1))*ss(9,1,Math.abs(q1.zn))*q1.af,kt=p.st==='kite';Geluid.step({s:cl((kt?p.V+4:p.st==='rijd'?p.V:2)/16,0,1),na:near*(p.st==='rijd'?1:.75)+.12,gr:S.H/4*.7+.3,tube:p.tube||0,turn:ss(.6,3,Math.abs(kt?p.kr*1.4:p.psiR||0)),op:p.air||p.st==='val'||p.st==='peddel'?0:1,onder:(p.onderN||0)>.5,stil:false});mw-=dt;if(mw<0){mw=7+Math.random()*14;Geluid.meeuw()}}
let vor=0;let rust=false;function lus(ms){requestAnimationFrame(lus);if(rust&&ms-vor<30)return;const raw=ms-vor;vor=ms;if(S.pauze||S.bezig){Geluid.step({s:0,na:.1,gr:.5,tube:0,turn:0,op:0,stil:S.pauze});return}const dt=Math.min(.05,Math.max(.001,raw/1000));if(S.rep)repTik(dt);else tik(dt);teken(dt);
  // alleen als het echt hapert gaat de scherpte iets omlaag
  if(raw<900){gem=mix(gem,raw,.05);tel++;if(tel>80){if(gem>21.5&&schaal>.60){schaal=Math.max(.6,schaal*.88);maat();tel=0}else if(!rust&&schaal<=.61&&gem>24&&tel>200){rust=true;gem=33;tel=0}/* rustige 30 beelden per seconde als 60 niet lukt */else if(!rust&&gem<17.4&&schaal<1&&tel>420){schaal=Math.min(1,schaal*1.08);maat();tel=0}}}}
window.SPEL={SPOTS,OPDR,OEF,car,geleerd,herhaal,repTik,repStop,sleepIn,toonKeuze,kw,S,p,K,C,inp,key,tik,teken,begin,menu,spawn,lift,wip,eind,rig:()=>rig,rider,cam,jury,beste,kite,zetTijd,LU};
(async()=>{await laden(.05);await zetTijd(K.tijd,q=>laden(.1+q*.8));await Decor.wacht();menu();tik(.016);teken(.016);$('laad').hidden=true;document.body.classList.add('klaar');if(!TEST)requestAnimationFrame(t=>{vor=t;lus(t)});else window.KLAAR=true})().catch(e=>{console.error(e);$('laad').hidden=true;$('fout').hidden=false});
}

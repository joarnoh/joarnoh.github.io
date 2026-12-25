/* Prijzenpagina: elk pakket komt een stap verder uit het scherm van de laptop. */
{
const vt=window.JHT||(s=>s),EN=!!window.JHT;const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],root=document.documentElement;
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),glad=t=>t*t*(3-2*t),lerp=(a,b,t)=>a+(b-a)*t,TAU=Math.PI*2;
const store={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{localStorage.setItem(k,v)}catch{}}},mq=matchMedia('(prefers-reduced-motion:reduce)');
let still=store.get('jh-still')===null?mq.matches:store.get('jh-still')==='1',W3=null;
const nogEens=async(f,n=3)=>{for(let i=1;;i++)try{return await f()}catch(e){if(i>=n)throw e;await new Promise(o=>setTimeout(o,500*i))}};

/* ───── Plek op de pagina: t loopt van 0 (kop) via 1 tot en met 4 (pakketten) naar 5 (weg) ───── */
const pk=$('#pakketten'),stuk=$$('.pk'),tabs=$$('#tabs button'),rol=$('#rol'),PRIJS=['0295','0595','0995','1695'];
const meter=document.createElement('div');meter.style.cssText='position:fixed;top:0;left:0;width:1px;height:100vh;height:100svh;visibility:hidden;pointer-events:none';document.body.append(meter);
let H=innerHeight,top0=0,SEG=1,lager=1e9;const meet=()=>{H=meter.offsetHeight||innerHeight;top0=pk.getBoundingClientRect().top+scrollY;SEG=(pk.offsetHeight-1.5*H)/3;lager=$('#vergelijk').getBoundingClientRect().top+scrollY};
const plekT=y=>{if(y<top0)return glad(clamp((y/Math.max(1,top0)-.14)/.86));const q=(y-top0)/SEG,k=Math.min(3,Math.floor(q)),e=y-top0-3*SEG;if(k<3)return 1+k+glad(clamp((q-k-.40)/.60));return 4+glad(clamp((e-.45*H)/(.75*H)))};
/* na het laatste pakket schuift alles samen met de pagina omhoog, zodat de tekst nooit over de laptop loopt */
const wegpx=y=>Math.max(0,y-top0-3*SEG-.5*H);
const naar=i=>scrollTo({top:top0+i*SEG+(i?SEG*.03:2),behavior:still?'auto':'smooth'});
tabs.forEach((b,i)=>b.onclick=()=>naar(i));$('#start').onclick=()=>naar(0);$$('[data-naar]').forEach(b=>b.onclick=()=>naar(+b.dataset.naar));

/* ───── Prijs als vier draaiende rollen ───── */
const cijfers=[...rol.querySelectorAll('.r')];cijfers.forEach((r,k)=>{r.innerHTML=Array.from({length:10},(_,d)=>`<b style="--d:${d}">${k===0&&d===0?'':d}${k===0&&d===1?(EN?'<i>,</i>':'<i>.</i>'):''}</b>`).join('')});
/* in rust staat er gewone tekst op precies dezelfde plek: die is altijd haarscherp */
stuk.forEach((e,k)=>{const b=e.querySelector('.bedrag'),t=b.textContent;b.innerHTML=`<span class="lees">${t}</span><span class="cel" aria-hidden="true"><span class="e">€</span>${[...PRIJS[k]].map((c,j)=>j||c!=='0'?`<span class="v">${c}${j?'':(EN?'<i>,</i>':'<i>.</i>')}</span>`:'').join('')}</span>`});
let rolT=-1;const zetRol=t=>{t=clamp(t,1,4);if(Math.abs(t-rolT)<.0004)return;rolT=t;const vast=Math.abs(t-Math.round(t))<.006;if(rol._r!==vast){rol._r=vast;rol.style.opacity=vast?0:1;pk.classList.toggle('vast',vast)}const i=Math.min(2,Math.floor(t-1)),u=t-1-i;cijfers.forEach((r,k)=>{const a=+PRIJS[i][k],b=+PRIJS[i+1][k],e=glad(clamp((u-.05*k)/.85)),ver=k===1&&i===2?-3:b-a;r.style.transform=`translateZ(var(--rz)) rotateX(${(-(a+ver*e)*36).toFixed(2)}deg)`;const h=((a+ver*e)%10+10)%10;r.querySelectorAll('b').forEach((c,d)=>{let w=Math.abs(h-d);w=Math.min(w,10-w);c.style.visibility=w<2?'visible':'hidden'})});
  const breed=clamp(t-3);rol.style.setProperty('--dz',glad(clamp(breed*1.3)).toFixed(3))};

/* ───── Teksten ───── */
const smalM=matchMedia('(max-width:760px),(max-aspect-ratio:19/20)'),ton=$('#toneel'),kopt=$('#top');let nu=-1;const teksten=t=>{const op=still||!smalM.matches?1:+(glad(clamp((t-.87)/.11))*(1-glad(clamp(wegpx(scrollY)/(.24*H))))).toFixed(3);if(ton._o!==op){ton._o=op;ton.style.opacity=op;ton.style.visibility=op<.01?'hidden':''}
  const kt=still?1:+(1-glad(clamp((scrollY-.10*H)/(.26*H)))).toFixed(3);if(kopt._o!==kt){kopt._o=kt;for(const e of kopt.children)e.style.opacity=kt;kopt.style.visibility=kt<.01?'hidden':''}const ut=still||smalM.matches?1:+(1-glad(clamp((wegpx(scrollY)-.07*H)/(.20*H)))).toFixed(3);if(stuk[3]._u!==ut){stuk[3]._u=ut;stuk[3]._o=null}tabs[0].parentNode.style.opacity=smalM.matches?'':ut<1?+(1-glad(clamp(wegpx(scrollY)/(.08*H)))).toFixed(3):'';const i=Math.round(clamp(t,1,4))-1;if(i!==nu){nu=i;tabs.forEach((b,j)=>j===i?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current'))}
  stuk.forEach((e,j)=>{const d=still?(j===i?0:1):clamp(t,1,4)-1-j,o=still?1-d:(1-clamp((Math.abs(d)-.10)/.30))*(j===3?e._u??1:1),v=o<.02?'hidden':'visible';if(e._v!==v){e._v=v;e.style.visibility=v}const s=o.toFixed(3);if(e._o!==s){e._o=s;e.style.opacity=s;e.style.transform=`translate3d(0,${(-d*(smalM.matches?14:46)).toFixed(1)}px,0)`}})};

/* ───── Zonder 3D: vooraf getekende beelden van dezelfde scène ───── */
let platen=null;const zonder3D=()=>{root.classList.add('plat');if(platen)return;platen=Array.from({length:5},(_,i)=>{if(!i)return $('#lucht .plaat');const im=new Image();im.className='plaat';im.alt='';im.decoding='async';im.src=`img/prijs/t${i}.webp?v=4`;$('#lucht').append(im);return im});ty=-1};

/* ───── 3D ───── */
/* telt hoeveel beelden te laat komen. Meer dan een paar? Dan een stap lichter, net zo lang tot het vloeiend loopt */
function tempo(stappen,grens,zet){let L=[],k=0,over=20,spaar=false;return raw=>{if(raw>.2||spaar)return;if(over>0){over--;return}L.push(raw);if(L.length<40)return;const s=[...L].sort((a,b)=>a-b),laat=L.filter(x=>x>.0225).length/40,vast=L.filter(x=>x>.030&&x<.037).length/40;L=[];
  /* energiebesparing: alles loopt netjes op halve snelheid, minder scherp helpt dan niet */if(vast>.85&&s[4]>.029){spaar=true;return}
  if(laat>.12&&k<stappen){zet(++k);over=12}}}
/* Het scherm is een venster: erachter ligt een kamertje met echte diepte. Alles staat in de maten van het scherm (cm): x naar rechts, y omhoog, z naar jou toe. */
const LICHT='vec3(.33,.60,.73)';
const ZACHT=`float zacht(vec2 p,vec4 r,float b){vec2 d=abs(p-r.xy)-r.zw;return 1.-smoothstep(-b,b,length(max(d,0.))+min(max(d.x,d.y),0.));}`;
const SCHERM=`uniform sampler2D tP;uniform float uLos,uKlei,uKD;uniform vec3 uOog,uKop;uniform vec4 uR[5];uniform float uRz[5];
${ZACHT}
vec3 scherm(vec2 v,vec2 a,vec2 b){
  vec3 pg=uLos<.999?textureGrad(tP,v,a*.8,b*.8).rgb:vec3(0.);if(uLos<.001)return pg;
  vec2 h=vec2(15.85,9.906);vec3 p=vec3((v-.5)*h*2.,0.),d=normalize(p-uOog);d.z=min(d.z,-.02);const float DP=17.;
  vec3 g=vec3((d.x>0.?h.x-p.x:-h.x-p.x)/d.x,(d.y>0.?h.y-p.y:-h.y-p.y)/d.y,-DP/d.z);if(abs(d.x)<1e-4)g.x=1e4;if(abs(d.y)<1e-4)g.y=1e4;float t=min(g.x,min(g.y,g.z));vec3 q=p+d*t;
  float zij=step(g.x,t),vl=step(g.y,t)*(1.-zij),boven=vl*step(0.,d.y),onder=vl-boven,ach=1.-zij-vl;
  /* licht van boven, hoeken lopen zacht donker weg */
  float l=ach*(.86+.20*(q.y/h.y*.5+.5))+onder*1.06+boven*.74+zij*(.80+.10*(q.y/h.y));
  vec3 e=vec3(h.x-abs(q.x),h.y-abs(q.y),q.z+DP);float ao=(1.-.26*exp(-e.x*.42)*(1.-zij))*(1.-.26*exp(-e.y*.42)*(1.-vl))*(1.-.26*exp(-e.z*.42)*(1.-ach));l*=mix(.74,1.,ao)*(1.-.10*smoothstep(0.,-DP,q.z));
  vec3 blauw=mix(vec3(.070,.095,.125),vec3(.30,.38,.47),clamp(q.y/h.y*.5+.5+onder*.25,0.,1.)),klei=mix(vec3(.60,.585,.55),vec3(.90,.885,.845),clamp(q.y/h.y*.5+.55+onder*.35,0.,1.));
  float s=0.;vec3 L=${LICHT};for(int i=0;i<5;i++){float dz=uRz[i]-q.z;if(uR[i].z>.1)s=max(s,zacht(q.xy+L.xy/L.z*dz,uR[i],1.1+dz*.16)*(.42/(1.+dz*.035)));}
  float kz=max(uKop.z-q.z,0.);vec2 kq=(q.xy+L.xy/L.z*kz-uKop.xy)/(uKD*vec2(1.05,.95));s=max(s,uKlei*(1.-smoothstep(.30,1.15+kz*.02,length(kq)))*.40/(1.+kz*.03));
  return mix(pg,mix(blauw,klei,uKlei)*l*(1.-s),uLos);}`;
async function wereld(){
  const T=window.THREE,cv=$('#beeld'),vlak=$('#lucht');if(!T)return null;let R;try{R=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:false,stencil:true,powerPreference:'high-performance'})}catch{return null}
  const {GEM,LUCHT,PLUIS,OMG}=window.JHWOLK,klein=Math.min(innerWidth,innerHeight)<600;let weg=false;const stopNu=()=>{if(weg)return;weg=true;W3=null;R.dispose();cv.classList.remove('aan');zonder3D()};
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();stopNu()});R.debug.onShaderError=(gl,p,vs,fs)=>{console.error(gl.getShaderInfoLog(vs)||gl.getShaderInfoLog(fs));stopNu()};
  R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.02;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.localClippingEnabled=true;const MS=R.getContext().getParameter(R.getContext().SAMPLES)>1;
  const stap=()=>{},TL=new T.TextureLoader(),haal=(u,o={},f=.6)=>nogEens(()=>new Promise((ok,nee)=>TL.load('img/'+u,t=>{const im=t.image;if(klein&&f<1&&im.width>700){const c=document.createElement('canvas');c.width=Math.round(im.width*f);c.height=Math.round(im.height*f);c.getContext('2d').drawImage(im,0,0,c.width,c.height);t=new T.CanvasTexture(c)}t.colorSpace=T.NoColorSpace;Object.assign(t,o);t.needsUpdate=true;stap();ok(t)},undefined,nee))),vl={generateMipmaps:false,minFilter:T.LinearFilter},an=Math.min(klein?6:12,R.capabilities.getMaxAnisotropy());
  const [zee,zeem,env,envm,s1,s2,s3,s9,v7,ao,toetsen,vel,kop]=await Promise.all([haal('zee.webp',vl,.75),haal('zeem.webp',vl,.75),haal('env.webp',vl),haal('envm.jpg',vl),haal('s1.webp'),haal('s2.webp'),haal('s3.webp'),haal('s9.webp'),haal('v7.webp'),haal('ao.webp',{anisotropy:8}),haal('toetsen.webp',{anisotropy:8}),haal(`prijs/vellen${klein?'-tel':''}.webp`,{},1),nogEens(()=>maakKoptelefoon(T))]);
  /* de vijf pagina's uit één plaatje knippen */
  const blad=Array.from({length:5},(_,i)=>{const im=vel.image,w=im.width,h=im.height/5,c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(im,0,i*h,w,h,0,0,w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.NoColorSpace;t.anisotropy=an;return t});vel.dispose();
  const ruis=(()=>{const n=128,a=new Uint8Array(n*n*4),H=(x,y,s)=>{let h=(x*374761393+y*668265263+s*1274126177)|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296},vn=(x,y,p,s)=>{const i=Math.floor(x),j=Math.floor(y),u=glad(x-i),w=glad(y-j),m=k=>((k%p)+p)%p;return lerp(lerp(H(m(i),m(j),s),H(m(i+1),m(j),s),u),lerp(H(m(i),m(j+1),s),H(m(i+1),m(j+1),s),u),w)};
    for(let y=0;y<n;y++)for(let x=0;x<n;x++)for(let c=0;c<2;c++){let f=4,k=.5,r=0,t=0;for(let o=0;o<4;o++){r+=k*vn(x/n*f,y/n*f,f,c*9+o);t+=k;f*=2;k*=.5}a[(y*n+x)*4+c]=clamp((r/t-.5)*1.7+.5)*255}const t=new T.DataTexture(a,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t})();
  const G={uZon:{value:new T.Vector2(.92,.26)},uT:{value:0},uSlK:{value:1},uSlS:{value:0},uSlO:{value:0},uRes:{value:new T.Vector2(1,1)}},sc=new T.Scene(),scA=new T.Scene(),cam=new T.PerspectiveCamera(30,1,2,700);R.setClearColor(0,0);
  /* lucht en wolken op lagere resolutie, laptop en vellen op volle scherpte */
  const laag=()=>{const t=new T.WebGLRenderTarget(4,4,{depthBuffer:false,generateMipmaps:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter});t.texture.colorSpace=T.NoColorSpace;return t},LA=laag(),LB=laag(),VTX='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',vol=(t,o,f)=>{const m=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:{t:{value:t.texture}},vertexShader:VTX,fragmentShader:f,depthTest:false,depthWrite:false,...o}));m.frustumCulled=false;sc.add(m);return m};
  const VA=vol(LA,{},'varying vec2 v;uniform sampler2D t;void main(){vec3 c=texture2D(t,v).rgb;c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5)-.5)*.007;gl_FragColor=vec4(c,1.);}'),VB=vol(LB,{transparent:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor},'varying vec2 v;uniform sampler2D t;void main(){gl_FragColor=texture2D(t,v);}');VA.renderOrder=-10;VB.renderOrder=10;
  const ul={...G,tZ:{value:zee},tM:{value:zeem},tR:{value:ruis},uPi:{value:.1},uYa:{value:0},uFo:{value:.6},uAsp:{value:1},uOff:{value:new T.Vector2()}},bg=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:ul,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}',fragmentShader:LUCHT,depthTest:false,depthWrite:false}));bg.frustumCulled=false;bg.renderOrder=-10;scA.add(bg);
  const se=new T.Scene();se.add(new T.Mesh(new T.SphereGeometry(10,48,24),new T.ShaderMaterial({uniforms:{...G,tE:{value:env},tEm:{value:envm}},vertexShader:'varying vec3 r;void main(){r=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:OMG,side:T.BackSide,depthWrite:false})));const pm=new T.PMREMGenerator(R);sc.environment=pm.fromScene(se,.008,.1,50).texture;
  const key=new T.DirectionalLight(0xfff4e8,2.5),sm=klein?1024:2048;key.castShadow=true;key.shadow.mapSize.set(sm,sm);Object.assign(key.shadow.camera,{left:-30,right:30,top:30,bottom:-30,near:1,far:130});key.shadow.bias=-.0006;key.shadow.normalBias=.05;key.shadow.radius=5;sc.add(key,key.target);
  /* laptop */
  const rs=new T.WebGLRenderTarget(256,160,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,depthBuffer:false}),us={tP:{value:blad[0]},uLos:{value:0},uKlei:{value:0},uKD:{value:8},uOog:{value:new T.Vector3(0,0,90)},uKop:{value:new T.Vector3(0,0,-8)},uR:{value:Array.from({length:5},()=>new T.Vector4())},uRz:{value:[0,0,0,0,0]}},ss=new T.Scene();{const m=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:us,vertexShader:VTX,fragmentShader:SCHERM+'varying vec2 v;void main(){gl_FragColor=vec4(scherm(v,dFdx(v),dFdy(v)),1.);}',depthTest:false,depthWrite:false}));m.frustumCulled=false;ss.add(m)}const c0=new T.Camera();
  const lap=await nogEens(()=>maakLaptop(T,{bin:'img/laptop.json?v=1',ao,toetsen,scherm:rs.texture,bron:{u:us,glsl:SCHERM}}));stap();sc.add(lap.groep);const [SW,SH,SZ,SY]=lap.K.scr;
  const sch=new T.Mesh(new T.PlaneGeometry(76,52),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uO:{value:0}},vertexShader:'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;uniform float uO;void main(){float a=smoothstep(1.,.12,length(v));gl_FragColor=vec4(0.,0.,0.,a*a*uO);}'}));sch.rotation.x=-Math.PI/2+.12;sch.renderOrder=1;scA.add(sch);

  /* ── het venster: wat achter het scherm staat, is alleen door het scherm te zien ── */
  const raam=new T.Group();sc.add(raam);
  Object.assign(lap.beeld.material,{stencilWrite:true,stencilRef:1,stencilFunc:T.AlwaysStencilFunc,stencilZPass:T.ReplaceStencilOp});lap.beeld.renderOrder=1;
  const luik=(ver,o)=>{const m=new T.Mesh(lap.beeld.geometry,new T.ShaderMaterial({vertexShader:`void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);${ver?'gl_Position.z=gl_Position.w*.99995;':''}}`,fragmentShader:'void main(){gl_FragColor=vec4(0.);}',colorWrite:false,depthWrite:true,depthFunc:T.AlwaysDepth,stencilWrite:true,stencilRef:1,stencilFunc:T.EqualStencilFunc}));m.position.copy(lap.beeld.position);m.renderOrder=o;m.frustumCulled=false;lap.klep.add(m);return m},open_=luik(true,2),dicht_=luik(false,4);
  /* ── koptelefoon: één model, getekend als deel achter het scherm en deel ervoor ── */
  kop.kleur('grafiet');kop.tik(9);const binnen=kop.groep.clone(),vlakV=new T.Plane(),vlakA=new T.Plane(),paren=[],mA=new Map();{const a=[],b=[];kop.groep.traverse(o=>a.push(o));binnen.traverse(o=>b.push(o));a.forEach((o,i)=>{const p=b[i];paren.push([o,p]);if(!o.isMesh)return;if(!mA.has(o.material)){const k=o.material.clone();k.onBeforeCompile=kop.patch;k.customProgramCacheKey=()=>'jhkop';Object.assign(k,{stencilWrite:true,stencilRef:1,stencilFunc:T.EqualStencilFunc,clippingPlanes:[vlakA]});mA.set(o.material,k)}p.material=mA.get(o.material);p.castShadow=p.receiveShadow=false;p.renderOrder=3;o.renderOrder=5});for(const m of mA.keys())m.clippingPlanes=[vlakV]}
  raam.add(kop.groep,binnen);
  /* het glas ligt een fractie voor het raamvlak: daar begint de eerste pagina net voor */
  const ZS=.05;

  /* ── pagina's ── */
  const KLEUR=`vec3 papier(vec3 c,vec3 N,vec3 V,float s){vec3 L=normalize(vec3(.52,.66,.46));float l=.80+.27*max(0.,dot(N,L)),g=pow(max(0.,dot(reflect(-L,N),V)),30.),f=pow(1.-max(0.,dot(N,V)),4.);return c*l*(1.-s)+vec3(1.,.98,.94)*g*.20*(1.-s)+vec3(.9)*f*.12;}`,RAND=`float rand(vec2 u,vec2 k,float r){vec2 d=abs(u-.5)*k-k*.5+r;float s=length(max(d,0.))+min(max(d.x,d.y),0.)-r;return clamp(.5-s/max(fwidth(s),1e-4),0.,1.);}`,DEK=MS?'if(a<.02)discard;gl_FragColor=vec4(c,a);':'if(a<.5)discard;gl_FragColor=vec4(c,1.);';
  /* vier kaarten, dun papier dat licht meebuigt */
  const vg=new T.PlaneGeometry(SW,SH,24,10),KAART=[1,2,3,4].map(i=>{const m=new T.Mesh(vg,new T.ShaderMaterial({side:T.DoubleSide,alphaToCoverage:MS,uniforms:{t:{value:blad[i]},uB:{value:0},uTy:{value:0},uF:{value:i*1.7},uK:{value:new T.Vector2(SW,SH)},uS:{value:new T.Vector4()},uSz:{value:0}},
    vertexShader:'uniform float uTy,uF,uB;varying vec2 v;varying vec3 n,p,q;void main(){v=uv;vec3 o=position;float a=o.x*.21-uTy*1.5+uF;o.z+=.16*sin(a)*uB*2.+uB*o.x*o.x*.010;n=normalize(normalMatrix*vec3(-(.034*cos(a)*uB*2.+uB*o.x*.020),0.,1.));q=(matrix*vec4(o,1.)).xyz;vec4 w=modelViewMatrix*vec4(o,1.);p=w.xyz;gl_Position=projectionMatrix*w;}'.replace('uniform float','uniform mat4 matrix;uniform float'),
    fragmentShader:ZACHT+KLEUR+RAND+`uniform sampler2D t;uniform vec2 uK;uniform vec4 uS;uniform float uSz;varying vec2 v;varying vec3 n,p,q;void main(){float a=rand(v,uK,.62);vec3 N=normalize(n);if(!gl_FrontFacing)N=-N;vec3 L=${LICHT};float dz=max(uSz-q.z,0.),s=uS.z>.1?zacht(q.xy+L.xy/L.z*dz,uS,.35+dz*.26)*.46:0.;vec3 c=papier(gl_FrontFacing?texture2D(t,v).rgb:vec3(.93),N,normalize(-p),s);${DEK}}`}));m.material.uniforms.matrix={value:m.matrix};m.frustumCulled=false;m.castShadow=true;m.renderOrder=5;m.visible=false;raam.add(m);return m});
  /* de eerste pagina bestaat uit 160 tegels: vlak lijkt het één vel, bij Motion komt hij tot leven */
  const NX=16,NY=10,tg=new T.InstancedBufferGeometry(),doos=new T.BoxGeometry(1,1,1);tg.index=doos.index;tg.setAttribute('position',doos.attributes.position);tg.setAttribute('normal',doos.attributes.normal);{const a=new Float32Array(NX*NY*2);for(let i=0;i<NX*NY;i++){a[i*2]=i%NX;a[i*2+1]=Math.floor(i/NX)}tg.setAttribute('aO',new T.InstancedBufferAttribute(a,2));tg.instanceCount=NX*NY}
  const mu={tA:{value:blad[0]},tB:{value:blad[1]},uK:{value:new T.Vector2(SW,SH)},uP:{value:0},uAs:{value:0},uH:{value:new T.Vector2(0,1)},uG:{value:0},uTy:{value:0},uW:{value:0},uM:{value:0},uD:{value:0},matrix:{value:null}};
  const MUURV=`uniform mat4 matrix;uniform vec2 uK,uH;uniform float uP,uAs,uG,uTy,uW,uD;attribute vec2 aO;varying vec2 v;varying vec3 n,p;varying float vF;
    vec3 om(vec3 a,float h,float as){float c=cos(h),s=sin(h);return as<.5?vec3(a.x,a.y*c-a.z*s,a.y*s+a.z*c):vec3(a.x*c+a.z*s,a.y,-a.x*s+a.z*c);}
    void main(){vec2 N=vec2(${NX}.,${NY}.),w=uK/N,m=(aO+.5)/N;float k=1.-.055*uG,d=length((m-uH)*vec2(1.6,1.))/1.887;
      /* omslaan: een golf die vanuit een hoek over de pagina loopt */
      float r=clamp(uP*1.9-d*.9,0.,1.);r=r*r*(3.-2.*r);float h=r*3.14159265;
      /* verdwijnen: tegels draaien op hun kant en worden smal */
      float d2=clamp(uW*1.7-(m.x*.75+(1.-m.y)*.25)*.7,0.,1.);d2=d2*d2*(3.-2.*d2);
      vec3 a=vec3(position.xy*w*k*(1.-d2),(position.z+.5)*.14*uD);vec3 nn=normal;v=(aO+.5+(uAs<.5?vec2(position.x,position.y*(normal.z<-.5?-1.:1.)):vec2(position.x*(normal.z<-.5?-1.:1.),position.y))*k)/N;vF=normal.z>.5?1.:normal.z<-.5?-1.:0.;
      a=om(a,h,uAs);nn=om(nn,h,uAs);a=om(a,d2*2.2,1.);nn=om(nn,d2*2.2,1.);
      /* deining: elke tegel volgt de helling van de golf */
      vec2 c=(m-.5)*uK;float f1=c.x*.30+c.y*.16-uTy*2.0,f2=-c.x*.17+c.y*.36-uTy*1.45+1.3;float z=uG*(.85*sin(f1)+.50*sin(f2))+sin(h)*.75+d2*2.6;vec2 g=uG*vec2(.255*cos(f1)-.085*cos(f2),.136*cos(f1)+.18*cos(f2))*1.35;
      a.z+=dot(a.xy,g)*step(.001,uG);nn=normalize(nn-vec3(g*nn.z,0.));a+=vec3(c,z);n=normalize(normalMatrix*nn);vec4 q=modelViewMatrix*vec4(a,1.);p=q.xyz;gl_Position=projectionMatrix*q;/*PROEF*/}`;
  const muurM=new T.ShaderMaterial({alphaToCoverage:MS,uniforms:mu,vertexShader:MUURV,fragmentShader:KLEUR+RAND+`uniform sampler2D tA,tB;uniform vec2 uK;uniform float uM,uG,uW;varying vec2 v;varying vec3 n,p;varying float vF;void main(){float a=rand(v,uK,.62);vec3 A=texture2D(tA,v).rgb,B=texture2D(tB,v).rgb,k=vF>.5?A:vF<-.5?B:mix(A*.86,vec3(.88),clamp(uG+uW*3.,0.,1.));vec3 c=mix(k,papier(k,normalize(n),normalize(-p),0.),uM);${DEK}}`}),muur=new T.Mesh(tg,muurM);mu.matrix.value=muur.matrix;muur.frustumCulled=false;muur.renderOrder=5;muur.visible=false;raam.add(muur);
  /* onzichtbaar vel dat de schaduw van de tegels op het toetsenbord legt */
  const scha=new T.Mesh(new T.PlaneGeometry(SW,SH),new T.MeshBasicMaterial({colorWrite:false,depthWrite:false,side:T.DoubleSide}));scha.castShadow=true;scha.renderOrder=6;scha.frustumCulled=false;raam.add(scha);

  /* wolken waar je langs vliegt */
  const KW=[s1,s2,s3,s9,v7],MA=[[96,64],[96,64],[92,61],[120,42],[150,52]],pl=new T.PlaneGeometry(1,1),PL=[],DIEP=360,NP=klein?9:14;let zaad=23;const rnd=()=>(zaad=(zaad*16807)%2147483647)/2147483647;
  for(let i=0;i<NP;i++){const k=i%5,m=new T.Mesh(pl,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{...G,tK:{value:KW[k]},tR:{value:ruis},uO:{value:1},uB:{value:0},uF:{value:i%3===1?1:0},uS:{value:new T.Vector2(rnd(),rnd())}},vertexShader:'varying vec2 v;varying float vz;void main(){v=uv;vec4 p=modelViewMatrix*vec4(position,1.);vz=-p.z;gl_Position=projectionMatrix*p;}',fragmentShader:PLUIS})),s=.55+rnd()*.7;m.scale.set(MA[k][0]*s,MA[k][1]*s,1);PL.push({m,z0:(i+.5)/NP*DIEP,kant:i%2?1:-1,xr:rnd(),yr:rnd(),dr:(rnd()-.5)*.8,ijl:k===4});scA.add(m)}

  /* ── regie ── */
  let W=1,Hh=1,asp=1,smal=false,dpr=1,KF=[];const Z=z=>2*Math.abs(z)*Math.tan(cam.fov*Math.PI/360),BASIS=()=>Math.min(devicePixelRatio||1,klein?2.4:2,Math.sqrt((klein?2.1e6:7.4e6)/(W*Hh)));let alles=2;
  function maat(){W=vlak.clientWidth;Hh=vlak.clientHeight;asp=W/Hh;smal=asp<.95;const P=BASIS()*dpr;R.setPixelRatio(P);R.setSize(W,Hh,false);cam.fov=smal?40:30;cam.aspect=asp;cam.updateProjectionMatrix();const lk=Math.min(P,klein?.95*Math.max(dpr,.75):1.15*Math.max(dpr,.75)),lw=Math.round(W*lk),lh=Math.round(Hh*lk);LA.setSize(lw,lh);LB.setSize(lw,lh);alles=2;G.uRes.value.set(lw,lh);ul.uAsp.value=asp;ul.uFo.value=smal?.80:Math.min(.60,2*Math.atan(.61/asp));sleutels()}
  /* standen van de laptop per t (0..5): midden van het scherm x,y als deel van het beeld, afstand, draaiing, sluier */
  function sleutels(){
    if(!smal){const z=-Math.max(96,62/asp*1.55);KF=[{s:[.225,.0],z:z*1.08,r:[.28,-.52,.012],p:.10,d:0},{s:[.225,.03],z,r:[.14,-.42,0],p:.052,d:.9},{s:[.19,.02],z:z*1.34,r:[.15,-.16,0],p:.056,d:.9},{s:[.22,.02],z:z*1.06,r:[.17,-.46,0],p:.066,d:.9},{s:[.225,-.01],z:z*1.06,r:[.13,-.30,0],p:.05,d:.9}];KF.push(KF[4])}
    else{/* vak onder de tekst en boven de knop: elke stand past er precies in, met alles wat eruit komt */
      KF=[];
      const kn=$('#vierp'),R=[[.30,-.50],[.17,-.34],[.17,-.12],[.19,-.35],[.17,-.24]],EF=[[],[[16.7,10.8,5.6],[16.7,-10,5.6]],[[18.4,5,9],[18.4,-5.8,9]],[[17,12.2,9],[17,-12,9]],[[14.6,14.6,12.6]]],PI_=[.17,.17,.18,.19,.17],a=113*Math.PI/180,sa=Math.sin(a),ca=Math.cos(a),K=lap.K,c=[SY*ca+SZ*sa+K.AZ,SZ*ca-SY*sa+K.AY],e=new T.Euler(),q=new T.Vector3(),ft=1/Math.tan(cam.fov*Math.PI/360);
      R.forEach((r,i)=>{const art=stuk[i-1],ul=art?.querySelector('ul'),y0=art?art.offsetTop+ul.offsetTop+ul.offsetHeight+10:kn.offsetTop+kn.offsetHeight+18,y1=Math.max(y0+150,art?art.offsetTop+art.querySelector('.knop').offsetTop-8:Hh-(W<761?96:30)),kl=art?a:36*Math.PI/180,top=1-2*y0/Hh,bod=1-2*y1/Hh,zij=asp*(art?.995:1.02);e.set(r[0],r[1],0);const P=[];
        const bij_=(x,y,z)=>{for(const m of[-1,1]){q.set(m*x,y-c[0],z-c[1]).applyEuler(e);P.push([q.x,q.y,q.z])}};for(const z of[-11.4,11.4])bij_(16.5,.5,z);bij_(16.5,K.AZ+22.06*Math.sin(kl),K.AY+22.06*Math.cos(kl));for(const [x,y,z] of EF[i])bij_(x,c[0]+y*sa-z*ca,c[1]+y*ca+z*sa);
        const pas=z=>{let Yh=1e9,Yl=-1e9,Xh=1e9,Xl=-1e9;for(const p of P){const d=-(z+p[2])/ft;Yh=Math.min(Yh,top*d-p[1]);Yl=Math.max(Yl,bod*d-p[1]);Xh=Math.min(Xh,zij*d-p[0]);Xl=Math.max(Xl,-zij*d-p[0])}return[Yh-Yl,Xh-Xl,lerp(Yl,Yh,.52),(Xh+Xl)/2]};
        let lo=40,hi=400;for(let k=0;k<26;k++){const m=(lo+hi)/2,g=pas(-m);g[0]>=0&&g[1]>=0?hi=m:lo=m}const g=pas(-hi),v=Z(-hi);KF.push({s:[g[3]/(v*asp),g[2]/v],z:-hi,r:[...r,0],p:PI_[i],d:0})});KF.push(KF[4])}}
  let ts=null,tv=0,tm=0,sx=0,sy=0,mx=0,my=0,vlucht=0,ly=scrollY,vv=0,intro=still?1:0,vuil=true,tel=0;const E=new T.Euler(),C=new T.Vector3(),Q=new T.Quaternion(),Qk=new T.Quaternion(),M4=new T.Matrix4(),v3=new T.Vector3(),e1=new T.Euler();
  const midden=(a,uit)=>{const c=Math.cos(a),s=Math.sin(a);return uit.set(0,SY*c+SZ*s+lap.K.AZ,SZ*c-SY*s+lap.K.AY)};
  /* waaier van Website: elke kaart ligt vrij voor de vorige */
  const FAN=[[0,.3,13.6,0,0],[-8.5,.05,10.9,.22,.030],[8.5,.05,10.5,-.22,-.030],[-15.8,-.65,8.7,.40,.062],[15.8,-.65,8.3,-.40,-.062]];
  /* golf over de tegels: van de ene pagina naar de volgende, en altijd terug naar de eerste als je verder scrolt */
  let van=0,nr=1,golf=-1,wacht=1.1,keer=0;const HOEK=[[0,1,0],[1,0,1],[1,1,0],[0,0,1]];
  function golven(dt,actief){if(golf<0){wacht-=dt;const nodig=actief?wacht<=0:van!==0;if(nodig){nr=actief?(van+1)%5:0;golf=0;const h=HOEK[keer++%4];mu.uH.value.set(h[0],h[1]);mu.uAs.value=h[2];mu.tB.value=blad[nr]}}if(golf>=0){golf+=dt/(actief?1.75:.75);if(golf>=1){van=nr;mu.tA.value=blad[van];golf=-1;wacht=1.5}}mu.uP.value=Math.max(0,golf)}
  /* zelf draaien en openen bij het vierde pakket */
  let kx=0,kvx=0,kO=0,kDoel=0,zelf=false,kT=0,pak=null,gedaan=false,tipA=false;const tip=$('#tip');
  function frame(dt){
    const y=scrollY,doel=still?(y<top0-H*.4?0:Math.min(5,Math.round(plekT(y)))):plekT(y);if(!still)tm+=dt;G.uT.value=tm;tel++;
    /* gedempte veer: rustig op gang, rustig tot stilstand */
    if(ts===null||still){ts=doel;tv=0}else{const om=2/.20,q=om*dt,e=1/(1+q+.48*q*q+.235*q*q*q),af=ts-doel,t=(tv+om*af)*dt;tv=(tv-om*t)*e;ts=doel+(af+t)*e}
    if(intro<1)intro=Math.min(1,intro+dt/2.4);const i0=1-(1-intro)**3;
    const i=Math.min(4,Math.floor(clamp(ts,0,4.9999))),u=clamp(ts-i),a=KF[i],b=KF[i+1],mix=(p,q)=>lerp(p,q,u),z=mix(a.z,b.z)*(1+.35*(1-i0)),kp=1-Math.exp(-dt*4);sx+=(mx-sx)*kp;sy+=(my-sy)*kp;/* niets wiegt uit zichzelf: dat laat fijne letters trillen */const zw=0;
    const X=mix(a.s[0],b.s[0])*Z(z)*asp,heen=wegpx(y)/Hh,Y=(mix(a.s[1],b.s[1])+heen)*Z(z)+zw*Math.sin(tm*.8)*.26-(1-i0)*14,l=(ts<1?lerp(36,113,glad(clamp(ts/.62))):113)*i0;E.set(mix(a.r[0],b.r[0])+sy*.05+zw*Math.sin(tm*.6)*.008,mix(a.r[1],b.r[1])+sx*.12+zw*Math.sin(tm*.43)*.016-(1-i0)*1.1,mix(a.r[2],b.r[2])+zw*Math.sin(tm*.5+1)*.006);
    midden(113*Math.PI/180,v3).applyEuler(E);lap.open(l);lap.groep.rotation.copy(E);lap.groep.position.set(X-v3.x,Y-v3.y,z-v3.z);lap.groep.updateMatrixWorld(true);const zie=heen<1.15;lap.groep.visible=raam.visible=zie;lap.u.uHel.value=clamp((l-8)/22);
    /* het raam zit vast aan het scherm, ook terwijl de klep nog opengaat */
    const ha=l*Math.PI/180;midden(ha,C).applyEuler(E).add(lap.groep.position);Q.setFromEuler(E);Qk.setFromAxisAngle(v3.set(1,0,0),Math.PI/2-ha);Q.multiply(Qk);raam.position.copy(C);raam.quaternion.copy(Q);raam.updateMatrixWorld(true);M4.copy(raam.matrixWorld).invert();us.uOog.value.set(0,0,0).applyMatrix4(M4);
    v3.set(0,0,1).applyQuaternion(Q);vlakV.normal.copy(v3);vlakV.constant=-v3.dot(C)+.02;vlakA.normal.copy(v3).negate();vlakA.constant=v3.dot(C)+.02;
    key.position.set(X+34,Y+44,z+30);key.target.position.set(X,Y-4,z);sch.position.set(X-1,Y-21,z-4);sch.material.uniforms.uO.value=zie?.42*clamp((-z-52)/16)*(1-clamp(heen*3.2)):0;
    /* ── eerste pagina: komt los, wordt kleiner in de waaier, wordt de tegelwand en verdwijnt ── */
    const f=smal?.72:1,fs=smal?.84:1,los=glad(clamp((ts-.62)/.38)),w2=clamp(ts-1),w3=clamp(ts-2),w4=clamp(ts-3),e2=glad(clamp(w2/.80)),e3=glad(clamp(w3/.62)),P1=[0,.35*los,lerp(ZS,smal?4.4:5.6,los),1],F0=FAN[0],P0=[0,lerp(lerp(P1[1],F0[1],e2),.1,e3),lerp(lerp(P1[2],F0[2]*(smal?.86:1),e2),6.6,e3),lerp(lerp(1,.56*fs,e2),1.03,e3)];
    const zweef=zw*.16*Math.sin(tm*.9)*los;muur.position.set(P0[0],P0[1]+zweef,P0[2]);muur.scale.setScalar(P0[3]);const leeg=clamp((w4-.02)/.40);muur.visible=ts>.60&&leeg<.999;
    const leven=still?0:glad(clamp((w3-.52)/.40))*(1-glad(clamp(w4/.10)));mu.uG.value=leven;mu.uTy.value=tm;mu.uM.value=mu.uD.value=glad(clamp(los*2.2));mu.uW.value=leeg;golven(still?0:dt,leven>.7);if(!muur.visible&&(van||golf>=0)&&ts<2){van=0;golf=-1;wacht=1.1;mu.uP.value=0;mu.tA.value=blad[0]}if(golf>=0)muur.position.z=Math.max(muur.position.z,1.5*Math.sin(golf*Math.PI)**.5);us.uLos.value=glad(clamp(los*2.6));lap.glans.opacity=1-glad(clamp((ts-.42)/.16))+.7*glad(clamp((ts-.82)/.18));
    scha.visible=muur.visible&&leeg<.5&&los>.3;scha.position.copy(muur.position);scha.scale.copy(muur.scale);
    /* ── vier kaarten: schuiven achter de eerste vandaan en gaan er weer achter ── */
    KAART.forEach((m,j)=>{const n=j+1,F=FAN[n],buiten=n>2?1:0,uit=glad(clamp((w2-.10-(1-buiten)*.10)/.72)),in_=glad(clamp((w3-buiten*.05)/.46)),e=uit*(1-in_);m.visible=w2>.02&&w3<.60;if(!m.visible)return;
      const ax=P0[0],ay=muur.position.y,as=P0[3]*.975,draai=glad(clamp(e*1.15-.10));m.position.set(lerp(ax,F[0]*f,e),lerp(ay,F[1]+zw*.22*Math.sin(tm*.8+n*1.3)*e,e),P0[2]+lerp(-.16*n,(F[2]-F0[2])*(smal?.86:1),e));m.rotation.set(0,F[3]*draai,F[4]*draai);m.scale.setScalar(lerp(as,.56*fs,glad(clamp(e*1.05))));m.updateMatrix();const q=m.material.uniforms;q.uTy.value=tm;q.uB.value=e});
    /* schaduwen: wie ligt er voor wie */
    const vk=(o,V)=>V.set(o.position.x,o.position.y,SW/2*o.scale.x*Math.cos(o.rotation.y),SH/2*o.scale.x),lijst=[muur,...KAART];lijst.forEach((o,j)=>{const V=us.uR.value[j];if(o.visible&&(j||leeg<.6)){vk(o,V);us.uRz.value[j]=o.position.z}else V.set(0,0,0,0)});KAART.forEach((m,j)=>{const o=lijst[[0,0,1,2][j]],q=m.material.uniforms;if(o.visible){vk(o,q.uS.value);q.uSz.value=o.position.z}else q.uS.value.set(0,0,0,0)});
    /* ── koptelefoon: staat in het kamertje en komt door het venster naar buiten ── */
    us.uKlei.value=glad(clamp((w4-.02)/.10));const er=ts>3.02,ku=glad(clamp((w4-.36)/.60));kop.groep.visible=er;
    if(er){kvx*=Math.exp(-dt*2.4);if(!pak)kx+=kvx*dt;kT=ku>.98?kT+dt:0;if(!zelf)kDoel=!still&&kT>.9&&(kT-.9)%7<3.4?.62:0;kO+=((ku>.9?kDoel:0)-kO)*(1-Math.exp(-dt*3.2));const kU=kO*glad(clamp((ku-.6)/.4));kop.open(kU);
      const K=kop.groep,s=lerp(.60,smal?.96:.98,ku);K.position.set(0,lerp(-.6,smal?1.7:1.9,ku)-kU*3.4+zw*.28*Math.sin(tm*.9)*ku,lerp(-8.6,smal?12.4:13.2,ku));K.scale.setScalar(s*(1-.40*kU));K.rotation.set(.10,-.55+ku*TAU+(still?0:Math.sin(tm*.35)*.42)*(1-kU*.75)+kx,.04);K.updateMatrixWorld(true);us.uKop.value.copy(K.position);us.uKD.value=9.2*K.scale.x;
      const door=K.position.z<10.5*K.scale.x;binnen.visible=open_.visible=dicht_.visible=door;if(door){for(const [o,p] of paren){p.position.copy(o.position);p.quaternion.copy(o.quaternion);p.scale.copy(o.scale)}}}else binnen.visible=open_.visible=dicht_.visible=false;
    /* aanwijzing: verdwijnt zodra je het zelf hebt gedaan */
    const tp=er&&ku>.985&&heen<.02&&!gedaan;if(tp){v3.set(0,1.1,5.4).applyMatrix4(lap.groep.matrixWorld).project(cam);const px=clamp((v3.x*.5+.5)*W,150,W-150);tip.style.transform=`translate3d(${px.toFixed(1)}px,${((.5-v3.y*.5)*Hh).toFixed(1)}px,0) translate(-50%,-50%)`}if(tp!==tipA){tipA=tp;tip.classList.toggle('aan',tp)}
    /* lucht en wolken */
    ul.uPi.value=mix(a.p,b.p)+sy*-.012;ul.uYa.value=sx*.02+tm*.0009+ts*.02;ul.uOff.value.set(sx*.004,vlucht*.00004);G.uSlS.value=mix(a.d,b.d);G.uSlO.value=smal?1:0;G.uZon.value.set(lerp(.98,.62,clamp(ts/5)),lerp(.20,.50,clamp(ts/5)));
    vv+=((still?0:(y-ly)*.10)-vv)*(1-Math.exp(-dt*6));ly=y;const onder=smal?.47:.44;vlucht+=(still?0:dt*1.5)+clamp(vv,-9,9);const vL=-z;
    for(const p of PL){const q=((p.z0-vlucht)%DIEP+DIEP)%DIEP,zz=q+16,vh=Z(zz),vw=vh*asp,h=p.m.scale.y,voor=zz<vL,um=p.m.material.uniforms;const xx=p.kant*(p.xr*.62+.04)*vw+p.dr*tm*.3;
      /* achter de laptop: vrij in de lucht. ervoor: alleen onderlangs, de bovenkant blijft onder de laptop */
      const yy=voor?-vh*(onder+p.yr*.10)-h*.42:-vh*((p.ijl?.30:.24)+p.yr*.22)-h*.24-(ul.uPi.value-.12)*zz*.7;p.m.position.set(xx,yy,-zz);
      /* rond de diepte van de laptop is een wolk onzichtbaar, daar wisselt hij ook van laag */
      um.uO.value=glad(clamp((Math.abs(zz-vL)-7)/20))*clamp((zz-16)/12)*clamp((DIEP+10-zz)/70)*(p.ijl?.85:1);um.uB.value=clamp((50-zz)/40);p.zie=um.uO.value>.004;p.voor=voor}
    if(window.__droog)return;
    if(zie){R.setRenderTarget(rs);R.render(ss,c0);R.setRenderTarget(null)}
    cam.position.set(0,0,0);cam.updateMatrixWorld();lap.voor(cam);
    {let vo=false;for(const p of PL)p.m.visible=p.zie&&!p.voor;bg.visible=true;sch.visible=zie;R.setRenderTarget(LA);R.render(scA,cam);for(const p of PL){p.m.visible=p.zie&&p.voor;vo=vo||p.m.visible}VB.visible=vo;if(vo){bg.visible=sch.visible=false;R.setRenderTarget(LB);R.render(scA,cam)}}
    R.setRenderTarget(null);R.render(sc,cam);if(alles>0)alles--}
  addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){mx=e.clientX/W*2-1;my=e.clientY/Hh*2-1}if(pak){const d=e.clientX-pak.x;if(Math.abs(d)>5||Math.abs(e.clientY-pak.y0)>9)pak.tik=false;if(!pak.tik){gedaan=true;kx+=(e.clientX-pak.l)*.0115;kvx=lerp(kvx,(e.clientX-pak.l)*.0115/Math.max(.004,(e.timeStamp-pak.t)/1000),.4)}pak.l=e.clientX;pak.t=e.timeStamp}},{passive:true});
  $('#toneel').addEventListener('pointerdown',e=>{if(ts<3.7||e.target.closest('a,button,ul')||e.button)return;pak={x:e.clientX,y0:e.clientY,l:e.clientX,t:e.timeStamp,t0:e.timeStamp,tik:true};kvx=0},{passive:true});
  addEventListener('pointerup',e=>{if(pak?.tik&&e.timeStamp-pak.t0<450){if(!zelf)kDoel=kO>.2?0:.8;else kDoel=kDoel>.4?0:.8;zelf=gedaan=true}pak=null},{passive:true});addEventListener('pointercancel',()=>{pak=null},{passive:true});
  /* warmdraaien: alles één keer tekenen op een klein doek, dan hapert er niets bij het scrollen */
  meet();maat();const adem=()=>new Promise(requestAnimationFrame);for(const t of[...KW,zee,zeem,ruis,ao,toetsen,...blad]){R.initTexture(t);await adem();if(weg)return null}
  for(const[t,s,c] of[[LA,scA,cam],[rs,ss,c0],[null,sc,cam]]){R.setRenderTarget(t);const w=R.compileAsync(s,c);R.setRenderTarget(null);await w;await adem();if(weg)return null}
  {const oud=still;R.setPixelRatio(1);R.setSize(8,8,false);intro=1;for(const t of[.8,1.6,2.3,3,3.5,4]){still=false;ts=t;tv=0;const p=plekT;frame(0);still=oud;await adem();if(weg)return null}ts=null;tv=0;tm=0;van=0;golf=-1;wacht=1.1;mu.tA.value=blad[0];intro=oud?1:0;maat()}
  const TR=[1,.85,.72,.6];let k0=0,gd=.0167;{const g=R.getContext(),b=new Uint8Array(4),oud=intro;intro=1;const m1=()=>{let m=1e9;for(let i=0;i<4;i++){const t=performance.now();ts=2;frame(.001);g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,b);m=Math.min(m,performance.now()-t)}return m};if(!window.__film){const m=m1();if(m>220&&!still&&!window.__traag){stopNu();return null}if(m>(klein?13:20)){k0=m>(klein?30:45)?2:1;dpr=TR[k0];maat()}}ts=null;tv=0;intro=oud}
  const meetT=tempo(3,klein?.0195:.0235,k=>{dpr=TR[Math.min(3,k0+k)];maat()});
  let last=0,vy=-1,traag=0;const lus=now=>{if(weg)return;requestAnimationFrame(lus);if(window.__film)return;const raw=(now-last)/1000;last=now;if(document.hidden)return;
    /* helemaal bedekt door de tabel: niets te tekenen */if(scrollY>lager+4&&!vuil)return;
    if(still&&scrollY===vy&&!vuil&&!pak&&Math.abs(kvx)<.01&&Math.abs(kO-kDoel)<.01)return;if(raw<2&&raw>.16&&!window.__traag){if(++traag>16)return stopNu()}else traag=Math.max(0,traag-2);
    /* scherpte wisselen gebeurt vóór het tekenen, anders flitst er een leeg beeld */if(!still&&tm>2.5)meetT(raw);vy=scrollY;vuil=false;gd+=(Math.min(.05,raw)-gd)*.25;frame(gd)};
  let rw=innerWidth,rh=innerHeight;addEventListener('resize',()=>{if(innerWidth!==rw||Math.abs(innerHeight-rh)>150||innerWidth>900){rw=innerWidth;rh=innerHeight;meet();maat();frame(0)}});
  document.fonts?.ready.then(()=>{meet();sleutels();vuil=true});
  /* weggaan: het 3D-geheugen meteen teruggeven, anders houdt een telefoon het vast en lukt 3D op de volgende pagina niet. Kom je terug, dan laadt de pagina opnieuw */
  addEventListener('pagehide',()=>{R.dispose();R.forceContextLoss()},{once:true});addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
  frame(.001);ts=null;cv.classList.add('aan');requestAnimationFrame(t=>{last=t;lus(t)});
  return{T,R,sc,cam,VA,VB,lap,kop,binnen,raam,muur,mu,KAART,MUURV,NX,NY,frame,maat,sleutels,zet(t){ts=t;tv=0},get ts(){return ts},klaar(){intro=1},wek(){vuil=true},KF:()=>KF,bg,sch,PL,scA,scha,golven,get smal(){return smal},open(o){zelf=true;kDoel=kO=o}}}

/* ───── Teksten en prijs in dezelfde tel; ook als er geen 3D is ───── */
let ty=-1,tt=null;const klok=()=>{requestAnimationFrame(klok);if(window.__film)return;const y=scrollY;if(y===ty&&(still||tt!==null&&Math.abs(tt-plekT(y))<.0005)){if(tt!==null&&!still)tt=plekT(y);return}ty=y;const d=plekT(y);tt=still||tt===null?d:W3&&W3.ts!==null?W3.ts:tt+(d-tt)*.24;zetRol(still?Math.round(clamp(d,1,4)):tt);teksten(still?Math.round(d):tt);platen?.forEach((im,i)=>(im.style.translate=`0 ${-wegpx(y)}px`,im).classList.toggle('nu',i===Math.round(clamp(still?d:tt,0,4))))};
const stand=()=>{root.classList.toggle('still',still);root.classList.toggle('vastlaag',!still);$('#rust').textContent=still?vt('Zet beweging aan'):vt('Zet beweging uit');$('#rust').setAttribute('aria-pressed',still);ty=-1;W3?.wek()};
$('#rust').onclick=()=>{still=!still;jhBewaar('blijvend','jh-still',still?'1':'0');stand()};mq.addEventListener?.('change',()=>{if(store.get('jh-still')===null){still=mq.matches;stand()}});
addEventListener('resize',()=>{meet();ty=-1});addEventListener('load',()=>{meet();ty=-1});document.fonts?.ready.then(()=>{meet();ty=-1});
meet();stand();requestAnimationFrame(klok);root.classList.add('js','plat');
/* het eerste beeld staat er meteen; de 3D komt eroverheen zodra de rest van de pagina klaar is */
const chip=()=>{try{const g=document.createElement('canvas').getContext('webgl2');if(!g)return false;const e=g.getExtension('WEBGL_debug_renderer_info'),n=e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):'';g.getExtension('WEBGL_lose_context')?.loseContext();return!/swiftshader|llvmpipe|software|basic render/i.test(n)}catch{return false}};
const wacht=u=>new Promise((ok,nee)=>{const e=document.createElement('script');e.src=u;e.onload=ok;e.onerror=nee;document.head.append(e)});
async function start(){const q=new URLSearchParams(location.search);if(q.has('foto')||!(q.has('3d')||chip()))return zonder3D();
  try{const [T]=await Promise.all([import('./lib/three.js?v=160'),...['laptop.js?v=5','kop3d.js?v=1'].map(u=>nogEens(()=>wacht(u)))]);window.THREE=T;W3=window.__jh=await wereld();if(W3)root.classList.remove('plat');else zonder3D()}catch(e){console.error(e);zonder3D()}}
const straks=()=>(window.requestIdleCallback||(f=>setTimeout(f,60)))(start,{timeout:900});document.readyState==='complete'?straks():addEventListener('load',straks);
window.__pr={plekT,naar,meet,get top0(){return top0},get SEG(){return SEG},zetRol,teksten};
}

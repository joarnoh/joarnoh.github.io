/* Prijzenpagina: elk pakket komt een stap verder uit het scherm van de laptop. */
{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],root=document.documentElement;
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),glad=t=>t*t*(3-2*t),lerp=(a,b,t)=>a+(b-a)*t,TAU=Math.PI*2;
const store={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{localStorage.setItem(k,v)}catch{}}},mq=matchMedia('(prefers-reduced-motion:reduce)');
let still=store.get('jh-still')===null?mq.matches:store.get('jh-still')==='1',W3=null;
const nogEens=async(f,n=3)=>{for(let i=1;;i++)try{return await f()}catch(e){if(i>=n)throw e;await new Promise(o=>setTimeout(o,500*i))}};

/* ───── Plek op de pagina: t loopt van 0 (kop) via 1 tot en met 4 (pakketten) naar 5 (weg) ───── */
const pk=$('#pakketten'),stuk=$$('.pk'),tabs=$$('#tabs button'),rol=$('#rol'),PRIJS=['0295','0595','0995','1695'];
const meter=document.createElement('div');meter.style.cssText='position:fixed;top:0;left:0;width:1px;height:100vh;height:100svh;visibility:hidden;pointer-events:none';document.body.append(meter);
let H=innerHeight,top0=0,SEG=1,lager=1e9;const meet=()=>{H=meter.offsetHeight||innerHeight;top0=pk.getBoundingClientRect().top+scrollY;SEG=(pk.offsetHeight-1.5*H)/3;lager=$('#vergelijk').getBoundingClientRect().top+scrollY};
const plekT=y=>{if(y<top0)return glad(clamp((y/Math.max(1,top0)-.14)/.86));const q=(y-top0)/SEG,k=Math.min(3,Math.floor(q)),e=y-top0-3*SEG;if(k<3)return 1+k+glad(clamp((q-k-.40)/.60));return 4+glad(clamp((e-.45*H)/(.75*H)))};
const naar=i=>scrollTo({top:top0+i*SEG+(i?SEG*.03:2),behavior:still?'auto':'smooth'});
tabs.forEach((b,i)=>b.onclick=()=>naar(i));$('#start').onclick=()=>naar(0);

/* ───── Prijs als vier draaiende rollen ───── */
const cijfers=[...rol.querySelectorAll('.r')];cijfers.forEach((r,k)=>{r.innerHTML=Array.from({length:10},(_,d)=>`<b style="--d:${d}">${k===0&&d===0?'':d}${k===0&&d===1?'<i>.</i>':''}</b>`).join('')});
/* in rust staat er gewone tekst op precies dezelfde plek: die is altijd haarscherp */
stuk.forEach((e,k)=>{const b=e.querySelector('.bedrag'),t=b.textContent;b.innerHTML=`<span class="lees">${t}</span><span class="cel" aria-hidden="true"><span class="e">€</span>${[...PRIJS[k]].map((c,j)=>j||c!=='0'?`<span class="v">${c}${j?'':'<i>.</i>'}</span>`:'').join('')}</span>`});
let rolT=-1;const zetRol=t=>{t=clamp(t,1,4);if(Math.abs(t-rolT)<.0004)return;rolT=t;const vast=Math.abs(t-Math.round(t))<.006;if(rol._r!==vast){rol._r=vast;rol.style.opacity=vast?0:1;pk.classList.toggle('vast',vast)}const i=Math.min(2,Math.floor(t-1)),u=t-1-i;cijfers.forEach((r,k)=>{const a=+PRIJS[i][k],b=+PRIJS[i+1][k],e=glad(clamp((u-.05*k)/.85)),ver=((b-a)%10+10)%10+(k>1?10:0);r.style.transform=`translateZ(var(--rz)) rotateX(${(-(a+ver*e)*36).toFixed(2)}deg)`;const h=k?((a+ver*e)%10+10)%10:a+ver*e;r.querySelectorAll('b').forEach((c,d)=>{let w=Math.abs(h-d);w=Math.min(w,10-w);c.style.visibility=w<2?'visible':'hidden'})});
  const breed=clamp(t-3);rol.style.setProperty('--dz',glad(clamp(breed*1.3)).toFixed(3))};

/* ───── Teksten ───── */
let nu=-1;const teksten=t=>{const i=Math.round(clamp(t,1,4))-1;if(i!==nu){nu=i;tabs.forEach((b,j)=>j===i?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current'))}
  stuk.forEach((e,j)=>{const d=still?(j===i?0:1):clamp(t,1,4.2)-1-j,o=still?1-d:1-clamp((Math.abs(d)-.10)/.30),v=o<.02?'hidden':'visible';if(e._v!==v){e._v=v;e.style.visibility=v}const s=o.toFixed(3);if(e._o!==s){e._o=s;e.style.opacity=s;e.style.transform=`translate3d(0,${(-d*46).toFixed(1)}px,0)`}})};

/* ───── Zonder 3D: vooraf getekende beelden van dezelfde scène ───── */
let platen=null;const zonder3D=()=>{root.classList.add('plat');$('#laad').classList.add('af');if(platen)return;platen=Array.from({length:5},(_,i)=>{const im=new Image();im.className='plaat';im.alt='';im.decoding='async';im.src=`img/prijs/t${i}.webp`;$('#lucht').append(im);return im});ty=-1};

/* ───── 3D ───── */
/* verlaagt de scherpte alleen als dat echt sneller is */
function tempo(stappen,grens,zet){let som=0,n=0,k=0,voor=0,vast=false,over=30;return raw=>{if(vast||raw>.3)return;if(over>0){over--;return}som+=raw;if(++n<48)return;const g=som/n;som=n=0;if(voor){if(g>voor*.88){zet(--k);vast=true;return}voor=0}if(g>grens){if(k>=stappen){vast=true;return}voor=g;zet(++k);over=12}}}
const SCHERM=`uniform sampler2D tP;uniform float uTT,uTy;vec3 scherm(vec2 v,vec2 a,vec2 b){
  vec3 leeg=mix(vec3(.10,.38,.74),vec3(.60,.84,1.),v.y*.85+.15*sin(v.x*3.1));
  if(uTT<1.){vec3 c=textureGrad(tP,v,a*.8,b*.8).rgb;return mix(c,leeg,smoothstep(.55,.95,uTT));}
  if(uTT<2.)return leeg;
  vec2 q=(v-vec2(.5,.42))*vec2(1.6,1.);float r=length(q),w=max(length(a*vec2(1.6,1.)),length(b*vec2(1.6,1.)))*9.;float g=fract(r*4.-uTy*.32);float k=smoothstep(0.,w,g)*smoothstep(.5+w,.5,g);
  vec3 ring=mix(vec3(.07,.27,.60),vec3(.56,.82,1.),k);vec3 c=mix(leeg,ring,smoothstep(2.05,2.7,uTT));
  vec3 podium=mix(vec3(.96,.82,.73),vec3(.80,.52,.40),smoothstep(.05,.95,r));return mix(c,podium,smoothstep(3.0,3.55,uTT));}`;
async function wereld(){
  const T=window.THREE,cv=$('#beeld'),vlak=$('#lucht');if(!T)return null;let R;try{R=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:false,powerPreference:'high-performance'})}catch{return null}
  const {GEM,LUCHT,PLUIS,OMG}=window.JHWOLK,klein=Math.min(innerWidth,innerHeight)<600;let weg=false;const stopNu=()=>{if(weg)return;weg=true;W3=null;R.dispose();cv.classList.remove('aan');zonder3D()};
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();stopNu()});R.debug.onShaderError=(gl,p,vs,fs)=>{console.error(gl.getShaderInfoLog(fs)||gl.getShaderInfoLog(vs));stopNu()};
  R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.02;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.shadowMap.autoUpdate=false;
  let n=0;const tot=15,stap=()=>$('#laad i').style.transform=`scaleX(${++n/tot})`,TL=new T.TextureLoader(),haal=(u,o={},f=.6)=>nogEens(()=>new Promise((ok,nee)=>TL.load('img/'+u,t=>{const im=t.image;if(klein&&f<1&&im.width>700){const c=document.createElement('canvas');c.width=Math.round(im.width*f);c.height=Math.round(im.height*f);c.getContext('2d').drawImage(im,0,0,c.width,c.height);t=new T.CanvasTexture(c)}t.colorSpace=T.NoColorSpace;Object.assign(t,o);t.needsUpdate=true;stap();ok(t)},undefined,nee))),vl={generateMipmaps:false,minFilter:T.LinearFilter},an=Math.min(klein?6:12,R.capabilities.getMaxAnisotropy());
  const [zee,zeem,env,envm,s1,s2,s3,s9,v7,ao,toetsen,vel]=await Promise.all([haal('zee.jpg',vl,.75),haal('zeem.jpg',vl,.75),haal('env.jpg',vl),haal('envm.jpg',vl),haal('s1.webp'),haal('s2.webp'),haal('s3.webp'),haal('s9.webp'),haal('v7.webp'),haal('ao.jpg',{anisotropy:8}),haal('toetsen.jpg',{anisotropy:8}),haal(`prijs/vellen${klein?'-tel':''}.webp`,{},1)]);
  /* de vijf pagina's uit één plaatje knippen */
  const blad=Array.from({length:5},(_,i)=>{const im=vel.image,w=im.width,h=im.height/5,c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(im,0,i*h,w,h,0,0,w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.NoColorSpace;t.anisotropy=an;return t});vel.dispose();
  const ruis=(()=>{const n=128,a=new Uint8Array(n*n*4),H=(x,y,s)=>{let h=(x*374761393+y*668265263+s*1274126177)|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296},vn=(x,y,p,s)=>{const i=Math.floor(x),j=Math.floor(y),u=glad(x-i),w=glad(y-j),m=k=>((k%p)+p)%p;return lerp(lerp(H(m(i),m(j),s),H(m(i+1),m(j),s),u),lerp(H(m(i),m(j+1),s),H(m(i+1),m(j+1),s),u),w)};
    for(let y=0;y<n;y++)for(let x=0;x<n;x++)for(let c=0;c<2;c++){let f=4,k=.5,r=0,t=0;for(let o=0;o<4;o++){r+=k*vn(x/n*f,y/n*f,f,c*9+o);t+=k;f*=2;k*=.5}a[(y*n+x)*4+c]=clamp((r/t-.5)*1.7+.5)*255}const t=new T.DataTexture(a,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t})();
  const G={uZon:{value:new T.Vector2(.92,.26)},uT:{value:0},uSlK:{value:1},uSlS:{value:0},uSlO:{value:0},uRes:{value:new T.Vector2(1,1)}},sc=new T.Scene(),scA=new T.Scene(),cam=new T.PerspectiveCamera(30,1,1,900);R.setClearColor(0,0);
  /* lucht en wolken op lagere resolutie, laptop en vellen op volle scherpte */
  const laag=()=>{const t=new T.WebGLRenderTarget(4,4,{depthBuffer:false,generateMipmaps:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter});t.texture.colorSpace=T.NoColorSpace;return t},LA=laag(),LB=laag(),VTX='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',vol=(t,o,f)=>{const m=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:{t:{value:t.texture}},vertexShader:VTX,fragmentShader:f,depthTest:false,depthWrite:false,...o}));m.frustumCulled=false;sc.add(m);return m};
  const VA=vol(LA,{},'varying vec2 v;uniform sampler2D t;void main(){vec3 c=texture2D(t,v).rgb;c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5)-.5)*.007;gl_FragColor=vec4(c,1.);}'),VB=vol(LB,{transparent:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor},'varying vec2 v;uniform sampler2D t;void main(){gl_FragColor=texture2D(t,v);}');VA.renderOrder=-10;VB.renderOrder=10;
  const ul={...G,tZ:{value:zee},tM:{value:zeem},tR:{value:ruis},uPi:{value:.1},uYa:{value:0},uFo:{value:.6},uAsp:{value:1},uOff:{value:new T.Vector2()}},bg=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:ul,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}',fragmentShader:LUCHT,depthTest:false,depthWrite:false}));bg.frustumCulled=false;bg.renderOrder=-10;scA.add(bg);
  const se=new T.Scene();se.add(new T.Mesh(new T.SphereGeometry(10,48,24),new T.ShaderMaterial({uniforms:{...G,tE:{value:env},tEm:{value:envm}},vertexShader:'varying vec3 r;void main(){r=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:OMG,side:T.BackSide,depthWrite:false})));const pm=new T.PMREMGenerator(R);sc.environment=pm.fromScene(se,.008,.1,50).texture;
  const key=new T.DirectionalLight(0xfff0de,3.1),sm=klein?1024:2048;key.castShadow=true;key.shadow.mapSize.set(sm,sm);Object.assign(key.shadow.camera,{left:-27,right:27,top:27,bottom:-27,near:1,far:130});key.shadow.bias=-.0006;key.shadow.normalBias=.05;key.shadow.radius=5;sc.add(key,key.target);
  /* laptop */
  const rs=new T.WebGLRenderTarget(256,160,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,depthBuffer:false}),us={tP:{value:blad[0]},uTT:{value:0},uTy:{value:0}},ss=new T.Scene();{const m=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:us,vertexShader:VTX,fragmentShader:SCHERM+'varying vec2 v;void main(){gl_FragColor=vec4(scherm(v,dFdx(v),dFdy(v)),1.);}',depthTest:false,depthWrite:false}));m.frustumCulled=false;ss.add(m)}const c0=new T.Camera();
  const lap=await nogEens(()=>maakLaptop(T,{bin:'img/laptop.json',ao,toetsen,scherm:rs.texture,bron:{u:us,glsl:SCHERM}}));stap();sc.add(lap.groep);
  const sch=new T.Mesh(new T.PlaneGeometry(76,52),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uO:{value:0}},vertexShader:'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;uniform float uO;void main(){float a=smoothstep(1.,.12,length(v));gl_FragColor=vec4(.10,.27,.52,a*a*uO);}'}));sch.rotation.x=-Math.PI/2+.12;sch.renderOrder=1;scA.add(sch);
  /* koptelefoon voor het vierde pakket */
  const kop=maakKoptelefoon(T);kop.kleur('klei');kop.tik(9);sc.add(kop.groep);
  /* vellen: dun papier dat kan golven */
  const [SW,SH,SZ,SY]=lap.K.scr,vg=new T.PlaneGeometry(SW,SH,28,12),VEL=blad.map((b,i)=>{const m=new T.Mesh(vg,new T.ShaderMaterial({transparent:true,side:T.DoubleSide,uniforms:{t:{value:b},uA:{value:0},uG:{value:0},uB:{value:0},uTy:us.uTy,uF:{value:i*1.7},uK:{value:new T.Vector2(SW,SH)}},
    vertexShader:'uniform float uG,uTy,uF,uB;varying vec2 v;varying vec3 n,p;void main(){v=uv;vec3 q=position;float a=q.x*.23-uTy*2.1+uF,b=q.y*.17+uF*2.;float vrij=.35+.65*uv.x;q.z+=uG*vrij*(sin(a)+.45*sin(a*1.7+b))+uB*q.x*q.x*.012;float dx=uG*vrij*(.23*cos(a)+.176*cos(a*1.7+b))+uB*q.x*.024,dy=uG*vrij*.0765*cos(a*1.7+b);n=normalize(normalMatrix*vec3(-dx,-dy,1.));vec4 w=modelViewMatrix*vec4(q,1.);p=w.xyz;gl_Position=projectionMatrix*w;}',
    fragmentShader:'uniform sampler2D t;uniform float uA;uniform vec2 uK;varying vec2 v;varying vec3 n,p;void main(){vec2 k=abs(v-.5)*uK,h=uK*.5-.62,d=max(k-h,0.);float r=length(d)-.62,w=fwidth(r);float a=clamp(.5-r/max(w,1e-4),0.,1.)*uA;if(a<.004)discard;vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.),L=normalize(vec3(.52,.66,.46)),V=normalize(-p);float l=.80+.27*max(0.,dot(N,L));vec3 c=gl_FrontFacing?texture2D(t,v).rgb:mix(vec3(.80,.88,.97),vec3(.94,.97,1.),v.y);float g=pow(max(0.,dot(reflect(-L,N),V)),26.);c=c*l+vec3(1.,.98,.94)*g*.16;gl_FragColor=vec4(c,a);}'}));m.frustumCulled=false;sc.add(m);return m});
  /* wolken waar je langs vliegt */
  const KW=[s1,s2,s3,s9,v7],MA=[[96,64],[96,64],[92,61],[120,42],[150,52]],pl=new T.PlaneGeometry(1,1),PL=[],DIEP=360,NP=klein?9:14;let zaad=23;const rnd=()=>(zaad=(zaad*16807)%2147483647)/2147483647;
  for(let i=0;i<NP;i++){const k=i%5,m=new T.Mesh(pl,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{...G,tK:{value:KW[k]},tR:{value:ruis},uO:{value:1},uB:{value:0},uF:{value:i%3===1?1:0},uS:{value:new T.Vector2(rnd(),rnd())}},vertexShader:'varying vec2 v;varying float vz;void main(){v=uv;vec4 p=modelViewMatrix*vec4(position,1.);vz=-p.z;gl_Position=projectionMatrix*p;}',fragmentShader:PLUIS})),s=.55+rnd()*.7;m.scale.set(MA[k][0]*s,MA[k][1]*s,1);PL.push({m,z0:(i+.5)/NP*DIEP,kant:i%2?1:-1,xr:rnd(),yr:rnd(),dr:(rnd()-.5)*.8,ijl:k===4});scA.add(m)}

  /* ── regie ── */
  let W=1,Hh=1,asp=1,smal=false,dpr=1,KF=[];const Z=z=>2*Math.abs(z)*Math.tan(cam.fov*Math.PI/360),BASIS=()=>Math.min(devicePixelRatio||1,klein?3:2,Math.sqrt((klein?3.4e6:8.6e6)/(W*Hh)));
  function maat(){W=vlak.clientWidth;Hh=vlak.clientHeight;asp=W/Hh;smal=asp<.95;const P=BASIS()*dpr;R.setPixelRatio(P);R.setSize(W,Hh,false);cam.fov=smal?40:30;cam.aspect=asp;cam.updateProjectionMatrix();const lk=Math.min(P,klein?1.3:1.25*Math.max(dpr,.8)),lw=Math.round(W*lk),lh=Math.round(Hh*lk);LA.setSize(lw,lh);LB.setSize(lw,lh);G.uRes.value.set(lw,lh);ul.uAsp.value=asp;ul.uFo.value=smal?.80:Math.min(.60,2*Math.atan(.61/asp));sleutels()}
  /* standen van de laptop per t (0..5): midden van het scherm x,y als deel van het beeld, afstand, draaiing, klep, sluier */
  function sleutels(){
    if(!smal){const z=-Math.max(96,62/asp*1.55);KF=[{s:[.225,.0],z:z*1.08,r:[.28,-.52,.012],l:36,p:.10,d:0},{s:[.225,.03],z,r:[.14,-.40,0],l:113,p:.052,d:.9},{s:[.215,.02],z:z*1.13,r:[.15,-.20,0],l:113,p:.056,d:.9},{s:[.215,.03],z:z*1.16,r:[.24,.10,0],l:113,p:.066,d:.9},{s:[.225,-.005],z:z*1.06,r:[.14,-.34,0],l:113,p:.05,d:.9},{s:[.225,-1.0],z:z*1.1,r:[.5,-.7,0],l:40,p:.16,d:.2}]}
    else{/* vak onder de tekst en boven de knop */const a=stuk[0],ond=Math.max(...stuk.map(e=>{const l=e.querySelector('ul');return e.offsetTop+l.offsetTop+l.offsetHeight})),bov=Math.min(...stuk.map(e=>e.offsetTop+e.querySelector('.knop').offsetTop)),y0=ond+6,y1=Math.max(y0+150,bov+4),mid=(y0+y1)/2,hoog=(y1-y0)/Hh;const zb=-34/(.728*asp*.84),zh=-27.5/(.728*Math.max(.12,hoog)),z=Math.min(zb,zh),y=.5-mid/Hh+.045;
      const kn=$('#start'),b=(kn.offsetTop+kn.offsetHeight+20)/Hh;KF=[{s:[0,.5-b-.03],z:zb*1.10,r:[.30,-.50,0],l:36,p:.17,d:0},{s:[0,y+.012],z,r:[.17,-.34,0],l:113,p:.17,d:.0},{s:[0,y],z:z*1.10,r:[.17,-.16,0],l:113,p:.18,d:0},{s:[0,y],z:z*1.10,r:[.25,.10,0],l:113,p:.19,d:0},{s:[0,y-.004],z:z*1.04,r:[.15,-.28,0],l:113,p:.17,d:0},{s:[0,-1.05],z:z*1.1,r:[.5,-.6,0],l:40,p:.23,d:0}]}}
  const sch0=(a,e)=>{const K=lap.K.scr,c=Math.cos(a),s=Math.sin(a);return new T.Vector3(0,K[3]*c+K[2]*s+lap.K.AZ,-K[3]*s+K[2]*c+lap.K.AY).applyEuler(e)};
  let ts=null,tv=0,tm=0,sx=0,sy=0,mx=0,my=0,phi=0,vlucht=0,ly=scrollY,vv=0,intro=still?1:0,vuil=true,tel=0;const E=new T.Euler(),C=new T.Vector3(),Q=new T.Quaternion(),M4=new T.Matrix4(),bx=new T.Vector3(),by=new T.Vector3(),bz=new T.Vector3(),q1=new T.Quaternion(),e1=new T.Euler(),pA=new T.Vector3(),qA=new T.Quaternion();
  const FAN=[[0,0,13,0,0],[-8.6,-.1,9.4,.30,.035],[8.6,.1,9.0,-.30,-.035],[-16.2,-1.0,4.2,.52,.07],[16.2,-.9,3.8,-.52,-.07]];
  /* stand van vel i in toestand k: plek, draaiing, schaal, golf, bolling, zichtbaar */
  function velstand(i,k,P,Qu){const m=smal?.76:1,f=FAN[i];
    if(k<=1){const los=k===1&&i===0;P.copy(C).addScaledVector(bz,los?(smal?3.6:6.2):.06+i*.01);if(los)P.addScaledVector(by,.5+.25*Math.sin(tm*.9));Qu.copy(Q);return[los?(smal?.94:1):.96,los?.22:0,0,los?1:0]}
    if(k===2){P.copy(C).addScaledVector(bx,f[0]*m).addScaledVector(by,f[1]+.3*Math.sin(tm*.8+i*1.3)).addScaledVector(bz,f[2]);Qu.copy(Q).multiply(q1.setFromEuler(e1.set(0,f[3],f[4])));return[.56*(smal?.86:1),.10,.5,1]}
    const v=k===3,th=phi+i*TAU/5,s=Math.sin(th),c=Math.cos(th),Rx=(v?22:25)*m,Rz=v?17:11;P.set(C.x+Rx*s,C.y+(v?1.4:5.5)+(v?3.4:2.2)*Math.sin(th*2+.6)+(v?0:1.2*c),C.z+(v?-1:-13)+Rz*c);Qu.setFromEuler(e1.set(-.10+.16*Math.sin(th*2),.62*s,.13*Math.cos(th+1)));return[(v?.50:.44)*(smal?.88:1),v?1.25:.7,.35,1]}
  function frame(dt){
    const y=scrollY,doel=still?(y<top0-H*.4?0:Math.min(5,Math.round(plekT(y)))):plekT(y);if(!still)tm+=dt;G.uT.value=tm;
    /* gedempte veer: rustig op gang, rustig tot stilstand */
    if(ts===null||still){ts=doel;tv=0}else{const om=2/.20,q=om*dt,e=1/(1+q+.48*q*q+.235*q*q*q),af=ts-doel,t=(tv+om*af)*dt;tv=(tv-om*t)*e;ts=doel+(af+t)*e}
    if(intro<1)intro=Math.min(1,intro+dt/2.4);const i0=1-(1-intro)**3;
    const i=Math.min(4,Math.floor(clamp(ts,0,4.9999))),u=clamp(ts-i),a=KF[i],b=KF[i+1],mix=(p,q)=>lerp(p,q,u),z=mix(a.z,b.z)*(1+.35*(1-i0)),kp=1-Math.exp(-dt*4);sx+=(mx-sx)*kp;sy+=(my-sy)*kp;const zw=still?0:1;
    const X=mix(a.s[0],b.s[0])*Z(z)*asp,Y=mix(a.s[1],b.s[1])*Z(z)+zw*Math.sin(tm*.8)*.26-(1-i0)*14,l=mix(a.l,b.l)*(.0+i0);E.set(mix(a.r[0],b.r[0])+sy*.05+zw*Math.sin(tm*.6)*.008,mix(a.r[1],b.r[1])+sx*.12+zw*Math.sin(tm*.43)*.016-(1-i0)*1.1,mix(a.r[2],b.r[2])+zw*Math.sin(tm*.5+1)*.006);
    const mid=sch0(113*Math.PI/180,E);lap.open(l);lap.groep.rotation.copy(E);lap.groep.position.set(X-mid.x,Y-mid.y,z-mid.z);lap.groep.updateMatrixWorld(true);const zie=mix(a.s[1],b.s[1])>-.86;lap.groep.visible=zie;lap.u.uHel.value=clamp((l-8)/22);
    /* assen van het scherm: x naar rechts, y omhoog, z naar de kijker */
    const ha=113*Math.PI/180;bx.set(1,0,0).applyEuler(E);bz.set(0,-Math.cos(ha),Math.sin(ha)).applyEuler(E);by.crossVectors(bz,bx);C.set(X,Y,z);M4.makeBasis(bx,by,bz);Q.setFromRotationMatrix(M4);
    key.position.set(X+34,Y+44,z+30);key.target.position.set(X,Y-4,z);sch.position.set(X-1,Y-21-Math.max(0,Y)*.2,z-4);sch.material.uniforms.uO.value=zie?.42*clamp((-z-52)/16):0;
    us.uTT.value=clamp(ts,0,4);if(!still)us.uTy.value+=dt;phi+=still?0:dt*(.34+.5*clamp(Math.abs(tv),0,1.4))*(ts>1.4?1:0);
    /* vellen */
    VEL.forEach((v,j)=>{const k=Math.min(3,Math.floor(clamp(ts,0,4))),w=k===3&&ts>=4?1:clamp(ts-k),e=glad(clamp((w-j*.045)/.82)),A=velstand(j,k,pA,qA),B=velstand(j,k+1,bij.p,bij.q);v.position.lerpVectors(pA,bij.p,e);const boog=Math.sin(Math.PI*e);if(k===1&&j)v.position.addScaledVector(bz,boog*5);if(k===2)v.position.y+=boog*4;v.quaternion.slerpQuaternions(qA,bij.q,e);v.scale.setScalar(lerp(A[0],B[0],e));const m=v.material.uniforms;m.uG.value=lerp(A[1],B[1],e)*(still?.0:1)+boog*(still?0:.5);m.uB.value=lerp(A[2],B[2],e);m.uA.value=lerp(A[3],B[3],clamp(e*(k===0?3:k===1&&j?4:1)))*(zie?1:0)*(1-clamp((ts-4.35)/.4));v.visible=m.uA.value>.004});
    /* koptelefoon komt door het scherm heen naar buiten */
    const kt=clamp((ts-3.22)/.78),ke=1-(1-kt)**2.2;kop.groep.visible=kt>.001&&zie;if(kop.groep.visible){const o=still?0:.42*glad(clamp(Math.sin(tm*.5)*1.6-.45))*clamp((kt-.8)*5),d=lerp(-9,smal?9.5:12.5,ke);kop.open(o);kop.groep.position.copy(C).addScaledVector(bz,d).addScaledVector(by,lerp(-1,smal?-1.6:.8,ke)+(still?0:.35*Math.sin(tm*.9)));kop.groep.scale.setScalar(lerp(.50,smal?.76:.92,ke)*(1-.12*o));e1.set(.10,E.y-.45+(still?0:tm*.38)+(1-ke)*2.4,.05);kop.groep.quaternion.setFromEuler(e1)}
    /* lucht en wolken */
    ul.uPi.value=mix(a.p,b.p)+sy*-.012;ul.uYa.value=sx*.02+tm*.0009+ts*.02;ul.uOff.value.set(sx*.004,vlucht*.00004);G.uSlS.value=mix(a.d,b.d);G.uSlO.value=smal?1:0;G.uZon.value.set(lerp(.98,.62,clamp(ts/5)),lerp(.20,.50,clamp(ts/5)));
    vv+=((still?0:(y-ly)*.10)-vv)*(1-Math.exp(-dt*6));ly=y;vlucht+=(still?0:dt*1.5)+clamp(vv,-9,9);const vL=-z;
    for(const p of PL){const q=((p.z0-vlucht)%DIEP+DIEP)%DIEP,zz=q+16,vh=Z(zz),vw=vh*asp,h=p.m.scale.y,voor=zz<vL-26;const xx=p.kant*(p.xr*.62+.04)*vw+p.dr*tm*.3,yy=-vh*((voor?.44+(p.ijl?.2:0):.24)+p.yr*.22)-h*.24-(ul.uPi.value-.12)*zz*.7,um=p.m.material.uniforms,bij_=clamp(1.7-Math.abs(zz-vL)/16)*(zie?1:0)*clamp((34+p.m.scale.x*.34-Math.abs(xx-X))/12);p.m.position.set(xx,yy,-zz);um.uO.value=(1-bij_)*clamp((zz-16)/12)*clamp((DIEP+10-zz)/70)*(p.ijl?.85:1);um.uB.value=clamp((50-zz)/40);p.zie=um.uO.value>.004;p.voor=voor}
    tel++;if(zie&&(!klein||tel%3===1)){R.setRenderTarget(rs);R.render(ss,c0);R.setRenderTarget(null)}
    cam.position.set(0,0,0);cam.updateMatrixWorld();lap.voor(cam);
    let vo=false;for(const p of PL)p.m.visible=p.zie&&!p.voor;bg.visible=true;sch.visible=zie;R.setRenderTarget(LA);R.render(scA,cam);for(const p of PL){p.m.visible=p.zie&&p.voor;vo=vo||p.m.visible}VB.visible=vo;if(vo){bg.visible=sch.visible=false;R.setRenderTarget(LB);R.render(scA,cam)}
    const ds=Math.abs(E.x-sv[0])+Math.abs(E.y-sv[1])+Math.abs(l-sv[2])*.02;if(zie&&(ds>.004||kop.groep.visible&&(!klein||tel%2))){sv[0]=E.x;sv[1]=E.y;sv[2]=l;R.shadowMap.needsUpdate=true}
    R.setRenderTarget(null);R.render(sc,cam)}
  const sv=[9,9,9],bij={p:new T.Vector3(),q:new T.Quaternion()};
  addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){mx=e.clientX/W*2-1;my=e.clientY/Hh*2-1}},{passive:true});
  /* warmdraaien: alles één keer tekenen op een klein doek, dan hapert er niets bij het scrollen */
  meet();maat();{const q=ts;R.setPixelRatio(1);R.setSize(8,8,false);for(const t of[1,2,3.6,4]){ts=t;const oud=still;still=false;tv=0;frame(0);still=oud}ts=q;tv=0;phi=0;us.uTy.value=0;tm=0;for(const t of[...KW,zee,zeem])R.initTexture(t);maat()}
  const TR=[1,.82,.68,.56];let k0=0;{const g=R.getContext(),b=new Uint8Array(4),oud=intro;intro=1;const m1=()=>{let m=1e9;for(let i=0;i<4;i++){const t=performance.now();ts=2;frame(.001);g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,b);m=Math.min(m,performance.now()-t)}return m};if(!window.__film){const m=m1();if(m>220&&!still){stopNu();return null}if(m>(klein?13:20)){k0=m>(klein?30:45)?2:1;dpr=TR[k0];maat()}}ts=null;tv=0;intro=oud}
  const meetT=tempo(3,klein?.0195:.0235,k=>{dpr=TR[Math.min(3,k0+k)];maat()});
  let last=0,vy=-1,traag=0;const lus=now=>{if(weg)return;requestAnimationFrame(lus);if(window.__film)return;const raw=(now-last)/1000;last=now;if(document.hidden)return;
    /* helemaal bedekt door de tabel: niets te tekenen */if(scrollY>lager+4&&!vuil)return;
    if(still&&scrollY===vy&&!vuil)return;vy=scrollY;vuil=false;frame(Math.min(.05,raw));if(raw<2&&raw>.16){if(++traag>16)stopNu()}else traag=Math.max(0,traag-2);if(!still&&tm>2.5)meetT(raw)};
  let rw=innerWidth,rh=innerHeight;addEventListener('resize',()=>{if(innerWidth!==rw||Math.abs(innerHeight-rh)>150||innerWidth>900){rw=innerWidth;rh=innerHeight;meet();maat();vuil=true}});
  document.fonts?.ready.then(()=>{meet();sleutels();vuil=true});
  frame(.001);ts=null;cv.classList.add('aan');requestAnimationFrame(t=>{last=t;lus(t)});
  return{T,R,sc,cam,VA,VB,lap,kop,VEL,frame,maat,sleutels,zet(t){ts=t;tv=0},get ts(){return ts},klaar(){intro=1},wek(){vuil=true},KF:()=>KF,bg,sch,PL,scA}}

/* ───── Teksten en prijs in dezelfde tel; ook als er geen 3D is ───── */
let ty=-1,tt=null;const klok=()=>{requestAnimationFrame(klok);if(window.__film)return;const y=scrollY;if(y===ty&&(still||tt!==null&&Math.abs(tt-plekT(y))<.0005)){if(tt!==null&&!still)tt=plekT(y);return}ty=y;const d=plekT(y);tt=still||tt===null?d:tt+(d-tt)*.24;zetRol(still?Math.round(clamp(d,1,4)):tt);teksten(still?Math.round(d):tt);platen?.forEach((im,i)=>im.classList.toggle('nu',i===Math.round(clamp(still?d:tt,0,4))))};
const stand=()=>{root.classList.toggle('still',still);$('#rust').textContent=still?'Zet beweging aan':'Zet beweging uit';$('#rust').setAttribute('aria-pressed',still);ty=-1;W3?.wek()};
$('#rust').onclick=()=>{still=!still;store.set('jh-still',still?'1':'0');stand()};mq.addEventListener?.('change',()=>{if(store.get('jh-still')===null){still=mq.matches;stand()}});
addEventListener('resize',()=>{meet();ty=-1});addEventListener('load',()=>{meet();ty=-1});document.fonts?.ready.then(()=>{meet();ty=-1});
meet();stand();requestAnimationFrame(klok);root.classList.add('js');
if(new URLSearchParams(location.search).has('film'))zonder3D();
else wereld().catch(e=>{console.error(e);return null}).then(w=>{W3=window.__jh=w;$('#laad').classList.add('af');if(!w)zonder3D()});
window.__pr={plekT,naar,meet,get top0(){return top0},get SEG(){return SEG},zetRol,teksten};
}

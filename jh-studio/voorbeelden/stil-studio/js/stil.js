/* De productpagina van Stil. Elke <section data-k> heeft een eigen camerastand; het scrollen glijdt van de ene naar de andere. */
import * as T from 'three';import {laad,studio} from './koptelefoon.js?v=2';import {zetCamera} from './regie.js?v=2';import {scherm} from './scherm.js?v=2';
const $=s=>document.querySelector(s),EN=document.documentElement.lang==='en',cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),gl=x=>x*x*(3-2*x),mix=(a,b,k)=>a+(b-a)*k,root=document.documentElement;
const RUSTIG=(()=>{let k=null;try{k=localStorage.getItem('jh-still')}catch{}return k===null?matchMedia('(prefers-reduced-motion:reduce)').matches:k==='1'})();
const KLEUR={grafiet:{schil:0x4a4a4b,grond:'#0f0f0f'},krijt:{schil:0xe9e4da,grond:'#d3cfc6'},klei:{schil:0xb4552f,grond:'#d9a78e'},mos:{schil:0x5f6d3d,grond:'#a9b18b'}};
const LAWAAI=EN?['LEAF BLOWER','neighbours','tram 9','meeting','drill','ping!','open plan','train','traffic','hello?','building site','ping!','alarm','small talk']:['BLADBLAZER','buren','tram 9','vergadering','boormachine','ping!','kantoortuin','trein','verkeer','hallo?','bouwplaats','ping!','autoalarm','gezellig'];
let R=null;const doek=$('#doek');try{R=new T.WebGLRenderer({canvas:doek,antialias:false,powerPreference:'high-performance'});if(!R.capabilities.isWebGL2)R=null}catch{R=null}
if(R)start().catch(e=>{console.error(e);root.classList.add('plat')});else root.classList.add('plat');
async function start(){
  const klein=Math.min(screen.width,screen.height)<820,zwak=(navigator.deviceMemory||8)<=3||(navigator.hardwareConcurrency||8)<=2&&klein;
  const sc=new T.Scene(),cam=new T.PerspectiveCamera(22,1,4,500),L=studio(R,sc);L.sleutel.shadow.mapSize.setScalar(klein?1024:2048);
  const S=scherm(R,sc,cam,{klein,zwak}),[K]=await Promise.all([laad({licht:zwak,simpel:klein,aniso:8}),document.fonts.load('800 100px Syne').catch(()=>0)]);sc.add(K.groep);
  const DONKER=new T.Color('#0f0f0f').multiplyScalar(.9),grond=sc.background=DONKER.clone(),deel=n=>K.delen.find(d=>d.naam===n),los=n=>{const d=deel(n);return d.midden.clone().add(d.weg)};
  /* ---- lawaai: woorden die in de ruimte achter de koptelefoon hangen ---- */
  const muur=new T.Group();sc.add(muur);
  const woord=(t,px=150)=>{const c=document.createElement('canvas'),g=c.getContext('2d'),f=`800 ${px}px Syne, sans-serif`;g.font=f;g.letterSpacing='-6px';const w=Math.ceil(g.measureText(t).width)+40;c.width=w;c.height=px*1.3;g.font=f;g.letterSpacing='-6px';g.fillStyle='#fff';g.textBaseline='middle';g.fillText(t,16,c.height*.52);const x=new T.CanvasTexture(c);x.anisotropy=8;x.generateMipmaps=true;const m=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:x,transparent:true,depthWrite:false,opacity:0}));m.userData.b=w/c.height;return m};
  let zaad=7;const rnd=()=>(zaad=(zaad*16807)%2147483647)/2147483647,W=LAWAAI.map((t,i)=>{const m=woord(t);m.userData={...m.userData,i,f:rnd()*6,v:5+rnd()*9,uit:.12+i/LAWAAI.length*.62};muur.add(m);return m});
  const groot=woord('stil',420);muur.add(groot);
  function zetMuur(staand){const br=staand?25:54,ho=staand?37:29,n=W.length;W.forEach((m,i)=>{const r=(i+.5)/n,h=staand?2.9+((i*5)%4)*.8:3+((i*5)%4)*1.15;m.userData.h=h;const vrij=Math.max(0,br/2-m.userData.b*h/2+3);m.userData.x=(((i*7)%n)/(n-1)*2-1)*vrij;m.userData.y=(r*2-1)*ho/2*.94+(staand?7:1.5);if(!staand&&m.userData.y<7){const b=m.userData.b*h/2,l=-9+b,re=Math.max(l,27-b);m.userData.x=l+((i*7)%n)/(n-1)*(re-l)}m.position.z=-16-((i*3)%5)*2.4});const g=staand?9.2:17;groot.scale.set(g*groot.userData.b,g,1);groot.position.set(0,staand?3:2.6,-20)}
  /* ---- standen ---- */
  let staand,ST=[];const alles=new T.Vector3;
  function standen(){const a=S.W/S.H;staand=a<1;const f=staand?Math.max(1,.5/a)*1.1:Math.max(1,1.6/a)*1.12,D=n=>staand?n[0]*f:n[1]*f;
    const nabij=(n,d,h,e,x=-.17)=>({deel:deel(n),doel:los(n),afstand:D(d),hoek:h,hoogte:e,open:1,wijk:1,zij:staand?0:x,on:staand?.15:.02,dim:1});
    ST=[{doel:alles.clone().set(0,1.4,0),afstand:D([114,64]),hoek:-36,hoogte:8,open:0,luid:1,on:staand?.07:.02,zij:staand?0:-.18},
      {doel:alles.clone().set(0,1.4,0),afstand:D([122,64]),hoek:22,hoogte:4,open:0,luid:0,on:staand?.07:.02,zij:staand?0:-.15},
      {doel:alles.clone().set(0,6,0),afstand:D([196,98]),hoek:staand?30:18,hoogte:staand?15:11,open:1,on:staand?.10:.02,zij:staand?0:-.17},
      staand?nabij('oorkussen_L',[58,0],-24,24):nabij('oorkussen_L',[0,46],38,14),
      staand?nabij('luidspreker_R',[36,0],30,26):nabij('luidspreker_R',[0,27],44,12),
      staand?nabij('printplaat_L',[50,0],-160,-30):nabij('printplaat_L',[0,30],-46,14),
      staand?nabij('accu_R',[42,0],34,28):nabij('accu_R',[0,24],48,14),
      {doel:alles.clone().set(0,1.4,0),afstand:D([120,66]),hoek:staand?322:328,hoogte:8,open:0,kleur:1,on:staand?.09:.02,zij:staand?0:-.13}];
    zetMuur(staand);meetSecties()}
  /* ---- scroll naar stand ---- */
  const sec=[...document.querySelectorAll('main section[data-k]')];let mid=[],eind=1e9;const meetSecties=()=>{const y=scrollY;mid=sec.map(s=>{const b=s.getBoundingClientRect();return b.top+y+b.height/2});eind=$('#in').getBoundingClientRect().top+y};
  const plaats=()=>{const y=scrollY+innerHeight/2;if(y<=mid[0])return 0;for(let i=0;i<mid.length-1;i++)if(y<mid[i+1]){const u=(y-mid[i])/(mid[i+1]-mid[i]);return i+gl(cl((u-.16)/.68))}return mid.length-1};
  let p=0,vp=0,draai=0,vd=0,muisX=0,muisY=0,mx=0,my=0,gekozen='grafiet',vuil=4,vorigeOpen=-1,k0=null;
  const schil=new T.Color(KLEUR.grafiet.schil),wil=schil.clone(),gk=new T.Color(),kleuren=new Map;for(const m of Object.values(K.M))kleuren.set(m,[m.color.clone(),m.envMapIntensity]);
  const doel=new T.Vector3,c1=new T.Color(),nu={doel,hoek:0,hoogte:0,afstand:100,rol:0,open:0};
  function beeld(dt,tijd){
    const w=plaats();if(RUSTIG)p=w;else{const o=2/.30,x=o*dt,e=1/(1+x+.48*x*x+.235*x*x*x),c=p-w,t=(vp+o*c)*dt;vp=(vp-o*t)*e;p=w+(c+t)*e;if(Math.abs(p-w)<2e-4&&Math.abs(vp)<2e-3){p=w;vp=0}}
    const i=Math.min(ST.length-2,Math.floor(p)),u=p-i,a=ST[i],b=ST[i+1],M=n=>mix(a[n]||0,b[n]||0,u),luid=M('luid'),kl=M('kleur');
    if(!pak){draai+=vd*dt;vd*=Math.exp(-dt*3);draai*=Math.exp(-dt*(kl>.5?.0:1.5));if(kl>.9&&!RUSTIG&&Math.abs(vd)<4)draai+=dt*7}
    if(draai>180)draai-=360;if(draai<-180)draai+=360;
    mx+=(muisX-mx)*(1-Math.exp(-dt*4));my+=(muisY-my)*(1-Math.exp(-dt*4));schil.lerp(wil,RUSTIG?1:1-Math.exp(-dt*5));
    /* kortste weg rond, zonder terugdraaien */
    nu.open=M('open');nu.hoek=mix(a.hoek,b.hoek,u)+draai+mx*10+(RUSTIG?0:Math.sin(tijd*.5)*2.2*luid);nu.hoogte=M('hoogte')-my*5;nu.afstand=M('afstand');nu.rol=staand?gl(nu.open):0;doel.copy(a.doel).lerp(b.doel,u);
    const d=u<.5?a:b,wijk=(u<.5?1-gl(cl(u*2)):gl(cl(u*2-1)))*(d.wijk||0),dim=M('dim')*Math.max(wijk,.0);
    K.open(nu.open,d.deel,wijk);const ms=nu.open*10+wijk+(d.deel?i:0);if(Math.abs(ms-vorigeOpen)>1e-4){vorigeOpen=ms;S.schaduw()}
    gk.set(KLEUR[gekozen].grond);c1.copy(DONKER).lerp(gk.multiplyScalar(gekozen==='grafiet'?1:1.18),kl);grond.lerp(c1,RUSTIG||!k0?1:1-Math.exp(-dt*6));k0=1;
    for(const[m,[c,e]]of kleuren){const f=1-dim*.74;m.color.copy(m===K.M.schil||m===K.M.band?schil:c).multiplyScalar(f);m.envMapIntensity=e*f}
    if(d.deel&&dim>.01){/* het onderdeel zelf blijft licht: iets extra weerspiegeling */d.deel.doos.traverse(o=>{if(o.isMesh)o.material.envMapIntensity=Math.max(o.material.envMapIntensity,1.05),o.material.color.copy((o.material===K.M.schil||o.material===K.M.band)?schil:kleuren.get(o.material)[0])})}
    /* het volume zakt: woord voor woord wordt stil */
    for(const m of W){const q=m.userData,v=cl((luid-q.uit)/.16),tr=RUSTIG?0:v;m.visible=v>.004;if(!m.visible)continue;const t=Math.sin(tijd*q.v+q.f)*Math.sin(tijd*q.v*.37+q.f*2);m.scale.set(q.b*q.h*(1+t*.02*tr),q.h*(.06+.94*v)*(1+t*.10*tr),1);m.position.x=q.x+t*.35*tr;m.position.y=q.y;m.material.opacity=v*(.035+.05*((q.i*3)%4)/3+.05*Math.abs(t)*tr)}
    const go=gl(cl((.34-luid)/.34))*(1-cl(nu.open*4))*(1-kl*.0)*(i>=6?gl(cl(kl*1.4-.4)):1);groot.visible=go>.004;groot.material.opacity=go*(kl>.5&&gekozen!=='grafiet'?.34:.05);
    zetCamera(cam,K.groep,nu);muur.quaternion.copy(cam.quaternion);muur.position.copy(cam.position).addScaledVector(cam.getWorldDirection(c3),nu.afstand);muur.scale.setScalar(nu.afstand/(staand?114:66));
    S.schuif(M('zij'),M('on'));S.P.eind.uniforms.licht.value=1.14;S.P.eind.uniforms.vig.value=mix(.5,.15,gekozen==='grafiet'?0:kl);
    const inkt=kl>.5&&gekozen!=='grafiet';root.classList.toggle('licht',inkt);
    secteksten();return luid>.02&&!RUSTIG||Math.abs(p-w)>1e-5||Math.abs(vp)>1e-3||pak||kl>.9&&!RUSTIG||Math.abs(vd)>.05||Math.abs(mx-muisX)+Math.abs(my-muisY)>.002||Math.abs(schil.r-wil.r)+Math.abs(schil.g-wil.g)>.002||Math.abs(grond.r-c1.r)>.002||Math.abs(draai)>.05&&kl<.5}
  /* tekst verdwijnt zacht voordat hij onder de knoppen bovenaan schuift */
  const blok=sec.map(s=>s.firstElementChild);function secteksten(){for(let j=Math.max(0,i0()-1);j<Math.min(blok.length,i0()+3);j++){const b=blok[j].getBoundingClientRect();blok[j].style.opacity=cl((b.top-70)/90)*cl((innerHeight-b.top)/140)}}const i0=()=>Math.floor(p);
  const c3=new T.Vector3;
  /* ---- kleur kiezen ---- */
  const kies=k=>{gekozen=k;wil.set(KLEUR[k].schil);vuil=6;document.querySelectorAll('.kl button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===k))};$('.kl').onclick=e=>{const b=e.target.closest('button');b&&kies(b.dataset.k)};kies('grafiet');
  /* ---- draaien met vinger of muis, scrollen blijft werken ---- */
  let pak=null;doek.addEventListener('pointerdown',e=>{pak=e.clientX;vd=0;doek.setPointerCapture(e.pointerId)});doek.addEventListener('pointermove',e=>{if(pak===null)return;const d=(e.clientX-pak)*-(S.W<600?.48:.3);pak=e.clientX;draai+=d;vd=mix(vd,d*60,.4);vuil=4});for(const n of['pointerup','pointercancel'])doek.addEventListener(n,()=>pak=null);
  if(matchMedia('(hover:hover)').matches)addEventListener('pointermove',e=>{muisX=e.clientX/innerWidth-.5;muisY=e.clientY/innerHeight-.5},{passive:true});
  /* ---- lus ---- */
  let b0=0;const maat=()=>{S.maat();standen();vuil=4};addEventListener('resize',()=>{if(innerWidth===b0&&klein){meetSecties();return}b0=innerWidth;maat()});addEventListener('load',meetSecties);b0=innerWidth;maat();
  await(R.compileAsync?.(sc,cam)??0);for(const m of Object.values(K.M))for(const x of[m.map,m.normalMap])if(x?.image)R.initTexture(x);
  let vorig=performance.now(),glad=.016,tijd=0;const stap=dt=>{tijd+=dt;let m=beeld(dt,tijd);if(vuil){vuil--;m=true}return S.teken(m)};
  addEventListener('pagehide',()=>{R.dispose();R.forceContextLoss()},{once:true});addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
  stap(.016);stap(.016);window.gestart=1;root.classList.add('klaar');
  (function lus(n){requestAnimationFrame(lus);const e=n-vorig;vorig=n;if(document.hidden||e>400||scrollY>eind+20)return;glad+=(Math.min(.05,Math.max(0,e)/1000)-glad)*.25;if(stap(glad))S.meet(e)})(vorig);
  window.__s={S,K,get p(){return p},set p(v){p=v;vp=0;vuil=6},plaats,stap,nu,kies}}

import * as T from 'three';
import {laad,studio} from './koptelefoon.js';import {nabewerking} from './beeld.js';import {stand,zetCamera,DUUR} from './regie.js';import {TEKST,KANT} from './teksten.js';
const $=s=>document.querySelector(s),EN=document.documentElement.lang==='en'?1:0,cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),RUSTIG=matchMedia('(prefers-reduced-motion:reduce)').matches;
const uitleg=d=>{const s=d.soort.replace(/\d+$/,''),t=TEKST[s][EN];return{naam:t[0]+(d.kant?' '+KANT[d.kant][EN]:''),tekst:t[1]}};
$('#zonder dl').innerHTML=Object.values(TEKST).map(t=>`<dt>${t[EN][0]}</dt><dd>${t[EN][1]}</dd>`).join('');
let R;const doek=$('#doek');try{R=new T.WebGLRenderer({canvas:doek,antialias:false,powerPreference:'high-performance'});if(!R.capabilities.isWebGL2)R=null}catch{R=null}
if(!R)geen3d();else start().catch(e=>{console.error(e);geen3d()});
async function start(){
  /* kwaliteit: telefoons krijgen het lichte model; daarna past de scherpte zich aan de snelheid aan */
  const klein=Math.min(screen.width,screen.height)<820,zwak=(navigator.deviceMemory||8)<=3||(navigator.hardwareConcurrency||8)<=4&&klein;
  R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.toneMapping=T.NoToneMapping;R.outputColorSpace=T.LinearSRGBColorSpace;
  const sc=new T.Scene(),cam=new T.PerspectiveCamera(22,1,4,500),L=studio(R,sc);L.sleutel.shadow.mapSize.setScalar(klein?1024:2048);
  const K=await laad({licht:klein||zwak,aniso:klein?4:8,voortgang:p=>$('#laden i').style.setProperty('--p',cl(p)*100+'%')});sc.add(K.groep);
  const DONKER=new T.Color(.0085,.0085,.0085),LICHT=new T.Color(1.35,1.34,1.31),grond=sc.background=DONKER.clone();let isLicht=false,gl=0;
  const vloer=new T.Mesh(new T.PlaneGeometry(200,200),new T.ShadowMaterial({opacity:.0,color:0}));vloer.rotation.x=-Math.PI/2;vloer.position.y=-8.75;vloer.receiveShadow=true;sc.add(vloer);
  const P=nabewerking(R,{monsters:zwak?2:4,gloed:.05,schaal:klein?6:4});let W,H,staand,scherp=Math.min(devicePixelRatio||1,klein?2:1.75);
  const maat=()=>{W=innerWidth;H=innerHeight;staand=W/H<1;R.setPixelRatio(scherp);R.setSize(W,H,false);P.maat(Math.round(W*scherp),Math.round(H*scherp));cam.aspect=W/H;cam.updateProjectionMatrix();vuil=3};
  /* toestand: film (met tijd) of vrij (zelf draaien) */
  let vuil=3,film=!RUSTIG,speelt=!RUSTIG,t=0,auto=!RUSTIG,gekozen=null,aangeraakt=0,zoom=1,tip=false;
  const nu={hoek:-38,hoogte:9,afstand:100,doel:new T.Vector3(0,1.6,0),open:0,rol:0,licht:1},wil={hoek:-38,hoogte:9,open:0};
  const passend=()=>{const a=W/H;return staand?Math.max(1,.5625/a)*1.06:Math.max(1,1.62/a)*1.34};
  const vrijDoel=new T.Vector3,plek=new T.Vector3;
  function vrijStand(o){ /* camera-afstand zo dat alles in beeld past */
    if(gekozen){K.plek(gekozen,plek);const d=Math.max(16,gekozen.maat*(staand?6.4:4.4));return{doel:plek,afstand:d*zoom}}
    const q=o*o*(3-2*o);return staand?{doel:vrijDoel.set(0,1.2+q*4.8,0),afstand:(112+q*62)*zoom}:{doel:vrijDoel.set(0,1.2+q*4.4,0),afstand:(62+q*34)*zoom}}
  function losVanFilm(){if(!film)return;film=false;speelt=false;const s=stand(t,staand);wil.hoek=s.hoek;wil.hoogte=s.hoogte;wil.open=s.open;knoppen()}
  const tijdS=$('#tijd'),openS=$('#open'),speelK=$('#speel'),SP='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>',PA='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>';
  function knoppen(){speelK.innerHTML=speelt?PA:SP;speelK.setAttribute('aria-label',speelt?(EN?'Pause':'Pauzeren'):(EN?'Play':'Afspelen'));$('#auto').setAttribute('aria-pressed',auto)}
  const schuif=(e,v)=>{e.value=Math.round(v*1000);e.style.setProperty('--p',v*100+'%')};
  /* onderdeel kiezen: de rest gaat in het donker */
  const kleuren=new Map;for(const k in K.M){const m=K.M[k];kleuren.set(m,{c:m.color.clone(),e:m.envMapIntensity,b:m.clearcoat||0})}let dim=0,kloon=[],laatst=null;
  const vast=new Map;K.groep.traverse(m=>{if(m.isMesh)vast.set(m,m.material)});
  function kies(d,doorTik){losVanFilm();for(const[m,o]of kloon){m.material=vast.get(m);o.dispose()}kloon=[];gekozen=d;if(d)laatst=d;
    if(d){d.doos.traverse(m=>{if(!m.isMesh)return;const b=vast.get(m),k=kleuren.get(b),c=b.clone();c.color.copy(k.c);c.envMapIntensity=k.e*1.12;m.material=c;kloon.push([m,c])});const u=uitleg(d);$('#kaart h2').textContent=u.naam;$('#kaart p').textContent=u.tekst;$('#kaart').hidden=false;if(wil.open<.35)wil.open=1;zoom=1;const z=d.kant==='L'?-1:1,buiten=/print|accu|spoel|deksel|behuizing|bedrading|luidspreker/.test(d.soort)?1:-1;/* vanaf de mooiste kant, via de kortste weg */const naar=d.kant?(staand?18*z:46*z*buiten):24;wil.hoek+=((naar-wil.hoek)%360+540)%360-180;wil.hoogte=d.kant&&staand?24*z*buiten:12}else{$('#kaart').hidden=true;zoom=1}$('#tip').style.opacity=0;vuil=3}
  const RIJ=['hoofdband','binnenframe','hoofdkussen','schuif','scharnier','beugel','deksel','behuizing','accu','laadspoel','printplaat','bedrading','luidspreker','klankplaat','doek','oorkussen','schroef1','schroef2','schroef3','schroef4','schroef5','schroef6'];
  const LIJST=K.delen.slice().sort((a,b)=>RIJ.indexOf(a.soort)-RIJ.indexOf(b.soort)||(a.kant<b.kant?-1:1));
  const stap=n=>{const z=LIJST.filter(d=>!/schroef[2-6]/.test(d.soort)),i=z.indexOf(gekozen);kies(z[(i+n+z.length)%z.length])};
  $('#lijst ul').append(...LIJST.filter(d=>!/schroef[2-6]/.test(d.soort)).map(d=>{const li=document.createElement('li'),b=document.createElement('button');b.type='button';b.textContent=uitleg(d).naam;b.onclick=()=>{$('#lijst').close();kies(d)};li.append(b);return li}));
  /* knoppen */
  const speel=v=>{if(gekozen)kies(null);if(v){if(!film){film=true;if(t>=DUUR)t=0}if(t>=DUUR-.02)t=0}speelt=v;knoppen();vuil=3};
  speelK.onclick=()=>speel(!speelt);$('#opnieuw').onclick=()=>{t=0;speel(true)};
  tijdS.oninput=()=>{if(gekozen)kies(null);film=true;speelt=false;t=tijdS.value/1000*DUUR;tijdS.style.setProperty('--p',tijdS.value/10+'%');knoppen();vuil=3};
  openS.oninput=()=>{const v=openS.value/1000;losVanFilm();if(gekozen&&v<.3)kies(null);wil.open=v;nu.open=v;vuil=3};
  $('#los').onclick=()=>{losVanFilm();wil.open=1;vuil=3};$('#dicht').onclick=()=>{losVanFilm();if(gekozen)kies(null);wil.open=0;vuil=3};
  $('#auto').onclick=()=>{auto=!auto;if(auto){losVanFilm();aangeraakt=-1e9}knoppen();vuil=3};
  $('#grond').onclick=()=>{isLicht=!isLicht;document.documentElement.classList.toggle('licht',isLicht);$('meta[name=theme-color]').content=isLicht?'#dcdbd8':'#0e0e0e';vuil=3};
  $('#onderdelen').onclick=()=>$('#lijst').showModal();$('#lijstdicht').onclick=()=>$('#lijst').close();$('#lijst').onclick=e=>{if(e.target===$('#lijst'))$('#lijst').close()};
  $('#kaartdicht').onclick=()=>kies(null);$('#vorige').onclick=()=>stap(-1);$('#volgende').onclick=()=>stap(1);
  /* slepen, knijpen, tikken */
  const V=new Map;let knijp=0,weg=0,vx=0;const straal=new T.Raycaster,punt=new T.Vector2;
  doek.addEventListener('pointerdown',e=>{doek.setPointerCapture(e.pointerId);V.set(e.pointerId,[e.clientX,e.clientY]);if(V.size===1){weg=0;vx=0}knijp=0;aangeraakt=performance.now()});
  doek.addEventListener('pointermove',e=>{const v=V.get(e.pointerId);if(!v)return;const dx=e.clientX-v[0],dy=e.clientY-v[1];v[0]=e.clientX;v[1]=e.clientY;aangeraakt=performance.now();
    if(V.size===2){const[a,b]=[...V.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(knijp){losVanFilm();zoom=cl(zoom*knijp/d,.35,1.6)}knijp=d;weg=99;vuil=3;return}
    weg+=Math.abs(dx)+Math.abs(dy);if(weg>7){losVanFilm();const k=.32*Math.min(1,900/Math.max(W,500));wil.hoek-=dx*k*(W<600?1.5:1);wil.hoogte=cl(wil.hoogte+dy*k*.8,-55,80);vx=-dx*k;$('#tip').style.opacity=0;vuil=3}});
  const op=e=>{if(!V.delete(e.pointerId))return;knijp=0;if(e.type==='pointerup'&&weg<=7&&!V.size){punt.set(e.clientX/W*2-1,-e.clientY/H*2+1);straal.setFromCamera(punt,cam);const h=straal.intersectObject(K.groep,true)[0];if(h){let o=h.object;while(o&&!o.userData.deel)o=o.parent;if(o)kies(o.userData.deel)}else if(gekozen)kies(null)}};
  doek.addEventListener('pointerup',op);doek.addEventListener('pointercancel',op);
  doek.addEventListener('wheel',e=>{e.preventDefault();losVanFilm();zoom=cl(zoom*Math.exp(e.deltaY*.0012),.35,1.6);aangeraakt=performance.now();vuil=3},{passive:false});
  for(const n of['gesturestart','gesturechange'])addEventListener(n,e=>e.preventDefault(),{passive:false});
  doek.addEventListener('keydown',e=>{const k={ArrowLeft:[-8,0],ArrowRight:[8,0],ArrowUp:[0,6],ArrowDown:[0,-6]}[e.key];if(k){losVanFilm();wil.hoek+=k[0];wil.hoogte=cl(wil.hoogte+k[1],-55,80)}else if(e.key==='+'||e.key==='=')zoom=cl(zoom*.88,.35,1.6);else if(e.key==='-')zoom=cl(zoom*1.14,.35,1.6);else return;losVanFilm();aangeraakt=performance.now();vuil=3;e.preventDefault()});
  addEventListener('keydown',e=>{if(e.key===' '&&(e.target===document.body||e.target===doek)){e.preventDefault();speel(!speelt)}if(e.key==='Escape'&&gekozen&&!$('#lijst').open)kies(null)});
  addEventListener('resize',maat);maat();knoppen();
  /* tekenen: alleen als er iets verandert */
  let vorig=0,som=0,tel=0,traag=0;const s0={doel:new T.Vector3};
  function teken(dt){const k=RUSTIG?1:1-Math.exp(-dt*5.5),kk=RUSTIG?1:1-Math.exp(-dt*4);
    if(film){if(speelt){t+=dt;if(t>=DUUR){t=DUUR;speelt=false;film=false;const s=stand(DUUR,staand);wil.hoek=s.hoek;wil.hoogte=s.hoogte;wil.open=0;zoom=1;knoppen();$('#tip').style.opacity=1}}
      const s=stand(t,staand);nu.hoek=s.hoek;nu.hoogte=s.hoogte;nu.afstand=s.afstand*passend();nu.doel.copy(s.doel);nu.open=s.open;nu.rol=s.rol;nu.licht=s.licht}
    else{if(auto&&!V.size&&!gekozen&&performance.now()-aangeraakt>2600){wil.hoek+=dt*9;vuil=2}if(!V.size&&Math.abs(vx)>.01&&!RUSTIG){wil.hoek+=vx*dt*30;vx*=Math.exp(-dt*5);vuil=2}
      const v=wil.open-nu.open;if(Math.abs(v)>1e-4){nu.open=RUSTIG?wil.open:nu.open+Math.sign(v)*Math.min(Math.abs(v),dt*.52);vuil=2}else nu.open=wil.open;
      const d=vrijStand(nu.open),rol=staand?nu.open*nu.open*(3-2*nu.open):0;const a=[wil.hoek-nu.hoek,wil.hoogte-nu.hoogte,d.afstand*passend()-nu.afstand,rol-nu.rol,1-nu.licht];nu.hoek+=a[0]*k;nu.hoogte+=a[1]*k;nu.afstand+=a[2]*kk;nu.rol+=a[3]*(RUSTIG?1:Math.min(1,k*2));nu.licht+=a[4]*k;const m=nu.doel.distanceTo(d.doel);nu.doel.lerp(d.doel,kk);if(Math.abs(a[0])+Math.abs(a[1])+Math.abs(a[2])>.02||m>.01)vuil=2}
    const g=(isLicht?1:0)-gl;if(Math.abs(g)>.002){gl+=g*k;vuil=2}else gl=isLicht?1:0;const q=(gekozen?1:0)-dim;if(Math.abs(q)>.002){dim+=q*k;vuil=2}else dim=gekozen?1:0;
    if(!vuil)return false;vuil--;if(!dim&&!gekozen)laatst=null;
    K.open(nu.open,laatst,dim);grond.copy(DONKER).lerp(LICHT,gl).multiplyScalar(1-dim*.35*gl);for(const[m,o]of kleuren){const f=1-dim*(isLicht?.4:.6);m.color.copy(o.c).multiplyScalar(f);m.envMapIntensity=o.e*f;if(m.clearcoat!==undefined)m.clearcoat=o.b*f}
    const af=1-Math.min(1,nu.open*5+nu.rol*5);vloer.material.opacity=af*(.42*gl+.0);vloer.visible=af>.01&&gl>.01;
    zetCamera(cam,K.groep,nu);
    /* ruimte voor de knoppen onderaan en voor het kaartje */
    const onder=staand?(gekozen?.17:.045):.085,zij=!staand&&gekozen?.10:0;cam.setViewOffset(W,H,W*zij,H*onder,W,H);
    R.shadowMap.autoUpdate=true;R.setRenderTarget(P.basis);R.clear();R.render(sc,cam);P.eind.uniforms.licht.value=1.12*Math.pow(nu.licht,1.6);P.eind.uniforms.vig.value=.5*(1-gl*.7);P.eind.uniforms.tijd.value=(performance.now()/40|0)%60;P.af(P.basis.texture);
    if(film){schuif(tijdS,t/DUUR)}schuif(openS,nu.open);return true}
  function lus(n){requestAnimationFrame(lus);const dt=Math.min(.05,(n-vorig)/1000||.016),echt=n-vorig;vorig=n;if(document.hidden)return;if(teken(dt)&&echt<400){som+=echt;if(++tel===40){const g=som/40;som=tel=0;const min=klein?.9:.75;if(g>24&&scherp>min){scherp=Math.max(min,scherp*.84);maat();traag++}}}}
  teken(.016);window.gestart=1;document.body.classList.add('klaar');requestAnimationFrame(lus);
  window.__stil={K,nu,wil,zet:(q)=>{t=q;film=true;speelt=false;vuil=3},kies,get film(){return film},get speelt(){return speelt},get t(){return t},get gekozen(){return gekozen},get scherp(){return scherp},R,maat}}

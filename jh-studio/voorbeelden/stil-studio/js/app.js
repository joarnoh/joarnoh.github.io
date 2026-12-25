import * as T from 'three';
import {laad,studio} from './koptelefoon.js?v=2';import {nabewerking} from './beeld.js?v=2';import {stand,zetCamera,DUUR} from './regie.js?v=2';import {TEKST,KANT} from './teksten.js?v=2';
const $=s=>document.querySelector(s),EN=document.documentElement.lang==='en'?1:0,cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),RUSTIG=matchMedia('(prefers-reduced-motion:reduce)').matches;
const uitleg=d=>{const s=d.soort.replace(/\d+$/,''),t=TEKST[s][EN];return{naam:t[0]+(d.kant?' '+KANT[d.kant][EN]:''),tekst:t[1]}};
$('#zonder dl').innerHTML=Object.values(TEKST).map(t=>`<dt>${t[EN][0]}</dt><dd>${t[EN][1]}</dd>`).join('');
let R;const doek=$('#doek');try{R=new T.WebGLRenderer({canvas:doek,antialias:false,powerPreference:'high-performance'});if(!R.capabilities.isWebGL2)R=null}catch{R=null}
if(!R)geen3d();else start().catch(e=>{console.error(e);geen3d()});
async function start(){
  /* kwaliteit: het scherm krijgt altijd de volle scherpte. Alleen tijdens beweging mag het beeld binnenin iets kleiner als het toestel het niet bijhoudt. */
  const klein=Math.min(screen.width,screen.height)<820,zwak=(navigator.deviceMemory||8)<=3||(navigator.hardwareConcurrency||8)<=2&&klein&&!/[?&]vol/.test(location.search);
  R.shadowMap.enabled=true;R.shadowMap.autoUpdate=false;R.shadowMap.type=T.PCFSoftShadowMap;R.toneMapping=T.NoToneMapping;R.outputColorSpace=T.LinearSRGBColorSpace;
  const sc=new T.Scene(),cam=new T.PerspectiveCamera(22,1,4,500),L=studio(R,sc);L.sleutel.shadow.mapSize.setScalar(klein?1024:2048);
  const K=await laad({licht:zwak,simpel:klein,aniso:8,voortgang:p=>$('#laden i').style.setProperty('--p',cl(p)*100+'%')});sc.add(K.groep);
  const DONKER=new T.Color(.0085,.0085,.0085),LICHT=new T.Color(1.35,1.34,1.31),grond=sc.background=DONKER.clone();let isLicht=false,gl=0;
  const vloer=new T.Mesh(new T.PlaneGeometry(200,200),new T.ShadowMaterial({opacity:.0,color:0}));vloer.rotation.x=-Math.PI/2;vloer.position.y=-8.75;vloer.receiveShadow=true;sc.add(vloer);
  const P=nabewerking(R,{monsters:zwak?2:4,gloed:.05});const DPR=devicePixelRatio||1,VOL=Math.min(Math.max(DPR,1.5),klein?3:2),LAAG=klein?1.5:1;let W,H,staand,vol=VOL,scherp=klein?Math.min(VOL,zwak?1.6:2.1):VOL;
  const maat=()=>{W=innerWidth;H=innerHeight;staand=W/H<1;vol=Math.min(VOL,Math.sqrt(5.2e6/(W*H)));const b=Math.min(scherp,vol);R.setPixelRatio(vol);R.setSize(W,H,false);P.maat(Math.round(W*b),Math.round(H*b),Math.round(W*vol),Math.round(H*vol));cam.aspect=W/H;cam.updateProjectionMatrix();vuil=3};
  /* toestand: film (met tijd) of vrij (zelf draaien) */
  let vuil=3,stil=0,schaduw=3,film=!RUSTIG,speelt=!RUSTIG,t=0,auto=!RUSTIG,gekozen=null,aangeraakt=0,zoom=1,tip=false;
  const nu={hoek:-38,hoogte:9,afstand:100,doel:new T.Vector3(0,1.6,0),open:0,rol:0,licht:1},wil={hoek:-38,hoogte:9,open:0};
  const passend=()=>{const a=W/H;return staand?Math.max(1,.5625/a)*1.06:Math.max(1,1.62/a)*1.34};
  /* veer zonder schok: begint en stopt altijd zacht, ook als het doel onderweg verandert */
  const snel={hoek:0,hoogte:0,open:0,rek:0,licht:0,x:0,y:0,z:0};let sleept=0,rek=null,openTijd=.62,baan=null;
  const veer=(n,a,b,tijd,dt)=>{if(RUSTIG){snel[n]=0;return b}const w=2/tijd,x=w*dt,e=1/(1+x+.48*x*x+.235*x*x*x),c=a-b,t=(snel[n]+w*c)*dt;snel[n]=(snel[n]-w*t)*e;return b+(c+t)*e};
  const vrijDoel=new T.Vector3,plek=new T.Vector3;
  function vrijStand(o){ /* camera-afstand zo dat alles in beeld past */
    if(gekozen){K.plek(gekozen,plek);const d=Math.max(16,gekozen.maat*(staand?6.4:4.4));return{doel:plek,afstand:d*zoom}}
    const q=o*o*(3-2*o);return staand?{doel:vrijDoel.set(0,1.2+q*4.8,0),afstand:(112+q*62)*zoom}:{doel:vrijDoel.set(0,1.2+q*4.4,0),afstand:(62+q*34)*zoom}}
  function losVanFilm(){if(!film)return;film=false;speelt=false;const s=stand(t,staand);rek=null;baan=null;for(const k in snel)snel[k]=0;wil.hoek=s.hoek;wil.hoogte=s.hoogte;wil.open=s.open;knoppen()}
  const tijdS=$('#tijd'),openS=$('#open'),speelK=$('#speel'),SP='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>',PA='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>';
  function knoppen(){speelK.innerHTML=speelt?PA:SP;speelK.setAttribute('aria-label',speelt?(EN?'Pause':'Pauzeren'):(EN?'Play':'Afspelen'));$('#auto').setAttribute('aria-pressed',auto)}
  const schuif=(e,v)=>{e.value=Math.round(v*1000);e.style.setProperty('--p',v*100+'%')};
  /* onderdeel kiezen: de rest gaat in het donker */
  const kleuren=new Map;for(const k in K.M){const m=K.M[k];kleuren.set(m,{c:m.color.clone(),e:m.envMapIntensity,b:m.clearcoat||0})}let dim=0,kloon=[],laatst=null;
  const vast=new Map;K.groep.traverse(m=>{if(m.isMesh)vast.set(m,m.material)});
  function kies(d,doorTik){losVanFilm();for(const[m,o]of kloon){m.material=vast.get(m);o.dispose()}kloon=[];gekozen=d;if(d)laatst=d;
    if(d){d.doos.traverse(m=>{if(!m.isMesh)return;const b=vast.get(m),k=kleuren.get(b),c=b.clone();c.color.copy(k.c);c.envMapIntensity=k.e*1.12;m.material=c;kloon.push([m,c])});const u=uitleg(d);$('#kaart h2').textContent=u.naam;$('#kaart p').textContent=u.tekst;$('#kaart').hidden=false;if(wil.open<.35){openTijd=.62;wil.open=1}zoom=1;const z=d.kant==='L'?-1:1,buiten=/print|accu|spoel|deksel|behuizing|bedrading|luidspreker/.test(d.soort)?1:-1;/* vanaf de mooiste kant, via de kortste weg */const naar=d.kant?(staand?18*z:46*z*buiten):24;wil.hoek+=((naar-wil.hoek)%360+540)%360-180;wil.hoogte=d.kant&&staand?24*z*buiten:12}else{$('#kaart').hidden=true;zoom=1}$('#tip').style.opacity=0;vuil=3}
  const RIJ=['hoofdband','binnenframe','hoofdkussen','schuif','scharnier','beugel','deksel','behuizing','accu','laadspoel','printplaat','bedrading','luidspreker','klankplaat','doek','oorkussen','schroef1','schroef2','schroef3','schroef4','schroef5','schroef6'];
  const LIJST=K.delen.slice().sort((a,b)=>RIJ.indexOf(a.soort)-RIJ.indexOf(b.soort)||(a.kant<b.kant?-1:1));
  const stap=n=>{const z=LIJST.filter(d=>!/schroef[2-6]/.test(d.soort)),i=z.indexOf(gekozen);kies(z[(i+n+z.length)%z.length])};
  $('#lijst ul').append(...LIJST.filter(d=>!/schroef[2-6]/.test(d.soort)).map(d=>{const li=document.createElement('li'),b=document.createElement('button');b.type='button';b.textContent=uitleg(d).naam;b.onclick=()=>{$('#lijst').close();kies(d)};li.append(b);return li}));
  /* knoppen */
  const speel=v=>{if(gekozen)kies(null);if(v){if(!film){film=true;if(t>=DUUR)t=0}if(t>=DUUR-.02)t=0}speelt=v;knoppen();vuil=3};
  speelK.onclick=()=>speel(!speelt);$('#opnieuw').onclick=()=>{t=0;speel(true)};
  tijdS.oninput=()=>{if(gekozen)kies(null);film=true;speelt=false;t=tijdS.value/1000*DUUR;tijdS.style.setProperty('--p',tijdS.value/10+'%');knoppen();vuil=3};
  openS.oninput=()=>{const v=openS.value/1000;losVanFilm();if(gekozen&&v<.3)kies(null);wil.open=v;openTijd=.13;vuil=3};
  $('#los').onclick=()=>{losVanFilm();openTijd=.62;wil.open=1;vuil=3};$('#dicht').onclick=()=>{losVanFilm();if(gekozen)kies(null);openTijd=.62;wil.open=0;vuil=3};
  $('#auto').onclick=()=>{auto=!auto;if(auto){losVanFilm();aangeraakt=-1e9}knoppen();vuil=3};
  $('#grond').onclick=()=>{isLicht=!isLicht;document.documentElement.classList.toggle('licht',isLicht);$('meta[name=theme-color]').content=isLicht?'#dcdbd8':'#0e0e0e';vuil=3};
  $('#onderdelen').onclick=()=>$('#lijst').showModal();$('#lijstdicht').onclick=()=>$('#lijst').close();$('#lijst').onclick=e=>{if(e.target===$('#lijst'))$('#lijst').close()};
  $('#kaartdicht').onclick=()=>kies(null);$('#vorige').onclick=()=>stap(-1);$('#volgende').onclick=()=>stap(1);
  /* slepen, knijpen, tikken */
  const V=new Map;let knijp=0,weg=0,vx=0;const straal=new T.Raycaster,punt=new T.Vector2;
  doek.addEventListener('pointerdown',e=>{doek.setPointerCapture(e.pointerId);V.set(e.pointerId,[e.clientX,e.clientY]);if(V.size===1){weg=0;vx=0}knijp=0;aangeraakt=performance.now();sleept=1});
  doek.addEventListener('pointermove',e=>{const v=V.get(e.pointerId);if(!v)return;const dx=e.clientX-v[0],dy=e.clientY-v[1];v[0]=e.clientX;v[1]=e.clientY;aangeraakt=performance.now();
    if(V.size===2){const[a,b]=[...V.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(knijp){losVanFilm();zoom=cl(zoom*knijp/d,.35,1.6)}knijp=d;weg=99;vuil=3;return}
    weg+=Math.abs(dx)+Math.abs(dy);if(weg>7){losVanFilm();const k=.32*Math.min(1,900/Math.max(W,500));wil.hoek-=dx*k*(W<600?1.5:1);wil.hoogte=cl(wil.hoogte+dy*k*.8,-55,80);vx=-dx*k;$('#tip').style.opacity=0;vuil=3}});
  const op=e=>{if(!V.delete(e.pointerId))return;knijp=0;if(!V.size)setTimeout(()=>{if(!V.size)sleept=0},160);if(e.type==='pointerup'&&weg<=7&&!V.size){punt.set(e.clientX/W*2-1,-e.clientY/H*2+1);straal.setFromCamera(punt,cam);const h=straal.intersectObject(K.groep,true)[0];if(h){let o=h.object;while(o&&!o.userData.deel)o=o.parent;if(o)kies(o.userData.deel)}else if(gekozen)kies(null)}};
  doek.addEventListener('pointerup',op);doek.addEventListener('pointercancel',op);
  doek.addEventListener('wheel',e=>{e.preventDefault();losVanFilm();zoom=cl(zoom*Math.exp(e.deltaY*.0012),.35,1.6);aangeraakt=performance.now();vuil=3},{passive:false});
  for(const n of['gesturestart','gesturechange'])addEventListener(n,e=>e.preventDefault(),{passive:false});
  doek.addEventListener('keydown',e=>{const k={ArrowLeft:[-8,0],ArrowRight:[8,0],ArrowUp:[0,6],ArrowDown:[0,-6]}[e.key];if(k){losVanFilm();wil.hoek+=k[0];wil.hoogte=cl(wil.hoogte+k[1],-55,80)}else if(e.key==='+'||e.key==='=')zoom=cl(zoom*.88,.35,1.6);else if(e.key==='-')zoom=cl(zoom*1.14,.35,1.6);else return;losVanFilm();aangeraakt=performance.now();vuil=3;e.preventDefault()});
  addEventListener('keydown',e=>{if(e.key===' '&&(e.target===document.body||e.target===doek)){e.preventDefault();speel(!speelt)}if(e.key==='Escape'&&gekozen&&!$('#lijst').open)kies(null)});
  addEventListener('resize',maat);maat();knoppen();
  /* tekenen: alleen als er iets verandert */
  let vorig=0;
  const hal=(i,b)=>{let f=1,r=0;while(i>0){f/=b;r+=f*(i%b);i=Math.floor(i/b)}return r};let laatstOpen=-1,laatstRol=-1,laatstDim=-1;
  function camera(jx=0,jy=0,k=1){zetCamera(cam,K.groep,nu);const onder=staand?(gekozen?.17:.045):.085,zij=!staand&&gekozen?.10:0;bodem+=(onder-bodem)*k;opzij+=(zij-opzij)*k;cam.setViewOffset(W,H,W*opzij+jx,H*bodem+jy,W,H)}
  let bodem=.045,opzij=0;
  function teken(dt){const k=RUSTIG?1:1-Math.exp(-dt*5);
    if(film){if(speelt){t+=dt;if(t>=DUUR){t=DUUR;speelt=false;film=false;const s=stand(DUUR,staand);wil.hoek=s.hoek;wil.hoogte=s.hoogte;wil.open=0;zoom=1;rek=null;baan=null;for(const n in snel)snel[n]=0;knoppen();$('#tip').style.opacity=1}}
      const s=stand(t,staand);nu.hoek=s.hoek;nu.hoogte=s.hoogte;nu.afstand=s.afstand*passend();nu.doel.copy(s.doel);nu.open=s.open;nu.rol=s.rol;nu.licht=s.licht;rek=null}
    else{const vast=V.size>0;if(auto&&!vast&&!gekozen&&performance.now()-aangeraakt>2600){draai+=(9-draai)*(1-Math.exp(-dt*1.6));wil.hoek+=dt*draai;vuil=2}else draai=0;if(!vast&&Math.abs(vx)>.01&&!RUSTIG){wil.hoek+=vx*dt*30;vx*=Math.exp(-dt*4);vuil=2}
      
      /* knop: een vloeiende baan van een paar seconden, rustig weg en rustig aan. Schuif: volgt meteen je vinger */
      if(openTijd>.3&&!RUSTIG){if(!baan||baan.b!==wil.open){const D=Math.abs(wil.open-nu.open);baan={a:nu.open,b:wil.open,v:snel.open,d:1.1+2.5*Math.sqrt(D),t:0}}
        baan.t=Math.min(baan.d,baan.t+dt);const u=baan.t/baan.d,h=baan.b-baan.a,vd=baan.v*baan.d,u3=u*u*u,vorigO=nu.open;nu.open=cl(baan.a+vd*u+(10*h-6*vd)*u3+(8*vd-15*h)*u3*u+(6*h-3*vd)*u3*u*u);snel.open=dt?(nu.open-vorigO)/dt:0;if(u>=1){nu.open=baan.b;snel.open=0}}
      else{baan=null;nu.open=veer('open',nu.open,wil.open,openTijd,dt)}if(Math.abs(nu.open-wil.open)<2e-4&&Math.abs(snel.open)<2e-3){nu.open=wil.open;snel.open=0}
      const d=vrijStand(nu.open),af=d.afstand*passend(),q=nu.open;if(rek===null){rek=nu.afstand/af;rolVan=nu.rol-(staand?q*q*(3-2*q):0)}
      rek=veer('rek',rek,1,.42,dt);nu.afstand=af*rek;rolVan*=RUSTIG?0:Math.exp(-dt*4);nu.rol=(staand?q*q*(3-2*q):0)+rolVan;
      const ht=sleept?.09:.38;nu.hoek=veer('hoek',nu.hoek,wil.hoek,ht,dt);nu.hoogte=veer('hoogte',nu.hoogte,wil.hoogte,ht,dt);nu.licht=veer('licht',nu.licht,1,.3,dt);for(const c of['x','y','z'])nu.doel[c]=veer(c,nu.doel[c],d.doel[c],.36,dt);
      if(Math.abs(nu.hoek-wil.hoek)+Math.abs(nu.hoogte-wil.hoogte)+Math.abs(rek-1)*60+Math.abs(nu.open-wil.open)*200+nu.doel.distanceTo(d.doel)*2+Math.abs(rolVan)*60>.05)vuil=2}
    const g=(isLicht?1:0)-gl;if(Math.abs(g)>.002){gl+=g*k;vuil=2}else gl=isLicht?1:0;const q=(gekozen?1:0)-dim;if(Math.abs(q)>.002){dim+=q*k;vuil=2}else dim=gekozen?1:0;
    const beweegt=vuil>0;if(!beweegt&&stil>=24)return false;
    if(beweegt){vuil--;stil=0;if(!dim&&!gekozen)laatst=null;
      K.open(nu.open,laatst,dim);grond.copy(DONKER).lerp(LICHT,gl).multiplyScalar(1-dim*.35*gl);for(const[m,o]of kleuren){const f=1-dim*(isLicht?.4:.6);m.color.copy(o.c).multiplyScalar(f);m.envMapIntensity=o.e*f;if(m.clearcoat!==undefined)m.clearcoat=o.b*f}
      const af=1-Math.min(1,nu.open*5+nu.rol*5);vloer.material.opacity=af*.42*gl;vloer.visible=af>.01&&gl>.01;
      /* schaduwen alleen opnieuw als er onderdelen bewegen: dat scheelt de helft van het werk */
      if(Math.abs(nu.open-laatstOpen)+Math.abs(nu.rol-laatstRol)+Math.abs(dim-laatstDim)>1e-4||vloer.visible){laatstOpen=nu.open;laatstRol=nu.rol;laatstDim=dim;schaduw=2}
      R.shadowMap.needsUpdate=schaduw>0;if(schaduw)schaduw--}
    camera(0,0,beweegt?k:1);
    P.eind.uniforms.licht.value=1.12*Math.pow(nu.licht,1.6);P.eind.uniforms.vig.value=.5*(1-gl*.7);P.eind.uniforms.tijd.value=beweegt?(performance.now()/40|0)%60:7;
    if(beweegt){R.setRenderTarget(P.basis);R.clear();R.render(sc,cam);P.af(P.basis.texture,null,scherp<vol-.05?.22:.14)}
    else{/* staat stil: elke tik een net verschoven opname op volle scherpte erbij */
      if(stil===0)R.shadowMap.needsUpdate=true;const n=stil<2?2:1;for(let i=0;i<n;i++){camera(hal(stil+1,2)-.5,hal(stil+1,3)-.5,0);jitter(hal(stil+1,2)-.5,hal(stil+1,3)-.5);R.setRenderTarget(P.stapel());R.clear();R.render(sc,cam);var uit=P.tel(stil);stil++}
      if(stil>5)P.af(uit,null,.10);else P.af(P.basis.texture,null,scherp<vol-.05?.22:.14)}
    if(film)schuif(tijdS,t/DUUR);schuif(openS,nu.open);return beweegt}
  /* verschuiving in schermpunten van het echte scherm */
  function jitter(x,y){cam.setViewOffset(W,H,W*opzij+x/vol,H*bodem+y/vol,W,H)}
  let draai=0,rolVan=0,glad=.016,duren=[],proef=null,vastgezet=false;
  function lus(n){requestAnimationFrame(lus);const echt=n-vorig;vorig=n;if(document.hidden||echt>400){return}
    /* gelijkmatige tijdstap: kleine schommelingen van de browser zie je dan niet terug */
    glad+=(Math.min(.05,echt/1000)-glad)*.25;if(!teken(glad)){duren=[];return}
    duren.push(echt);if(duren.length<50||vastgezet)return;duren.sort((a,b)=>a-b);const m=duren[25];duren=[];
    /* hapert het? Probeer dan kleiner beeld. Helpt dat niet (bijvoorbeeld in de energiebesparende stand), dan weer terug naar scherp. */
    if(proef){if(m>proef.m*.86){scherp=proef.s;vastgezet=true;maat()}proef=null}
    if(!vastgezet&&m>18.6&&scherp>LAAG){proef={m,s:scherp};scherp=Math.max(LAAG,scherp*.82);maat()}}
  await(R.compileAsync?.(sc,cam)??0);for(const m of Object.values(K.M))for(const x of[m.map,m.normalMap])if(x?.image)R.initTexture(x);
  const vraag=new URLSearchParams(location.search).get('deel'),ds=vraag&&K.delen.find(d=>d.naam===vraag);if(ds){film=true;speelt=false;t=5;teken(.016);losVanFilm();kies(ds)}
  addEventListener('pagehide',()=>{R.dispose();R.forceContextLoss()},{once:true});addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
  teken(.016);window.gestart=1;document.body.classList.add('klaar');requestAnimationFrame(lus);
  window.__stil={K,nu,wil,zet:(q)=>{t=q;film=true;speelt=false;vuil=3},kies,get film(){return film},get speelt(){return speelt},get t(){return t},get gekozen(){return gekozen},get scherp(){return scherp},get vol(){return vol},get stil(){return stil},teken,R,maat}}

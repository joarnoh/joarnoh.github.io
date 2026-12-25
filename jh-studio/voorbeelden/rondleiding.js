/* Scrollen, teksten en routelijn van de rondleiding */
(async()=>{const vt=window.JHT||(s=>s);
  const $=s=>document.querySelector(s),q=new URLSearchParams(location.search),HUT=HUTTEN[q.get('hut')]||HUTTEN.valkennest,basis='../img/hut',pad=basis+'/'+HUT.id,clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),glad=t=>t*t*(3-2*t),RIJ=['valkennest','grauwe-wand','laatste-licht'],VOLG=HUTTEN[RIJ[(RIJ.indexOf(HUT.id)+1)%RIJ.length]];
  const klein=Math.min(innerWidth,innerHeight)<700,staand=innerHeight>innerWidth;document.title=`${HUT.naam} ${vt('in 3D, Hoogland berghutten')}`;
  const beeld=$('#beeld'),baan=$('#baan'),lijn=$('#lijn'),laad=$('#laad'),poster=$('#poster');poster.src=`${pad}/start${staand?'-staand':''}.jpg`;
  if(document.referrer.startsWith(location.origin+'/')&&history.length>1)$('#sluit').onclick=e=>{e.preventDefault();history.back()};
  let still=false;try{const k=localStorage.getItem('jh-still');still=k===null?matchMedia('(prefers-reduced-motion:reduce)').matches:k==='1'}catch{}
  /* teksten */
  $('#teksten').innerHTML=HUT.tekst.map((t,i)=>`<div class="tekst"><h${i?2:1}>${vt(t.kop)}</h${i?2:1}><p>${vt(t.p)}</p>${t.knop?`<div class="kn"><a href="hoogland${window.JHT?'-en':''}.html?hut=${HUT.id}#bo">${vt('Reserveer een bed')}</a>${VOLG?`<a class="wit" href="hut${window.JHT?'-en':''}.html?hut=${VOLG.id}">${vt('Naar ')}${VOLG.naam}</a>`:''}</div>`:''}</div>`).join('');const TK=[...document.querySelectorAll('.tekst')];
  let H=innerHeight,W=innerWidth,hut=null,LEN=1,cur=0,doel=0;
  const meet=()=>{W=innerWidth;H=$('#meet').offsetHeight||innerHeight};meet();
  const laatZien=v=>{laad.textContent=v<1?`${vt('De hut wordt klaargezet')}, ${Math.round(v*100)}%`:''};
  /* zonder 3D: filmbeelden, en als ook dat niet lukt foto's onder elkaar */
  const zonder3D=async()=>{if(zonder3D.al)return;zonder3D.al=true;try{if(!window.hutFilm)await new Promise((ok,nee)=>{const s=document.createElement('script');s.src='hutfilm.js?v=4';s.onload=ok;s.onerror=nee;document.head.append(s)});hut=await hutFilm({beeld,pad,HUT,klein,staand,voortgang:laatZien});start()}
    catch(e){console.error(e);laad.textContent='';lijn.hidden=true;baan.style.height='auto';const s=document.createElement('section');s.className='stil';s.style.marginTop='100svh';s.innerHTML=HUT.tekst.map((t,i)=>`<figure><img src="${pad}/still${i}.jpg" alt="${vt(t.kop)}" loading="lazy" onerror="this.remove()"><figcaption><h2>${vt(t.kop)}</h2><p>${vt(t.p)}</p></figcaption></figure>`).join('');baan.append(s);TK[0].style.opacity=1;TK[0].style.visibility='visible';TK.slice(1).forEach(t=>t.remove())}};
  let D=1,k0=0;const TR=[1,.82,.68,.56,.46],D0=()=>Math.min(devicePixelRatio||1,klein?2.4:2,Math.sqrt((klein?2.1e6:7e6)/(innerWidth*Math.max(innerHeight,H))));
  /* verlaagt de scherpte alleen als dat echt sneller is; in de spaarstand van een telefoon helpt het niet en blijft alles scherp */
  const tempo=(stappen,zet)=>{let som=0,n=0,k=0,voor=0,vast=false,over=30;return raw=>{if(vast||raw>.3)return;if(over>0){over--;return}som+=raw;if(++n<48)return;const g=som/n;som=n=0;if(voor){if(g>voor*.88){zet(--k);vast=true;return}voor=0}if(g>(klein?.0195:.0235)){if(k>=stappen){vast=true;return}voor=g;zet(++k);over=12}}};
  /* lukt 3D niet omdat het geheugen nog vol zit van de vorige pagina, dan één keer opnieuw proberen */
  const opnieuw=()=>{try{const k='jh-hut-opnieuw',t=+sessionStorage.getItem(k)||0;if(Date.now()-t<60000)return false;sessionStorage.setItem(k,Date.now());setTimeout(()=>location.reload(),350);return true}catch{return false}};
  /* alleen een toestel zonder echte grafische chip krijgt meteen de foto's */
  const chip=R=>{try{const g=R.getContext(),e=g.getExtension('WEBGL_debug_renderer_info');return!e||!/swiftshader|llvmpipe|software|basic render/i.test(g.getParameter(e.UNMASKED_RENDERER_WEBGL))}catch{return true}};
  if(q.has('film'))return zonder3D();
  try{const c=$('#doek');let weg=false;addEventListener('pagehide',()=>{weg=true;hut?.R?.dispose();hut?.R?.forceContextLoss()},{once:true});addEventListener('pageshow',e=>{if(e.persisted)location.reload()});c.addEventListener('webglcontextlost',e=>{e.preventDefault();if(!weg&&!opnieuw())zonder3D()});hut=await maakHut({doek:c,basis,pad,klein,voortgang:laatZien,fout:()=>zonder3D(),HUT})}catch(e){console.error(e);if(opnieuw())return;return zonder3D()}
  /* kort meten en meteen op de goede scherpte beginnen */
  {const g=hut.R.getContext(),b=new Uint8Array(4),q=beeld.getBoundingClientRect(),meet1=()=>{let m=1e9;for(let i=0;i<4;i++){const t=performance.now();hut.teken(hut.LEN*.2,.001,0);g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,b);m=Math.min(m,performance.now()-t)}return m};D=D0();hut.maat(Math.round(q.width),Math.round(q.height),D);if(!window.__film){const m=meet1();if(m>150&&!chip(hut.R)){hut.R.dispose();return zonder3D()}if(m>(klein?13:19)){k0=m>(klein?30:42)?2:1;D=D0()*TR[k0]}}}
  start();
  function start(){
    LEN=hut.LEN;const VH=.38;baan.style.height=`calc(${(LEN*VH).toFixed(2)}*100svh + 100svh)`;meet();const at=i=>{const a=Math.floor(i),t=i-a;return hut.wg[a]+(hut.wg[Math.min(a+1,hut.wg.length-1)]-hut.wg[a])*t};
    const TT=HUT.tekst.map(t=>[t.a<0?-1:at(t.a),t.b>=hut.wg.length-1?LEN+9:at(t.b)]),HS=HUT.haltes.map(h=>at(h.s)/LEN);
    /* routelijn: loopt mee met de hoogte waarop je loopt */
    lijn.hidden=false;const lh=()=>lijn.clientHeight,zz=Array.from({length:121},(_,i)=>hut.stand(i/120*LEN).z),z0=Math.min(...zz),z1=Math.max(...zz);
    const tekenLijn=()=>{const w=lijn.clientWidth,h=lh(),Y=z=>h-(W>760?34:30)-(z-z0)/(z1-z0)*(h-(W>760?50:46)),pth=zz.map((z,i)=>`${i?'L':'M'}${(i/120*w).toFixed(1)} ${Y(z).toFixed(1)}`).join('');lijn.innerHTML=`<svg aria-hidden="true"><path d="${pth}" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="3" stroke-linejoin="round"/><path id="af" d="${pth}" pathLength="1" fill="none" stroke="#d5202c" stroke-width="5" stroke-linejoin="round" stroke-dasharray="1.01 2" stroke-dashoffset="1"/>${HS.map(f=>{const x=f*w,y=Y(hut.stand(f*LEN).z);return`<g transform="translate(${Math.min(w-9,Math.max(9,x)).toFixed(1)} ${y.toFixed(1)})"><path d="M-9 -7h18v14h-18z" fill="#fff"/><path d="M-9 -7h18v4.6h-18zM-9 2.4h18v4.6h-18z" fill="#d5202c"/></g>`}).join('')}<g id="hier"><circle r="9" fill="#fff" stroke="#d5202c" stroke-width="5"/></g></svg>`+HUT.haltes.map((n,i)=>`<button type="button" style="left:${(HS[i]*100).toFixed(2)}%"><span>${vt(n.n)}</span></button>`).join('');
      lijn.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>scrollTo({top:HS[i]*(baan.offsetHeight-H),behavior:still?'auto':'smooth'}));lijn._Y=Y;lijn._w=w};
    tekenLijn();
    const maat=()=>{const r=beeld.getBoundingClientRect();hut.maat(Math.round(r.width),Math.round(r.height),D)};maat();
    let rw=innerWidth,rh=innerHeight;addEventListener('resize',()=>{if(innerWidth!==rw||Math.abs(innerHeight-rh)>140){rw=innerWidth;rh=innerHeight;meet();maat();tekenLijn();zet(true);lus.k=-1}});
    /* rondkijken: slepen of muis */
    let mx=0,my=0,sx=0,sy=0,kx=0,ky=0,pak=null,wacht=null;addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){mx=e.clientX/W*2-1;my=e.clientY/H*2-1}
      /* op een telefoon pas draaien als je echt opzij veegt, anders zou elke scroll het beeld een duwtje geven */
      if(wacht){const ax=Math.abs(e.clientX-wacht.x),ay=Math.abs(e.clientY-wacht.y);if(ay>9&&ay>ax)wacht=null;else if(ax>10&&ax>ay*1.5){wacht=null;pak={x:e.clientX,y:e.clientY}}}
      if(pak){kx=clamp(kx+(e.clientX-pak.x)/W*1.9,-1.5,1.5);if(e.pointerType==='mouse')ky=clamp(ky+(e.clientY-pak.y)/H*1.1,-.7,.7);pak={x:e.clientX,y:e.clientY}}},{passive:true});
    baan.addEventListener('pointerdown',e=>{if(e.target.closest('a,button'))return;const q={x:e.clientX,y:e.clientY};if(e.pointerType==='mouse')pak=q;else wacht=q},{passive:true});for(const n of['pointerup','pointercancel'])addEventListener(n,()=>pak=wacht=null,{passive:true});
    const lees=()=>{doel=clamp(scrollY/Math.max(1,baan.offsetHeight-H))*LEN};lees();cur=doel;if(q.has('s')){doel=cur=clamp(+q.get('s'))*LEN}
    let nu=-1;const af=lijn.querySelector.bind(lijn),zet=dw=>{const f=cur/LEN,hp=Math.round(f*lijn._w*2);if(hp!==zet.hp||dw){zet.hp=hp;const lA=af('#af'),lH=af('#hier');lA.style.strokeDashoffset=1-f;const y=lijn._Y(hut.stand(cur).z);lH.setAttribute('transform',`translate(${clamp(f*lijn._w,6,lijn._w-6).toFixed(1)} ${y.toFixed(1)})`)}let i=0;HS.forEach((h,j)=>{if(f>=h-.022)i=j});if(i!==nu||dw){nu=i;lijn.querySelectorAll('button').forEach((b,j)=>j===i?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current'))}
      TK.forEach((t,j)=>{const [a,b]=TT[j],o=glad(clamp((cur-a)/.55))*(1-glad(clamp((cur-b+.5)/.5)));if(o<.01){if(t.style.visibility!=='hidden'){t.style.visibility='hidden';t.style.opacity=0}}else{t.style.visibility='visible';t.style.opacity=o.toFixed(3);t.style.transform=`translate3d(0,${((1-o)*(cur<a+.6?22:-22)).toFixed(1)}px,0)`}})};
    let last=0,gd=.0167,rust=0,snel=0,actief=true,kq=k0,scherp=false;const meetTempo=tempo(4,k=>{kq=Math.min(4,k0+k);D=D0()*TR[kq];maat()});document.addEventListener('visibilitychange',()=>{actief=!document.hidden;last=performance.now()});
    const lus=now=>{requestAnimationFrame(lus);if(window.__film||!actief||zonder3D.al&&hut.soort!=='film')return;const raw=(now-last)/1000;last=now;gd+=(Math.min(.05,raw)-gd)*.25;const dt=gd;if(!q.has('s'))lees();
      const vor=cur;
      /* gedempte veer: de camera komt rustig op gang en komt rustig tot stilstand, zonder schokje als je vinger loslaat */
      if(still||Math.abs(doel-cur)<.0004&&Math.abs(snel)<.002){cur=doel;snel=0}else{const tt=klein?.18:.24,om=2/tt,q=om*dt,e=1/(1+q+.48*q*q+.235*q*q*q),af_=clamp(cur-doel,-7.5*tt,7.5*tt),t=(snel+om*af_)*dt;snel=(snel-om*t)*e;cur=clamp(cur-af_+(af_+t)*e,0,LEN)}
      const bw=Math.abs(cur-vor);kx*=Math.exp(-bw*1.3);ky*=Math.exp(-bw*1.3);sx+=(mx-sx)*Math.min(1,dt*3);sy+=(my-sy)*Math.min(1,dt*3);const lx=kx-(klein?0:sx*.10),ly=ky-(klein?0:sy*.055);hut.kijk(lx,ly);
      const beweegt=bw>.0006||pak||Math.abs(mx-sx)>.004;rust=beweegt?0:rust+dt;
      if(!beweegt&&hut.soort!=='film'&&(klein||scherp)&&(scherp||rust>1)&&(lus.k=(lus.k||0)+1)%(scherp?5:2))return;
      /* van scherpte wisselen vóór het tekenen: daarna zou het beeld één tel leeg zijn */if(beweegt&&hut.soort!=='film')meetTempo(raw);
      hut.teken(cur,dt,still?0:1);zet();
      if(raw>.25&&raw<2){if((lus.t=(lus.t||0)+1)>40&&hut.soort!=='film')zonder3D()}else lus.t=Math.max(0,(lus.t||0)-2)};
    hut.teken(cur,.016,0);zet(true);laad.textContent='';beeld.classList.add('klaar');requestAnimationFrame(t=>{last=t;lus(t)});window.__hut={hut,get cur(){return cur},ga(s){cur=doel=s;snel=0},LEN,zet,maat,klein};
  }
})();

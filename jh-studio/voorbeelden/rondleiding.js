/* Scrollen, teksten en routelijn van de rondleiding */
(async()=>{
  const $=s=>document.querySelector(s),q=new URLSearchParams(location.search),HUT=HUTTEN[q.get('hut')]||HUTTEN.valkennest,basis='../img/hut',pad=basis+'/'+HUT.id,clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),glad=t=>t*t*(3-2*t);
  const klein=Math.min(innerWidth,innerHeight)<700,staand=innerHeight>innerWidth;document.title=`${HUT.naam} in 3D, Hoogland berghutten`;
  const beeld=$('#beeld'),baan=$('#baan'),lijn=$('#lijn'),laad=$('#laad'),poster=$('#poster');poster.src=`${pad}/start${staand?'-staand':''}.jpg`;
  if(document.referrer.includes('/jh-studio/')&&history.length>1)$('#sluit').onclick=e=>{e.preventDefault();history.back()};
  let still=false;try{const k=localStorage.getItem('jh-still');still=k===null?matchMedia('(prefers-reduced-motion:reduce)').matches:k==='1'}catch{}
  /* teksten */
  $('#teksten').innerHTML=HUT.tekst.map((t,i)=>`<div class="tekst"><h${i?2:1}>${t.kop}</h${i?2:1}><p>${t.p}</p>${t.knop?`<a href="hoogland.html?hut=${HUT.id}#bo">Reserveer een bed</a>`:''}</div>`).join('');const TK=[...document.querySelectorAll('.tekst')];
  let H=innerHeight,W=innerWidth,hut=null,LEN=1,cur=0,doel=0;
  const meet=()=>{W=innerWidth;H=$('#meet').offsetHeight||innerHeight};meet();
  const laatZien=v=>{laad.textContent=v<1?`De hut wordt klaargezet, ${Math.round(v*100)}%`:''};
  /* zonder 3D: filmbeelden, en als ook dat niet lukt foto's onder elkaar */
  const zonder3D=async()=>{if(zonder3D.al)return;zonder3D.al=true;try{if(!window.hutFilm)await new Promise((ok,nee)=>{const s=document.createElement('script');s.src='hutfilm.js?v=1';s.onload=ok;s.onerror=nee;document.head.append(s)});hut=await hutFilm({beeld,pad,HUT,klein,staand,voortgang:laatZien});start()}
    catch(e){console.error(e);laad.textContent='';lijn.hidden=true;baan.style.height='auto';const s=document.createElement('section');s.className='stil';s.style.marginTop='100svh';s.innerHTML=HUT.tekst.map((t,i)=>`<figure><img src="${pad}/still${i}.jpg" alt="${t.kop}" loading="lazy" onerror="this.remove()"><figcaption><h2>${t.kop}</h2><p>${t.p}</p></figcaption></figure>`).join('');baan.append(s);TK[0].style.opacity=1;TK[0].style.visibility='visible';TK.slice(1).forEach(t=>t.remove())}};
  let maxD=1,D=1;
  if(q.has('film'))return zonder3D();
  try{const c=$('#doek');c.addEventListener('webglcontextlost',e=>{e.preventDefault();zonder3D()});hut=await maakHut({doek:c,basis,pad,klein,voortgang:laatZien,fout:()=>zonder3D(),HUT})}catch(e){console.error(e);return zonder3D()}
  maxD=Math.min(devicePixelRatio||1,klein?3:2);D=Math.min(maxD,klein?2.25:maxD);start();
  function start(){
    LEN=hut.LEN;const VH=.44;baan.style.height=`calc(${(LEN*VH).toFixed(2)}*100svh + 100svh)`;meet();const at=i=>{const a=Math.floor(i),t=i-a;return hut.wg[a]+(hut.wg[Math.min(a+1,hut.wg.length-1)]-hut.wg[a])*t};
    const TT=HUT.tekst.map(t=>[t.a<0?-1:at(t.a),t.b>=hut.wg.length-1?LEN+9:at(t.b)]),HS=HUT.haltes.map(h=>at(h.s)/LEN);
    /* routelijn: loopt mee met de hoogte waarop je loopt */
    lijn.hidden=false;const lh=()=>lijn.clientHeight,zz=Array.from({length:121},(_,i)=>hut.stand(i/120*LEN).z),z0=Math.min(...zz),z1=Math.max(...zz);
    const tekenLijn=()=>{const w=lijn.clientWidth,h=lh(),Y=z=>h-(W>760?34:30)-(z-z0)/(z1-z0)*(h-(W>760?50:46)),pth=zz.map((z,i)=>`${i?'L':'M'}${(i/120*w).toFixed(1)} ${Y(z).toFixed(1)}`).join('');lijn.innerHTML=`<svg aria-hidden="true"><path d="${pth}" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="3" stroke-linejoin="round"/><path id="af" d="${pth}" pathLength="1" fill="none" stroke="#d5202c" stroke-width="5" stroke-linejoin="round" stroke-dasharray="1.01 2" stroke-dashoffset="1"/>${HS.map(f=>{const x=f*w,y=Y(hut.stand(f*LEN).z);return`<g transform="translate(${Math.min(w-9,Math.max(9,x)).toFixed(1)} ${y.toFixed(1)})"><path d="M-9 -7h18v14h-18z" fill="#fff"/><path d="M-9 -7h18v4.6h-18zM-9 2.4h18v4.6h-18z" fill="#d5202c"/></g>`}).join('')}<g id="hier"><circle r="9" fill="#fff" stroke="#d5202c" stroke-width="5"/></g></svg>`+HUT.haltes.map((n,i)=>`<button type="button" style="left:${(HS[i]*100).toFixed(2)}%"><span>${n.n}</span></button>`).join('');
      lijn.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>scrollTo({top:HS[i]*(baan.offsetHeight-H),behavior:still?'auto':'smooth'}));lijn._Y=Y;lijn._w=w};
    tekenLijn();
    const maat=()=>{const r=beeld.getBoundingClientRect();hut.maat(Math.round(r.width),Math.round(r.height),D)};maat();
    let rw=innerWidth,rh=innerHeight;addEventListener('resize',()=>{if(innerWidth!==rw||Math.abs(innerHeight-rh)>140){rw=innerWidth;rh=innerHeight;meet();maat();tekenLijn();zet(true)}});
    /* rondkijken: slepen of muis */
    let mx=0,my=0,sx=0,sy=0,kx=0,ky=0,pak=null;addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){mx=e.clientX/W*2-1;my=e.clientY/H*2-1}if(pak){kx=clamp(kx+(e.clientX-pak.x)/W*1.9,-1.5,1.5);if(e.pointerType==='mouse')ky=clamp(ky+(e.clientY-pak.y)/H*1.1,-.7,.7);pak={x:e.clientX,y:e.clientY}}},{passive:true});
    baan.addEventListener('pointerdown',e=>{if(e.target.closest('a,button'))return;pak={x:e.clientX,y:e.clientY}},{passive:true});for(const n of['pointerup','pointercancel'])addEventListener(n,()=>pak=null,{passive:true});
    const lees=()=>{doel=clamp(scrollY/Math.max(1,baan.offsetHeight-H))*LEN};lees();cur=doel;if(q.has('s')){doel=cur=clamp(+q.get('s'))*LEN}
    let nu=-1;const af=lijn.querySelector.bind(lijn),zet=dw=>{const f=cur/LEN;af('#af').style.strokeDashoffset=1-f;const y=lijn._Y(hut.stand(cur).z);af('#hier').setAttribute('transform',`translate(${clamp(f*lijn._w,6,lijn._w-6).toFixed(1)} ${y.toFixed(1)})`);let i=0;HS.forEach((h,j)=>{if(f>=h-.022)i=j});if(i!==nu||dw){nu=i;lijn.querySelectorAll('button').forEach((b,j)=>j===i?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current'))}
      TK.forEach((t,j)=>{const [a,b]=TT[j],o=glad(clamp((cur-a)/.55))*(1-glad(clamp((cur-b+.5)/.5)));if(o<.01){if(t.style.visibility!=='hidden'){t.style.visibility='hidden';t.style.opacity=0}}else{t.style.visibility='visible';t.style.opacity=o.toFixed(3);t.style.transform=`translate3d(0,${((1-o)*(cur<a+.6?22:-22)).toFixed(1)}px,0)`}})};
    let last=0,som=0,n=0,rust=0,scherp=false,actief=true;document.addEventListener('visibilitychange',()=>{actief=!document.hidden;last=performance.now()});
    const lus=now=>{requestAnimationFrame(lus);if(window.__film||!actief||zonder3D.al&&hut.soort!=='film')return;const raw=(now-last)/1000;last=now;const dt=Math.min(.05,raw);if(!q.has('s'))lees();
      const v=still?1:1-Math.exp(-dt*(klein?8.5:6.5)),st=clamp((doel-cur)*v,-dt*7.5,dt*7.5),vor=cur;cur+=Math.abs(doel-cur)<.0004?doel-cur:st;
      const bw=Math.abs(cur-vor);kx*=Math.exp(-bw*1.3);ky*=Math.exp(-bw*1.3);sx+=(mx-sx)*Math.min(1,dt*3);sy+=(my-sy)*Math.min(1,dt*3);const lx=kx-(klein?0:sx*.10),ly=ky-(klein?0:sy*.055);hut.kijk(lx,ly);
      const beweegt=bw>.0006||pak||Math.abs(mx-sx)>.004;rust=beweegt?0:rust+dt;
      /* in rust op volle scherpte, onderweg zo licht als het toestel nodig heeft */
      if(rust>.35&&!scherp&&D<maxD&&hut.soort!=='film'){scherp=true;const r=beeld.getBoundingClientRect();hut.maat(Math.round(r.width),Math.round(r.height),maxD)}else if(rust===0&&scherp){scherp=false;maat()}
      if(!beweegt&&hut.soort!=='film'&&klein&&rust>1&&(lus.k=(lus.k||0)+1)%2)return;
      hut.teken(cur,dt,still?0:1);zet();
      if(beweegt&&raw<.4&&hut.soort!=='film'){som+=raw;if(++n===30){if(som/n>.0215&&D>1.1){D=Math.max(1,D*.86);maat()}som=n=0}}
      if(raw>.16&&raw<2){if((lus.t=(lus.t||0)+1)>16&&hut.soort!=='film')zonder3D()}else lus.t=Math.max(0,(lus.t||0)-2)};
    hut.teken(cur,.016,0);zet(true);laad.textContent='';beeld.classList.add('klaar');requestAnimationFrame(t=>{last=t;lus(t)});window.__hut={hut,get cur(){return cur},ga(s){cur=doel=s},LEN,zet,maat,klein};
  }
})();

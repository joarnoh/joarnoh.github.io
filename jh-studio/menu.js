/* Menu op de telefoon. Zonder dit script brengt de knop je naar de links onderaan de pagina. */
(()=>{const m=document.getElementById('menu'),k=document.getElementById('menuknop');if(!m||!k||!m.showModal)return;
  k.addEventListener('click',e=>{e.preventDefault();m.showModal()});
  m.addEventListener('click',e=>{if(e.target===m||e.target.closest('a,.dicht'))m.close()});
  matchMedia('(min-width:761px)').addEventListener?.('change',e=>{if(e.matches&&m.open)m.close()})})();
/* glas achter de kop zodra je scrolt. Op de hoofdpagina wacht de duimbalk tot je voorbij de vijf knoppen bent */
(()=>{const k=document.getElementById('kop'),d=document.getElementById('dok'),b=document.getElementById('duim');
  const f=()=>{k?.classList.toggle('los',scrollY>24);if(d&&b)b.classList.toggle('weg',d.getBoundingClientRect().bottom>innerHeight*.5)};
  addEventListener('scroll',f,{passive:true});addEventListener('resize',f);f()})();
/* zacht scrollen pas na het laden: kom je binnen via een link naar het formulier, dan sta je er meteen */
addEventListener('load',()=>setTimeout(()=>document.documentElement.classList.add('zacht'),400));

/* Het blauwe vakje in de menubalk: tik op een knop, of sleep het vakje erheen en laat los. Loslaten ver van de balk doet niets. */
(()=>{const rustig=matchMedia('(prefers-reduced-motion:reduce)');
  const maak=bar=>{if(!bar)return;const K=[...bar.querySelectorAll('a')];if(K.length<2)return;const lens=document.createElement('span');lens.className='lens';lens.setAttribute('aria-hidden','true');bar.prepend(lens);bar.classList.add('glijdt');
    const thuis=Math.max(0,K.findIndex(a=>a.hasAttribute('aria-current')),K.findIndex(a=>a.hasAttribute('aria-current'))<0?K.findIndex(a=>a.classList.contains('actie')):0);
    let P=[],doel=thuis,x=0,w=0,vx=0,vw=0,pak=null,sleept=false,loopt=false,last=0,s=1,klikUit=0;
    const meet=()=>{P=K.map(a=>({x:a.offsetLeft,w:a.offsetWidth}));if(!P[0].w)return false;lens.style.setProperty('--lh',K[0].offsetHeight+'px');lens.style.top=K[0].offsetTop+'px';return true};
    const zet=()=>{const r=sleept?Math.min(.16,Math.abs(vx)/5200):Math.min(.10,Math.abs(vx)/7000);lens.style.width=w.toFixed(1)+'px';lens.style.transform=`translate3d(${x.toFixed(2)}px,0,0) scale(${(s*(1+r)).toFixed(4)},${(s*(1-r*.8)).toFixed(4)})`};
    const direct=()=>{if(!meet())return;x=P[doel].x;w=P[doel].w;vx=vw=0;s=1;zet()};
    const onder=()=>{const m=x+w/2;let b=0;P.forEach((p,i)=>{if(Math.abs(p.x+p.w/2-m)<Math.abs(P[b].x+P[b].w/2-m))b=i});return b};
    const kies=i=>K.forEach((a,j)=>a.classList.toggle('onder',j===i));
    const tik=n=>{const dt=Math.min(.032,(n-last)/1000||.016);last=n;let tx,tw;if(sleept){const i=onder();tw=P[i].w;tx=Math.min(P[P.length-1].x+P[P.length-1].w-w,Math.max(P[0].x,pak.x-w/2));kies(i)}else{tx=P[doel].x;tw=P[doel].w}
      /* veer: volgt je vinger strak, klikt zacht op zijn plek */
      const k=sleept?1100:420,c=sleept?58:31,stap=dt/2;for(let i=0;i<2;i++){vx+=((tx-x)*k-vx*c)*stap;x+=vx*stap;vw+=((tw-w)*420-vw*36)*stap;w+=vw*stap}s+=((sleept?1.13:1)-s)*(1-Math.exp(-dt*16));zet();
      if(sleept||Math.abs(tx-x)>.2||Math.abs(vx)>3||Math.abs(tw-w)>.2||Math.abs(s-1)>.002)requestAnimationFrame(tik);else{x=tx;w=tw;s=1;vx=vw=0;zet();loopt=false}};
    const ga=i=>{doel=i;if(rustig.matches&&!sleept){direct();return}if(!loopt){loopt=true;last=performance.now();requestAnimationFrame(tik)}};
    const pl=e=>e.clientX-bar.getBoundingClientRect().left-bar.clientLeft;
    bar.addEventListener('pointerdown',e=>{if(e.button||!meet())return;pak={x:pl(e),x0:e.clientX,y0:e.clientY,id:e.pointerId,van:doel}});
    addEventListener('pointermove',e=>{if(!pak||e.pointerId!==pak.id)return;pak.x=pl(e);pak.y=e.clientY;if(!sleept&&Math.abs(e.clientX-pak.x0)>7){sleept=true;bar.classList.add('vast');try{bar.setPointerCapture(e.pointerId)}catch{}ga(doel)}},{passive:true});
    const op=e=>{if(!pak||e.pointerId!==pak.id)return;const q=pak,was=sleept;pak=null;sleept=false;bar.classList.remove('vast');kies(-1);if(!was)return;klikUit=performance.now()+400;const r=bar.getBoundingClientRect(),ver=e.type==='pointercancel'||e.clientY<r.top-70||e.clientY>r.bottom+70,i=ver?thuis:onder();ga(i);
      if(!ver)setTimeout(()=>{klikUit=0;K[i].click()},rustig.matches?0:230)};
    addEventListener('pointerup',op);addEventListener('pointercancel',op);
    bar.addEventListener('dragstart',e=>e.preventDefault());bar.addEventListener('contextmenu',e=>{if(sleept)e.preventDefault()});
    bar.addEventListener('click',e=>{if(performance.now()<klikUit){e.preventDefault();e.stopPropagation();return}const i=K.indexOf(e.target.closest('a'));if(i>=0)ga(i);if(i>=0&&(K[i].id==='menuknop'||K[i].getAttribute('href')[0]==='#'))setTimeout(()=>ga(thuis),900)},true);
    if(matchMedia('(hover:hover)').matches){K.forEach((a,i)=>a.addEventListener('pointerenter',()=>{if(!pak)ga(i)}));bar.addEventListener('pointerleave',()=>{if(!pak)ga(thuis)})}
    direct();document.fonts?.ready.then(direct);addEventListener('load',direct);new ResizeObserver(()=>{if(!sleept&&!loopt)direct()}).observe(bar);addEventListener('pageshow',e=>{if(e.persisted){doel=thuis;direct()}})};
  maak(document.getElementById('duim'));maak(document.querySelector('#kop nav'))})();

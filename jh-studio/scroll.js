/* Beweging tijdens het scrollen voor de hoofdpagina, zzp en automatisering. Alles loopt via een gedempte veer en alleen met transform en doorzichtigheid.
   Staat beweging uit op je toestel, of werkt dit script niet, dan staat alles gewoon op zijn plek. */
(()=>{const mq=matchMedia('(prefers-reduced-motion:reduce)');if(mq.matches)return;
  const $$=(s,e=document)=>[...e.querySelectorAll(s)],cl=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),uit=t=>1-(1-t)**3,gl=t=>t*t*(3-2*t);
  const root=document.documentElement;root.classList.add('beweegt');
  const D=[];/* {e, plek boven, hoogte, f(p, el), van, tot, nu} */
  const erbij=(e,f,van,tot,demp=11)=>{if(e)D.push({e,f,van,tot,demp,nu:-1,zet:-9})};
  let H=innerHeight,W=innerWidth;

  /* koppen: de letters rekken uit van smal naar breed, woord voor woord. Dat kan omdat Anybody zelf een rekbare letter is */
  for(const h of $$('main h2:not(.leesbaar):not(.stil):not(#dash h2)')){const T=document.createTreeWalker(h,NodeFilter.SHOW_TEXT),L=[];while(T.nextNode())L.push(T.currentNode);
    const w=[];for(const n of L){const f=document.createDocumentFragment();n.data.split(/(\s+)/).forEach(d=>{if(!d.trim()){f.append(d);return}const s=document.createElement('span');s.className='wd';s.textContent=d;f.append(s);w.push(s)});n.replaceWith(f)}
    erbij(h,p=>w.forEach((s,i)=>{const k=uit(cl(p*(1+.16*w.length)-.16*i));s.style.transform=k>.999?'':`translate3d(0,${((1-k)*.35).toFixed(3)}em,0) scaleX(${(.62+.38*k).toFixed(4)})`;s.style.opacity=k>.999?'':(.04+.96*cl(k*1.3)).toFixed(3)}),(t,o)=>t-o*.96,(t,o)=>t-o*.60)}

  /* onderdelen met data-in krijgen hun voortgang als --p, de stijl doet de rest */
  for(const e of $$('[data-in]')){const[a,b]=(e.dataset.in||'.98,.62').split(',').map(Number);erbij(e,p=>e.style.setProperty('--p',p.toFixed(4)),(t,o)=>t-o*a,(t,o)=>t-o*b)}
  /* de kop: het beeld kantelt en groeit terwijl je wegscrolt */
  for(const e of $$('[data-kop]'))erbij(e,p=>e.style.setProperty('--p',p.toFixed(4)),()=>0,(t,o)=>o*.9);
  /* data-diep: beeld beweegt trager dan de pagina; --d loopt van -1 tot 1 */
  for(const e of $$('[data-diep]'))erbij(e,p=>e.style.setProperty('--d',(p*2-1).toFixed(4)),(t,o)=>t-o,(t,o,h)=>t+h,14);
  /* vastgezette stukken: --p loopt mee zolang het stuk vaststaat */
  for(const e of $$('[data-vast]'))erbij(e,p=>{e.style.setProperty('--p',p.toFixed(4));e._vast?.(p)},t=>t+(parseFloat(getComputedStyle(e).paddingTop)||0),(t,o,h)=>t+h-o-(parseFloat(getComputedStyle(e).paddingBottom)||0),10);

  /* koptelefoon: echte 3D als er een grafische chip is, anders een reeks beelden */
  const chip=()=>{try{const g=document.createElement('canvas').getContext('webgl2');if(!g)return false;const e=g.getExtension('WEBGL_debug_renderer_info'),n=e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):'';g.getExtension('WEBGL_lose_context')?.loseContext();return!/swiftshader|llvmpipe|software|basic render/i.test(n)}catch{return false}};
  for(const vak of $$('[data-reeks]')){let nu=0;vak._vast=p=>{nu=p};const raam=vak.querySelector('.kijkraam');
    const beelden=()=>{const n=+vak.dataset.reeks,c=vak.querySelector('canvas'),x=c.getContext('2d',{alpha:false}),B=new Array(n).fill(null);let laatst=-1;
      const teken=p=>{nu=p;const i=Math.round(p*(n-1));let k=-1;for(let d=0;d<n&&k<0;d++)k=B[i-d]?i-d:B[i+d]?i+d:-1;if(k<0||k===laatst)return;laatst=k;x.drawImage(B[k],0,0,c.width,c.height);c.classList.add('aan')};vak._vast=teken;
      const orde=[];for(const s of[8,4,2,1])for(let i=0;i<n;i+=s)if(!orde.includes(i))orde.push(i);orde.splice(1,0,n-1);
      let j=0;const loper=async()=>{while(j<orde.length){const i=orde[j++];try{const r=await fetch(`img/reeks/${String(i).padStart(2,'0')}.webp?v=1`);B[i]=await createImageBitmap(await r.blob());laatst=-1;teken(nu)}catch{}}};for(let q=0;q<4;q++)loper()};
    const dicht=f=>new IntersectionObserver((e,o)=>{if(e.some(q=>q.isIntersecting)){o.disconnect();f()}},{rootMargin:'120% 0px'}).observe(vak);
    const start=()=>{if(!/[?&]3d/.test(location.search)&&!chip())return dicht(beelden);import('./reeks3d.js?v=2').then(m=>m.maak(raam)).then(f=>{vak._vast=f;f(nu)}).catch(e=>{console.warn(e);dicht(beelden)})};
    /* het laden gebeurt terwijl je nog bovenaan staat, dan merk je er niets van */
    const straks=()=>(window.requestIdleCallback||(f=>setTimeout(f,200)))(start,{timeout:1500});document.readyState==='complete'?straks():addEventListener('load',straks)}

  /* bedragen lopen op zodra je ze ziet */
  const IO=new IntersectionObserver(l=>l.forEach(q=>{if(!q.isIntersecting)return;IO.unobserve(q.target);const e=q.target,t=e.textContent,m=t.match(/[\d.,]+/);if(!m)return;const doel=+m[0].replace(/\D/g,''),sep=/,/.test(m[0])?',':'.',t0=performance.now();e.style.minWidth=e.offsetWidth+'px';e.setAttribute('aria-label',t);
    const stap=n=>{const k=cl((n-t0)/900),v=Math.round(doel*(1-(1-k)**4)/5)*5;e.textContent=k<1?t.replace(m[0],String(v).replace(/\B(?=(\d{3})+$)/g,sep)):t;if(k<1)requestAnimationFrame(stap)};requestAnimationFrame(stap)}),{threshold:.6});
  $$('[data-tel]').forEach(e=>IO.observe(e));

  const meet=()=>{H=innerHeight;W=root.clientWidth;const y=scrollY;for(const d of D){const e=d.e;/* zonder de beweging zelf mee te meten */let t=0,q=e;while(q){t+=q.offsetTop;q=q.offsetParent}d.t=t;d.h=e.offsetHeight;d.a=d.van(t,H,d.h);d.b=Math.max(d.a+1,d.tot(t,H,d.h));/* onderaan de pagina kan het laatste stuk niet verder omhoog */const max=root.scrollHeight-H;if(d.b>max){const l=d.b-d.a;d.b=max;d.a=Math.min(d.a,max-l*.6)}}wek()};
  let loopt=false,last=0;const wek=()=>{if(!loopt){loopt=true;last=performance.now();requestAnimationFrame(tik)}};
  const tik=now=>{const dt=Math.min(.05,(now-last)/1000||.016);last=now;const y=scrollY;let bezig=false;
    for(const d of D){const doel=cl((y-d.a)/(d.b-d.a));if(d.nu<0)d.nu=doel;else{const v=doel-d.nu;d.nu=Math.abs(v)<.0004?doel:d.nu+v*(1-Math.exp(-dt*d.demp))}if(d.nu!==doel)bezig=true;if(d.nu!==d.zet){d.zet=d.nu;d.f(d.nu)}}
    if(bezig)requestAnimationFrame(tik);else loopt=false};
  addEventListener('scroll',wek,{passive:true});let b=innerWidth;addEventListener('resize',()=>{if(innerWidth!==b||Math.abs(innerHeight-H)>150){b=innerWidth;meet()}});
  meet();addEventListener('load',meet);document.fonts?.ready.then(meet);new ResizeObserver(()=>{clearTimeout(meet.t);meet.t=setTimeout(meet,120)}).observe(document.body);window.JHSCROLL={meet,D}})();

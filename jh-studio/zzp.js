/* Voorbeeldsite voor een klein bedrijf: typ je naam, kies je vak en zie het resultaat. De bedrijven zijn verzonnen. */
(()=>{const vt=window.JHT||(s=>s);const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
  const VAK={
    tuin:{naam:'Tuinen van Tess',foto:'tuin',alt:'een tuin met een pergola en rozen'},
    lunch:{naam:'De Vogelkooi',foto:'lunch',alt:'een warm verlicht restaurant met gedekte tafels'},
    hout:{naam:'Zaag en Schaaf',foto:'hout',alt:'een timmerman met helm en oranje hesje aan het werk met houten balken'}};
  let vak='tuin';const inp=$('#bnaam');
  const plat=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'').slice(0,28);
  const naam=()=>inp.value.trim()||VAK[vak].naam;
  function namen(){const n=naam();ramen.forEach(r=>r.naam());$('#heel').href='voorbeelden/bedrijf.html#'+vak+(en?'&en':'')+(inp.value.trim()?'&naam='+encodeURIComponent(inp.value.trim()):'');$$('[data-naam]').forEach(e=>e.textContent=n);$('[data-adres]').textContent=(plat(n)||vt('jouwbedrijf'))+(inp.value.trim()?(vt('.voorbeeld')==='.example'?'.com':'.nl'):vt('.voorbeeld'));$('#uitleg').textContent=vt('Voorbeeld van een site voor ')+n+vt(', met een foto van ')+vt(VAK[vak].alt)+vt(', diensten, werk en een belknop.');
    /* de naam gaat mee naar het formulier. Alles na het hekje blijft in je browser */
    const g=inp.value.trim();$$('a[href*="pakket=een"]').forEach(a=>a.href=a.getAttribute('href').split('#')[0]+'#contact'+(g?'&naam='+encodeURIComponent(g):''));
    jhBewaar('sessie','jh-naam',inp.value.trim()||null)}
  /* de echte voorbeeldsite, op schaal in het scherm en de telefoon */
  const en=vt('.voorbeeld')==='.example',rustig=matchMedia('(prefers-reduced-motion:reduce)').matches,toon=$('.toon');
  const ramen=$$('.kijk iframe').map(f=>{const vak1=f.parentElement,b=+f.dataset.breed,r={y:0,doel:0,max:0,schaal:1,klaar:false,start(){if(f.src)return;f.style.width=b+'px';f.src='voorbeelden/bedrijf.html?v=2#'+vak+(en?'&en':'')+'&naam='+encodeURIComponent(inp.value.trim());f.onload=()=>{r.klaar=!!f.contentWindow.JHvoorbeeld;r.vul();f.contentDocument.fonts.ready.then(r.meet);f.classList.add('er')}},
      vul(){if(r.klaar){f.contentWindow.JHvoorbeeld.toon(vak,en,inp.value);r.meet();lagen(f.contentDocument)}},naam(){if(r.klaar)f.contentWindow.JHvoorbeeld.naam(inp.value)},
      meet(){if(!r.klaar||!vak1.clientWidth)return;f.style.height='900px';const h=f.contentDocument.documentElement.scrollHeight;f.style.height=h+'px';r.schaal=vak1.clientWidth/b;r.max=Math.max(0,h*r.schaal-vak1.clientHeight);volg()},
      zet(){f.style.transform=`translate3d(0,${-r.y.toFixed(1)}px,0) scale(${r.schaal})`}};
    new IntersectionObserver((e,o)=>{if(e.some(x=>x.isIntersecting)){o.disconnect();r.start()}},{rootMargin:'700px'}).observe(vak1);return r});
  {const l=$('.lagen');if(l)new IntersectionObserver((e,o)=>{if(e.some(x=>x.isIntersecting)){o.disconnect();ramen.at(-1).start()}},{rootMargin:'700px'}).observe(l)}
  /* dezelfde site in lagen: kleuren, letters, logo en iconen komen uit de voorbeeldsite zelf */
  function lagen(d){const l=$('#stapel');if(!l)return;const c=d.defaultView.getComputedStyle(d.documentElement);for(const[a,b]of[['--d','--d'],['--acc','--a'],['--ad','--ad'],['--kop','--kop'],['--kw','--kw'],['--ks','--ks'],['--pm','--pm']])l.style.setProperty(a,c.getPropertyValue(b));l.style.setProperty('--rr',parseFloat(c.getPropertyValue('--r')));
    const f=l.querySelector('[data-lfoto]'),b=`img/zaak/${VAK[vak].foto}-klein.webp?v=3`;if(f.getAttribute('src')!==b)f.src=b;
    l.querySelector('[data-llogo]').replaceChildren(document.importNode(d.querySelector('[data-logo]'),true));l.querySelector('[data-lzin]').textContent=d.querySelector('.held p').textContent;
    l.querySelector('[data-ldienst]').replaceChildren(...[...d.querySelectorAll('.kaart li')].map(e=>{const s=document.createElement('span');s.append(document.importNode(e.querySelector('svg'),true),e.querySelector('h3').textContent);return s}))}
  /* scrol je de pagina, dan scrolt de voorbeeldsite mee */
  let loopt=0;function volg(){if(!loopt)loopt=requestAnimationFrame(stap)}
  function stap(){loopt=0;const t=toon.getBoundingClientRect();if(t.bottom<-200||t.top>innerHeight+200)return;let door=false;ramen.forEach(r=>{if(!r.klaar)return;r.doel=rustig?0:Math.min(r.max,Math.max(0,(80-t.top)*1.25));const d=r.doel-r.y;r.y=Math.abs(d)<.3?r.doel:r.y+d*.22;r.zet();if(r.y!==r.doel)door=true});if(door)volg()}
  addEventListener('scroll',volg,{passive:true});addEventListener('resize',()=>ramen.forEach(r=>r.meet()));
  function zet(){const v=VAK[vak];ramen.forEach(r=>r.vul());
    namen()}
  $('#stel').addEventListener('submit',e=>{e.preventDefault();inp.blur()});inp.addEventListener('input',namen);
  $$('input[name=vak]').forEach(r=>r.addEventListener('change',()=>{vak=r.value;zet()}));
  vak=$('input[name=vak]:checked').value;zet();
})();

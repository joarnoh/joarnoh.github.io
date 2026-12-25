/* Voorbeeldsite voor een klein bedrijf: typ je naam, kies je vak en zie het resultaat. De bedrijven zijn verzonnen. */
(()=>{const vt=window.JHT||(s=>s);const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
  const VAK={
    tuin:{naam:'Tuinen van Tess',zin:'Hovenier voor aanleg, onderhoud en snoeiwerk.',foto:'tuin',alt:'een tuin met een pergola en rozen',k:'#1f5a34',w:'92%',y:'58%',open:'Maandag tot en met vrijdag, 8 tot 17 uur',d:[['Tuin aanleggen','Van eerste schets tot de laatste plant.'],['Onderhoud','Elke maand langs, het hele jaar netjes.'],['Snoeien','Hagen, bomen en struiken op het goede moment.']]},
    lunch:{naam:'De Vogelkooi',zin:'Restaurant voor lunch en diner, met een kleine kaart.',foto:'lunch',alt:'een warm verlicht restaurant met gedekte tafels',k:'#6e2f26',w:'112%',y:'62%',open:'Woensdag tot en met zondag, 12 tot 22 uur',d:[['Lunch en diner','Een kleine kaart, elke week iets nieuws.'],['Groepen','Tot twintig personen, graag reserveren.'],['Reserveren','Bel ons, dan houden we een tafel vrij.']]},
    hout:{naam:'Zaag en Schaaf',zin:'Timmerman voor verbouwen, kozijnen en dakkapellen.',foto:'hout',alt:'een timmerman met helm en oranje hesje aan het werk met houten balken',k:'#8a3f0e',w:'74%',y:'4%',open:'Maandag tot en met vrijdag, 7 tot 16 uur',d:[['Verbouwen','Van een nieuwe wand tot een hele aanbouw.'],['Kozijnen en deuren','Op maat gemaakt en netjes geplaatst.'],['Dakkapellen','Meer licht en ruimte op zolder.']]}};
  let vak='tuin',eerst=true;const inp=$('#bnaam');
  const plat=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'').slice(0,28);
  const naam=()=>inp.value.trim()||VAK[vak].naam;
  function namen(){const n=naam();$$('[data-naam]').forEach(e=>e.textContent=n);$('[data-adres]').textContent=(plat(n)||vt('jouwbedrijf'))+(inp.value.trim()?(vt('.voorbeeld')==='.example'?'.com':'.nl'):vt('.voorbeeld'));$('#uitleg').textContent=vt('Voorbeeld van een site voor ')+n+vt(', met een foto van ')+vt(VAK[vak].alt)+vt(', drie diensten en een belknop.');
    /* de naam gaat mee naar het formulier. Alles na het hekje blijft in je browser */
    const g=inp.value.trim();$$('a[href*="pakket=een"]').forEach(a=>a.href=a.getAttribute('href').split('#')[0]+'#contact'+(g?'&naam='+encodeURIComponent(g):''));
    jhBewaar('sessie','jh-naam',inp.value.trim()||null)}
  function zet(){const v=VAK[vak];$$('.site').forEach(s=>{const groot=!!s.closest('.scherm');s.style.setProperty('--k',v.k);s.style.setProperty('--w',v.w);s.style.setProperty('--y',v.y);
      const vakje=s.querySelector('.sf'),oud=vakje.querySelector('img:not(.uit)'),bron=`img/zaak/${v.foto}${groot?'':'-klein'}.webp?v=3`;
      if(eerst){oud.src=bron}else{const im=new Image();im.src=bron;im.alt='';im.decoding='async';const klaar=()=>{if(vak!==v.foto)return;vakje.querySelectorAll('img').forEach(e=>{e.classList.add('uit');setTimeout(()=>e.remove(),520)});vakje.prepend(im)};im.decode().then(klaar,klaar)}
      s.querySelector('[data-zin]').textContent=vt(v.zin);s.querySelector('[data-open]').textContent=vt(v.open);s.querySelector('.sd').replaceChildren(...v.d.map(([a,b])=>{const d=document.createElement('div'),t=document.createElement('strong'),p=document.createElement('p');t.textContent=vt(a);p.textContent=vt(b);d.append(t,p);return d}))});
    /* dezelfde site in lagen */
    {const l=$('#stapel');if(l){l.style.setProperty('--k',v.k);l.querySelector('[data-lfoto]').src=`img/zaak/${v.foto}-klein.webp?v=3`;l.querySelector('[data-lzin]').textContent=vt(v.zin);l.querySelector('[data-ldienst]').replaceChildren(...v.d.map(([a])=>{const e=document.createElement('span');e.textContent=vt(a);return e}))}}
    eerst=false;namen()}
  $('#stel').addEventListener('submit',e=>{e.preventDefault();inp.blur()});inp.addEventListener('input',namen);
  $$('input[name=vak]').forEach(r=>r.addEventListener('change',()=>{vak=r.value;zet()}));
  vak=$('input[name=vak]:checked').value;zet();
  /* de andere foto's alvast ophalen als er tijd over is */
  const later=()=>Object.values(VAK).forEach(v=>{const i=new Image();i.src=`img/zaak/${v.foto}${innerWidth>860?'':'-klein'}.webp?v=3`});addEventListener('load',()=>(window.requestIdleCallback||setTimeout)(later,{timeout:3000}))})();

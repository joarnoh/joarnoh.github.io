/* Cookiemelding. Zolang je niets kiest of weigert, bewaren we geen voorkeuren: alleen je keuze zelf.
   De rest van de site bewaart via jhBewaar(opslag, naam, waarde), zodat Weigeren ook echt weigeren is. */
(()=>{const K='jh-cookies',JAAR=31536e6,en=document.documentElement.lang==='en',wacht=new Map();
  const T=en?{kop:'Accept cookies?',tekst:'Don’t worry, I don’t track you. The site only remembers what you choose yourself, such as the business name you type and whether motion is on.',meer:'Read more',nee:'Decline',ja:'Accept',link:'Cookies'}
    :{kop:'Cookies accepteren?',tekst:'Geen zorgen, ik volg je niet. De site onthoudt alleen wat je zelf kiest, zoals de bedrijfsnaam die je typt en of beweging aan staat.',meer:'Lees meer',nee:'Weigeren',ja:'Accepteren',link:'Cookies'};
  let keuze=null;try{const [k,t]=(localStorage.getItem(K)||'').split(':');if((k==='ja'||k==='nee')&&Date.now()-t<JAAR)keuze=k}catch{}
  const schrijf=(o,k,v)=>{try{const s=o==='sessie'?sessionStorage:localStorage;v===null?s.removeItem(k):s.setItem(k,v)}catch{}};
  const leeg=()=>{schrijf('blijvend','jh-still',null);schrijf('sessie','jh-naam',null)};
  window.jhBewaar=(o,k,v)=>{wacht.set(k,[o,v]);if(keuze==='ja'||v===null)schrijf(o,k,v)};
  if(keuze!=='ja')leeg();
  if(self!==top)return;
  let vak=null,terug=null;const H=document.documentElement;
  function kies(k){keuze=k;schrijf('blijvend',K,k+':'+Date.now());k==='ja'?wacht.forEach(([o,v],n)=>schrijf(o,n,v)):leeg();
    H.classList.remove('koek');vak.remove();vak=null;terug?.focus();terug=null}
  function toon(knop){if(vak){vak.querySelector('button').focus();return}
    terug=knop||null;vak=document.createElement('section');vak.id='koek';vak.setAttribute('aria-labelledby','koekkop');
    vak.innerHTML=`<h2 id="koekkop">${T.kop}</h2><p>${T.tekst} <a href="${en?'privacy-statement':'privacy'}.html#cookies">${T.meer}</a></p><div><button type="button" data-k="nee">${T.nee}</button><button type="button" data-k="ja">${T.ja}</button></div>`;
    vak.addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(b)kies(b.dataset.k)});
    const s=document.querySelector('.skip');s?s.after(vak):document.body.prepend(vak);H.classList.add('koek');if(knop)vak.querySelector('button').focus()}
  /* onderaan elke pagina kun je je keuze later nog wijzigen */
  const pv=document.querySelector('#voet a[href^="privacy"]');if(pv){const b=document.createElement('button');b.type='button';b.textContent=T.link;b.onclick=()=>toon(b);pv.after(b)}
  if(!keuze)toon()})();

/* ───── Gegevens van JH Studio. Hier aanpassen, dan klopt het op alle pagina's ─────
   Sta je bij de KvK ingeschreven? Vul dan kvk, adres en telefoon in. Reken je btw, vul dan ook btw in.
   Zolang btw leeg is, staat er op de prijzenpagina dat JH Studio geen btw rekent. */
window.JHGEGEVENS={
  naam:'Joarno Huttenga',
  mail:'info@jhstudio.nl',
  kvk:'',        // bijvoorbeeld '12345678'
  btw:'',        // bijvoorbeeld 'NL001234567B01'
  plaats:'Genemuiden',
  adres:'',      // straat, postcode en plaats
  telefoon:''
};
(()=>{const g=window.JHGEGEVENS,maak=(t,v,h)=>{const li=document.createElement('li');li.append((window.JHT?.(t)??t)+': ');if(h){const a=document.createElement('a');a.href=h;a.textContent=v;li.append(a)}else li.append(v);return li};
  document.querySelectorAll('[data-wie]').forEach(ul=>ul.replaceChildren(...[maak('Naam',g.naam+', JH Studio'),maak('E-mail',g.mail,'mailto:'+g.mail),g.telefoon&&maak('Telefoon',g.telefoon,'tel:'+g.telefoon.replace(/[^\d+]/g,'')),g.adres?maak('Adres',g.adres):g.plaats&&maak('Plaats',g.plaats),g.kvk&&maak('KvK-nummer',g.kvk),g.btw&&maak('Btw-id',g.btw)].filter(Boolean)));
  document.querySelectorAll('[data-als]').forEach(e=>{const [k,v]=e.dataset.als.split(':');e.hidden=!!g[k]!==(v==='ja')})})();

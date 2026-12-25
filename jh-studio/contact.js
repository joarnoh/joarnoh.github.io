/* Contactformulier van de hoofdpagina. Versturen en de controle op bots zitten in formulier.js, de echte controles op de server. */
(()=>{const vt=window.JHT||(s=>s),EN=!!window.JHT;const $=s=>document.querySelector(s),EMAIL='info@jhstudio.nl',rustig=matchMedia('(prefers-reduced-motion:reduce)'),F={naam:$('#naam'),mail:$('#mail'),idee:$('#idee')};
  /* [naam in het postvak, tekst voor de bezoeker, soort, wat] */
  const PAKKET={een:['Eén pagina','Pakket Eén pagina, € 295','zzp',['Website']],website:['Website','Pakket Website, € 595','pro',['Website']],motion:['Motion','Pakket Motion, € 995','pro',['Website','Motion']],'3d':['3D','Pakket 3D, € 1.695','pro',['Website','Motion','3D']],automatisering:['Automatisering','','auto',[]]};
  const SOORT={pro:['',['Website']],zzp:['Eén pagina',['Website']],auto:['Automatisering',[]],weet:['',[]]},NAAM={pro:'een professionele website',zzp:'een website voor zzp of klein bedrijf',auto:'automatisering of een dashboard',weet:'iets waar ik nog over twijfel'};
  let pakket=null,bezig=false;const soort=()=>$('input[name=soort]:checked').value;
  const kies=k=>{pakket=PAKKET[k]||null;$('#pakket').hidden=!pakket?.[1];if(!pakket)return;$('#pakket span').textContent=vt(pakket[1]);$(`input[name=soort][value=${pakket[2]}]`).checked=true};
  $('#pakket button').addEventListener('click',()=>{kies(null);$('input[name=soort]:checked').focus()});
  /* past de keuze niet meer bij het pakket? Dan vervalt het pakket */
  document.querySelectorAll('input[name=soort]').forEach(r=>r.addEventListener('change',()=>{if(pakket&&pakket[2]!==r.value)kies(null)}));
  kies(new URLSearchParams(location.search).get('pakket'));
  document.querySelectorAll('[data-pakket]').forEach(a=>a.addEventListener('click',e=>{if(e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();kies(a.dataset.pakket);history.replaceState(null,'',`?pakket=${a.dataset.pakket}#contact`);$('#contact').scrollIntoView({behavior:rustig.matches?'auto':'smooth'});const doel=matchMedia('(hover:hover)').matches?F.naam:$('#contact h2');if(doel!==F.naam)doel.tabIndex=-1;setTimeout(()=>doel.focus({preventScroll:true}),rustig.matches?0:700)}));
  /* de bedrijfsnaam die je bij het voorbeeld hebt getypt */
  {const m=location.hash.match(/^#contact&naam=(.+)$/);if(m){try{F.naam.value=decodeURIComponent(m[1]).slice(0,40)}catch{}history.replaceState(null,'',location.pathname+location.search+'#contact');requestAnimationFrame(()=>$('#contact').scrollIntoView())}}
  try{const n=sessionStorage.getItem('jh-naam');if(n&&!F.naam.value)F.naam.value=n.slice(0,40)}catch{}
  const fout=(k,m)=>{F[k].setAttribute('aria-invalid',m?'true':'false');$(k==='naam'?'#f1':'#f2').textContent=m};
  $('#form').addEventListener('input',e=>{const t=e.target;if(t.id==='naam'&&t.value.trim())fout('naam','');if(t.id==='mail'&&t.validity.valid)fout('mail','');$('#klaar').textContent=''});
  const tijd=()=>$('input[name=tijd]:checked').value,brief=()=>`${vt('Hoi JH Studio,')}\n\n${vt('Ik ben')} ${F.naam.value.trim()} ${vt('en ik zoek')} ${vt(NAAM[soort()])}.\n${pakket?.[1]?vt(pakket[1])+'\n':''}${F.idee.value.trim()?vt('Mijn idee: ')+F.idee.value.trim()+'\n':''}${vt('Beginnen: ')}${vt(tijd())}.\n${vt('Mijn e-mailadres: ')}${F.mail.value.trim()}`;
  const mis=t=>{const a=document.createElement('a');a.href=`mailto:${EMAIL}?subject=${encodeURIComponent(vt('Nieuw project van ')+F.naam.value.trim())}&body=${encodeURIComponent(brief())}`;a.textContent=vt('mail je aanvraag');$('#klaar').replaceChildren(t+vt(' Of '),a,'.');$('#klaar').scrollIntoView({block:'center',behavior:rustig.matches?'auto':'smooth'})};
  const FOUTEN={limiet:vt('Je hebt al een paar aanvragen gestuurd. Probeer het over een uur nog eens.'),druk:vt('Het gaat te snel achter elkaar. Wacht een minuut en probeer het dan nog eens.'),controle:vt('De controle op bots is niet gelukt. Probeer het nog een keer.'),tijd:vt('De controle duurde te lang. Probeer het nog een keer.'),verbinding:vt('Er is geen verbinding. Kijk of je internet hebt en probeer het nog een keer.'),invoer:vt('Er klopt iets niet in wat je hebt ingevuld. Kijk het nog een keer na.')};
  $('#form').addEventListener('focusin',()=>window.JHFORM?.bereid(),{once:true});
  $('#form').addEventListener('submit',async e=>{e.preventDefault();if(bezig)return;const n=F.naam.value.trim(),m=F.mail.value.trim();
    fout('naam',n?'':vt('Vul je naam of bedrijf in.'));fout('mail',m&&F.mail.validity.valid&&/@[^@]+\.[^.@]{2,}$/.test(m)?'':m?vt('Dit adres klopt nog niet. Kijk of er een @ en een punt in staan.'):vt('Vul je e-mailadres in, dan kunnen we antwoorden.'));
    const eerste=['naam','mail'].find(k=>F[k].getAttribute('aria-invalid')==='true');if(eerste){F[eerste].focus();return}
    const kn=$('#stuur');bezig=true;kn.setAttribute('aria-disabled','true');kn.textContent=vt('Versturen…');$('#klaar').textContent='';const s=SOORT[soort()];
    try{await window.JHFORM.stuur({naam:n,mail:m,idee:F.idee.value.trim(),wat:pakket?pakket[3]:s[1],tijd:tijd(),pakket:pakket?pakket[0]:s[0],website2:$('#website2').value},$('#controle'),nodig=>{$('#klaar').textContent=nodig?vt('Vink het hokje aan, dan versturen we je aanvraag.'):''});
      $('#dank').textContent=vt('Dank je, ')+n+'. '+vt('We antwoorden op ')+m+'.';$('#form').classList.add('klaar');const b=$('#binnen');b.hidden=false;b.focus({preventScroll:true});b.scrollIntoView({block:'center',behavior:rustig.matches?'auto':'smooth'})}
    catch(x){console.warn('aanvraag niet verstuurd:',x.soort||x);if(x.soort==='invoer'&&x.velden?.includes('mail')){fout('mail',vt('Dit adres klopt nog niet. Kijk het nog een keer na.'));F.mail.focus()}mis(FOUTEN[x.soort]||vt('Versturen lukte niet. Probeer het zo nog een keer.'))}
    finally{bezig=false;kn.removeAttribute('aria-disabled');kn.textContent=vt('Verstuur je aanvraag')}});
  $('#nogeen').addEventListener('click',()=>{$('#form').classList.remove('klaar');$('#binnen').hidden=true;F.idee.value='';kies(null);$('#klaar').textContent='';F.idee.focus()})})();

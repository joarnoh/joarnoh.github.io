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

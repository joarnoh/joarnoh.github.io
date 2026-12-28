/* Voorbeeldsite voor een klein bedrijf. Eén pagina, drie vakken: bedrijf.html#tuin, #lunch of #hout.
   Achter het hekje kan ook een naam (&naam=...) en &en voor Engels. De bedrijven zijn verzonnen. */
(()=>{
const A={nl:{vraag:'Vraag deze site aan',diensten:'Diensten',over:'Over ons',contact:'Contact',open:'Open',adres:'Voorbeeldstraat 1, jouw plaats',belnu:'Bel nu',rk:'Hier komen jouw reviews',rt:'Echte reviews van je eigen klanten, met een link naar Google. Tot je die hebt, laat ik dit stuk gewoon weg.',vb:'Voorbeeld van JH Studio. Deze hele pagina kost €\u00a0295.',onder:'Verzonnen bedrijf, voorbeeld gemaakt door JH Studio.'},
en:{vraag:'Request this site',diensten:'Services',over:'About us',contact:'Contact',open:'Open',adres:'1 Example Street, your town',belnu:'Call now',rk:'Your reviews go here',rt:'Real reviews from your own customers, with a link to Google. Until you have those, I simply leave this part out.',vb:'Example by JH Studio. This whole page costs €295.',onder:'Made-up company, example by JH Studio.'}};
/* iconen in lijnen, zelfde dikte */
const I={schets:'M8 38l3-11L33 5l8 8-22 22zM29 9l8 8M6 44h36',blad:'M24 44V22M24 30C14 30 8 24 8 12c12 0 16 6 16 18zM24 25c0-9 5-15 16-15 0 10-6 15-16 15z',schaar:'M14 40a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM34 40a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM17 29L32 6M31 29L16 6',lamp:'M24 6a12 12 0 0 0-7 22v6h14v-6a12 12 0 0 0-7-22zM19 41h10M24 20v8',mes:'M14 6v14a5 5 0 0 0 10 0V6M19 6v38M34 44V6c-5 3-7 9-7 16h7',glas:'M14 6h20l-2 14a8 8 0 0 1-16 0zM24 28v14M16 42h16M15 14h18',groep:'M17 22a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM5 42c0-9 5-14 12-14s12 5 12 14M33 22a6 6 0 1 0-2-11.600M34 28c6 1 9 6 9 14',dag:'M7 11h34v31H7zM7 20h34M15 5v10M33 5v10M17 30l5 5 9-9',huis:'M6 23L24 7l18 16v19H6zM19 42V29h10v13',kozijn:'M9 5h30v38H9zM24 5v38M9 24h30',dak:'M4 32L24 12l20 20M12 25v17h24V25M19 42v-9h10v9M32 13V7h6v12',zaag:'M6 12h28l8 12-8 4-4 4-4-4-4 4-4-4-4 4-4-4-4 4zM6 12v20M34 18h.1'};
const L={tuin:'<path d="M24 44V20" /><path d="M24 34C12 34 7 26 7 14c13 0 17 8 17 20zM24 27c0-11 6-19 18-19 0 13-6 19-18 19z" fill="currentColor" stroke="none"/>',lunch:'<circle cx="24" cy="24" r="20"/><path d="M17 12v8a4 4 0 0 0 8 0v-8M21 12v24M32 36V12c-4 2-5 7-5 12h5"/>',hout:'<path d="M6 40V20L24 7l18 13v20" stroke-width="5"/><path d="M15 40V26h18v14M15 33h18" stroke-width="5"/>'};
const V={
tuin:{p:'50% 60%',pm:'46% 60%',naam:'Tuinen van Tess',s:['schets','blad','schaar','lamp'],
nl:{zin:'Hovenier voor ontwerp, aanleg en onderhoud van je tuin.',knop:'Vraag een prijs',kijk:'Bekijk tuinen',werk:'Tuinen',tijd:'Maandag tot en met vrijdag\n8.00 tot 17.00 uur',
d:[['Ontwerp','Eerst op papier, zodat je weet wat je krijgt.'],['Aanleg','Bestrating, planten, schutting en gras.'],['Onderhoud','Elke maand langs, het hele jaar netjes.'],['Verlichting','Ook \'s avonds iets aan je tuin.']],
wk:'Een tuin waar je graag zit',wt:'Je hoeft geen plan klaar te hebben. Vertel wat je mist, dan kijken we samen in de tuin wat kan. Schaduw, een plek voor de kinderen of juist zo min mogelijk werk.',wz:'"Een goede tuin past bij hoe je leeft."',
ok:'Eén vaste hovenier, van schets tot plant',ot:'Wie het ontwerp maakt, staat ook in je tuin. Zo raakt er niks kwijt tussen het plan en het werk, en weet je altijd wie je belt.',
pk:'Net klaar',pt:'Een paar tuinen van de laatste tijd.',pr:[['Terras met tuinpad','Stapstenen door het gras'],['Trap en bestrating','Ronde treden, muurtje en haag'],['Zithoek onder een dak','Stenen muur, grind en planten']],
bk:'Zullen we een keer komen kijken?',bt:'Bel even. We maken een afspraak en lopen samen door je tuin.'},
en:{zin:'Garden design, planting and maintenance.',knop:'Ask for a price',kijk:'See gardens',werk:'Gardens',tijd:'Monday to Friday\n8 am to 5 pm',
d:[['Design','On paper first, so you know what you get.'],['Planting','Paving, plants, fencing and lawn.'],['Maintenance','A monthly visit, tidy all year.'],['Lighting','Enjoy your garden at night too.']],
wk:'A garden you want to sit in',wt:'You do not need a finished plan. Tell us what you miss and we will look at what is possible together. Shade, a place for the kids or as little work as possible.',wz:'"A good garden fits the way you live."',
ok:'One gardener, from sketch to plant',ot:'Whoever makes the design also works in your garden. Nothing gets lost between plan and work, and you always know who to call.',
pk:'Just finished',pt:'A few recent gardens.',pr:[['Terrace and garden path','Stepping stones through the grass'],['Steps and paving','Curved steps, a low wall and a hedge'],['Covered seating','Stone wall, gravel and plants']],
bk:'Shall we come and have a look?',bt:'Give us a call. We will plan a visit and walk through your garden together.'}},
lunch:{p:'50% 62%',pm:'60% 62%',naam:'De Vogelkooi',s:['mes','glas','groep','dag'],
nl:{zin:'Restaurant voor lunch en diner, met een kleine kaart.',knop:'Reserveer een tafel',kijk:'Bekijk gerechten',werk:'Kaart',tijd:'Woensdag tot en met zondag\n12.00 tot 22.00 uur',
d:[['Lunch','Vanaf twaalf uur, ook voor even snel.'],['Diner','Drie of vier gangen, elke week anders.'],['Groepen','Tot twintig personen aan één tafel.'],['Reserveren','Bel ons, dan houden we een tafel vrij.']],
wk:'Kleine kaart, veel aandacht',wt:'We koken met wat er die week goed is. Daarom staat er weinig op de kaart en is alles vers. Eet je geen vlees of vis, zeg het bij het reserveren, dan maken we iets lekkers.',wz:'"Blijf gerust zitten, de tafel is de hele avond van jou."',
ok:'Je ziet ons koken',ot:'De keuken is open. Heb je een vraag over een gerecht of een wijn, dan vraag je het gewoon aan de kok.',
pk:'Van de kaart',pt:'Een paar gerechten van deze week.',pr:[['Salade met vijg','Geroosterde groente en granaatappel'],['Vis met biet','Aardappel, wortel en groene kruiden'],['Vis met chorizo','Asperges en tomaat uit de oven']],
bk:'Kom je eten?',bt:'Bel ons voor een tafel. Voor groepen graag een week van tevoren.'},
en:{zin:'Restaurant for lunch and dinner, with a short menu.',knop:'Book a table',kijk:'See dishes',werk:'Menu',tijd:'Wednesday to Sunday\n12 noon to 10 pm',
d:[['Lunch','From noon, quick ones too.'],['Dinner','Three or four courses, new every week.'],['Groups','Up to twenty people at one table.'],['Booking','Call us and we will keep a table.']],
wk:'Short menu, plenty of care',wt:'We cook with what is good that week. That keeps the menu short and everything fresh. No meat or fish? Tell us when you book and we will make something nice.',wz:'"Take your time, the table is yours all evening."',
ok:'Watch us cook',ot:'The kitchen is open. If you have a question about a dish or a wine, just ask the chef.',
pk:'From the menu',pt:'A few dishes from this week.',pr:[['Salad with fig','Roasted vegetables and pomegranate'],['Fish with beetroot','Potato, carrot and green herbs'],['Fish with chorizo','Asparagus and roasted tomato']],
bk:'Joining us for dinner?',bt:'Call us for a table. For groups, a week ahead please.'}},
hout:{p:'60% 30%',pm:'78% 30%',naam:'Zaag en Schaaf',s:['huis','kozijn','dak','zaag'],
nl:{zin:'Timmerman voor verbouwen, kozijnen en dakkapellen.',knop:'Vraag een prijs',kijk:'Bekijk werk',werk:'Werk',tijd:'Maandag tot en met vrijdag\n7.00 tot 16.00 uur',
d:[['Verbouwen','Van een nieuwe wand tot een aanbouw.'],['Kozijnen','Op maat gemaakt en netjes geplaatst.'],['Dakkapellen','Meer licht en ruimte op zolder.'],['Maatwerk','Kasten, trappen en tafels van hout.']],
wk:'Gewoon goed timmerwerk',wt:'We meten zelf op, maken veel in de werkplaats en plaatsen het bij jou thuis. Aan het eind van de dag is de vloer geveegd.',wz:'"Meten is weten, en twee keer meten is beter."',
ok:'Vakwerk uit eigen werkplaats',ot:'Kasten, kozijnen en trapdelen zagen en schaven we zelf. Zo past het precies, ook in een oud huis waar geen muur recht is.',
pk:'Laatste klussen',pt:'Hier hebben we net aan gewerkt.',pr:[['Verbouwing in houtbouw','Nieuwe wanden en een raamkozijn'],['Trap opgeknapt','Houten treden, witte leuning'],['Uit de werkplaats','Kaders op maat, klaar om te plaatsen']],
bk:'Een klus in gedachten?',bt:'Bel even en vertel wat je wilt. Dan komen we opmeten.'},
en:{zin:'Carpenter for renovations, window frames and dormers.',knop:'Ask for a price',kijk:'See our work',werk:'Work',tijd:'Monday to Friday\n7 am to 4 pm',
d:[['Renovation','From a new wall to a full extension.'],['Windows','Made to measure and neatly fitted.'],['Dormers','More light and space in the attic.'],['Custom work','Cabinets, stairs and tables in wood.']],
wk:'Simply good carpentry',wt:'We measure it ourselves, make a lot in our workshop and fit it at your place. At the end of the day the floor is swept.',wz:'"Measure twice, cut once."',
ok:'Made in our own workshop',ot:'We saw and plane cabinets, frames and stair parts ourselves. That way it fits, even in an old house without a single straight wall.',
pk:'Recent jobs',pt:'What we have just been working on.',pr:[['Timber frame renovation','New walls and a window frame'],['Stairs restored','Wooden treads, white handrail'],['From the workshop','Frames made to measure, ready to fit']],
bk:'Got a job in mind?',bt:'Call us and tell us what you want. We will come and measure.'}}};
const $$=s=>[...document.querySelectorAll(s)],R=document.documentElement,lijn=(d,w=2.4)=>`<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`,maak=(t,x)=>{const e=document.createElement(t);if(x!=null)e.textContent=x;return e};
if(window.top!==window)R.classList.add('in');
let vak='';
function naam(n){n=(n||'').trim().slice(0,34)||V[vak].naam;$$('[data-naam]').forEach(e=>e.textContent=n);document.title=n+' | '+(R.lang=='en'?'example by':'voorbeeld van')+' JH Studio'}
function toon(v,en,n){v=V[v]?v:'tuin';const taal=en?'en':'nl',o=V[v],t={...A[taal],...o[taal]};
  if(v+taal!=vak+R.lang||!R.dataset.vak){vak=v;R.lang=taal;R.dataset.vak=v;R.style.setProperty('--p',o.p);R.style.setProperty('--pm',o.pm);
    $$('[data-t]').forEach(e=>{const x=t[e.dataset.t]??'';if(x.includes('\n')){e.replaceChildren(...x.split('\n').flatMap((q,i)=>i?[maak('br'),q]:[q]))}else e.textContent=x});
    $$('[data-l]').forEach(e=>e.setAttribute('aria-label',t[e.dataset.l]));$$('[data-logo]').forEach(e=>{e.innerHTML=`<g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${L[v]}</g>`});
    $$('[data-foto]').forEach(e=>{const i=e.dataset.foto,k=i=='0'&&innerWidth<=700;e.src=i=='0'?`../img/zaak/${v}${k?'-klein':''}.webp?v=3`:`../img/zaak/${v}${i}.webp?v=1`});
    document.querySelector('.kaart').replaceChildren(...t.d.map(([a,b],i)=>{const l=maak('li');l.innerHTML=lijn(I[o.s[i]]);l.append(maak('h3',a),maak('p',b));return l}));
    const fd=document.getElementById('fd');fd.replaceChildren(...t.d.flatMap(([a],i)=>i?[maak('br'),a]:[a]));
    const rol=document.getElementById('rol');rol.setAttribute('aria-label',t.pk);rol.replaceChildren(...t.pr.map(([a,b],i)=>{const f=maak('figure'),d=maak('div'),m=maak('img'),c=maak('figcaption');d.className='f';m.src=`../img/zaak/${v}${i+3}.webp?v=1`;m.alt=a;m.loading='lazy';m.width=800;m.height=600;d.append(m);c.append(maak('h3',a),maak('p',b));f.append(d,c);return f}));rol.scrollLeft=0;
    document.querySelector('.ster').innerHTML=Array(5).fill(lijn('M24 5l6 12.500 13.500 1.800-9.900 9.400 2.500 13.500L24 35.600 11.900 42.200l2.500-13.500-9.900-9.400L18 17.500z')).join('')}
  naam(n);const g=(n||'').trim();document.querySelector('.vb a').href=(en?'../en.html':'../')+'?pakket=een#contact'+(g?'&naam='+encodeURIComponent(g):'');pijlen()}
const pijlen=()=>{const r=document.getElementById('rol');document.querySelector('.pijl').hidden=r.scrollWidth<=r.clientWidth+4};addEventListener('resize',pijlen);
const lees=()=>{const q=new URLSearchParams('vak='+location.hash.slice(1));if(V[q.get('vak')]||!R.dataset.vak)toon(q.get('vak'),q.has('en'),q.get('naam'))};
window.JHvoorbeeld={toon,naam};addEventListener('hashchange',lees);lees();
document.querySelector('.pijl').addEventListener('click',e=>{const b=e.target.closest('button');if(b){const r=document.getElementById('rol');r.scrollBy({left:b.dataset.ga*(r.firstChild.offsetWidth+20),behavior:'smooth'})}});
})();

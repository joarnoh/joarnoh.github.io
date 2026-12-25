{
/* ───── Instelling: het adres voor wie liever mailt ───── */
const EMAIL='info@jhstudio.nl';const vt=window.JHT||(s=>s),EN=!!window.JHT;

const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],root=document.documentElement;
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),glad=t=>t*t*(3-2*t),lerp=(a,b,t)=>a+(b-a)*t,TAU=Math.PI*2;
const store={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{localStorage.setItem(k,v)}catch{}}};
const mq=matchMedia('(prefers-reduced-motion:reduce)');
const keuze=store.get('jh-still');let still=keuze===null?mq.matches:keuze==='1',W3=null,voorbeeldVers=true;

/* ───── Formulier ───── */
const F={naam:$('#naam'),mail:$('#mail'),idee:$('#idee')},gekozen=()=>$$('input[name=wat]:checked').map(e=>e.value);
let toon='Website';
$('#form').addEventListener('input',e=>{const t=e.target;if(t.name==='wat'){const k=gekozen();toon=t.checked?t.value:(k[0]||'Website')}if(t.id==='naam'&&t.value.trim())fout('naam','');if(t.id==='mail'&&t.validity.valid)fout('mail','');$('#klaar').textContent='';voorbeeldVers=true;W3?.wek()});
function fout(k,m){F[k].setAttribute('aria-invalid',m?'true':'false');$(k==='naam'?'#f1':'#f2').textContent=m}
/* pakket van de prijzenpagina */
const PAKKETTEN={een:['Eén pagina','€ 295',['Website']],website:['Website','€ 595',['Website']],motion:['Motion','€ 995',['Website','Motion']],'3d':['3D','€ 1.695',['Website','Motion','3D']]};let pakket=null;
const kiesPakket=k=>{pakket=PAKKETTEN[k]||null;$('#pakket').hidden=!pakket;if(!pakket)return;$('#pakket span').textContent=`${vt('Pakket')} ${vt(pakket[0])}, ${vt(pakket[1])}`;$$('input[name=wat]').forEach(e=>e.checked=pakket[2].includes(e.value));toon=pakket[2][pakket[2].length-1];voorbeeldVers=true};
$('#pakket button').onclick=()=>{kiesPakket(null);$('#w1').focus()};kiesPakket(new URLSearchParams(location.search).get('pakket'));
/* versturen */
const brief=()=>`${vt('Hoi JH Studio,')}\n\n${vt('Ik ben')} ${F.naam.value.trim()} ${vt('en ik zoek hulp met:')} ${gekozen().join(', ')||vt('nog geen idee')}.\n${pakket?`${vt('Pakket')}: ${vt(pakket[0])}, ${vt(pakket[1])}\n`:''}${F.idee.value.trim()?vt('Mijn idee: ')+F.idee.value.trim()+'\n':''}${vt('Beginnen: ')}${vt($('input[name=tijd]:checked').value)}.\n${vt('Mijn e-mailadres: ')}${F.mail.value.trim()}`;
const mis=t=>{const a=document.createElement('a');a.href=`mailto:${EMAIL}?subject=${encodeURIComponent(vt('Nieuw project van ')+F.naam.value.trim())}&body=${encodeURIComponent(brief())}`;a.textContent=vt('mail je aanvraag');$('#klaar').replaceChildren(t+vt(' Of '),a,'.');$('#klaar').scrollIntoView({block:'center',behavior:still?'auto':'smooth'})};
const FOUTEN={limiet:vt('Je hebt al een paar aanvragen gestuurd. Probeer het over een uurtje nog eens.'),druk:vt('Het gaat te snel achter elkaar. Wacht een minuut en probeer het dan nog eens.'),controle:vt('De controle op bots is niet gelukt. Probeer het nog een keer.'),tijd:vt('De controle duurde te lang. Probeer het nog een keer.'),verbinding:vt('Je hebt even geen verbinding. Kijk of je internet het doet en probeer het nog een keer.'),invoer:vt('Er klopt nog iets niet in wat je hebt ingevuld. Kijk je het even na?')};
let bezig=false;$('#form').addEventListener('focusin',()=>window.JHFORM?.bereid(),{once:true});
$('#form').addEventListener('submit',async e=>{e.preventDefault();if(bezig)return;const n=F.naam.value.trim(),m=F.mail.value.trim();
  fout('naam',n?'':vt('Vul je naam of merk in.'));fout('mail',m&&F.mail.validity.valid&&/@[^@]+\.[^.@]{2,}$/.test(m)?'':m?vt('Dit adres klopt nog niet. Kijk of er een @ en een punt in staan.'):vt('Vul je e-mailadres in, anders kan ik niet antwoorden.'));
  const eerste=['naam','mail'].find(k=>F[k].getAttribute('aria-invalid')==='true');if(eerste){F[eerste].focus();return}
  const kn=$('#stuur');bezig=true;kn.setAttribute('aria-disabled','true');kn.textContent=vt('Versturen…');$('#klaar').textContent='';
  try{await window.JHFORM.stuur({naam:n,mail:m,idee:F.idee.value.trim(),wat:gekozen(),tijd:$('input[name=tijd]:checked').value,pakket:pakket?pakket[0]:'',website2:$('#website2').value},$('#controle'),nodig=>{$('#klaar').textContent=nodig?vt('Vink het hokje nog even aan, dan gaat je aanvraag weg.'):''});
    $('#dank').textContent=vt('Dank je, ')+n+'. '+vt('Ik antwoord je op ')+m+'.';$('#form').classList.add('klaar');const b=$('#binnen');b.hidden=false;b.focus({preventScroll:true});b.scrollIntoView({block:'center',behavior:still?'auto':'smooth'});plek=null}
  catch(x){console.warn('aanvraag niet verstuurd:',x.soort||x);if(x.soort==='invoer'&&x.velden?.includes('mail')){fout('mail',vt('Dit adres klopt nog niet. Kijk het nog een keer na.'));F.mail.focus()}mis(FOUTEN[x.soort]||vt('Sorry, het versturen lukte niet. Probeer het zo nog een keer.'))}
  finally{bezig=false;kn.removeAttribute('aria-disabled');kn.textContent=vt('Verstuur je aanvraag')}});
$('#nogeen').onclick=()=>{$('#form').classList.remove('klaar');$('#binnen').hidden=true;F.idee.value='';kiesPakket(null);$('#klaar').textContent='';voorbeeldVers=true;plek=null;F.idee.focus()};

/* ───── Voorbeeldsites op volledig scherm ───── */
const NAAM={hoogland:vt('Hoogland, voorbeeld van webdesign'),ritme:vt('Ritme, voorbeeld van motion design'),stil:vt('Stil, voorbeeld van 3D design'),'stil-studio':'Stil Studio'},dlg=$('#kijk');
$$('[data-open]').forEach(b=>b.onclick=()=>{const n=b.dataset.open,f=document.createElement('iframe');f.src=n==='stil-studio'?`voorbeelden/stil-studio/${EN?'en.html':''}`:`voorbeelden/${n}${EN?'-en':''}.html`;f.title=NAAM[n];$('#kt').textContent=NAAM[n];$('#kijk .vak').replaceChildren(f);dlg.classList.remove('tl');$('#maat').textContent=vt('Bekijk als telefoon');dlg.showModal();root.style.overflow='hidden'});
$('#dicht').onclick=()=>dlg.close();dlg.addEventListener('close',()=>{$('#kijk .vak').replaceChildren();root.style.overflow=''});
$('#maat').onclick=()=>{const t=dlg.classList.toggle('tl');$('#maat').textContent=t?vt('Bekijk als computer'):vt('Bekijk als telefoon')};

/* ───── Kleine onderdelen ───── */
$('#zin').innerHTML=$('#zin').textContent.split(' ').map(w=>`<span>${w}</span>`).join(' ');
$('#code').innerHTML=['<u>'+vt('// de zon volgt je scroll')+'</u>',`<i>const</i> ${vt('zon')} = <em>${vt('maakLicht')}</em>()`,`<i>const</i> hut = <em>${vt('laad')}</em>(<em>'hut.glb'</em>)`,'',`<em>${vt('bijScroll')}</em>(${vt('plek')} => {`,`  ${vt('zon')}.${vt('hoogte')} = ${vt('plek')} * <em>42</em>`,`  hut.<em>${vt('draai')}</em>(${vt('plek')})`,'})','',`<em>test</em>(<em>'${vt('telefoon')}'</em>)`,'<em>test</em>(<em>\'computer\'</em>)','<u>'+vt('// klaar om live te gaan')+'</u>'].map((r,i)=>`<span style="--i:${i}">${r||' '}</span>`).join('');
$('#zet').onclick=e=>{const b=$('#zet'),a=b.getAttribute('aria-checked')!=='true';b.setAttribute('aria-checked',a);b.closest('.stap').style.setProperty('--gr',a?0:1)};

/* ───── Vaste maten ───── */
const MT=(()=>{const p=document.createElement('div');p.style.cssText='position:fixed;top:0;left:0;width:1px;height:100vh;height:100svh;visibility:hidden;pointer-events:none';document.body.append(p);const o={s:innerHeight,meet(){o.s=p.offsetHeight||innerHeight}};o.meet();return o})();
/* telt hoeveel beelden te laat komen. Meer dan een paar? Dan een stap lichter, net zo lang tot het vloeiend loopt */
function tempo(stappen,zet){let L=[],k=0,over=20,spaar=false;return raw=>{if(raw>.2||spaar)return;if(over>0){over--;return}L.push(raw);if(L.length<40)return;const s=[...L].sort((a,b)=>a-b),laat=L.filter(x=>x>.0225).length/40,vast=L.filter(x=>x>.030&&x<.037).length/40;L=[];
  /* energiebesparing: alles loopt netjes op halve snelheid, minder scherp helpt dan niet */if(vast>.85&&s[4]>.029){spaar=true;return}
  if(laat>.12&&k<stappen){zet(++k);over=12}}}

/* ───── Wolken en lucht ───── */
const {GEM,LUCHT,PLUIS,OMG}=window.JHWOLK;
/* beeld op het laptopscherm. Wordt per schermpunt uit de scherpe bronnen gehaald, zonder tussenstap; a en b zijn de stappen per punt */
const SCHERM=ritme=>ritme+`uniform sampler2D tJ,tH,tS,tSa,tC,tBalk,tN;uniform float uA,uBk,uMx,uSc,uHh;uniform vec3 uBg,uBw,uIn;uniform vec2 uMu;
vec3 aces(vec3 c){c=max(c,0.);c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return clamp(c,0.,1.);}
vec4 haal(sampler2D t,vec2 p,vec2 a,vec2 b){return textureGrad(t,p,a*.96,b*.96);}
vec3 site(float k,vec2 p,vec2 a,vec2 b){ // p.y=0 onder
  if(k<.5)return haal(tJ,p,a,b).rgb;
  if(k<1.5){vec2 m=vec2(1.,-uHh);return haal(tH,vec2(p.x,(1.-p.y)*uHh+uSc*(1.-uHh)),a*m,b*m).rgb;}
  if(k<2.5){vec2 m=vec2(1280.,-756.);return ritme(vec2(p.x*1280.,(1.-p.y)*756.),a*m,b*m);}
  if(k<3.5||k>4.5){vec3 c=uBg;float w=k>4.5?haal(tN,p,a,b).r:haal(tSa,p,a,b).r;c=mix(c,uBw,w);vec4 m=texture2D(tS,p);vec3 l=aces(m.rgb/max(m.a,.001));l=mix(l*12.92,1.055*pow(l,vec3(1./2.4))-.055,step(.0031308,l));c=mix(c,l,m.a);if(k<3.5)c=mix(c,uIn,haal(tSa,p,a,b).g);return c;}
  return haal(tC,p,a,b).rgb;}
vec3 scherm(vec2 v,vec2 a,vec2 b){float bh=.055;vec3 c;float m=uMx;vec2 z=vec2(1.,1./(1.-bh)),A=a*z,B=b*z;
  if(v.y>1.-bh){float r=(1.-v.y)/bh,R=clamp(r,.04,.96);vec2 q=vec2(1.,1./(bh*6.));c=haal(tBalk,vec2(v.x,1.-(uA+R)/6.),a*q,b*q).rgb;if(m>0.)c=mix(c,haal(tBalk,vec2(v.x,1.-(uBk+R)/6.),a*q,b*q).rgb,smoothstep(.4,.6,m));if(m>.0&&m<1.&&r>.94)c=mix(c,vec3(1.),step(v.x,m)*.9);}
  else{vec2 p=vec2(v.x,v.y/(1.-bh));float g=1.-m;g=g*g*g;if(m<=0.)c=site(uA,p,A,B);else if(p.y<1.-g)c=site(uBk,vec2(p.x,p.y+g),A,B);else c=site(uA,vec2(p.x,p.y-(1.-g)*.25),A,B)*(1.-.45*m);
    /* muispijl */
    if(uMu.x>-.5){vec2 q=(p-uMu)*vec2(1280.,-756.)/1.7;float P=max(length(A*vec2(1280.,756.)),length(B*vec2(1280.,756.)))/1.7;vec2 e=q+vec2(1.1,2.);float in_=clamp(min(q.x,min(q.y*.98-q.x,17.5-q.y-q.x*.42))/P+.5,0.,1.),ui=clamp(min(e.x,min(e.y*.98+.4-e.x,21.2-e.y-e.x*.40))/P+.5,0.,1.);c=mix(c,vec3(1.),ui);c=mix(c,vec3(.05),in_);}}
  return c;}`;

/* ───── Gedeeld door de 3D-versie en de filmversie ───── */
if(!CanvasRenderingContext2D.prototype.roundRect)CanvasRenderingContext2D.prototype.roundRect=function(x,y,w,h,r){this.moveTo(x+r,y);this.arcTo(x+w,y,x+w,y+h,r);this.arcTo(x+w,y+h,x,y+h,r);this.arcTo(x,y+h,x,y,r);this.arcTo(x,y,x+w,y,r);this.closePath()};
const nogEens=async(f,n=3)=>{for(let i=1;;i++)try{return await f()}catch(e){if(i>=n)throw e;await new Promise(o=>setTimeout(o,500*i))}};
/* sleutelstanden van de laptop langs de scroll; f is het bijbehorende filmbeeld. H is de hoogte van het doek, S_ die van het kleinste scherm */
function sleutels(W,H,scr){const S_=MT.s,asp=W/H,smal=asp<.95,fov=smal?40:30,y0=scrollY,top=e=>e.getBoundingClientRect().top+y0,Z=z=>2*Math.abs(z)*Math.tan(fov*Math.PI/360),w=z=>Z(z)*asp;
  /* s: midden van het scherm als deel van het beeld (x,y), z, draaiing, klep, sluier, luchtstand */
  const A_=k=>smal?{s:[0,-.115],z:-34/(.728*asp*.86),r:[.17,k*-.40,0],l:113,sl:[1,.62,1],p:.17}:{s:[k*.225,.055],z:-Math.max(84,54/asp*1.55),r:[.15,k*-.44,k*.012],l:113,sl:[k,.86,0],p:.115};
  const B_=()=>{const z=smal?-33.2/(.728*asp):-Math.max(19.9/.74/.5359,31.8/.9/(.5359*asp));return{s:[0,smal?.10:.03],z,r:[.335,0,0],l:113,sl:[1,smal?0:.0,0],p:.10}};
  /* staand scherm: laptop altijd onder de tekst */
  const onder=(e,c)=>{if(!smal)return c;const v=$(e),half=scr[1]*.56/Z(c.z),b=v.offsetTop+v.offsetHeight;return{...c,s:[c.s[0],Math.min(c.s[1],.5-(b+18)/H-half)]}},tkO=id=>{const t=$(id+' .tk');return c=>{if(!smal)return c;const half=scr[1]*.56/Z(c.z);return{...c,s:[c.s[0],Math.min(c.s[1],.5-(t.offsetTop+t.offsetHeight+18)/H-half)]}}};
  const S=['#web','#motion','#drie'].map($),h=S.map(e=>e.offsetHeight-S_),t=S.map(top);
  const KF=[{y:0,...A_(1),s:smal?[0,-.13]:[.243,-.01],z:smal?A_(1).z:-Math.max(92,60/asp*1.55),p:smal?.21:.135}];KF[0]=onder('#top .knop',KF[0]);const kant=[1,-1,1],ID=['#web','#motion','#drie'];let om=0;
  if(still){for(let i=0;i<3;i++)KF.push({y:t[i],...tkO(ID[i])(A_(kant[i])),f:2+i*5})}else for(let i=0;i<3;i++){const a=t[i],q=v=>a+h[i]*v,X=tkO(ID[i])(A_(kant[i])),B=B_(),dr=(o,d=0)=>({...o,r:[o.r[0],o.r[1]+om+d,o.r[2]]});
    KF.push({y:q(-.02),...dr(X,-.10*kant[i])},{y:q(.17),...dr(X,.05*kant[i])},{y:q(.36),...dr(B)},{y:q(.86),...dr({...B,z:B.z*.985})});
    if(i<2){KF.push({y:q(1.0)+S_*.32,s:[0,.01],z:B.z*1.75,r:[.06,om+Math.PI,0],l:104,sl:[1,0,0],p:.13});om+=TAU}}
  const tA=top($('#aanpak')),tC=top($('#contact')),eC=smal?{s:[0,.27],z:-34/(.728*asp*.80),r:[.20,-.30,0],l:113,sl:[1,.0,0],p:.12}:{s:[.262,.05],z:-Math.max(94,60/asp*1.55),r:[.14,-.40,.01],l:113,sl:[1,.35,0],p:.10};
  const weg=(l,rx)=>({s:[smal?0:.12,-1.05],z:-120,r:[rx,om-.9,0],l,sl:[1,.0,0],p:.21});
  if(still)KF.push({y:tA-S_*.5,...weg(0,.4),sl:[1,.55,0],f:15},{y:tC-S_,...weg(0,.4),f:18},{y:tC-S_*.3,...eC,f:19});
  else KF.push({y:tA+S_*.12,...weg(8,.5),sl:[1,.7,0]},{y:tA+S_*1.0,...weg(0,.5),sl:[1,.72,0],p:.24},{y:tA+S_*1.5,...weg(0,.5),sl:[1,.10,0],p:.17},{y:tC-S_*1.0,...weg(0,.7),r:[.7,om+1.2,0]},{y:tC-(smal?S_*.12:S_*.06),...eC,r:[eC.r[0],eC.r[1]+om,eC.r[2]]},{y:tC+S_*2,...eC,r:[eC.r[0],eC.r[1]+om+.12,eC.r[2]]});
  KF.contact=tC;KF.aanpak=tA;KF.werk=top($('#werkwijze'));KF.werkH=$('#werkwijze').offsetHeight-S_;KF.Z=Z;KF.w=w;KF.sec=t.map((a,i)=>[a,h[i]]);KF.smal=smal;KF.fov=fov;KF.forEach((k,i)=>k.f??=i);return KF}
/* adresbalken van de voorbeeldsites, onder elkaar */
function balkKaart(BK){const balk=document.createElement('canvas');balk.width=1600*BK;balk.height=330*BK;const bg2=balk.getContext('2d');
  function tekenBalk(){bg2.setTransform(BK,0,0,BK,0,0);[['#0c0d0e','JH Studio'],['#0f0f10',vt('hoogland.voorbeeld')],['#3b0716',vt('ritme.voorbeeld')],['#bdbab2',vt('stil.voorbeeld')],['#141517',vt('jouw site')],['#bdbab2',vt('jouw site')]].forEach(([k,t],i)=>{const y=i*55,d=i===3||i===5;bg2.fillStyle=k;bg2.fillRect(0,y,1600,55);bg2.strokeStyle=bg2.fillStyle=d?'#26110a':'#fff';bg2.lineWidth=3;bg2.lineCap='round';bg2.globalAlpha=.85;for(const [x,r] of[[42,1],[88,-1]]){bg2.beginPath();bg2.moveTo(x+6*r,y+18);bg2.lineTo(x-5*r,y+28);bg2.lineTo(x+6*r,y+38);bg2.stroke()}bg2.beginPath();bg2.arc(134,y+28,9,.6,5.6);bg2.stroke();bg2.globalAlpha=.16;bg2.beginPath();bg2.roundRect(520,y+9,560,38,19);bg2.fill();bg2.globalAlpha=.95;bg2.font='600 21px "Hanken Grotesk",sans-serif';bg2.textAlign='center';bg2.fillText(t,800,y+35);bg2.fillRect(1534,y+20,26,3);bg2.fillRect(1534,y+27,26,3);bg2.fillRect(1534,y+34,26,3)});bg2.globalAlpha=1}
  tekenBalk();return[balk,tekenBalk]}
/* scrollstand van Hoogland en plek van de muispijl op het scherm, bij plek p (0..1) in het blok */
const HOOGPLEK=Math.min(innerWidth,innerHeight)<600?[.202,.4248,.7575]:[.224,.4367,.8027]; // hutten, binnenkijken, nacht
const scrolHoog=p=>{const r=clamp((p-.36)/.48);let f=0;for(const [a,b,c] of[[.02,.20,HOOGPLEK[0]],[.28,.46,HOOGPLEK[1]],[.55,.76,HOOGPLEK[2]],[.85,.98,1]])f=r<a?f:lerp(f,c,glad(clamp((r-a)/(b-a))));return f};
const muisBij=(n,p)=>{const r=clamp((p-.36)/.48);if(n===1&&p>.2&&p<.93){const W=[[.70,.22],[.12,.335],[.70,.10],[.46,.52],[.745,.36]],T=[0,.22,.48,.78,.99];let i=0;while(i<3&&r>T[i+1])i++;const t=glad(clamp((r-T[i])/((T[i+1]-T[i])*.82)));return[lerp(W[i][0],W[i+1][0],t),lerp(W[i][1],W[i+1][1],t)]}if(n===3&&p>.3&&p<.93)return[.5+.2*Math.sin(r*7),.42+.1*Math.cos(r*9)];return[-1,0]};
const stilKleur=p=>{const r=clamp((p-.36)/.48);return r>.90?'mos':r>.76?'klei':'grafiet'},STILBG={grafiet:['#c9c6be','#dad7cf','#17181a'],klei:['#d9a78e','#e6bfac','#22110b'],mos:['#a9b18b','#bcc3a2','#14170c'],krijt:['#cfcac1','#e0dcd4','#17181a']};
/* welke site hoort bij deze plek */
const siteOp=(KF,y)=>{const h=MT.s;if(y>=KF.contact-h*1.6)return toon==='3D'?5:4;for(let i=2;i>=0;i--)if(y>=KF.sec[i][0]-(i?h*.30:-KF.sec[0][1]*.02))return i+1;return 0};
/* tekent wat je in het formulier typt als website */
function tekenaar(im,V=1){const cw=1280,ch=756,vel=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c},cC=vel(Math.round(cw*V),Math.round(ch*V)),cN=vel(1024*Math.ceil(V),605*Math.ceil(V)),g=cC.getContext('2d'),gn=cN.getContext('2d');g.scale(cC.width/cw,cC.height/ch);gn.scale(Math.ceil(V),Math.ceil(V));
  const past=(c,t,max,maat,gew,br)=>{let s=maat;c.fontStretch='normal';do{c.font=`${gew} ${s}px Anybody,"Arial Black",sans-serif`;s-=4}while(c.measureText(t).width>max&&s>24);return s+4};
  const regels=(t,max)=>{const w=t.split(/\s+/),o=[];let r='';for(const x of w){if(r&&g.measureText(r+' '+x).width>max){o.push(r);r=x}else r=r?r+' '+x:x}if(r)o.push(r);return o};
  function teken(t){const naam=(F.naam.value.trim()||vt('Jouw naam')),idee=(F.idee.value.trim()||vt('Hier komt jouw idee'));
    if(toon==='3D'){if(!voorbeeldVers)return'';gn.fillStyle='#000';gn.fillRect(0,0,1024,605);gn.fillStyle='#fff';gn.textAlign='center';gn.textBaseline='middle';past(gn,naam,960,300,850);gn.fillText(naam,512,300);return'N'}
    if(toon==='Motion'){const K=['#ff4326','#e9e4da','#1b1d21','#ffb4d6'],b=Math.floor(t*1.0)%4,f=t%1;g.fillStyle=K[(b+3)%4];g.fillRect(0,0,cw,ch);const e=1-(1-clamp(f*2.4))**4;g.fillStyle=K[b];g.beginPath();g.arc(cw/2,ch/2,e*780,0,TAU);g.fill();g.fillStyle=b===3?'#3b0716':b===1?'#1b1d21':'#fff';g.textAlign='left';g.textBaseline='alphabetic';const s=past(g,naam,1130,300,850),w=g.measureText(naam).width;let x=(cw-w)/2;[...naam].forEach((l,i)=>{const p=clamp((f*2.6-i*.05)),v=1+Math.sin(p*9)*Math.exp(-p*4)*.9*(p>0),lw=g.measureText(l).width;g.save();g.translate(x+lw/2,ch*.64);g.scale(2-v>.4?2-v:.4,Math.max(.3,v)*1.15);g.fillText(l,-lw/2,0);g.restore();x+=lw});g.font='600 30px "Hanken Grotesk",sans-serif';g.textAlign='center';const r=regels(idee,900).slice(0,2);r.forEach((q,i)=>g.fillText(q,cw/2,ch-92+i*38));return'C'}
    if(!voorbeeldVers)return'';g.drawImage(im,0,im.height*.06,im.width,im.width*ch/cw,0,0,cw,ch);const q=g.createLinearGradient(0,0,0,ch);q.addColorStop(0,'rgba(6,6,7,.62)');q.addColorStop(.35,'rgba(6,6,7,.18)');q.addColorStop(1,'rgba(6,6,7,.94)');g.fillStyle=q;g.fillRect(0,0,cw,ch);g.fillStyle='#fff';g.textBaseline='alphabetic';g.textAlign='left';g.font='820 38px Anybody,sans-serif';g.fillText(naam,58,78);g.font='600 22px "Hanken Grotesk",sans-serif';g.textAlign='right';g.fillText(vt('Over ons      Aanbod      Contact'),cw-58,74);g.textAlign='left';let s=108,r;do{g.font=`780 ${s}px Anybody,"Arial Black",sans-serif`;r=regels(idee,cw-170);s-=6}while((r.length>3||r.some(z=>g.measureText(z).width>cw-116))&&s>34);s+=6;r=r.slice(0,5);r.forEach((z,i)=>g.fillText(z,56,ch-150-(r.length-1-i)*s*.98));g.fillStyle='#fff';g.beginPath();g.roundRect(58,ch-108,230,62,31);g.fill();g.fillStyle='#17181a';g.font='700 23px "Hanken Grotesk",sans-serif';g.textAlign='center';g.fillText(vt('Ontdek meer'),173,ch-69);return'C'}
  return{cC,cN,teken}}

async function maakWereld(){
  const T=window.THREE,cv=$('#beeld'),vlak=$('#lucht');if(!T)return null;let R;try{R=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:false,powerPreference:'high-performance'})}catch{return null}
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();naarFilm()});R.debug.onShaderError=()=>naarFilm();
  const klein=Math.min(innerWidth,innerHeight)<600,kl=klein?'-tel':'';
  R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.02;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
  /* laden met echte voortgang */
  let n=0;const stap=()=>{},TL=new T.TextureLoader();
  const haal=(u,o={})=>nogEens(()=>new Promise((ok,nee)=>TL.load('img/'+u,t=>{const im=t.image;if(klein&&im.width>700&&!u.startsWith('scherm/')){const f=/zee|hoog/.test(u)?.75:.6,c=document.createElement('canvas');c.width=Math.round(im.width*f);c.height=Math.round(im.height*f);c.getContext('2d').drawImage(im,0,0,c.width,c.height);t=new T.CanvasTexture(c)}t.colorSpace=T.NoColorSpace;Object.assign(t,o);t.needsUpdate=true;stap();ok(t)},undefined,nee))),glx={anisotropy:8},vl={generateMipmaps:false,minFilter:T.LinearFilter};
  let A;try{A=await Promise.all([haal('zee.webp',vl),haal('zeem.webp',vl),haal('env.webp',vl),haal('envm.jpg',vl),haal('s1.webp'),haal('s2.webp'),haal('s3.webp'),haal('s5.webp'),haal('s9.webp'),haal('s14.webp'),haal('v7.webp'),haal('v3.webp'),haal('ao.webp',glx),haal('toetsen.webp',glx),haal(`scherm/jh${kl}.webp?v=2`,glx),haal(EN?'scherm/hoogland-klein-en.webp':'scherm/hoogland-klein.webp',{...glx,flipY:false}),haal(`scherm/stil${EN?'-en':''}${kl}.webp`,glx),haal('dag.webp',vl),nogEens(()=>maakKoptelefoon(T))])}catch(e){console.warn(e);return null}
  const [zee,zeem,env,envm,s1,s2,s3,s5,s9,s14,v7,v3,ao,toetsen,jh,hoog,stilA,dag,kop]=A;
  const maxT=R.capabilities.maxTextureSize,glx8=Math.min(klein?8:16,R.capabilities.getMaxAnisotropy());for(const t of[jh,hoog,stilA])t.anisotropy=glx8;
  const ruis=(()=>{const n=256,a=new Uint8Array(n*n*4),H=(x,y,s)=>{let h=(x*374761393+y*668265263+s*1274126177)|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296},vn=(x,y,p,s)=>{const i=Math.floor(x),j=Math.floor(y),u=glad(x-i),w=glad(y-j),m=k=>((k%p)+p)%p;return lerp(lerp(H(m(i),m(j),s),H(m(i+1),m(j),s),u),lerp(H(m(i),m(j+1),s),H(m(i+1),m(j+1),s),u),w)};
    for(let y=0;y<n;y++)for(let x=0;x<n;x++)for(let c=0;c<2;c++){let f=4,k=.5,r=0,t=0;for(let o=0;o<4;o++){r+=k*vn(x/n*f,y/n*f,f,c*9+o);t+=k;f*=2;k*=.5}a[(y*n+x)*4+c]=clamp((r/t-.5)*1.7+.5)*255}
    const t=new T.DataTexture(a,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t})();
  const zon=new T.Vector2(.85,.3),G={uZon:{value:zon},uT:{value:0},uSlK:{value:1},uSlS:{value:0},uSlO:{value:0},uRes:{value:new T.Vector2(1,1)}};
  const sc=new T.Scene(),scA=new T.Scene(),cam=new T.PerspectiveCamera(30,1,1,900);R.setClearColor(0,0);
  /* lucht en wolken zijn zacht: die gaan in lagen op lagere resolutie, de laptop blijft op volle scherpte */
  const laag=()=>{const t=new T.WebGLRenderTarget(4,4,{depthBuffer:false,generateMipmaps:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter});t.texture.colorSpace=T.NoColorSpace;return t},LA=laag(),LB=laag(),vulvlak=(t,o,f)=>{const m=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:{t:{value:t.texture}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:f,depthTest:false,depthWrite:false,...o}));m.frustumCulled=false;sc.add(m);return m};
  const VA=vulvlak(LA,{},'varying vec2 v;uniform sampler2D t;void main(){vec3 c=texture2D(t,v).rgb;c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5)-.5)*.007;gl_FragColor=vec4(c,1.);}'),VB=vulvlak(LB,{transparent:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor},'varying vec2 v;uniform sampler2D t;void main(){gl_FragColor=texture2D(t,v);}');VA.renderOrder=-10;VB.renderOrder=10;

  /* achtergrond */
  const ul={...G,tZ:{value:zee},tM:{value:zeem},tR:{value:ruis},uPi:{value:.1},uYa:{value:0},uFo:{value:.6},uAsp:{value:1},uOff:{value:new T.Vector2()}};
  const bg=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:ul,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}',fragmentShader:LUCHT,depthTest:false,depthWrite:false}));bg.frustumCulled=false;bg.renderOrder=-10;scA.add(bg);

  /* omgeving voor weerspiegeling */
  const se=new T.Scene();se.add(new T.Mesh(new T.SphereGeometry(10,48,24),new T.ShaderMaterial({uniforms:{...G,tE:{value:env},tEm:{value:envm}},vertexShader:'varying vec3 r;void main(){r=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:OMG,side:T.BackSide,depthWrite:false})));
  const pm=new T.PMREMGenerator(R);sc.environment=pm.fromScene(se,.008,.1,50).texture;
  const key=new T.DirectionalLight(0xfff4e8,2.5);key.castShadow=true;key.shadow.mapSize.set(klein?1024:2048,klein?1024:2048);Object.assign(key.shadow.camera,{left:-27,right:27,top:27,bottom:-27,near:1,far:130});key.shadow.bias=-.0006;key.shadow.normalBias=.05;key.shadow.radius=5;sc.add(key,key.target);

  /* schermbeeld */
  const rs=new T.WebGLRenderTarget(klein?256:512,klein?160:320,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,depthBuffer:false}); // alleen voor de weerschijn op het toetsenbord
  const [balk,tekenBalk]=balkKaart(klein?1:2),tBalk=new T.CanvasTexture(balk);tBalk.anisotropy=glx8;tBalk.colorSpace=T.NoColorSpace;
  /* de motionsite speelt live, als vectorbeeld */
  const RT=window.maakRitme(window.gsap),rk=RT.kaart(klein?1.15:2),tL=new T.CanvasTexture(rk.doek);tL.anisotropy=glx8;tL.colorSpace=T.NoColorSpace;const v4s=(n,l)=>({value:Array.from({length:n},(_,i)=>new T.Vector4(...(l?l[i]:[0,0,1,1])))}),ur={tL:{value:tL},uRa:v4s(12,rk.uv),uRb:v4s(12,rk.lb),uRs:v4s(8),uRi:{value:new Float32Array(9)},uRu:{value:new Float32Array(14)},uRt:{value:new T.Vector4()},uRq:{value:new T.Vector4()},uRc:{value:new T.Vector4()}};let ritT=0;
  /* koptelefoon in een eigen 3D-beeld */
  const r3=new T.WebGLRenderTarget(klein?1000:1800,klein?590:1064,{type:T.HalfFloatType,samples:4,generateMipmaps:false,minFilter:T.LinearFilter}),s3d=new T.Scene(),c3=new T.PerspectiveCamera(26,1280/756,1,300);s3d.add(kop.groep);s3d.environment=studioLicht(T,R);{const l=new T.DirectionalLight(0xffffff,2);l.position.set(-14,24,20);l.castShadow=true;l.shadow.mapSize.set(klein?512:1024,klein?512:1024);Object.assign(l.shadow.camera,{left:-32,right:32,top:32,bottom:-32});l.shadow.bias=-.0008;l.shadow.normalBias=.05;s3d.add(l)}
  const hx=h=>new T.Vector3(...[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255)),BG={};for(const k in STILBG)BG[k]=STILBG[k].map(hx);kop.kleur('grafiet');
  /* voorbeeld van het formulier */
  const vb=tekenaar(dag.image,klein?1:1.6),tC=new T.CanvasTexture(vb.cC);tC.anisotropy=glx8;tC.colorSpace=T.NoColorSpace;const tN=new T.CanvasTexture(vb.cN);tN.anisotropy=glx8;tN.colorSpace=T.NoColorSpace;
  const us={...ur,tJ:{value:jh},tH:{value:hoog},tS:{value:r3.texture},tSa:{value:stilA},tC:{value:tC},tN:{value:tN},tBalk:{value:tBalk},uA:{value:0},uBk:{value:0},uMx:{value:0},uSc:{value:0},uHh:{value:.2},uBg:{value:BG.grafiet[0].clone()},uBw:{value:BG.grafiet[1].clone()},uIn:{value:BG.grafiet[2].clone()},uMu:{value:new T.Vector2(-1,0)}};
  const SG=SCHERM(RT.GLSL),zetHoog=(t,w,h)=>{us.tH.value=t;us.uHh.value=756/1280*w/h};zetHoog(hoog,hoog.image.width,hoog.image.height);
  const ss=new T.Scene();{const m=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:us,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:SG+'varying vec2 v;void main(){gl_FragColor=vec4(scherm(v,dFdx(v),dFdy(v)),1.);}',depthTest:false,depthWrite:false}));m.frustumCulled=false;ss.add(m)}const c0=new T.Camera();
  const lap=await nogEens(()=>maakLaptop(T,{bin:'img/laptop.json?v=1',ao,toetsen,scherm:rs.texture,bron:{u:us,glsl:SG}}));stap();sc.add(lap.groep);
  /* zachte schaduw op de wolken onder de laptop */
  const sch=new T.Mesh(new T.PlaneGeometry(76,52),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uO:{value:0}},vertexShader:'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;uniform float uO;void main(){float a=smoothstep(1.,.12,length(v));gl_FragColor=vec4(0.,0.,0.,a*a*uO);}'}));sch.rotation.x=-Math.PI/2+.12;sch.renderOrder=1;scA.add(sch);

  /* losse wolken: een vlucht waar je doorheen gaat */
  const KW=[s1,s2,s3,s5,s9,s14,v7,v3],MA=[[96,64],[96,64],[92,61],[98,65],[120,42],[120,42],[150,52],[130,87]],pl=new T.PlaneGeometry(1,1),PL=[];
  const DIEP=360,NP=klein?15:21;let zaad=11;const rnd=()=>(zaad=(zaad*16807)%2147483647)/2147483647;
  for(let i=0;i<NP;i++){const k=i%8,m=new T.Mesh(pl,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{...G,tK:{value:KW[k]},tR:{value:ruis},uO:{value:1},uB:{value:0},uF:{value:i%3===1?1:0},uS:{value:new T.Vector2(rnd(),rnd())}},vertexShader:'varying vec2 v;varying float vz;void main(){v=uv;vec4 p=modelViewMatrix*vec4(position,1.);vz=-p.z;gl_Position=projectionMatrix*p;}',fragmentShader:PLUIS}));
    const zij=i%2?1:-1,s=.55+rnd()*.75;m.scale.set(MA[k][0]*s,MA[k][1]*s,1);PL.push({m,z0:(i+.5)/NP*DIEP,kant:zij,xr:rnd(),yr:rnd(),s,k,dr:(rnd()-.5)*.8,ijl:k>5});scA.add(m)}

  /* ── regie: sleutelstanden langs de scroll ── */
  /* elk beeld tekent alles: dan is elk beeld even zwaar en loopt alles even vloeiend. Op de telefoon staat de scherpte daar vooraf op ingesteld */let ys=scrollY,yv=0,tel=0,alles=2;let W=1,H=1,Hv=()=>1,asp=1,smal=false,KF=[],SEC=[],vuil=true,mx=0,my=0,sx=0,sy=0,dr=0,vd=0,tm=0,intro=still?1:0,vlucht=0,vv=0,ly=scrollY,hel=0;
  const ZO=lap.K.scr,sch0=(a,rx,ry,rz)=>{const c=Math.cos(a),s=Math.sin(a);return new T.Vector3(0,ZO[3]*c+ZO[2]*s+lap.K.AZ,-ZO[3]*s+ZO[2]*c+lap.K.AY).applyEuler(new T.Euler(rx,ry,rz,'XYZ'))};
  function maat(){MT.meet();W=vlak.clientWidth;H=vlak.clientHeight;asp=W/H;smal=asp<.95;const P=Math.min(devicePixelRatio||1,klein?2.4:2,Math.sqrt((klein?2.1e6:7.4e6)/(W*H)))*dpr;R.setPixelRatio(P);R.setSize(W,H,false);cam.fov=smal?40:30;cam.aspect=asp;cam.updateProjectionMatrix();const lk=Math.min(P,klein?.95*Math.max(dpr,.75):1.15*Math.max(dpr,.75)),lw=Math.round(W*lk),lh=Math.round(H*lk);LA.setSize(lw,lh);LB.setSize(lw,lh);alles=2;G.uRes.value.set(lw,lh);ul.uAsp.value=asp;ul.uFo.value=smal?.80:Math.min(.60,2*Math.atan(.61/asp));meet()}
  let dpr=1;
  function meet(){KF=sleutels(W,H,ZO);SEC=KF.sec;vuil=true}
  const cur={x:0,y:0,z:-90,rx:.1,ry:Math.PI-.45,rz:0,l:18,p:.13,slS:0,slK:1};let eerste=true,wis=null,actief=0,nieuwT=0;
  const siteBij=y=>siteOp(KF,y);
  function frame(dt){
    /* gedempte veer op de scroll: de laptop komt rustig op gang en rustig tot stilstand */
    const ye=scrollY;if(still||eerste||Math.abs(ye-ys)>H*4){ys=ye;yv=0}else{const om=2/.11,q=om*dt,e=1/(1+q+.48*q*q+.235*q*q*q),af=ys-ye,t=(yv+om*af)*dt;yv=(yv-om*t)*e;ys=ye+(af+t)*e;if(Math.abs(ys-ye)<.05&&Math.abs(yv)<1){ys=ye;yv=0}}
    const y=ys;tel++;if(!still)tm+=dt;G.uT.value=tm;
    /* sleutelstand opzoeken */
    let i=0;while(i<KF.length-2&&y>=KF[i+1].y)i++;const a=KF[i],b=KF[i+1]||a,u=clamp((y-a.y)/Math.max(1,b.y-a.y)),e=glad(u),mix=(p,q)=>lerp(p,q,e);
    const z=mix(a.z,b.z),lk=mix(a.l,b.l),d={x:mix(a.s[0],b.s[0])*KF.w(z),y:mix(a.s[1],b.s[1])*KF.Z(z),z,rx:mix(a.r[0],b.r[0]),ry:mix(a.r[1],b.r[1]),rz:mix(a.r[2],b.r[2]),l:lk,p:mix(a.p,b.p),slS:mix(a.sl[1],b.sl[1])};
    const k=still?1:1-Math.exp(-dt*(intro<1?2.1:11));if(!still&&intro<1)intro=Math.min(1,intro+dt/3.2);
    if(eerste&&!still){cur.x=d.x*.6;cur.y=d.y-9;cur.z=d.z*1.25;cur.ry=d.ry+Math.PI*1.08;cur.slS=d.slS;cur.p=d.p}if(eerste&&still)Object.assign(cur,d);eerste=false;
    for(const q in d){cur[q]+=(d[q]-cur[q])*k;if(Math.abs(d[q]-cur[q])<2e-4)cur[q]=d[q]}const kant=(a.sl[1]*(1-e)>b.sl[1]*e?a.sl[0]:b.sl[0]);if(cur.slS<.12||eerste||tm<.2)cur.slK=kant;G.uSlK.value=cur.slK;G.uSlO.value=smal?1:0;G.uSlS.value=cur.slS*(cur.slK===kant?1:Math.max(0,1-Math.abs(d.slS-cur.slS)));
    const kp=1-Math.exp(-dt*4);sx+=(mx-sx)*kp;sy+=(my-sy)*kp;if(!pak){vd*=Math.exp(-dt*2.6);dr+=vd*dt;dr*=Math.exp(-dt*1.1)}
    /* laptop */
    /* de laptop zweeft niet meer uit zichzelf: elke kleine beweging laat fijne letters en knopjes op het scherm trillen */const zw=0,ad=lk>90?1:0,rx=cur.rx+sy*.05+zw*Math.sin(tm*.6)*.008,ry=cur.ry+sx*.13+dr+zw*Math.sin(tm*.43)*.016,rz=cur.rz+zw*Math.sin(tm*.5+1)*.006,ang=Math.max(0,cur.l)*Math.PI/180,mid=sch0(113*Math.PI/180,rx,ry,rz);
    lap.open(Math.max(0,cur.l));lap.groep.rotation.set(rx,ry,rz);lap.groep.position.set(cur.x-mid.x,cur.y-mid.y+zw*Math.sin(tm*.8)*.28,cur.z-mid.z);
    const zie=cur.y>-KF.Z(cur.z)*.92;lap.groep.visible=zie;key.position.set(cur.x+34,cur.y+44,cur.z+30);key.target.position.set(cur.x,cur.y-4,cur.z);
    hel+=((cur.l>42?1:0)-hel)*(still?1:1-Math.exp(-dt*5));lap.u.uHel.value=hel;
    sch.position.set(cur.x-1,cur.y-21-Math.max(0,cur.y)*.2,cur.z-4);sch.material.uniforms.uO.value=zie?.42*clamp((-cur.z-52)/16):0;sch.visible=zie;
    /* lucht */
    ul.uPi.value=cur.p+sy*-.012;ul.uYa.value=sx*.02+tm*.0009+cur.ry*.012;ul.uOff.value.set(sx*.004,vlucht*.00004);
    const zt=.5+.5*Math.sin(clamp(y/(KF.contact||1))*Math.PI*1.0-.2);zon.set(lerp(.98,.50,zt),lerp(.20,.62,zt));
    /* vlucht door de wolken */
    vv+=((still?0:(y-ly)*.10)-vv)*(1-Math.exp(-dt*6));ly=y;vlucht+=(still?0:dt*1.5)+Math.max(-9,Math.min(9,vv));const voorL=-cur.z;
    /* wolken hangen achter de laptop, of ervoor maar dan alleen onderlangs. Rond de diepte van de laptop zijn ze onzichtbaar: daar wisselen ze van laag */
    for(const p of PL){const q=((p.z0-vlucht)%DIEP+DIEP)%DIEP,zz=q+16,vh=KF.Z(zz),vw=vh*asp,h=p.m.scale.y,voor=zz<voorL;
      const yy=voor?-vh*((smal?.47:.44)+p.yr*.10)-h*.42:-vh*((p.ijl?.30:.24)+p.yr*.22)-h*.24-(cur.p-.12)*zz*.7,xx=p.kant*(p.xr*.62+.04)*vw+p.dr*tm*.3;
      p.m.position.set(xx,yy,-zz);const um=p.m.material.uniforms;um.uO.value=glad(clamp((Math.abs(zz-voorL)-7)/20))*clamp((zz-16)/12)*clamp((DIEP+10-zz)/70)*(p.ijl?.85:1);um.uB.value=clamp((50-zz)/40);p.zie=um.uO.value>.004;p.voor=voor}
    /* schermbeeld */
    if(zie&&hel>.01)scherm(y,dt);
    camLos();lap.voor(cam);if(window.__droog)return;
    {let vo=false;for(const p of PL)p.m.visible=p.zie&&!p.voor;bg.visible=true;sch.visible=zie;R.setRenderTarget(LA);R.render(scA,cam);
    for(const p of PL){p.m.visible=p.zie&&p.voor;vo=vo||p.m.visible}VB.visible=vo;if(vo){bg.visible=sch.visible=false;R.setRenderTarget(LB);R.render(scA,cam)}}
    /* schaduw alleen opnieuw als de laptop echt draait */
    const so=lap.groep.rotation,ds=Math.abs(so.x-sv[0])+Math.abs(so.y-sv[1])+Math.abs(cur.l-sv[2])*.02;if(zie&&ds>.00002){sv[0]=so.x;sv[1]=so.y;sv[2]=cur.l;R.shadowMap.needsUpdate=true}
    R.setRenderTarget(null);R.render(sc,cam);if(alles>0)alles--}
  let kopDt=0;const sv=[9,9,9];R.shadowMap.autoUpdate=false;
  function camLos(){cam.position.set(0,0,0);cam.updateMatrixWorld()}
  let vB=0;
  function scherm(y,dt){
    let s=siteBij(y);if(wis===null){actief=s;wis=1;us.uA.value=us.uBk.value=s}
    if(s!==us.uBk.value){if(wis<1)us.uA.value=us.uBk.value;us.uBk.value=s;wis=0}
    const rug=Math.cos(cur.ry)<.1;if(wis<1){wis=still||rug?1:Math.min(1,wis+dt/.85);if(wis>=1)us.uA.value=us.uBk.value}us.uMx.value=wis<1?Math.max(.0001,glad(wis)):0;const nu=us.uBk.value;
    const q=j=>clamp((y-SEC[j][0])/Math.max(1,SEC[j][1]));let mu=[-1,0];
    if(nu===1||us.uA.value===1){const p=q(0);us.uSc.value+=(scrolHoog(p)-us.uSc.value)*(still?1:1-Math.exp(-dt*9));mu=muisBij(1,p)}
    if(nu===2||us.uA.value===2){if(!still)ritT+=dt;RT.zet(still?1.45:ritT);RT.vul(us)}
    if((nu===3||nu===5||us.uA.value===3)){kopDt=dt;const c=nu===5,p=c?0:q(2),r=clamp((p-.36)/.48),o=still?0:clamp(r/.40)*(1-glad(clamp((r-.58)/.30))),kl=c?'grafiet':stilKleur(p);kop.kleur(kl);kop.tik(still?9:kopDt);const m=still?1:1-Math.exp(-kopDt*6);us.uBg.value.lerp(BG[kl][0],m);us.uBw.value.lerp(BG[kl][1],m);us.uIn.value.lerp(BG[kl][2],m);
      kop.open(o);kop.groep.rotation.set(.06,-.62+zw3()*.20*(1-o)+r*(1.05+.35*r)+dr*.5,0);kop.groep.position.set(0,.2-o*1.2,0);c3.position.set(0,2+o*3,55+o*33);c3.lookAt(0,.2+o*2.2,0);const oc=R.getClearColor(new T.Color()),oa=R.getClearAlpha();R.setClearColor(0,0);R.shadowMap.needsUpdate=true;R.setRenderTarget(r3);R.clear();R.render(s3d,c3);R.setClearColor(oc,oa)}
    if(nu===3)mu=muisBij(3,q(2));
    if(nu===4||nu===5){const w=vb.teken(tm);if(w==='C')tC.needsUpdate=true;if(w==='N')tN.needsUpdate=true;voorbeeldVers=false}
    us.uMu.value.set(...(still||wis<1?[-1,0]:mu));R.setRenderTarget(rs);R.render(ss,c0);R.setRenderTarget(null)}
  const zw3=()=>0;
  /* invoer */
  let pak=false,lx=0,px0=0,py0=0,wacht=false;
  addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){mx=e.clientX/W*2-1;my=e.clientY/H*2-1}if(wacht){const ax=Math.abs(e.clientX-px0),ay=Math.abs(e.clientY-py0);if(ay>9&&ay>ax){wacht=false}else if(ax>12&&ax>ay*1.6){wacht=false;pak=true;lx=e.clientX}}if(pak){const d=(e.clientX-lx)/W*5;lx=e.clientX;dr+=d;vd=lerp(vd,d*36,.4)}},{passive:true});
  addEventListener('pointerdown',e=>{if(e.target.closest('a,button,input,label,textarea,#form,footer,.stap,dialog')||!e.target.closest('#top,.dienst'))return;px0=e.clientX;py0=e.clientY;lx=px0;if(e.pointerType==='mouse')pak=true;else wacht=true},{passive:true});
  addEventListener('pointerup',()=>pak=wacht=false,{passive:true});addEventListener('pointercancel',()=>{pak=wacht=false},{passive:true});
  let last=0,vy=-1;let k0=0,gd=.0167,rustT=0,tik2=false;const ysNu=()=>ys;const TR=[1,.85,.72,.6,.5],meetTempo=tempo(4,k=>{const q=Math.min(4,k0+k);dpr=TR[q];maat()});
  let traag=0,telt=0;function lus(now){if(opFilm){R.dispose();return}requestAnimationFrame(lus);if(window.__film)return;const raw=(now-last)/1000;if(dlg.open||document.hidden){last=now;return}
    /* helemaal achter het formulier: niets te tekenen, dan typt en scrolt de telefoon lichter */if(plek&&scrollY>plek.f+2&&!opFilm){last=now;return}last=now;if(++telt>8&&raw<2&&!opFilm){traag=raw>.14&&!window.__traag?traag+1:Math.max(0,traag-2);if(traag>14)naarFilm()}/* gelijkmatige tijdstap: kleine schommelingen van de browser zie je dan niet terug */gd+=(Math.min(.05,raw)-gd)*.25;let dt=gd;/* sta je stil, dan is de helft van de beelden genoeg: dat houdt de telefoon koel en dus snel */if(klein&&!still&&scrollY===vy&&!pak&&!vuil&&Math.abs(ysNu()-scrollY)<.5&&intro>=1&&wis>=1&&us.uBk.value!==2){rustT+=gd;if(rustT>.6&&(tik2=!tik2))return;if(rustT>.6)dt=gd*2}else rustT=0;if(still&&scrollY===vy&&!vuil&&!pak&&Math.abs(dr)<.002)return;
    /* van scherpte wisselen vóór het tekenen: daarna zou het beeld één tel leeg zijn */if(!still&&tm>3&&!rustT)meetTempo(raw);
    vy=scrollY;vuil=false;frame(dt);}
  let rw=innerWidth,rh=innerHeight;addEventListener('resize',()=>{if(innerWidth!==rw||Math.abs(innerHeight-rh)>150||innerWidth>900){rw=innerWidth;rh=innerHeight;maat();vuil=true}});
  document.fonts?.ready.then(()=>{tekenBalk();tBalk.needsUpdate=true;voorbeeldVers=true;meet()});document.fonts?.load('800 40px Anybody').then(()=>voorbeeldVers=true);
  maat();
  /* klaarzetten in kleine stukjes: plaatjes één voor één naar de grafische chip en alle materialen vooraf, terwijl de pagina gewoon blijft scrollen */
  const adem=()=>new Promise(requestAnimationFrame);for(const t of[...KW,zee,zeem,ruis,ao,toetsen,jh,hoog,stilA,tBalk,tL,tC,tN]){R.initTexture(t);await adem();if(opFilm)return null}
  for(const[t,s,c] of[[LA,scA,cam],[r3,s3d,c3],[rs,ss,c0],[null,sc,cam]]){R.setRenderTarget(t);const w=R.compileAsync(s,c);R.setRenderTarget(null);await w;await adem();if(opFilm)return null}
  {/* even meten: te traag, dan meteen lichter beginnen */const g=R.getContext(),b=new Uint8Array(4),meting=()=>{let m=1e9;for(let i=0;i<3;i++){const t=performance.now();frame(.001);g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,b);m=Math.min(m,performance.now()-t)}return m};if(!window.__film){let m=meting();if(m>170&&!still&&!window.__traag){R.dispose();return null}if(m>(klein?13:20)){k0=m>(klein?30:45)?2:1;dpr=TR[k0];maat();frame(.001)}}else frame(.001);eerste=true}
  /* alles alvast naar de grafische chip, zodat het scrollen niet hapert als een nieuw onderdeel in beeld komt */
  {const c=R.getClearColor(new T.Color()),a=R.getClearAlpha();kop.tik(9);c3.position.set(0,2,55);c3.lookAt(0,.4,0);R.setClearColor(0,0);R.shadowMap.needsUpdate=true;R.setRenderTarget(r3);R.clear();R.render(s3d,c3);R.setRenderTarget(null);R.setClearColor(c,a);R.shadowMap.needsUpdate=true}
  /* weggaan: het 3D-geheugen meteen teruggeven, anders houdt een telefoon het vast en lukt 3D op de volgende pagina niet. Kom je terug, dan laadt de pagina opnieuw */
  addEventListener('pagehide',()=>{R.dispose();R.forceContextLoss()},{once:true});addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
  cv.classList.add('aan');root.classList.add('leeft');requestAnimationFrame(t=>{last=t;lus(t)});
  /* daarna de scherpe versie van Hoogland, in stroken zodat er niets hapert */
  (async()=>{try{const b=await(await nogEens(()=>fetch(`img/scherm/hoogland${kl}${EN?'-en':''}.webp`).then(q=>q.ok?q:Promise.reject(q.status)))).blob(),im=await createImageBitmap(b,{colorSpaceConversion:'none'}),w=im.width,h=im.height;if(h>maxT||R.capabilities.isWebGL2===false)return;const gl=R.getContext(),t=new T.DataTexture(null,w,h,T.RGBAFormat,T.UnsignedByteType);Object.assign(t,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,anisotropy:glx8,colorSpace:T.NoColorSpace,flipY:false});t.needsUpdate=true;R.initTexture(t);const g=R.properties.get(t).__webglTexture,st=klein?384:512;
    for(let y=0;y<h;y+=st){const n=Math.min(st,h-y),d=await createImageBitmap(im,0,y,w,n);await new Promise(requestAnimationFrame);if(opFilm)return;R.state.bindTexture(gl.TEXTURE_2D,g);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);gl.texSubImage2D(gl.TEXTURE_2D,0,0,y,gl.RGBA,gl.UNSIGNED_BYTE,d);d.close()}
    im.close();await new Promise(requestAnimationFrame);R.state.bindTexture(gl.TEXTURE_2D,g);gl.generateMipmap(gl.TEXTURE_2D);zetHoog(t,w,h);vuil=true;hoog.dispose()}catch(e){console.warn('scherpe versie niet geladen',e)}})();
  return{frame,meet,wek(){vuil=true;eerste=still},kop,s3d,c3,r3,ss,rs,T,R,sc,scA,cam,lap,cur,bg,sch,PL,ul,G,us,VA,VB,K:()=>KF,zetHoog}
}

/* ───── Werkwijze: panelen vliegen je uit de wolken tegemoet ───── */
const stappen=$$('.stap'),mist=$$('.mist'),diensten=$$('.dienst').map(d=>({d,tk:d.querySelector('.tk'),kn:d.querySelector('.in')})),logo=$('.logo'),top_=$('#top');let tp=-1;
/* plekken op de pagina worden één keer gemeten; tijdens het scrollen hoeft de browser dan niets uit te rekenen */
let plek=null;const meetPlek=()=>{MT.meet();const y=scrollY,t=e=>e.getBoundingClientRect().top+y,w=$('#werkwijze');const fr=$('#form').getBoundingClientRect();plek={w:t(w),wh:w.offsetHeight,c:t($('#contact')),a:t($('#aanpak')),ah:$('#aanpak').offsetHeight,f:fr.width>innerWidth-4?fr.top+y:1e9,d:diensten.map(q=>[t(q.d),q.d.offsetHeight])}};
const zetStijl=(e,k,v)=>{const m=e._s||(e._s={});if(m[k]!==v){m[k]=v;k[0]==='-'?e.style.setProperty(k,v):e.style[k]=v}};
function tunnel(dt){if(still)return;if(!plek)meetPlek();const H=MT.s,st=plek.w-scrollY;if(st>H*1.2||st+plek.wh-H<=0){if(tunnel.aan!==0){tunnel.aan=0;tp=-1;stappen.forEach(e=>zetStijl(e,'visibility','hidden'))}return}tunnel.aan=1;/* het laatste paneel vervaagt voordat het formulier komt */const slot=clamp((st+plek.wh-H)/(H*.30));const d=st>0?-.12-st/H*.62:clamp(-st/(plek.wh-H))*4.05-.12;tp=tp===-1?d:tp+(d-tp)*(1-Math.exp(-dt*9));if(Math.abs(d-tp)<.0006)tp=d;
  stappen.forEach((e,i)=>{const l=tp-i,laatste=i===3;/* 0..1: binnenkomen, vasthouden, voorbijvliegen */
    if(l<-.42||(l>1.12&&!laatste)||(laatste&&slot<.01)){zetStijl(e,'visibility','hidden');return}zetStijl(e,'visibility','visible');const in_=clamp((l+.42)/.52),ei=1-(1-in_)**3,uit=laatste?0:clamp((l-.80)/.32),eu=uit*uit;
    const z=lerp(-3400,0,ei)+eu*520,y=lerp(220,0,ei)-eu*H*1.12,rx=lerp(16,0,ei)+eu*34,ry=(1-ei)*(i%2?-26:26)+px*3;
    zetStijl(e,'transform',`translate3d(0,${y.toFixed(2)}px,${z.toFixed(2)}px) rotateX(${(rx-py*2).toFixed(3)}deg) rotateY(${ry.toFixed(3)}deg)`);zetStijl(e,'opacity',(clamp(in_*3)*(laatste?slot:1)).toFixed(3));zetStijl(mist[i],'opacity',(clamp(1-ei*1.15)*.95).toFixed(2));zetStijl(e,'--p',clamp((l+.08)/.66).toFixed(4));zetStijl(e,'zIndex',10-i)})}
let px=0,py=0;addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){px=e.clientX/innerWidth*2-1;py=e.clientY/innerHeight*2-1}},{passive:true});

/* ───── Tekst die meebeweegt, in dezelfde tel als de laptop ───── */
let ty=-1;const zin=$('#zin'),woorden=[...zin.children];
function teksten(){if(!plek)meetPlek();const H=MT.s,y=scrollY,stil=still;ty=y;
  diensten.forEach(({tk,kn},i)=>{if(stil){zetStijl(tk,'opacity','');zetStijl(tk,'visibility','');zetStijl(kn,'opacity','0');zetStijl(kn,'visibility','hidden');return}const [t,h]=plek.d[i],r=t-y;if(r>H*1.5||r<-h){for(const e of[tk,kn]){zetStijl(e,'opacity','0');zetStijl(e,'visibility','hidden')}return}const p=-r/Math.max(1,h-H),o=(1-clamp((p-.19)/.09))*(1-clamp((r/H-.10)/.34)),b=clamp((p-.36)/.05)*(1-clamp((p-.87)/.04));zetStijl(tk,'opacity',o.toFixed(3));zetStijl(tk,'visibility',o<.02?'hidden':'visible');zetStijl(kn,'opacity',b.toFixed(3));zetStijl(kn,'visibility',b<.02?'hidden':'visible')});
  if(!still){const o=1-clamp((y/H-.16)/.34);zetStijl(top_,'opacity',o.toFixed(3));zetStijl(top_,'visibility',o<.02?'hidden':'visible')}else{zetStijl(top_,'opacity','');zetStijl(top_,'visibility','')}
  /* de zin: woord voor woord komt er licht op */
  if(!stil&&!(y>plek.a-H&&y<plek.a+plek.ah))zetStijl(zin,'visibility','hidden');else if(!stil){zetStijl(zin,'visibility','visible');const p=clamp((y-plek.a+H*.12)/(plek.ah-H*1.13)),n=woorden.length;woorden.forEach((e,i)=>zetStijl(e,'opacity',(.10+.90*clamp(p*(n+4)-i)/1).toFixed(2)));const w=clamp((plek.a+plek.ah-y-H*.62)/(H*.42));zetStijl(zin,'opacity',(w*(1-clamp((plek.a-y)/(H*.45)))).toFixed(3))}else if(stil){woorden.forEach(e=>zetStijl(e,'opacity','1'));zetStijl(zin,'opacity','1');zetStijl(zin,'visibility','visible')}
  const w=plek.c-y<70&&innerWidth>760;zetStijl(logo,'opacity',w?'0':'');zetStijl(logo,'visibility',w?'hidden':'')}
let tl=0;const klok=now=>{requestAnimationFrame(klok);if(window.__film)return;tunnel(Math.min(.05,(now-tl)/1000||.016));tl=now;if(scrollY!==ty){teksten();FOTO.tik(scrollY)}};requestAnimationFrame(klok);
let pw=innerWidth,ph=innerHeight;addEventListener('resize',()=>{if(innerWidth!==pw||Math.abs(innerHeight-ph)>150||innerWidth>900){pw=innerWidth;ph=innerHeight;meetPlek();ty=-1}});addEventListener('load',()=>{meetPlek();ty=-1});document.fonts?.ready.then(()=>{meetPlek();ty=-1});
/* plaatjes verderop alvast uitpakken, dan hapert het scrollen daar niet */
addEventListener('load',()=>setTimeout(()=>$$('.stap img').forEach((i,k)=>setTimeout(()=>{i.loading='eager';i.decode?.().catch(()=>{})},k*350)),2500));
function regie(){root.classList.toggle('still',still);root.classList.toggle('vastlaag',!still);$('#aan').hidden=!still;$('#rust').textContent=still?vt('Zet beweging aan'):vt('Zet beweging uit');$('#rust').setAttribute('aria-pressed',still);meetPlek();ty=-1;teksten();W3?.meet();W3?.wek()}
$('#rust').onclick=$('#aan').onclick=()=>{still=!still;jhBewaar('blijvend','jh-still',still?'1':'0');regie()};mq.addEventListener?.('change',()=>{if(store.get('jh-still')===null){still=mq.matches;regie()}});
regie();
/* ───── Foto's: staan er meteen, en blijven staan op toestellen zonder grafische chip. Ze lopen net zo mee met je scroll ───── */
const FOTO=(()=>{const vak=$('#fotos'),staand=()=>innerWidth/innerHeight<.95,L=[$('#lucht img')];let vol=false,K=[];
  const haal=()=>{if(vol)return;vol=true;for(let i=1;i<8;i++){const m=new Image();m.alt='';m.decoding='async';m.src=`img/pro/${i}${staand()?'-tel':''}.webp?v=2`;vak.append(m);L[i]=m}ty=-1};
  const meet=()=>{const H=MT.s,d=plek.d;K=[[0,0]];d.forEach(([t,h],i)=>{const l=h-H;K.push([t+l*.12,1+i*2],[t+l*.42,2+i*2],[t+l*.88,2+i*2])});K.push([plek.a+H*.2,7],[plek.c-H*.9,7],[plek.c-H*.1,0],[1e9,0])};
  return{haal,tik(y){if(!vol||W3)return;meet();let i=0;while(i<K.length-2&&y>=K[i+1][0])i++;const[a,p]=K[i],[b,q]=K[i+1],u=still?(y-a>b-y?1:0):glad(clamp(((y-a)/Math.max(1,b-a)-.25)/.5));
    L.forEach((m,j)=>{const o=j===p?1:j===q?u:0;zetStijl(m,'opacity',o.toFixed(3));zetStijl(m,'visibility',o<.01?'hidden':'visible');zetStijl(m,'zIndex',j===q&&p!==q?'2':'1');zetStijl(m,'scale',still||p===q?'1':(j===p?1+.10*u:j===q?1.05-.05*u:1).toFixed(4))})}}})();
const klaar=w=>{W3=window.__jh=w;w.meet();teksten()};let opFilm=false;
function naarFilm(){if(opFilm)return;opFilm=true;W3=window.__jh=null;$('#beeld').classList.remove('aan');root.classList.remove('leeft');root.classList.add('foto');FOTO.haal();ty=-1}
/* is er een echte grafische chip? Zo niet, dan zijn de foto's mooier en veel lichter */
const chip=()=>{try{const g=document.createElement('canvas').getContext('webgl2');if(!g)return false;const e=g.getExtension('WEBGL_debug_renderer_info'),n=e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):'';g.getExtension('WEBGL_lose_context')?.loseContext();return!/swiftshader|llvmpipe|software|basic render/i.test(n)}catch{return false}};
const wacht=u=>new Promise((ok,nee)=>{const e=document.createElement('script');e.src=u;e.onload=ok;e.onerror=nee;document.head.append(e)});
async function start(){const q=new URLSearchParams(location.search);if(q.has('foto')||!(q.has('3d')||chip()))return naarFilm();
  try{const [T]=await Promise.all([import('./lib/three.js?v=160'),...['lib/gsap.js','laptop.js?v=5','kop3d.js?v=1','ritme-beeld.js?v=5'].map(u=>nogEens(()=>wacht(u)))]);window.THREE=T;const w=await maakWereld();if(opFilm)return;w?klaar(w):naarFilm()}catch(e){console.error(e);naarFilm()}}
/* eerst de pagina zelf, daarna pas het zware werk */
const straks=()=>(window.requestIdleCallback||(f=>setTimeout(f,60)))(start,{timeout:900});document.readyState==='complete'?straks():addEventListener('load',straks);
window.__tunnel=tunnel;
}

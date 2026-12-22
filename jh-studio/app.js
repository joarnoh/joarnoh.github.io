{
/* ───── Instelling: vul hier je eigen e-mailadres in ───── */
const EMAIL='joarnoh@gmail.com';   // bijvoorbeeld 'hallo@jouwdomein.nl'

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
$('#stuur').textContent=EMAIL?'Mail je aanvraag':'Kopieer je aanvraag';
if(EMAIL){const a=document.createElement('a');a.href='mailto:'+EMAIL;a.textContent=EMAIL;$('#adres').replaceChildren('Liever direct mailen? ',a)}
$('#form').addEventListener('submit',async e=>{e.preventDefault();const n=F.naam.value.trim(),m=F.mail.value.trim();
  fout('naam',n?'':'Vul je naam of merk in.');fout('mail',m&&F.mail.validity.valid?'':m?'Dit adres klopt nog niet. Kijk of er een @ in staat.':'Vul je e-mailadres in, dan kunnen we antwoorden.');
  const eerste=['naam','mail'].find(k=>F[k].getAttribute('aria-invalid')==='true');if(eerste){F[eerste].focus();return}
  const t=`Hoi JH Studio,\n\nIk ben ${n} en ik zoek hulp met: ${gekozen().join(', ')||'nog geen idee'}.\n${F.idee.value.trim()?'Mijn idee: '+F.idee.value.trim()+'\n':''}Beginnen: ${$('input[name=tijd]:checked').value}.\nMijn e-mailadres: ${m}`;
  if(EMAIL){ /* opent het mailprogramma en kopieert de tekst, voor als dat niet lukt */
    const kopie=(async()=>{try{await navigator.clipboard.writeText(t);return true}catch{return false}})(),a=document.createElement('a');a.href=`mailto:${EMAIL}?subject=${encodeURIComponent('Nieuw project van '+n)}&body=${encodeURIComponent(t)}`;document.body.append(a);a.click();a.remove();
    $('#klaar').textContent=await kopie?`Je mailprogramma opent met je aanvraag. Gebeurt er niets? De tekst is gekopieerd, plak hem in een mail aan ${EMAIL}.`:`Je mailprogramma opent met je aanvraag. Gebeurt er niets? Mail dan naar ${EMAIL}.`;return}
  try{await navigator.clipboard.writeText(t);$('#klaar').textContent='Gekopieerd. Je kunt je aanvraag nu plakken en sturen.'}catch{$('#klaar').textContent='Kopiëren lukte niet. Probeer het nog een keer.'}});
const hot=window.claude?.hot,terug=d=>{const j=d?.jh;if(j){for(const k in F)F[k].value=j[k]||'';$$('input[name=wat]').forEach(e=>e.checked=j.wat.includes(e.value));const r=$('#'+j.tijd);if(r)r.checked=true;toon=j.toon||'Website';voorbeeldVers=true}};
hot?.snapshot?.(()=>({jh:{naam:F.naam.value,mail:F.mail.value,idee:F.idee.value,wat:gekozen(),tijd:$('input[name=tijd]:checked').id,toon}}));
hot?.ready?hot.ready(terug):terug(hot?.data);

/* ───── Voorbeeldsites op volledig scherm ───── */
const NAAM={hoogland:'Hoogland, voorbeeld van webdesign',ritme:'Ritme, voorbeeld van motion design',stil:'Stil, voorbeeld van 3D design'},dlg=$('#kijk');
$$('[data-open]').forEach(b=>b.onclick=()=>{const n=b.dataset.open,f=document.createElement('iframe');f.src=`voorbeelden/${n}.html`;f.title=NAAM[n];$('#kt').textContent=NAAM[n];$('#kijk .vak').replaceChildren(f);dlg.classList.remove('tl');$('#maat').textContent='Bekijk als telefoon';dlg.showModal();root.style.overflow='hidden'});
$('#dicht').onclick=()=>dlg.close();dlg.addEventListener('close',()=>{$('#kijk .vak').replaceChildren();root.style.overflow=''});
$('#maat').onclick=()=>{const t=dlg.classList.toggle('tl');$('#maat').textContent=t?'Bekijk als computer':'Bekijk als telefoon'};

/* ───── Kleine onderdelen ───── */
$('#zin').innerHTML=$('#zin').textContent.split(' ').map(w=>`<span>${w}</span>`).join(' ');
$('#code').innerHTML=['<u>// de zon volgt je scroll</u>','<i>const</i> zon = <em>maakLicht</em>()','<i>const</i> hut = <em>laad</em>(<em>\'hut.glb\'</em>)','','<em>bijScroll</em>(plek => {','  zon.hoogte = plek * <em>42</em>','  hut.<em>draai</em>(plek)','})','','<em>test</em>(<em>\'telefoon\'</em>)','<em>test</em>(<em>\'computer\'</em>)','<u>// klaar om live te gaan</u>'].map((r,i)=>`<span style="--i:${i}">${r||' '}</span>`).join('');
$('#zet').onclick=e=>{const b=$('#zet'),a=b.getAttribute('aria-checked')!=='true';b.setAttribute('aria-checked',a);b.closest('.stap').style.setProperty('--gr',a?0:1)};

/* ───── Wolken en lucht ───── */
const GEM=`precision highp float;uniform vec2 uZon;uniform float uT,uSlK,uSlS,uSlO;uniform vec2 uRes;
vec3 toon(vec3 c){c=max(c,0.);c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}
vec3 hemel(float e){vec3 h=vec3(.40,.70,1.02),m=vec3(.055,.235,.93),t=vec3(.010,.083,.36);return mix(mix(h,m,smoothstep(-.02,.17,e)),t,smoothstep(.06,.58,e));}
vec3 wolkKleur(vec3 s){s*=s;return (s.r*uZon.x+s.g*uZon.y)*2.75*vec3(1.05,1.05,1.)*vec3(1.,.972,.93)+s.b*vec3(.17,.37,.80)*1.22;}
/* rustige schaduw achter tekst */
vec3 sluier(vec3 c,vec2 p){float x=uSlK>0.?p.x:1.-p.x;float a=uSlO>.5?smoothstep(.40,.72,p.y):smoothstep(.66,.12,x);a*=uSlS;return mix(c,c*vec3(.16,.34,.66)+vec3(.0,.025,.10),a);}
`;
const LUCHT=GEM+`varying vec2 v;uniform sampler2D tZ,tM,tR;uniform float uPi,uYa,uFo,uAsp;uniform vec2 uOff;
void main(){vec2 q=(v*2.-1.)*tan(uFo*.5)*vec2(uAsp,1.);vec3 d=normalize(vec3(q,-1.));float c=cos(uPi),s=sin(uPi);d=vec3(d.x,d.y*c-d.z*s,d.y*s+d.z*c);float cy=cos(uYa),sy=sin(uYa);d=vec3(d.x*cy-d.z*sy,d.y,d.x*sy+d.z*cy);
  float e=asin(clamp(d.y,-1.,1.));vec3 col=hemel(e);col+=vec3(1.,.93,.82)*.16*pow(max(0.,dot(d,normalize(vec3(.80,.42,-.42)))),7.);
  float w=dot(d,vec3(0.,-.10453,-.99452));vec2 p=vec2(d.x,dot(d,vec3(0.,.99452,-.10453)))/w;vec2 u=.5+.5*p/(.24008*vec2(2.6667,1.));
  if(w>0.&&u.y<1.){u.x=1.-abs(1.-mod(u.x+2.,2.));u.y=max(u.y,.003);
    float k=exp(-texture2D(tM,u).g*3.4);vec2 r=texture2D(tR,u*vec2(5.,2.)+vec2(uT*.004,uT*.002)).rg-.5;vec2 r2=texture2D(tR,u*vec2(13.,5.)-vec2(uT*.006,0.)).rg-.5;
    vec2 u2=clamp(u+uOff*(.15+k)+(r*.0042+r2*.0016)*(.35+k),vec2(.001,.003),vec2(.999,.9985));
    vec3 m=texture2D(tM,u2).rgb;float a=max(smoothstep(.03,.97,m.r),smoothstep(-.035,-.075,e))*smoothstep(1.,.985,u.y);vec3 wk=wolkKleur(texture2D(tZ,u2).rgb);wk=mix(wk,vec3(.60,.80,1.02),(1.-exp(-m.g*m.g*1.1))*.62);col=mix(col,wk,a);}
  col=toon(sluier(col,v)*.95);col+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5)-.5)*.008;gl_FragColor=vec4(col,1.);}`;
const PLUIS=GEM+`varying vec2 v;varying float vz;uniform sampler2D tK,tR;uniform float uO,uB,uF;uniform vec2 uS;
void main(){vec2 u=v;if(uF>.5)u.x=1.-u.x;vec2 r=texture2D(tR,u*vec2(1.3,.9)+uS+uT*.006).rg-.5;u+=r*.022;float bias=uB*4.2;vec4 t=texture2D(tK,u,bias);if(t.a*uO<.004)discard;
  vec3 c=wolkKleur(t.rgb);if(uF>.5)c=wolkKleur(vec3(t.g,t.r,t.b));float ver=smoothstep(60.,340.,vz);c=mix(c,vec3(.50,.76,1.05),ver*.42);c=sluier(c,gl_FragCoord.xy/uRes);gl_FragColor=vec4(toon(c*.95),smoothstep(0.,1.,t.a)*uO);}`;
const OMG=GEM+`varying vec3 r;uniform sampler2D tE,tEm;void main(){vec3 d=normalize(r);float e=asin(clamp(d.y,-1.,1.));vec2 u=vec2(fract(atan(d.x,-d.z)/6.28318+.5),e/3.14159+.5);vec3 c=hemel(e)*1.05;float a=texture2D(tEm,u).r;c=mix(c,wolkKleur(texture2D(tE,u).rgb)*1.05,smoothstep(.02,.98,a));
  c+=vec3(7.,6.7,6.2)*smoothstep(.90,.985,dot(d,normalize(vec3(-.62,.70,.34))));c+=vec3(10.,9.3,8.2)*smoothstep(.93,.99,dot(d,normalize(vec3(.86,.46,.26))));float az=atan(d.x,d.z);c*=mix(1.,mix(.42,1.7,smoothstep(-.14,.40,d.y+.16*d.x)),smoothstep(-.1,.6,d.z));c+=vec3(3.6,3.6,3.7)*smoothstep(.20,.05,abs(az-.52))*smoothstep(-.35,.1,d.y)*smoothstep(.95,.6,d.y);c+=vec3(2.6,2.7,2.9)*smoothstep(.16,.05,abs(az+.70))*smoothstep(-.3,.1,d.y)*smoothstep(.9,.5,d.y);gl_FragColor=vec4(c,1.);}`;
/* samenstelling van het laptopscherm */
const SCHERM=`precision highp float;varying vec2 v;uniform sampler2D tJ,tH,tV,tS,tSa,tSv,tC,tBalk,tN;uniform float uA,uBk,uMx,uSc,uHh,uT,uKl,uZw;uniform vec3 uBg,uBw;uniform vec2 uMu;
vec3 aces(vec3 c){c=max(c,0.);c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return clamp(c,0.,1.);}
vec3 site(float k,vec2 p){ // p.y=0 onder
  if(k<.5)return texture2D(tJ,p).rgb;
  if(k<1.5){float h=uHh;vec2 q=vec2(p.x,1.-((1.-p.y)*h+uSc*(1.-h)));return texture2D(tH,q).rgb;}
  if(k<2.5)return texture2D(tV,p).rgb;
  if(k<3.5||k>4.5){vec3 c=uBg;float w=k>4.5?texture2D(tN,p).r:texture2D(tSa,p).r;c=mix(c,uBw,w);vec4 m=texture2D(tS,p);vec3 l=aces(m.rgb/max(m.a,.001));l=mix(l*12.92,1.055*pow(l,vec3(1./2.4))-.055,step(.0031308,l));c=mix(c,l,m.a);if(k<3.5){vec4 o=texture2D(tSv,p);c=mix(c,o.rgb,o.a);}return c;}
  return texture2D(tC,p).rgb;}
void main(){float bh=.055;vec3 c;float m=uMx;
  if(v.y>1.-bh){float r=(1.-v.y)/bh;float ra=(uA+r)/6.,rb=(uBk+r)/6.;c=mix(texture2D(tBalk,vec2(v.x,1.-ra)).rgb,texture2D(tBalk,vec2(v.x,1.-rb)).rgb,smoothstep(.4,.6,m));if(m>.0&&m<1.&&r>.94)c=mix(c,vec3(1.),step(v.x,m)*.9);}
  else{vec2 p=vec2(v.x,v.y/(1.-bh));float g=1.-m;g=g*g*g;if(p.y<1.-g||m<=0.){c=m<=0.?site(uA,p):site(uBk,vec2(p.x,p.y+g));}else c=site(uA,vec2(p.x,p.y-(1.-g)*.25))*(1.-.45*m);if(m<=0.)c=site(uA,p);
    /* muispijl */
    if(uMu.x>-.5){vec2 a=(p-uMu)*vec2(1280.,756.);a.y=-a.y;float w=1.7;a/=w;float in_=step(0.,a.x)*step(a.x,a.y*.98)*step(a.y+a.x*.42,17.5);vec2 b=a-vec2(-1.1,-2.);float ui=step(0.,b.x)*step(b.x,b.y*.98+.4)*step(b.y+b.x*.40,21.2);c=mix(c,vec3(1.),ui);c=mix(c,vec3(.05),in_);}}
  gl_FragColor=vec4(c,1.);}`;

/* ───── Gedeeld door de 3D-versie en de filmversie ───── */
if(!CanvasRenderingContext2D.prototype.roundRect)CanvasRenderingContext2D.prototype.roundRect=function(x,y,w,h,r){this.moveTo(x+r,y);this.arcTo(x+w,y,x+w,y+h,r);this.arcTo(x+w,y+h,x,y+h,r);this.arcTo(x,y+h,x,y,r);this.arcTo(x,y,x+w,y,r);this.closePath()};
const nogEens=async(f,n=3)=>{for(let i=1;;i++)try{return await f()}catch(e){if(i>=n)throw e;await new Promise(o=>setTimeout(o,500*i))}};
/* sleutelstanden van de laptop langs de scroll; f is het bijbehorende filmbeeld */
function sleutels(W,H,scr){const asp=W/H,smal=asp<.95,fov=smal?40:30,y0=scrollY,top=e=>e.getBoundingClientRect().top+y0,Z=z=>2*Math.abs(z)*Math.tan(fov*Math.PI/360),w=z=>Z(z)*asp;
  /* s: midden van het scherm als deel van het beeld (x,y), z, draaiing, klep, sluier, luchtstand */
  const A_=k=>smal?{s:[0,-.115],z:-34/(.728*asp*.86),r:[.17,k*-.40,0],l:113,sl:[1,.62,1],p:.17}:{s:[k*.225,.055],z:-Math.max(84,54/asp*1.55),r:[.15,k*-.44,k*.012],l:113,sl:[k,.86,0],p:.115};
  const B_=()=>{const z=smal?-33.2/(.728*asp):-Math.max(19.9/.74/.5359,31.8/.9/(.5359*asp));return{s:[0,smal?.04:.03],z,r:[.335,0,0],l:113,sl:[1,smal?0:.0,0],p:.10}};
  /* staand scherm: laptop altijd onder de tekst */
  const onder=(e,c)=>{if(!smal)return c;const v=$(e),half=scr[1]*.56/Z(c.z),b=v.offsetTop+v.offsetHeight;return{...c,s:[c.s[0],Math.min(c.s[1],.5-(b+18)/H-half)]}},tkO=id=>{const t=$(id+' .tk');return c=>{if(!smal)return c;const half=scr[1]*.56/Z(c.z);return{...c,s:[c.s[0],Math.min(c.s[1],.5-(t.offsetTop+t.offsetHeight+18)/H-half)]}}};
  const S=['#web','#motion','#drie'].map($),h=S.map(e=>e.offsetHeight-H),t=S.map(top);
  const KF=[{y:0,...A_(1),s:smal?[0,-.13]:[.243,-.01],z:smal?A_(1).z:-Math.max(92,60/asp*1.55),p:smal?.21:.135}];KF[0]=onder('#top .knop',KF[0]);const kant=[1,-1,1],ID=['#web','#motion','#drie'];let om=0;
  if(still){for(let i=0;i<3;i++)KF.push({y:t[i],...tkO(ID[i])(A_(kant[i])),f:2+i*5})}else for(let i=0;i<3;i++){const a=t[i],q=v=>a+h[i]*v,X=tkO(ID[i])(A_(kant[i])),B=B_(),dr=(o,d=0)=>({...o,r:[o.r[0],o.r[1]+om+d,o.r[2]]});
    KF.push({y:q(-.02),...dr(X,-.10*kant[i])},{y:q(.17),...dr(X,.05*kant[i])},{y:q(.36),...dr(B)},{y:q(.86),...dr({...B,z:B.z*.985})});
    if(i<2){KF.push({y:q(1.0)+H*.32,s:[0,.01],z:B.z*1.75,r:[.06,om+Math.PI,0],l:104,sl:[1,0,0],p:.13});om+=TAU}}
  const tA=top($('#aanpak')),tC=top($('#contact')),eC=smal?{s:[0,.27],z:-34/(.728*asp*.80),r:[.20,-.30,0],l:113,sl:[1,.0,0],p:.12}:{s:[.262,.05],z:-Math.max(94,60/asp*1.55),r:[.14,-.40,.01],l:113,sl:[1,.35,0],p:.10};
  const weg=(l,rx)=>({s:[smal?0:.12,-1.05],z:-120,r:[rx,om-.9,0],l,sl:[1,.0,0],p:.21});
  if(still)KF.push({y:tA-H*.5,...weg(0,.4),sl:[1,.55,0],f:15},{y:tC-H,...weg(0,.4),f:18},{y:tC-H*.3,...eC,f:19});
  else KF.push({y:tA+H*.12,...weg(8,.5),sl:[1,.7,0]},{y:tA+H*1.0,...weg(0,.5),sl:[1,.72,0],p:.24},{y:tA+H*1.5,...weg(0,.5),sl:[1,.10,0],p:.17},{y:tC-H*1.0,...weg(0,.7),r:[.7,om+1.2,0]},{y:tC-(smal?H*.12:H*.06),...eC,r:[eC.r[0],eC.r[1]+om,eC.r[2]]},{y:tC+H*2,...eC,r:[eC.r[0],eC.r[1]+om+.12,eC.r[2]]});
  KF.contact=tC;KF.aanpak=tA;KF.werk=top($('#werkwijze'));KF.werkH=$('#werkwijze').offsetHeight-H;KF.Z=Z;KF.w=w;KF.sec=t.map((a,i)=>[a,h[i]]);KF.smal=smal;KF.fov=fov;KF.forEach((k,i)=>k.f??=i);return KF}
/* tekent wat je in het formulier typt als website */
function tekenaar(im){const cw=1280,ch=756,vel=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c},cC=vel(cw,ch),cN=vel(1024,605),g=cC.getContext('2d'),gn=cN.getContext('2d');
  const past=(c,t,max,maat,gew,br)=>{let s=maat;c.fontStretch='normal';do{c.font=`${gew} ${s}px Anybody,"Arial Black",sans-serif`;s-=4}while(c.measureText(t).width>max&&s>24);return s+4};
  const regels=(t,max)=>{const w=t.split(/\s+/),o=[];let r='';for(const x of w){if(r&&g.measureText(r+' '+x).width>max){o.push(r);r=x}else r=r?r+' '+x:x}if(r)o.push(r);return o};
  function teken(t){const naam=(F.naam.value.trim()||'Jouw naam'),idee=(F.idee.value.trim()||'Hier komt jouw idee');
    if(toon==='3D'){if(!voorbeeldVers)return'';gn.fillStyle='#000';gn.fillRect(0,0,1024,605);gn.fillStyle='#fff';gn.textAlign='center';gn.textBaseline='middle';past(gn,naam,960,300,850);gn.fillText(naam,512,300);return'N'}
    if(toon==='Motion'){const K=['#ff4326','#1c63bd','#1b1d21','#ffb4d6'],b=Math.floor(t*1.0)%4,f=t%1;g.fillStyle=K[(b+3)%4];g.fillRect(0,0,cw,ch);const e=1-(1-clamp(f*2.4))**4;g.fillStyle=K[b];g.beginPath();g.arc(cw/2,ch/2,e*780,0,TAU);g.fill();g.fillStyle=b===3?'#3b0716':'#fff';g.textAlign='left';g.textBaseline='alphabetic';const s=past(g,naam,1130,300,850),w=g.measureText(naam).width;let x=(cw-w)/2;[...naam].forEach((l,i)=>{const p=clamp((f*2.6-i*.05)),v=1+Math.sin(p*9)*Math.exp(-p*4)*.9*(p>0),lw=g.measureText(l).width;g.save();g.translate(x+lw/2,ch*.64);g.scale(2-v>.4?2-v:.4,Math.max(.3,v)*1.15);g.fillText(l,-lw/2,0);g.restore();x+=lw});g.font='600 30px "Hanken Grotesk",sans-serif';g.textAlign='center';const r=regels(idee,900).slice(0,2);r.forEach((q,i)=>g.fillText(q,cw/2,ch-92+i*38));return'C'}
    if(!voorbeeldVers)return'';g.drawImage(im,0,im.height*.06,im.width,im.width*ch/cw,0,0,cw,ch);const q=g.createLinearGradient(0,0,0,ch);q.addColorStop(0,'rgba(8,40,92,.55)');q.addColorStop(.35,'rgba(8,40,92,.12)');q.addColorStop(1,'rgba(4,18,44,.92)');g.fillStyle=q;g.fillRect(0,0,cw,ch);g.fillStyle='#fff';g.textBaseline='alphabetic';g.textAlign='left';g.font='820 38px Anybody,sans-serif';g.fillText(naam,58,78);g.font='600 22px "Hanken Grotesk",sans-serif';g.textAlign='right';g.fillText('Over ons      Aanbod      Contact',cw-58,74);g.textAlign='left';let s=108,r;do{g.font=`780 ${s}px Anybody,"Arial Black",sans-serif`;r=regels(idee,cw-170);s-=6}while((r.length>3||r.some(z=>g.measureText(z).width>cw-116))&&s>34);s+=6;r=r.slice(0,5);r.forEach((z,i)=>g.fillText(z,56,ch-150-(r.length-1-i)*s*.98));g.fillStyle='#8fd0ff';g.beginPath();g.roundRect(58,ch-108,230,62,31);g.fill();g.fillStyle='#04234f';g.font='700 23px "Hanken Grotesk",sans-serif';g.textAlign='center';g.fillText('Ontdek meer',173,ch-69);return'C'}
  return{cC,cN,teken}}

async function maakWereld(){
  const T=window.THREE,cv=$('#beeld');if(!T)return null;let R;try{R=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:false,powerPreference:'high-performance'})}catch{return null}
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();naarFilm()});R.debug.onShaderError=()=>naarFilm();
  const klein=Math.min(innerWidth,innerHeight)<600;
  R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.02;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
  /* laden met echte voortgang */
  let n=0;const tot=21,stap=()=>$('#laad i').style.transform=`scaleX(${++n/tot})`,TL=new T.TextureLoader();
  const haal=(u,o={})=>nogEens(()=>new Promise((ok,nee)=>TL.load('img/'+u,t=>{const im=t.image;if(klein&&im.width>700){const f=/zee|hoog/.test(u)?.75:.6,c=document.createElement('canvas');c.width=Math.round(im.width*f);c.height=Math.round(im.height*f);c.getContext('2d').drawImage(im,0,0,c.width,c.height);t=new T.CanvasTexture(c)}t.colorSpace=T.NoColorSpace;Object.assign(t,o);t.needsUpdate=true;stap();ok(t)},undefined,nee))),glx={anisotropy:8},vl={generateMipmaps:false,minFilter:T.LinearFilter};
  let A;try{A=await Promise.all([haal('zee.jpg',vl),haal('zeem.jpg',vl),haal('env.jpg',vl),haal('envm.jpg',vl),haal('s1.webp'),haal('s2.webp'),haal('s3.webp'),haal('s5.webp'),haal('s9.webp'),haal('s14.webp'),haal('v7.webp'),haal('v3.webp'),haal('ao.jpg',glx),haal('toetsen.jpg',glx),haal('jh.jpg',glx),haal('hoogland.jpg',glx),haal('stil-achter.jpg',vl),haal('stil-voor.webp',vl),haal('ritme.jpg',vl),haal('dag.jpg',vl)])}catch{$('#laad').classList.add('af');return null}
  const [zee,zeem,env,envm,s1,s2,s3,s5,s9,s14,v7,v3,ao,toetsen,jh,hoog,stilA,stilV,ritmeP]=A;
  const ruis=(()=>{const n=256,a=new Uint8Array(n*n*4),H=(x,y,s)=>{let h=(x*374761393+y*668265263+s*1274126177)|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296},vn=(x,y,p,s)=>{const i=Math.floor(x),j=Math.floor(y),u=glad(x-i),w=glad(y-j),m=k=>((k%p)+p)%p;return lerp(lerp(H(m(i),m(j),s),H(m(i+1),m(j),s),u),lerp(H(m(i),m(j+1),s),H(m(i+1),m(j+1),s),u),w)};
    for(let y=0;y<n;y++)for(let x=0;x<n;x++)for(let c=0;c<2;c++){let f=4,k=.5,r=0,t=0;for(let o=0;o<4;o++){r+=k*vn(x/n*f,y/n*f,f,c*9+o);t+=k;f*=2;k*=.5}a[(y*n+x)*4+c]=clamp((r/t-.5)*1.7+.5)*255}
    const t=new T.DataTexture(a,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t})();
  const zon=new T.Vector2(.85,.3),G={uZon:{value:zon},uT:{value:0},uSlK:{value:1},uSlS:{value:0},uSlO:{value:0},uRes:{value:new T.Vector2(1,1)}};
  const sc=new T.Scene(),cam=new T.PerspectiveCamera(30,1,1,900);

  /* achtergrond */
  const ul={...G,tZ:{value:zee},tM:{value:zeem},tR:{value:ruis},uPi:{value:.1},uYa:{value:0},uFo:{value:.6},uAsp:{value:1},uOff:{value:new T.Vector2()}};
  const bg=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:ul,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}',fragmentShader:LUCHT,depthTest:false,depthWrite:false}));bg.frustumCulled=false;bg.renderOrder=-10;sc.add(bg);

  /* omgeving voor weerspiegeling */
  const se=new T.Scene();se.add(new T.Mesh(new T.SphereGeometry(10,48,24),new T.ShaderMaterial({uniforms:{...G,tE:{value:env},tEm:{value:envm}},vertexShader:'varying vec3 r;void main(){r=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:OMG,side:T.BackSide,depthWrite:false})));
  const pm=new T.PMREMGenerator(R);sc.environment=pm.fromScene(se,.008,.1,50).texture;
  const key=new T.DirectionalLight(0xfff0de,3.1);key.castShadow=true;key.shadow.mapSize.set(klein?1024:2048,klein?1024:2048);Object.assign(key.shadow.camera,{left:-27,right:27,top:27,bottom:-27,near:1,far:130});key.shadow.bias=-.0006;key.shadow.normalBias=.05;key.shadow.radius=5;sc.add(key,key.target);

  /* schermbeeld */
  const SW=klein?1280:1920,rs=new T.WebGLRenderTarget(SW,SW*.625,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,depthBuffer:false});rs.texture.anisotropy=8;
  const balk=document.createElement('canvas');balk.width=1600;balk.height=330;const bg2=balk.getContext('2d');
  function tekenBalk(){[['#0b4fa3','JH Studio'],['#0f0f10','hoogland.voorbeeld'],['#3b0716','ritme.voorbeeld'],['#d79c80','stil.voorbeeld'],['#111820','jouw site'],['#1c63bd','jouw site']].forEach(([k,t],i)=>{const y=i*55,d=i===3;bg2.fillStyle=k;bg2.fillRect(0,y,1600,55);bg2.strokeStyle=bg2.fillStyle=d?'#26110a':'#fff';bg2.lineWidth=3;bg2.lineCap='round';bg2.globalAlpha=.85;for(const [x,r] of[[42,1],[88,-1]]){bg2.beginPath();bg2.moveTo(x+6*r,y+18);bg2.lineTo(x-5*r,y+28);bg2.lineTo(x+6*r,y+38);bg2.stroke()}bg2.beginPath();bg2.arc(134,y+28,9,.6,5.6);bg2.stroke();bg2.globalAlpha=.16;bg2.beginPath();bg2.roundRect(520,y+9,560,38,19);bg2.fill();bg2.globalAlpha=.95;bg2.font='600 21px "Hanken Grotesk",sans-serif';bg2.textAlign='center';bg2.fillText(t,800,y+35);bg2.fillRect(1534,y+20,26,3);bg2.fillRect(1534,y+27,26,3);bg2.fillRect(1534,y+34,26,3)});bg2.globalAlpha=1}
  tekenBalk();const tBalk=new T.CanvasTexture(balk);Object.assign(tBalk,vl);tBalk.colorSpace=T.NoColorSpace;
  /* film van de motionsite */
  const vid=document.createElement('video');Object.assign(vid,{muted:true,loop:true,playsInline:true,preload:'none',src:'img/ritme.mp4'});vid.setAttribute('playsinline','');vid.setAttribute('muted','');const tV=new T.VideoTexture(vid);tV.colorSpace=T.NoColorSpace;Object.assign(tV,vl);let vOk=false;setTimeout(()=>{vid.preload='auto';vid.load()},4000);vid.addEventListener('playing',()=>vOk=true);
  /* koptelefoon in een eigen 3D-beeld */
  const r3=new T.WebGLRenderTarget(klein?1024:1536,klein?605:907,{type:T.HalfFloatType,samples:4,generateMipmaps:false,minFilter:T.LinearFilter}),kop=maakKoptelefoon(T),s3d=new T.Scene(),c3=new T.PerspectiveCamera(26,1280/756,1,300);s3d.add(kop.groep);s3d.environment=studioLicht(T,R);{const l=new T.DirectionalLight(0xffffff,2);l.position.set(-14,24,20);l.castShadow=true;l.shadow.mapSize.set(1024,1024);Object.assign(l.shadow.camera,{left:-20,right:20,top:20,bottom:-20});l.shadow.bias=-.0008;l.shadow.normalBias=.05;s3d.add(l)}
  const BG={klei:['#e8b39a','#f3cdb9'],mos:['#b4bb95','#c9cfae'],nacht:['#a9b4c9','#c3ccdd'],krijt:['#cfcac1','#e0dcd4'],lucht:['#2f83d8','#8fc7f8']},hx=h=>new T.Vector3(...[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255));for(const k in BG)BG[k]=BG[k].map(hx);
  /* voorbeeld van het formulier */
  const vb=tekenaar(A[19].image),tC=new T.CanvasTexture(vb.cC);Object.assign(tC,vl);tC.colorSpace=T.NoColorSpace;const tN=new T.CanvasTexture(vb.cN);Object.assign(tN,vl);tN.colorSpace=T.NoColorSpace;
  const us={tJ:{value:jh},tH:{value:hoog},tV:{value:ritmeP},tS:{value:r3.texture},tSa:{value:stilA},tSv:{value:stilV},tC:{value:tC},tN:{value:tN},tBalk:{value:tBalk},uA:{value:0},uBk:{value:0},uMx:{value:0},uSc:{value:0},uHh:{value:756/1280*hoog.image.width/hoog.image.height},uT:{value:0},uKl:{value:0},uZw:{value:0},uBg:{value:BG.klei[0].clone()},uBw:{value:BG.klei[1].clone()},uMu:{value:new T.Vector2(-1,0)}};
  const ss=new T.Scene();{const m=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:us,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:SCHERM,depthTest:false,depthWrite:false}));m.frustumCulled=false;ss.add(m)}const c0=new T.Camera();
  const lap=await nogEens(()=>maakLaptop(T,{bin:'img/laptop.json',ao,toetsen,scherm:rs.texture}));stap();sc.add(lap.groep);
  /* zachte schaduw op de wolken onder de laptop */
  const sch=new T.Mesh(new T.PlaneGeometry(76,52),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uO:{value:0}},vertexShader:'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;uniform float uO;void main(){float a=smoothstep(1.,.12,length(v));gl_FragColor=vec4(.10,.27,.52,a*a*uO);}'}));sch.rotation.x=-Math.PI/2+.12;sch.renderOrder=-1;sc.add(sch);

  /* losse wolken: een vlucht waar je doorheen gaat */
  const KW=[s1,s2,s3,s5,s9,s14,v7,v3],MA=[[96,64],[96,64],[92,61],[98,65],[120,42],[120,42],[150,52],[130,87]],pl=new T.PlaneGeometry(1,1),PL=[];
  const DIEP=360,NP=klein?15:21;let zaad=11;const rnd=()=>(zaad=(zaad*16807)%2147483647)/2147483647;
  for(let i=0;i<NP;i++){const k=i%8,m=new T.Mesh(pl,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{...G,tK:{value:KW[k]},tR:{value:ruis},uO:{value:1},uB:{value:0},uF:{value:i%3===1?1:0},uS:{value:new T.Vector2(rnd(),rnd())}},vertexShader:'varying vec2 v;varying float vz;void main(){v=uv;vec4 p=modelViewMatrix*vec4(position,1.);vz=-p.z;gl_Position=projectionMatrix*p;}',fragmentShader:PLUIS}));
    const zij=i%2?1:-1,s=.55+rnd()*.75;m.scale.set(MA[k][0]*s,MA[k][1]*s,1);PL.push({m,z0:(i+.5)/NP*DIEP,kant:zij,xr:rnd(),yr:rnd(),s,k,dr:(rnd()-.5)*.8,ijl:k>5});sc.add(m)}

  /* ── regie: sleutelstanden langs de scroll ── */
  let W=1,H=1,Hv=()=>1,asp=1,smal=false,KF=[],SEC=[],vuil=true,mx=0,my=0,sx=0,sy=0,dr=0,vd=0,tm=0,intro=still?1:0,vlucht=0,vv=0,ly=scrollY,hel=0;
  const ZO=lap.K.scr,sch0=(a,rx,ry,rz)=>{const c=Math.cos(a),s=Math.sin(a);return new T.Vector3(0,ZO[3]*c+ZO[2]*s+lap.K.AZ,-ZO[3]*s+ZO[2]*c+lap.K.AY).applyEuler(new T.Euler(rx,ry,rz,'XYZ'))};
  function maat(){W=innerWidth;H=innerHeight;asp=W/H;smal=asp<.95;R.setPixelRatio(Math.min(devicePixelRatio||1,klein?2:1.75)*dpr);R.setSize(W,H,false);cam.fov=smal?40:30;cam.aspect=asp;cam.updateProjectionMatrix();R.getDrawingBufferSize(G.uRes.value);ul.uAsp.value=asp;ul.uFo.value=smal?.80:Math.min(.60,2*Math.atan(.61/asp));meet()}
  let dpr=1;
  function meet(){KF=sleutels(W,H,ZO);SEC=KF.sec;vuil=true}
  const cur={x:0,y:0,z:-90,rx:.1,ry:Math.PI-.45,rz:0,l:18,p:.13,slS:0,slK:1};let eerste=true,wis=null,actief=0,nieuwT=0;
  function siteBij(y){if(y>=KF.contact-H*1.6)return toon==='3D'?5:4;for(let i=2;i>=0;i--)if(y>=SEC[i][0]-(i?H*.30:-SEC[0][1]*.02))return i+1;return 0}
  function frame(dt){
    const y=scrollY;if(!still)tm+=dt;G.uT.value=tm;
    /* sleutelstand opzoeken */
    let i=0;while(i<KF.length-2&&y>=KF[i+1].y)i++;const a=KF[i],b=KF[i+1]||a,u=clamp((y-a.y)/Math.max(1,b.y-a.y)),e=glad(u),mix=(p,q)=>lerp(p,q,e);
    const z=mix(a.z,b.z),lk=mix(a.l,b.l),d={x:mix(a.s[0],b.s[0])*KF.w(z),y:mix(a.s[1],b.s[1])*KF.Z(z),z,rx:mix(a.r[0],b.r[0]),ry:mix(a.r[1],b.r[1]),rz:mix(a.r[2],b.r[2]),l:lk,p:mix(a.p,b.p),slS:mix(a.sl[1],b.sl[1])};
    const k=still?1:1-Math.exp(-dt*(intro<1?2.1:7.5));if(!still&&intro<1)intro=Math.min(1,intro+dt/3.2);
    if(eerste&&!still){cur.x=d.x*.6;cur.y=d.y-9;cur.z=d.z*1.25;cur.ry=d.ry+Math.PI*1.08;cur.slS=d.slS;cur.p=d.p}if(eerste&&still)Object.assign(cur,d);eerste=false;
    for(const q in d)cur[q]+=(d[q]-cur[q])*k;const kant=(a.sl[1]*(1-e)>b.sl[1]*e?a.sl[0]:b.sl[0]);if(cur.slS<.12||eerste||tm<.2)cur.slK=kant;G.uSlK.value=cur.slK;G.uSlO.value=smal?1:0;G.uSlS.value=cur.slS*(cur.slK===kant?1:Math.max(0,1-Math.abs(d.slS-cur.slS)));
    const kp=1-Math.exp(-dt*4);sx+=(mx-sx)*kp;sy+=(my-sy)*kp;if(!pak){vd*=Math.exp(-dt*2.6);dr+=vd*dt;dr*=Math.exp(-dt*1.1)}
    /* laptop */
    const zw=still?0:1,ad=lk>90?1:0,rx=cur.rx+sy*.05+zw*Math.sin(tm*.6)*.008,ry=cur.ry+sx*.13+dr+zw*Math.sin(tm*.43)*.016,rz=cur.rz+zw*Math.sin(tm*.5+1)*.006,ang=Math.max(0,cur.l)*Math.PI/180,mid=sch0(113*Math.PI/180,rx,ry,rz);
    lap.open(Math.max(0,cur.l));lap.groep.rotation.set(rx,ry,rz);lap.groep.position.set(cur.x-mid.x,cur.y-mid.y+zw*Math.sin(tm*.8)*.28,cur.z-mid.z);
    const zie=cur.y>-KF.Z(cur.z)*.92;lap.groep.visible=zie;key.position.set(cur.x+34,cur.y+44,cur.z+30);key.target.position.set(cur.x,cur.y-4,cur.z);
    hel+=((cur.l>42?1:0)-hel)*(still?1:1-Math.exp(-dt*5));lap.u.uHel.value=hel;
    sch.position.set(cur.x-1,cur.y-21-Math.max(0,cur.y)*.2,cur.z-4);sch.material.uniforms.uO.value=zie?.42*clamp((-cur.z-52)/16):0;sch.visible=zie;
    /* lucht */
    ul.uPi.value=cur.p+sy*-.012;ul.uYa.value=sx*.02+tm*.0009+cur.ry*.012;ul.uOff.value.set(sx*.004,vlucht*.00004);
    const zt=.5+.5*Math.sin(clamp(y/(KF.contact||1))*Math.PI*1.0-.2);zon.set(lerp(.98,.50,zt),lerp(.20,.62,zt));
    /* vlucht door de wolken */
    vv+=((still?0:(y-ly)*.10)-vv)*(1-Math.exp(-dt*6));ly=y;vlucht+=(still?0:dt*1.5)+Math.max(-9,Math.min(9,vv));const voorL=-cur.z;
    for(const p of PL){let q=((p.z0-vlucht)%DIEP+DIEP)%DIEP;const zz=q+16,vh=KF.Z(zz),vw=vh*asp,h=p.m.scale.y,voor=zz<voorL-8;
      let yy=-vh*((voor?.40+(p.ijl?.20:0)+.24*clamp((78-voorL)/28):.24)+p.yr*.22)-h*.24-(cur.p-.12)*zz*.7,xx=p.kant*(p.xr*.62+.04)*vw+p.dr*tm*.3;const da=Math.abs(xx-cur.x),bij=clamp(1.5-Math.abs(zz-voorL)/11)*(zie?1:0)*clamp((21+p.m.scale.x*.34-da)/12);
      p.m.position.set(xx,yy,-zz);const um=p.m.material.uniforms;um.uO.value=(1-bij)*clamp((zz-16)/12)*clamp((DIEP+10-zz)/70)*(p.ijl?.85:1);um.uB.value=clamp((50-zz)/40);p.m.visible=um.uO.value>.004}
    /* schermbeeld */
    if(zie&&hel>.01)scherm(y,dt);
    camLos();lap.voor(cam);if(window.__droog)return;R.setRenderTarget(null);R.render(sc,cam)}
  function camLos(){cam.position.set(0,0,0);cam.updateMatrixWorld()}
  let vB=0;
  function scherm(y,dt){
    let s=siteBij(y);if(wis===null){actief=s;wis=1;us.uA.value=us.uBk.value=s}
    if(s!==us.uBk.value){if(wis<1)us.uA.value=us.uBk.value;us.uBk.value=s;wis=0}
    const rug=Math.cos(cur.ry)<.1;if(wis<1){wis=still||rug?1:Math.min(1,wis+dt/.85);if(wis>=1)us.uA.value=us.uBk.value}us.uMx.value=wis<1?Math.max(.0001,glad(wis)):0;const nu=us.uBk.value;
    const q=j=>clamp((y-SEC[j][0])/Math.max(1,SEC[j][1]));let mu=[-1,0];
    if(nu===1||us.uA.value===1){const p=q(0),r=clamp((p-.36)/.48);let f=0;for(const [a,b,c] of[[.02,.24,.235],[.34,.56,.45],[.66,.92,1.0]])f=r<a?f:lerp(f,c,glad(clamp((r-a)/(b-a))));us.uSc.value+=(f-us.uSc.value)*(still?1:1-Math.exp(-dt*9));if(p>.2&&p<.93)mu=r<.30?[lerp(.70,.40,glad(r/.3)),lerp(.22,.52,glad(r/.3))]:r<.62?[lerp(.40,.78,glad((r-.3)/.32)),lerp(.52,.46,glad((r-.3)/.32))]:[lerp(.78,.76,glad((r-.62)/.3)),lerp(.46,.20,glad((r-.62)/.3))]}
    if(nu===2){if(vid.paused&&!still)vid.play().catch(()=>{});us.tV.value=vOk&&vid.readyState>1?tV:ritmeP}else if(!vid.paused&&us.uA.value!==2)vid.pause();
    if(nu===3||nu===5||us.uA.value===3){const c=nu===5,p=c?0:q(2),r=clamp((p-.36)/.48),o=still?0:glad(clamp(r/.34))*(1-glad(clamp((r-.62)/.26))),kl=c?'lucht':r>.93?'krijt':r>.80?'mos':'klei';kop.kleur(c?'krijt':kl);kop.tik(still?9:dt);const m=still?1:1-Math.exp(-dt*6);us.uBg.value.lerp(BG[kl][0],m);us.uBw.value.lerp(BG[kl][1],m);
      kop.open(o);kop.groep.rotation.set(.06,-.62+zw3()*.24*(1-o)+r*1.35+dr*.5+o*.15,0);kop.groep.position.set(0,.1-o*.8,0);c3.position.set(0,2,62+o*18);c3.lookAt(0,.4,0);const oc=R.getClearColor(new T.Color()),oa=R.getClearAlpha();R.setClearColor(0,0);R.setRenderTarget(r3);R.clear();R.render(s3d,c3);R.setClearColor(oc,oa);if(p>.3&&p<.93)mu=[.5+.2*Math.sin(r*7),.42+.1*Math.cos(r*9)]}
    if(nu===4||nu===5){const w=vb.teken(tm);if(w==='C')tC.needsUpdate=true;if(w==='N')tN.needsUpdate=true;voorbeeldVers=false}
    us.uMu.value.set(...(still||wis<1?[-1,0]:mu));R.setRenderTarget(rs);R.render(ss,c0);R.setRenderTarget(null)}
  const zw3=()=>still?0:Math.sin(tm*.5);
  /* invoer */
  let pak=false,lx=0;
  addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){mx=e.clientX/W*2-1;my=e.clientY/H*2-1}if(pak){const d=(e.clientX-lx)/W*5;lx=e.clientX;dr+=d;vd=d*36}},{passive:true});
  addEventListener('pointerdown',e=>{if(e.target.closest('a,button,input,label,textarea,#form,footer,.stap,dialog')||!e.target.closest('#top,.dienst'))return;pak=true;lx=e.clientX},{passive:true});
  for(const n of['pointerup','pointercancel'])addEventListener(n,()=>pak=false,{passive:true});
  let last=0,sl=0,nn=0,trap=0,vy=-1;
  let traag=0,telt=0;function lus(now){if(opFilm&&W3&&W3.R!==R){R.dispose();return}requestAnimationFrame(lus);if(window.__film)return;const raw=(now-last)/1000;last=now;if(dlg.open)return;if(++telt>8&&raw<2&&!opFilm){traag=raw>.14?traag+1:Math.max(0,traag-2);if(traag>14)naarFilm()}const dt=Math.min(.05,raw);if(still&&scrollY===vy&&!vuil&&!pak&&Math.abs(dr)<.002)return;vy=scrollY;vuil=false;frame(dt);
    if(raw<.3&&!still&&tm>3){sl+=raw;if(++nn===45){if(sl/nn>.025&&trap<3){trap++;if(trap===1){dpr=.75;maat()}else if(trap===2){key.castShadow=false;R.shadowMap.enabled=false;lap.groep.traverse(o=>o.material&&(o.material.needsUpdate=true))}else{dpr=.55;maat()}}sl=nn=0}}}
  let rw=innerWidth,rh=innerHeight;addEventListener('resize',()=>{if(innerWidth!==rw||Math.abs(innerHeight-rh)>120||innerWidth>900){rw=innerWidth;rh=innerHeight;maat()}});
  document.fonts?.ready.then(()=>{tekenBalk();tBalk.needsUpdate=true;voorbeeldVers=true;meet()});document.fonts?.load('800 40px Anybody').then(()=>voorbeeldVers=true);
  maat();frame(.001);cv.classList.add('aan');$('#laad').classList.add('af');requestAnimationFrame(t=>{last=t;lus(t)});
  return{frame,meet,wek(){vuil=true;eerste=still},T,R,sc,cam,lap,cur}
}

/* ───── Werkwijze: panelen vliegen je uit de wolken tegemoet ───── */
const stappen=$$('.stap'),mist=$$('.mist');let tp=-1;
function tunnel(dt){if(still||root.classList.contains('plat'))return;const s=$('#werkwijze').getBoundingClientRect(),H=innerHeight;if(s.top>H||s.bottom<0){return}const d=clamp(-s.top/(s.height-H))*4.05-.12;tp=tp<0?d:tp+(d-tp)*(1-Math.exp(-dt*9));
  stappen.forEach((e,i)=>{const l=tp-i,laatste=i===3;/* 0..1: binnenkomen, vasthouden, voorbijvliegen */
    if(l<-.42||(l>1.12&&!laatste)){e.style.visibility='hidden';return}e.style.visibility='visible';const in_=clamp((l+.42)/.52),ei=1-(1-in_)**3,uit=laatste?0:clamp((l-.80)/.32),eu=uit*uit;
    const z=lerp(-3400,0,ei)+clamp((l-.1)/.7)*46+eu*520,y=lerp(220,0,ei)-eu*H*1.12,rx=lerp(16,0,ei)+eu*34,ry=(1-ei)*(i%2?-26:26)+px*3;
    e.style.transform=`translate3d(0,${y.toFixed(1)}px,${z.toFixed(1)}px) rotateX(${(rx-py*2).toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;e.style.opacity=clamp(in_*3).toFixed(3);mist[i].style.opacity=(clamp(1-ei*1.15)*.95).toFixed(3);e.style.setProperty('--p',clamp((l+.08)/.66).toFixed(4));e.style.zIndex=10-i})}
let px=0,py=0;addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){px=e.clientX/innerWidth*2-1;py=e.clientY/innerHeight*2-1}},{passive:true});
let tl=0;const klok=now=>{requestAnimationFrame(klok);if(window.__film)return;tunnel(Math.min(.05,(now-tl)/1000||.016));tl=now};requestAnimationFrame(klok);

/* ───── Tekst die meebeweegt ───── */
const diensten=$$('.dienst');
function teksten(){const H=innerHeight;for(const d of diensten){const r=d.getBoundingClientRect(),tk=d.querySelector('.tk'),kn=d.querySelector('.in');if(still||root.classList.contains('plat')){tk.style.opacity='';tk.style.visibility='';tk.style.translate='';kn.style.opacity=0;kn.style.visibility='hidden';continue}const p=-r.top/Math.max(1,r.height-H),o=(1-clamp((p-.19)/.09))*(1-clamp((r.top/H-.10)/.34)),b=clamp((p-.36)/.05)*(1-clamp((p-.87)/.04));tk.style.opacity=o;tk.style.visibility=o<.02?'hidden':'visible';tk.style.translate=`0 ${(-(1-o)*50).toFixed(1)}px`;kn.style.opacity=b;kn.style.visibility=b<.02?'hidden':'visible'}
  const t=scrollY/H,h=$('#top');if(!still){const o=1-clamp((t-.16)/.34);h.style.opacity=o;h.style.visibility=o<.02?'hidden':'visible'}else{h.style.opacity='';h.style.visibility=''}}
const logo=$('.logo');addEventListener('scroll',()=>{teksten();const w=$('#contact').getBoundingClientRect().top<70&&innerWidth>760;logo.style.opacity=w?0:'';logo.style.visibility=w?'hidden':''},{passive:true});
let ctx=null;
function regie(){ctx?.revert();ctx=null;root.classList.toggle('still',still);$('#aan').hidden=!still;$('#rust').textContent=still?'Zet beweging aan':'Zet beweging uit';$('#rust').setAttribute('aria-pressed',still);
  if(window.gsap&&window.ScrollTrigger){gsap.registerPlugin(ScrollTrigger);ScrollTrigger.config({ignoreMobileResize:true});
    if(!still)ctx=gsap.context(()=>{gsap.fromTo('#zin span',{opacity:.0},{opacity:1,duration:.5,stagger:.12,ease:'none',scrollTrigger:{trigger:'#aanpak',start:'top 12%',end:'bottom 125%',scrub:.4}});gsap.to('#zin',{opacity:0,y:-90,ease:'none',scrollTrigger:{trigger:'#aanpak',start:'bottom 108%',end:'bottom 70%',scrub:true}})});
    ScrollTrigger.refresh()}
  teksten();W3?.meet();W3?.wek()}
$('#rust').onclick=$('#aan').onclick=()=>{still=!still;store.set('jh-still',still?'1':'0');regie()};mq.addEventListener?.('change',()=>{if(store.get('jh-still')===null){still=mq.matches;regie()}});
regie();
/* start: echte 3D, anders de filmversie met dezelfde scroll-animaties, en pas als ook dat niet lukt een stilstaand beeld */
const klaar=w=>{W3=window.__jh=w;w.meet();window.ScrollTrigger?.addEventListener('refresh',()=>W3===w&&w.meet());root.classList.remove('plat');$('#laad').classList.add('af');teksten()};
const staat={get still(){return still},get toon(){return toon},get vers(){return voorbeeldVers},set vers(v){voorbeeldVers=v},get getypt(){return!!(F.naam.value.trim()||F.idee.value.trim())}};
let opFilm=false;
async function naarFilm(){if(opFilm)return;opFilm=true;
  try{if(!window.maakFilm)await nogEens(()=>new Promise((ok,nee)=>{const s=document.createElement('script');s.src='film.js?v=2';s.onload=ok;s.onerror=nee;document.head.append(s)}));
    klaar(await window.maakFilm({$,clamp,glad,lerp,nogEens,sleutels,tekenaar,staat}))}
  catch(e){console.error(e);W3=window.__jh=null;root.classList.add('plat');$('#laad').classList.add('af');teksten()}}
if(new URLSearchParams(location.search).has('film'))naarFilm();
else maakWereld().catch(e=>{console.error(e);return null}).then(w=>{if(opFilm)return;w?klaar(w):naarFilm()});
window.__tunnel=tunnel;
}

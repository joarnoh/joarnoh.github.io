/* geluid.js: alles live opgewekt, geen bestanden. Branding, wind, spetters, galm in de tube, meeuwen. */
{
const A={vol:.8}; window.Geluid=A; let c=null,m,n={};
const buf=(s,f)=>{const b=c.createBuffer(2,c.sampleRate*s,c.sampleRate);for(let k=0;k<2;k++){const d=b.getChannelData(k);f(d)}return b};
A.start=function(){ if(c){c.resume&&c.resume();return} const C=window.AudioContext||window.webkitAudioContext;if(!C)return;try{c=new C()}catch(e){return}
  const wit=buf(4,d=>{for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}),bruin=buf(6,d=>{let l=0;for(let i=0;i<d.length;i++){l=(l+.02*(Math.random()*2-1))/1.02;d[i]=l*3.4}const f=8000;for(let i=0;i<f;i++)d[i]=d[i]*(i/f)+d[d.length-f+i]*(1-i/f)});
  m=c.createGain();m.gain.value=A.vol;const cp=c.createDynamicsCompressor();cp.threshold.value=-14;cp.ratio.value=5;
  const muf=c.createBiquadFilter();muf.type='lowpass';muf.frequency.value=18000;m.connect(muf);muf.connect(cp);cp.connect(c.destination);n.muf=muf;
  const src=(b,ty,f,q,g,rate)=>{const s=c.createBufferSource();s.buffer=b;s.loop=true;s.playbackRate.value=rate||1;const F=c.createBiquadFilter();F.type=ty;F.frequency.value=f;F.Q.value=q;const G=c.createGain();G.gain.value=0;const P=c.createStereoPanner?c.createStereoPanner():null;s.connect(F);F.connect(G);if(P){G.connect(P);P.connect(m)}else G.connect(m);s.start(0,Math.random()*3);return{F,G,P,g}};
  n.diep=src(bruin,'lowpass',170,.5,1,.8);n.bul=src(bruin,'bandpass',420,.4,1,1);n.sis=src(wit,'highpass',2600,.3,1,1);n.wind=src(wit,'bandpass',620,.9,1,.7);n.plank=src(wit,'bandpass',1500,.7,1,1);n.tube=src(bruin,'bandpass',230,3.5,1,.7);
  n.wit=wit};
const set=(o,g,f,p)=>{const t=c.currentTime;o.G.gain.setTargetAtTime(g,t,.08);if(f)o.F.frequency.setTargetAtTime(f,t,.1);if(o.P&&p!==undefined)o.P.pan.setTargetAtTime(p,t,.1)};
/* s: snelheid 0..1, na: nabijheid breekpunt 0..1, tube, turn, onder */
A.step=function(q){if(!c||!n.diep)return;const t=c.currentTime;const w=.5+.5*Math.sin(t*.37)*Math.sin(t*.23+1);
  set(n.diep,(.30+.85*q.na)*q.gr,120+160*q.na,-.25);set(n.bul,(.10+.55*q.na)*(.8+.3*w),300+320*q.na,-.45);set(n.sis,(.018+.10*q.na)*(1-.5*q.tube),2200+900*w,-.5);
  set(n.wind,.03+.11*q.s*(1-.6*q.tube),420+700*q.s+160*w,.35);set(n.plank,q.op*(.03+.12*q.s+.32*q.turn),900+1700*q.turn+500*q.s,.1);set(n.tube,.75*q.tube,190+60*w,0);
  n.muf.frequency.setTargetAtTime(q.onder?330:q.tube>.5?5200:18000,t,q.onder?.03:.18);m.gain.setTargetAtTime(A.vol*(q.stil?0:1),t,.1)};
A.plons=function(k){if(!c||!n.wit)return;const t=c.currentTime,s=c.createBufferSource();s.buffer=n.wit;const f=c.createBiquadFilter();f.type='lowpass';f.frequency.setValueAtTime(3800,t);f.frequency.exponentialRampToValueAtTime(260,t+.5+.5*k);const g=c.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.55*k,t+.02);g.gain.exponentialRampToValueAtTime(.001,t+.5+k*.8);s.connect(f);f.connect(g);g.connect(m);s.start(t,Math.random()*2);s.stop(t+1.6)};
A.toon=function(fs,d,g0){if(!c)return;fs.forEach((f,i)=>{const t=c.currentTime+i*(d||.08),o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.value=f;const o2=c.createOscillator();o2.type='sine';o2.frequency.value=f*2.76;const g2=c.createGain();g2.gain.value=.18;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(g0||.10,t+.008);g.gain.exponentialRampToValueAtTime(.0005,t+.7);o.connect(g);o2.connect(g2);g2.connect(g);g.connect(m);o.start(t);o2.start(t);o.stop(t+.75);o2.stop(t+.75)})};
A.meeuw=function(){if(!c)return;const t=c.currentTime,k=2+Math.floor(Math.random()*3),p=c.createStereoPanner?c.createStereoPanner():null;for(let i=0;i<k;i++){const s=t+i*.24,o=c.createOscillator(),g=c.createGain(),f=c.createBiquadFilter();o.type='sawtooth';f.type='bandpass';f.frequency.value=1900;f.Q.value=3;o.frequency.setValueAtTime(900,s);o.frequency.linearRampToValueAtTime(1320,s+.05);o.frequency.exponentialRampToValueAtTime(760,s+.20);g.gain.setValueAtTime(0,s);g.gain.linearRampToValueAtTime(.022,s+.03);g.gain.exponentialRampToValueAtTime(.0004,s+.21);o.connect(f);f.connect(g);if(p){p.pan.value=Math.random()*1.4-.7;g.connect(p);p.connect(m)}else g.connect(m);o.start(s);o.stop(s+.23)}};
A.fluit=function(){A.toon([1568,1568,2093],.13,.07)};
}

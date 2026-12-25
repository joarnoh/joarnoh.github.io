/* De koptelefoon op de hoofdpagina: live 3D die elk beeld precies op je scrollplek staat. Sleep opzij om hem te draaien. */
import * as T from './lib/three.js?v=160';
const cl=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),gl=x=>x*x*x*(x*(x*6-15)+10),mix=(a,b,k)=>a+(b-a)*k;
export async function maak(raam){
  if(!window.maakKoptelefoon)await new Promise((ok,nee)=>{const s=document.createElement('script');s.src='kop3d.js?v=1';s.onload=ok;s.onerror=nee;document.head.append(s)});
  const cv=document.createElement('canvas');cv.className='live3d';const R=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:false,powerPreference:'high-performance'}),klein=innerWidth<861;
  R.setClearColor(0x0b0b0b,1);R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.12;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
  const sc=new T.Scene(),cam=new T.PerspectiveCamera(22,1,4,300),K=await window.maakKoptelefoon(T);sc.add(K.groep);sc.environment=window.studioLicht(T,R);K.kleur('grafiet');K.tik(9);
  const a=new T.DirectionalLight(0xffffff,1.7),b=new T.DirectionalLight(0xffffff,1.3);a.position.set(-16,30,20);b.position.set(20,8,-22);a.castShadow=true;a.shadow.mapSize.setScalar(klein?1024:2048);Object.assign(a.shadow.camera,{left:-32,right:32,top:32,bottom:-32,near:1,far:90});a.shadow.bias=-.0007;a.shadow.normalBias=.05;sc.add(a,b);
  const d=new T.Vector3,as=new T.Vector3(0,0,1);let p=0,dr=0,v=0,pak=null,loopt=false,dpr=Math.min(devicePixelRatio||1,klein?2.5:2),B=0;
  const teken=()=>{const o=cl((p-.16)/.62),e=gl(o),h=(mix(-46,34,gl(cl(p*1.02))*.75+p*.25)+dr)*Math.PI/180,k=mix(7,15,e)*Math.PI/180,s=mix(66,138,gl(cl(o*1.35)));K.open(o);K.groep.rotation.z=.42*e*Math.PI/2;d.set(0,mix(1.6,4.4,e),0).applyAxisAngle(as,K.groep.rotation.z);
    cam.position.set(d.x+Math.sin(h)*Math.cos(k)*s,d.y+Math.sin(k)*s,d.z+Math.cos(h)*Math.cos(k)*s);cam.lookAt(d);R.render(sc,cam)};
  const maat=()=>{const n=raam.clientWidth;if(!n||n===B)return;B=n;R.setPixelRatio(dpr);R.setSize(n,n,false);teken()};
  /* los laten: draait rustig uit en terug */
  const los=()=>{if(loopt)return;loopt=true;let l=performance.now();const t=n=>{const q=Math.min(.05,(n-l)/1000);l=n;if(!pak){dr+=v*q;v*=Math.exp(-q*3);dr*=Math.exp(-q*.9);if(Math.abs(v)<.5&&Math.abs(dr)<.15){dr=0;loopt=false;teken();return}}teken();requestAnimationFrame(t)};requestAnimationFrame(t)};
  raam.addEventListener('pointerdown',e=>{if(e.button)return;pak={x:e.clientX,t:e.timeStamp};v=0;raam.setPointerCapture?.(e.pointerId);los()});
  raam.addEventListener('pointermove',e=>{if(!pak)return;const g=-(e.clientX-pak.x)*.55,t=Math.max(.004,(e.timeStamp-pak.t)/1000);dr+=g;v=v*.6+g/t*.4;pak={x:e.clientX,t:e.timeStamp}});
  for(const n of['pointerup','pointercancel'])raam.addEventListener(n,()=>pak=null);
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();cv.remove()});
  addEventListener('pagehide',()=>{R.dispose();R.forceContextLoss()},{once:true});addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
  raam.append(cv);maat();await R.compileAsync(sc,cam);for(const x of[1,.5,0]){p=x;teken()}new ResizeObserver(maat).observe(raam);cv.classList.add('aan');
  return q=>{p=q;if(!loopt)teken()}}

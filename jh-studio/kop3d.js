/* De koptelefoon van Stil voor op het laptopscherm: 39 losse onderdelen, elk in één keer getekend. Bron: voorbeelden/stil-studio/bron, uitgedund. */
const KOPKLEUR={grafiet:0x4a4a4b,krijt:0xe9e4da,klei:0xb4552f,mos:0x5f6d3d};
async function maakKoptelefoon(T,bin='img/kop.json?v=1'){
  /* kleur, metaal, ruw. De schil krijgt zijn kleur van de knop */
  const MAT={schil:[0xffffff,.92,.40,1],band:[0xffffff,.92,.38,1],alu:[0xc9c8c5,1,.30],plaat:[0x9a9997,1,.27],chroom:[0xe4e3e0,1,.14],leer:[0x1d1b1a,0,.56],stof:[0x2b2a29,0,.96],doek:[0x232323,0,.95],kunst:[0x18181a,0,.55],rubber:[0x101010,0,.62],membraan:[0xb9b3a8,.35,.36],koper:[0xd9814e,1,.24],goud:[0xe2b264,1,.26],print:[0x1b2a1c,0,.55],chip:[0x121213,0,.38],accu:[0x8d8c8a,.75,.42],tape:[0xb9743a,.1,.5],wit:[0xdcd9d2,0,.5]};
  const WEG={oorkussen:[-4.3,0,0,0],doek:[-2.7,0,0,.12],klankplaat:[-.9,0,0,.26],luidspreker:[1.1,0,0,.34],bedrading:[2.1,0,0,.40],printplaat:[3.3,0,0,.38],accu:[5.0,0,0,.34],laadspoel:[5.0,0,0,.34],behuizing:[8.5,0,0,.20],deksel:[11.7,0,0,.08],beugel:[1.2,3.4,0,.30],scharnier:[.8,5.2,0,.34],schuif:[.2,6.6,0,.36],hoofdkussen:[0,5.6,0,.42],binnenframe:[0,8.0,0,.34],hoofdband:[0,10.4,0,.24],schroef1:[-2,0,0,.18],schroef2:[-2,0,0,.20],schroef3:[-2,0,0,.22],schroef4:[-2,0,0,.24],schroef5:[1.2,3.4,2,.10],schroef6:[1.2,3.4,-2,.12]};
  const j=await(await fetch(bin)).json(),B=Uint8Array.from(atob(j.b),c=>c.charCodeAt(0)).buffer,tel=new T.Color(),uS={value:new T.Color(KOPKLEUR.grafiet)},doel=uS.value.clone();
  const lijst=j.pal.map(n=>{const m=MAT[n];tel.set(m[0]);return[tel.r,tel.g,tel.b,m[1],m[2],m[3]||0]});
  /* kleur en metaal zitten per punt in het model: zo is elk onderdeel één tekenopdracht */
  const patch=s=>{s.uniforms.uS=uS;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 aM;varying vec3 vM;').replace('#include <begin_vertex>','#include <begin_vertex>\nvM=aM;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vM;uniform vec3 uS;').replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=mix(vec3(1.),uS,step(.5,vM.z));').replace('#include <roughnessmap_fragment>','float roughnessFactor=vM.y;').replace('#include <metalnessmap_fragment>','float metalnessFactor=vM.x;')};
  const M=new T.MeshStandardMaterial({vertexColors:true});M.onBeforeCompile=patch;M.customProgramCacheKey=()=>'jhkop';
  const groep=new T.Group(),delen=[];
  for(const d of j.kop){const n=d.v,P=new Float32Array(n*3),p=new Uint16Array(B,d.a[0],n*3),N=new Int8Array(n*3),nb=new Int8Array(B,d.a[1],n*3),K=new Uint8Array(B,d.a[2],n),A=new Uint8Array(B,d.a[3],n),C=new Float32Array(n*3),Q=new Float32Array(n*3),I=new Uint16Array(d.i),ib=new Uint16Array(B,d.a[4],d.i);
    for(let c=0;c<3;c++){let q=0;for(let i=0;i<n;i++){q=(q+p[c*n+i])&65535;P[i*3+c]=d.o[c]+q*d.s;N[i*3+c]=nb[c*n+i]}}
    for(let i=0;i<n;i++){const m=lijst[K[i]],a=A[i]/255;for(let c=0;c<3;c++){C[i*3+c]=m[c]*a;Q[i*3+c]=m[3+c]}}
    let v=0;for(let i=0;i<d.i;i++){const z=ib[i];v+=(z>>1)^-(z&1);I[i]=v&65535}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,3,true));g.setAttribute('color',new T.BufferAttribute(C,3));g.setAttribute('aM',new T.BufferAttribute(Q,3));g.setIndex(new T.BufferAttribute(I,1));
    const m=new T.Mesh(g,M);m.castShadow=m.receiveShadow=true;m.name=d.n;const [soort,kant]=d.n.split('_'),w=WEG[soort],z=kant==='L'?-1:kant==='R'?1:0;m.userData={weg:new T.Vector3(z*w[0],w[1],w[2]),start:w[3]};groep.add(m);delen.push(m)}
  const DEEL=.74,binnen=new T.Group();binnen.add(groep);
  return{groep:binnen,delen,M,patch,kleur(n){doel.set(KOPKLEUR[n]||KOPKLEUR.grafiet)},tik(dt){uS.value.lerp(doel,1-Math.exp(-dt*6))},
    open(e){for(const d of delen){const s=Math.min(1,d.userData.start/.42)*(1-DEEL),x=Math.min(1,Math.max(0,(e-s)/DEEL)),q=e<=0?0:e>=1?1:.5-.5*Math.cos(Math.PI*x);d.position.copy(d.userData.weg).multiplyScalar(q)}}}}
/* fotostudio: grote zachte lampen als weerspiegeling */
function studioLicht(T,R,sterk=1){const s=new T.Scene(),vlak=(w,h,x,y,z,k)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(k*sterk,k*sterk,k*sterk*.985),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m)};
  s.add(new T.Mesh(new T.SphereGeometry(60,24,12),new T.MeshBasicMaterial({color:new T.Color(.12,.12,.12),side:T.BackSide})));
  vlak(26,12,0,24,6,3.3);vlak(5,30,-24,4,10,6.5);vlak(3.4,30,25,2,4,7.5);vlak(10,22,-16,4,-22,3.4);vlak(8,20,19,6,-20,4.2);vlak(20,8,0,-22,10,1.1);vlak(2.2,18,9,6,28,1.5);
  const g=new T.PMREMGenerator(R),t=g.fromScene(s,.012).texture;g.dispose();return t}

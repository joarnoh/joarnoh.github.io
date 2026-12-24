/* Laadt het model, geeft elk onderdeel zijn materiaal en weet waar het heen gaat als de koptelefoon uit elkaar gaat. */
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
const HIER=new URL('..',import.meta.url).href;

/* per soort: [langs de as van de oorschelp, omhoog, naar voren/achter, wanneer het begint (0 tot 1)] */
const WEG={oorkussen:[-4.3,0,0,0],doek:[-2.7,0,0,.12],klankplaat:[-.9,0,0,.26],luidspreker:[1.1,0,0,.34],bedrading:[2.1,0,0,.40],printplaat:[3.3,0,0,.38],accu:[5.0,0,0,.34],laadspoel:[5.0,0,0,.34],behuizing:[8.5,0,0,.20],deksel:[11.7,0,0,.08],
  beugel:[1.2,3.4,0,.30],scharnier:[.8,5.2,0,.34],schuif:[.2,6.6,0,.36],hoofdkussen:[0,5.6,0,.42],binnenframe:[0,8.0,0,.34],hoofdband:[0,10.4,0,.24],
  schroef1:[-2.0,0,0,.18],schroef2:[-2.0,0,0,.20],schroef3:[-2.0,0,0,.22],schroef4:[-2.0,0,0,.24],schroef5:[1.2,3.4,2.0,.10],schroef6:[1.2,3.4,-2.0,.12]};
/* elk onderdeel gebruikt 74 procent van de tijd: ze bewegen dus grotendeels samen, met een zachte golf erin */
const DEEL=.74;const zacht=x=>.5-.5*Math.cos(Math.PI*x);

export function materialen(aniso=4,simpel=false){
  const L=new T.TextureLoader(),tx=(n,k=1,srgb)=>{const t=L.load(`${HIER}texturen/${n}.webp`);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(k,k);t.anisotropy=aniso;if(srgb)t.colorSpace=T.SRGBColorSpace;t.flipY=false;return t};
  const v=(a,b=a)=>new T.Vector2(a,b),leer=tx('leer',.5),stof=tx('stof',.5),stof2=tx('stof',4),korrel=tx('korrel',1),draai=tx('gedraaid',1);
  const s=o=>new T.MeshStandardMaterial(o),p=o=>{if(!simpel)return new T.MeshPhysicalMaterial(o);const{clearcoat,clearcoatRoughness,sheen,sheenRoughness,sheenColor,...r}=o;return new T.MeshStandardMaterial(r)};
  return{schil:p({color:0x4a4a4b,metalness:.92,roughness:.44,normalMap:korrel,normalScale:v(.05),clearcoat:.12,clearcoatRoughness:.5}),
    band:s({color:0x4a4a4b,metalness:.92,roughness:.42,normalMap:korrel,normalScale:v(.05)}),
    alu:s({color:0xc9c8c5,metalness:1,roughness:.30,normalMap:korrel,normalScale:v(.04)}),
    plaat:s({color:0x9a9997,metalness:1,roughness:.27,normalMap:draai,normalScale:v(.34)}),
    chroom:s({color:0xe4e3e0,metalness:1,roughness:.10}),leer:p({color:0x1d1b1a,roughness:.58,normalMap:leer,normalScale:v(.55),sheen:.35,sheenRoughness:.45,sheenColor:new T.Color(0x57504b)}),
    stof:s({color:0x2b2a29,roughness:.96,normalMap:stof,normalScale:v(1.1)}),doek:s({color:0x232323,roughness:.95,normalMap:stof2,normalScale:v(.8)}),
    kunst:s({color:0x18181a,roughness:.55}),rubber:s({color:0x101010,roughness:.62}),membraan:p({color:0xb9b3a8,roughness:.36,metalness:.35,clearcoat:.5,clearcoatRoughness:.3}),
    koper:s({color:0xd9814e,metalness:1,roughness:.24}),goud:s({color:0xe2b264,metalness:1,roughness:.26}),print:s({map:tx('print',1,true),color:0xffffff,roughness:.62,metalness:0,envMapIntensity:.7}),
    chip:s({color:0x121213,roughness:.38}),accu:s({color:0x8d8c8a,metalness:.75,roughness:.42}),tape:s({color:0xb9743a,roughness:.5,metalness:.1}),wit:s({color:0xdcd9d2,roughness:.5})}}

export async function laad({licht=false,simpel=false,aniso=4,voortgang}={}){
  const g=new GLTFLoader();g.setMeshoptDecoder(MeshoptDecoder);
  const gltf=await g.loadAsync(`${HIER}modellen/koptelefoon${licht?'-licht':''}.glb`,e=>voortgang?.(e.loaded/(e.total||(licht?1.44e6:2.92e6))));
  const M=materialen(aniso,simpel),groep=new T.Group(),delen=[];
  for(const n of [...gltf.scene.children]){
    const naam=n.name,[soort,kant]=naam.split('_'),w=WEG[soort],z=kant==='L'?-1:kant==='R'?1:0,doos=new T.Group();doos.name=naam;doos.add(n);
    n.traverse(m=>{if(!m.isMesh)return;const k=m.material.name;m.material=M[k];m.material.vertexColors=true;m.userData.mat=k;m.castShadow=m.receiveShadow=true});
    const d={naam,soort,kant,doos,weg:new T.Vector3(z*w[0],w[1],w[2]),start:w[3]};doos.userData.deel=d;groep.add(doos);delen.push(d)}
  groep.updateMatrixWorld(true);const b=new T.Box3();for(const d of delen){b.setFromObject(d.doos);d.midden=b.getCenter(new T.Vector3());d.maat=b.getSize(new T.Vector3()).length()}
  let nu=-1,wk=0,wd=null;
  return{groep,delen,M,get stand(){return nu},
    /* 0 = in elkaar, 1 = helemaal los. Bij 0 staat alles exact op zijn beginplek. */
    /* wijk: de buren van een gekozen onderdeel schuiven opzij, zodat je het goed ziet */
    open(e,kies=null,wijk=0){e=Math.min(1,Math.max(0,e));if(!kies)wijk=0;if(e===nu&&wijk===wk&&kies===wd)return;nu=e;wk=wijk;wd=kies;const L=d=>d.midden.x*(d.kant==='L'?-1:1)+Math.abs(d.weg.x)*0+(d.kant==='L'?-1:1)*d.weg.x;for(const d of delen){const s=Math.min(1,d.start/.42)*(1-DEEL),q=e<=0?0:e>=1?1:zacht(Math.min(1,Math.max(0,(e-s)/DEEL)));d.doos.position.copy(d.weg).multiplyScalar(q);if(wijk&&q>0&&kies!==d&&kies.kant&&d.kant===kies.kant){const s=d.kant==='L'?-1:1,v=L(d)-L(kies);if(Math.abs(v)>.05)d.doos.position.x+=s*(v>0?9:-3.2)*wijk*q;if(/beugel|schuif|scharnier|schroef[56]/.test(d.soort))d.doos.position.y+=6*wijk*q}}},
    plek(d,uit=new T.Vector3()){return uit.copy(d.midden).add(d.doos.position)}}}

/* fotostudio: grote zachte lampen als weerspiegeling, plus echte lampen voor schaduw */
export function studio(R,sc){
  const s=new T.Scene(),vlak=(w,h,x,y,z,k)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(k,k,k*.985),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m)};
  s.add(new T.Mesh(new T.SphereGeometry(60,24,12),new T.MeshBasicMaterial({color:new T.Color(.085,.085,.085),side:T.BackSide})));
  vlak(26,12,0,24,6,3.3);vlak(5,30,-24,4,10,6.5);vlak(3.4,30,25,2,4,7.5);vlak(10,22,-16,4,-22,3.4);vlak(8,20,19,6,-20,4.2);vlak(20,8,0,-22,10,1.1);vlak(2.2,18,9,6,28,1.5);
  const g=new T.PMREMGenerator(R);sc.environment=g.fromScene(s,.012).texture;g.dispose();
  const l=new T.DirectionalLight(0xffffff,1.7);l.position.set(-16,30,20);l.castShadow=true;l.shadow.mapSize.set(2048,2048);Object.assign(l.shadow.camera,{left:-30,right:30,top:30,bottom:-30,near:1,far:90});l.shadow.bias=-.0006;l.shadow.normalBias=.04;l.shadow.radius=4;
  const r=new T.DirectionalLight(0xffffff,1.3);r.position.set(20,8,-22);sc.add(l,r);return{sleutel:l,rand:r}}

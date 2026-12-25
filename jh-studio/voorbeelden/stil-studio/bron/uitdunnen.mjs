/* maakt img/kop.json: lichte koptelefoon (39 losse onderdelen) voor op het laptopscherm. Per onderdeel: plaatsen int16, normaal int8, paletnummer en schaduw uint8, index uint16 */
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {dequantize,weld} from '@gltf-transform/functions';import {MeshoptDecoder,MeshoptSimplifier,MeshoptEncoder} from 'meshoptimizer';import fs from 'fs';import zlib from 'zlib';
await MeshoptDecoder.ready;await MeshoptSimplifier.ready;await MeshoptEncoder.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder}),D='/home/claude/joarnoh.github.io/jh-studio/';
const doc=await io.read(D+'voorbeelden/stil-studio/modellen/koptelefoon-licht.glb');await doc.transform(dequantize());
const PAL=['schil','band','alu','plaat','chroom','leer','stof','doek','kunst','rubber','membraan','koper','goud','print','chip','accu','tape','wit'];
const kop=[],blok=[];let off=0,tt=0,tv=0;const zet=a=>{const b=Buffer.from(a.buffer,a.byteOffset,a.byteLength);const p=(4-b.length%4)%4;blok.push(b,Buffer.alloc(p));const o=off;off+=b.length+p;return o};
const RA={schroef1:.10,schroef2:.10,schroef3:.10,schroef4:.10,schroef5:.10,schroef6:.10,laadspoel:.20,printplaat:.24,luidspreker:.26,bedrading:.3,scharnier:.3,schuif:.4,klankplaat:.35,accu:.4,oorkussen:.55,hoofdband:.6,hoofdkussen:.35};const E={hoofdband:.0012,oorkussen:.002,binnenframe:.002,deksel:.0012,behuizing:.0025};
for(const n of doc.getRoot().listScenes()[0].listChildren()){
  const P=[],N=[],K=[],A=[],I=[];const naam=n.getName();
  n.traverse(q=>{const m=q.getWorldMatrix();q.getMesh()?.listPrimitives().forEach(p=>{const pos=p.getAttribute('POSITION'),nor=p.getAttribute('NORMAL'),col=p.getAttribute('COLOR_0'),ix=p.getIndices(),k=PAL.indexOf(p.getMaterial().getName());if(k<0)throw p.getMaterial().getName();
    const c=pos.getCount(),fp=new Float32Array(c*3),fn=new Float32Array(c*3),e=[];for(let i=0;i<c;i++){pos.getElement(i,e);for(let j=0;j<3;j++)fp[i*3+j]=m[j]*e[0]+m[4+j]*e[1]+m[8+j]*e[2]+m[12+j];nor.getElement(i,e);const v=[0,1,2].map(j=>m[j]*e[0]+m[4+j]*e[1]+m[8+j]*e[2]),l=Math.hypot(...v)||1;for(let j=0;j<3;j++)fn[i*3+j]=v[j]/l}
    /* gelijke punten samenvoegen als hun richting minder dan 30 graden scheelt */const plek=new Map(),bij=new Uint32Array(c);for(let i=0;i<c;i++){const kk=[0,1,2].map(j=>Math.round(fp[i*3+j]*600)).join();const l=plek.get(kk)||[];let g=l.find(j=>fn[i*3]*fn[j*3]+fn[i*3+1]*fn[j*3+1]+fn[i*3+2]*fn[j*3+2]>.86);if(g===undefined){g=i;l.push(i);plek.set(kk,l)}bij[i]=g}
    let idx=new Uint32Array(ix.getArray()).map(i=>bij[i]);const soort=naam.split('_')[0],doel=Math.max(24,Math.floor(idx.length*(RA[soort]||.42)/3)*3);
    let[r]=MeshoptSimplifier.simplifyWithAttributes(idx,fp,3,fn,3,[.25,.25,.25],null,doel,(E[soort]||.03),['Prune','Permissive']);
    const map=new Map();for(const i of r){let j=map.get(i);if(j===undefined){j=P.length/3;map.set(i,j);P.push(fp[i*3],fp[i*3+1],fp[i*3+2]);N.push(...[0,1,2].map(q=>Math.round(fn[i*3+q]*127)));K.push(k);if(col){col.getElement(i,e);A.push(Math.round(Math.min(1,(e[0]+e[1]+e[2])/3)*255))}else A.push(255)}I.push(j)}})});
  const [rm,un]=MeshoptEncoder.reorderMesh(new Uint32Array(I),true,true),nv=un,F=(a,c)=>{const o=new Array(nv*c);rm.forEach((d,s)=>{if(d!==0xffffffff)for(let j=0;j<c;j++)o[d*c+j]=a[s*c+j]});return o};const ri=I.map(i=>rm[i]);
  /* index zoals herschikt */const ii=new Uint32Array(I);MeshoptEncoder.reorderMesh(ii,true,true);
  const p=F(P,3),lo=[0,1,2].map(j=>Math.min(...p.filter((_,i)=>i%3===j))),hi=[0,1,2].map(j=>Math.max(...p.filter((_,i)=>i%3===j))),s=Math.max(...hi.map((h,j)=>h-lo[j]))/65535;
  /* index als verschil met de vorige: perst beter in */const ix=new Uint16Array(ii.length);let v=0;for(let i=0;i<ii.length;i++){const d=ii[i]-v;v=ii[i];ix[i]=((d<<1)^(d>>31))&0xffff}
  const sp=[0,1,2].flatMap(j=>{let q=0;return Array.from({length:nv},(_,i)=>{const c=Math.round((p[i*3+j]-lo[j])/s),d=(c-q)|0;q=c;return ((d<<1)^(d>>31))&0x1ffff})});
  /* verschil past soms niet in 16 bits: modulo 65536 rekent vanzelf terug */const vb=new Uint16Array([0,1,2].flatMap(j=>{let q=0;return Array.from({length:nv},(_,i)=>{const c=Math.round((p[i*3+j]-lo[j])/s),d=(c-q)&0xffff;q=c;return d})}));
  const vk=(a,c)=>new Uint8Array(Array.from({length:c},(_,j)=>Array.from({length:nv},(_,i)=>a[i*c+j]&255)).flat());
  kop.push({n:naam,v:nv,i:ii.length,s:+s.toPrecision(8),o:lo.map(x=>+x.toFixed(5)),a:[zet(vb),zet(vk(F(N,3),3)),zet(vk(F(K,1),1)),zet(vk(F(A,1),1)),zet(ix)]});tt+=ii.length/3;tv+=nv}
const uit=JSON.stringify({kop,pal:PAL,b:Buffer.concat(blok).toString('base64')});fs.writeFileSync(D+'img/kop.json',uit);console.log(tt,'driehoeken',tv,'punten',(uit.length/1024|0)+' KB, ingepakt '+(zlib.gzipSync(uit).length/1024|0)+' KB, br '+(zlib.brotliCompressSync(uit).length/1024|0));
